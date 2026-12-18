import {htmlParts} from './extract.js';
import {passages} from './search.js';

export const sources=['Assignments','Files','Modules','Pages','Announcements','Syllabus'];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
export function api(origin) {
  async function request(path) {
    const url=new URL(path,origin);
    if(url.origin!==origin || !url.pathname.startsWith('/api/v1/')) throw Error('Unexpected API destination');
    const r=await fetch(url,{credentials:'include',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(25000)});
    if(!r.ok) {
      const error=Error(r.status===401?'Sign in to Canvas':r.status===429?'Canvas rate limit':('Canvas returned '+r.status));
      error.status=r.status;
      error.retry=Math.max(60000,(Number(r.headers.get('Retry-After'))||0)*1000);
      throw error;
    }
    if(!r.headers.get('content-type')?.includes('json')) throw Error('Sign in to Canvas and try again');
    const data=await r.json();
    const next=r.headers.get('Link')?.match(/<([^>]+)>;\s*rel="next"/i)?.[1];
    return {data,next};
  }
  async function list(path) {
    let next=path+(path.includes('?')?'&':'?')+'per_page=100';
    const seen=new Set(),rows=[];
    while(next && !seen.has(next)) {
      seen.add(next);
      const result=await request(next);
      rows.push(...result.data);next=result.next;
      if(next) await pause(120);
    }
    return rows;
  }
  return {one:async path=>(await request(path)).data,list};
}
export async function courses(origin) {
  const rows=await api(origin).list('/api/v1/courses?enrollment_state=active&enrollment_type=student&include[]=term');
  return rows.filter(c=>c.name).map(c=>{
    const start=c.term?.start_at||c.start_at,end=c.term?.end_at||c.end_at;
    return {id:String(c.id),name:c.name,term:c.term?.name||'Term unavailable',current:(!start||Date.parse(start)<=Date.now())&&(!end||Date.parse(end)>=Date.now())};
  });
}
const fingerprint=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
export async function catalog(origin,course) {
  const client=api(origin),base='/api/v1/courses/'+course,web='/courses/'+course;
  const items=new Map(), files=new Map(),pendingPages=new Map(), issues=[];
  async function safely(label,fn) {
    try {await fn()} catch(e) {
      if(e.status===401||e.status===429) throw e;
      issues.push(label+' · '+e.message);
    }
    await pause(80);
  }
  function add(item,source) {
    const existing=items.get(item.id);
    if(existing) {if(!existing.sources.includes(source)) existing.sources.push(source)}
    else items.set(item.id,{...item,course,sources:[source]});
  }
  function remember(map,key,source) {
    if(!map.has(key)) map.set(key,new Set());
    map.get(key).add(source);
  }
  function file(f,source) {
    const title=f.display_name||f.filename||'', format=title.split('.').pop().toLowerCase();
    if(f.locked_for_user||f.hidden_for_user||!['txt','pdf','docx','pptx','xlsx'].includes(format)) return;
    add({id:'file/'+f.id,title,format,url:origin+web+'/files/'+f.id,version:[f.updated_at,f.modified_at,f.size,title].join('|')},source);
  }
  async function body(id,title,html,url,source) {
    if(!html) return;
    for(const a of new DOMParser().parseFromString(html,'text/html').querySelectorAll('a[href]')) {
      for(const raw of [a.getAttribute('href'),a.getAttribute('data-api-endpoint')].filter(Boolean)) {
        let link;try{link=new URL(raw,origin+web+'/')}catch{continue}
        if(link.origin!==origin) continue;
        const match=link.pathname.match(/^(?:\/api\/v1)?(?:\/courses\/(\d+))?\/files\/(\d+)(?:\/|$)/);
        if(match && (!match[1]||match[1]===course)) remember(files,match[2],source);
      }
    }
    add({id,title,format:'html',url:origin+url,version:await fingerprint(html)},source);
  }
  await safely('Files',async()=>{for(const f of await client.list(base+'/files')) file(f,'Files')});
  const assignments=new Map();
  async function assignment(a,source) {
    if(a.locked_for_user) return;
    assignments.set(String(a.id),a);
    await body('assignment/'+a.id,a.name,a.description,web+'/assignments/'+a.id,source);
  }
  await safely('Assignments',async()=>{for(const a of await client.list(base+'/assignments')) await assignment(a,'Assignments')});
  await safely('Pages',async()=>{for(const p of await client.list(base+'/pages')) remember(pendingPages,p.url,'Pages')});
  await safely('Modules',async()=>{
    for(const m of await client.list(base+'/modules?include[]=items')) {
      const rows=m.items && m.items.length===m.items_count?m.items:await client.list(base+'/modules/'+m.id+'/items');
      for(const row of rows) {
        if(row.type==='File') remember(files,String(row.content_id),'Modules');
        if(row.type==='Page') remember(pendingPages,row.page_url,'Modules');
        if(row.type==='Assignment') await safely(row.title,async()=>await assignment(assignments.get(String(row.content_id))||await client.one(base+'/assignments/'+row.content_id),'Modules'));
      }
    }
  });
  for(const [slug,groups] of pendingPages) await safely('Page '+slug,async()=>{
    const p=await client.one(base+'/pages/'+encodeURIComponent(slug));
    if(!p.locked_for_user) for(const source of groups) await body('page/'+(p.page_id||slug),p.title,p.body,web+'/pages/'+encodeURIComponent(slug),source);
  });
  await safely('Announcements',async()=>{for(const a of await client.list('/api/v1/announcements?context_codes[]=course_'+course+'&start_date=1970-01-01&end_date='+new Date().toISOString().slice(0,10))) await body('announcement/'+a.id,a.title,a.message,web+'/discussion_topics/'+a.id,'Announcements')});
  await safely('Syllabus',async()=>await body('syllabus','Syllabus',(await client.one(base+'?include[]=syllabus_body')).syllabus_body,web+'/assignments/syllabus','Syllabus'));
  for(const [id,groups] of files) {
    const existing=items.get('file/'+id);
    if(existing) existing.sources=[...new Set([...existing.sources,...groups])];
    else await safely('File '+id,async()=>{const f=await client.one(base+'/files/'+id);for(const group of groups) file(f,group)});
  }
  return {items:[...items.values()],issues};
}
export async function download(origin,item) {
  const meta=await api(origin).one('/api/v1/courses/'+item.course+'/files/'+item.id.split('/')[1]);
  const url=new URL(meta.url,origin);
  const trusted=u=>u.protocol==='https:' && (u.origin===origin||/\.(?:instructureusercontent\.com|canvas-user-content\.com|inscloudgate\.net)$/.test(u.hostname));
  if(!trusted(url)||meta.locked_for_user) throw Error('File download unavailable');
  const limit=24*1024*1024;
  if(meta.size>limit) throw Error('File exceeds 24 MiB');
  const r=await fetch(url,{credentials:url.origin===origin?'include':'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)});
  if(!trusted(new URL(r.url))||!r.ok||r.headers.get('content-type')?.includes('text/html')) {
    const e=Error('File download unavailable ('+r.status+')');e.status=r.status;e.retry=Math.max(60000,Number(r.headers.get('Retry-After'))*1000||0);throw e;
  }
  const reader=r.body.getReader(),chunks=[];let size=0;
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit){await reader.cancel();throw Error('File exceeds 24 MiB')}chunks.push(value)}
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}

export async function extractHtml(origin,item) {
  const [type,id]=item.id.split('/'),base='/api/v1/courses/'+item.course;
  const [path,field]=type==='syllabus'?[base+'?include[]=syllabus_body','syllabus_body']:
    type==='assignment'?[base+'/assignments/'+id,'description']:
    type==='announcement'?[base+'/discussion_topics/'+id,'message']:
    [base+'/pages/'+new URL(item.url).pathname.split('/').pop(),'body'];
  const row=await api(origin).one(path);
  if(row.locked_for_user) throw Error('Access restricted');
  return passages(htmlParts(row[field]));
}
