import {api,catalog,courses,download,extractHtml} from './canvas.js';
import {extract} from './extract.js';
import {get,list,write} from './store.js';
import {selected} from './search.js';
const blank=()=>({courses:[],catalogs:{},rules:{},saved:false});
const locks=new Map(), busy=new Map(), backoff=new Map(), revisions=new Map(), notices=new Map();
const changed=key=>revisions.set(key,crypto.randomUUID());
const user=async origin=>{
  const row=await api(origin).one('/api/v1/users/self/profile');
  if(!row.id) throw Error('Sign in to Canvas');
  return origin+'|'+row.id+'|';
};
const docKey=(key,item)=>key+'d/'+item.course+'/'+item.id;
const materials=s=>Object.values(s.catalogs).flatMap(c=>c.items);
const allowed=(s,i)=>selected(s.rules[i.course],i);
async function reconcile(key,state,clear=false) {
  const keep=new Map(materials(state).filter(i=>allowed(state,i)).map(i=>[docKey(key,i),i.version]));
  const changes=[[key+'state',state]];
  for(const doc of await list(key+'d/')) {
    const k=docKey(key,doc);
    if(clear||keep.get(k)!==doc.version) changes.push([k,null]);
  }
  await write(changes);changed(key);
}
async function job(op,m,key) {
  const state=await get(key+'state')||blank();
  if(op==='refreshCatalog') {
    const catalogs={};
    for(const c of m.courses) {
      busy.set(key,'Reading '+c.name);
      catalogs[c.id]={...await catalog(m.origin,c.id),time:Date.now()};
    }
    if(await user(m.origin)!==key) throw Error('Canvas account changed');
    // A setup draft never changes the running selection until Save.
    const draft={courses:m.courses,catalogs,draftId:crypto.randomUUID()};
    await write([[key+'draft',draft]]);
    return draft;
  }
  if(op==='save') {
    const draft=await get(key+'draft');
    if(!draft||draft.draftId!==m.draftId) throw Error('The catalog changed in another tab. Review materials again.');
    state.courses=draft.courses;state.catalogs=draft.catalogs;
    state.rules=m.rules;state.saved=true;
    await reconcile(key,state);
    await write([[key+'draft',null]]);
    return true;
  }
  if(op==='clear') {
    await reconcile(key,blank(),true);await write([[key+'draft',null]]);return true;
  }
  if(!state.saved) return;
  const due=state.courses.find(c=>Date.now()-(state.catalogs[c.id]?.time||0)>30*60000);
  if(due) {
    busy.set(key,'Checking '+due.name);
    state.catalogs[due.id]={...await catalog(m.origin,due.id),time:Date.now()};
    if(await user(m.origin)!==key) throw Error('Canvas account changed');
    await reconcile(key,state);
  }
  const docs=await list(key+'d/');
  const known=new Map(docs.map(d=>[docKey(key,d),d]));
  let count=0;
  for(const item of materials(state).filter(i=>allowed(state,i))) {
    const k=docKey(key,item),prev=known.get(k);
    if(prev?.version===item.version && (!prev.retry||prev.retry>Date.now())) continue;
    busy.set(key,'Indexing '+item.title);
    const d={...item,parts:[]};
    try {
      d.parts=item.format==='html'?await extractHtml(m.origin,item):await extract(item.format,await download(m.origin,item));
      if(!d.parts.length) throw Error('No searchable text');
      if(new Blob([JSON.stringify(d.parts)]).size>4*1024*1024) throw Error('Extracted text exceeds 4 MiB');
    } catch(e) {
      if(e.status===401||e.status===429) throw e;
      d.parts=[];d.error=e.message;d.retry=Date.now()+6*3600000;
    }
    if(await user(m.origin)!==key) throw Error('Canvas account changed');
    try {await write([[k,d]])} catch(e) {
      d.parts=[];d.error=e.message;await write([[k,d]]);
    }
    changed(key);
    if(++count===3) break;
    await new Promise(r=>setTimeout(r,250));
  }
}
async function run(m) {
  if(m.op==='tick' && (backoff.get(m.origin)||0)>Date.now()) return;
  const key=await user(m.origin);
  if(m.key && m.key!==key) throw Error('Canvas account changed. Reopen search.');
  if(m.op==='courses') return {key,courses:await courses(m.origin)};
  if(m.op==='view') {
    if(!revisions.has(key)) changed(key);
    const revision=revisions.get(key),status=busy.get(key)||notices.get(key)||'';
    if(m.revision===revision)return {unchanged:true,revision,busy:status};
    const s=await get(key+'state')||blank(),docs=await list(key+'d/');
    return {key,revision,s,docs,busy:status,bytes:new Blob([JSON.stringify(s),JSON.stringify(docs)]).size,issues:Object.values(s.catalogs).flatMap(c=>c.issues)};
  }
  if(m.op==='tick' && locks.has(key)) return;
  const task=(locks.get(key)||Promise.resolve()).catch(()=>{}).then(()=>job(m.op,m,key));
  locks.set(key,task);
  try{const value=await task;notices.delete(key);return value}catch(e){if(m.op==='tick')notices.set(key,'Paused · '+e.message);throw e}finally{if(locks.get(key)===task){locks.delete(key);busy.delete(key)}}
}
chrome.runtime.onMessage.addListener((m,s,reply)=>{
  if(m.to!=='engine'||s.tab||s.id!==chrome.runtime.id) return;
  run(m).then(value=>reply({value})).catch(e=>{
    if(e.status===429) backoff.set(m.origin,Date.now()+(e.retry||60000));
    reply({error:e.message});
  });
  return true;
});
