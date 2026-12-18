import css from './panel.css';
import defaultLogo from '../static/icons/search-48.png';
import {search,selected,words} from './search.js';
const groups=['Assignments','Files','Modules','Pages','Announcements','Syllabus'];
function install(){
  if(globalThis.canvasSearchInstalled) return;
  globalThis.canvasSearchInstalled=true;
  let host,root,dlg,library,key,timer,mode,epoch=0,results=[],row=0,hit=0,filter='',query='',draft,rules,previous;
  let logo=defaultLogo;
  function showLogo(value){logo=value||defaultLogo;if(host && $('.logo')) $('.logo').src=logo}
  const $=s=>root.querySelector(s);
  function el(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
  function button(label,fn,cls){const b=el('button',label,cls);b.onclick=()=>Promise.resolve().then(fn).catch(fail);return b}
  async function rpc(op,args={}) {
    const result=await chrome.runtime.sendMessage({op,key,...args});
    if(result.error) throw Error(result.error);
    return result.value;
  }
  function fail(e){if(!host)return;clearInterval(timer);mode='error';shell();$('.setup').append(el('p',e.message,'error'),button('Try again',open))}
  function close(){epoch++;clearInterval(timer);dlg?.close();host?.remove();host=null;key=null;library=null;draft=null;rules=null;results=[];previous?.focus()}
  function shell(){
    const main=el('main'),header=el('header');
    const icon=el('img',null,'logo');icon.src=logo;icon.alt='';
    header.append(icon,el('span','Canvas Search'),el('i',null,'spacer'));
    if(library?.s.saved && mode!=='search')header.append(button('Back to search',showSearch));
    if(mode==='search')header.append(button('Manage library',manage));
    const x=button('×',close);x.setAttribute('aria-label','Close Canvas Search');header.append(x);
    main.append(header,el('section',null,'setup'));dlg.replaceChildren(main);
  }
  async function open(){
    if(host)close();
    const id=++epoch;previous=document.activeElement;
    mode='search';query='';filter='';row=hit=0;
    host=el('div');document.documentElement.append(host);root=host.attachShadow({mode:'closed'});
    const style=el('style',css);dlg=el('dialog');dlg.setAttribute('aria-label','Canvas Search');root.append(style,dlg);
    dlg.oncancel=e=>{e.preventDefault();close()};dlg.onclick=e=>{if(e.target===dlg)close()};
    dlg.showModal();searchShell();
    rpc('logo').then(value=>{if(epoch===id)showLogo(value)}).catch(()=>{});
    try{const data=await rpc('view');if(epoch!==id)return;library=data;key=data.key;
      if(!data.s.saved) await chooseCourses();else if(mode==='search'){populate();render()}
      timer=setInterval(async()=>{if(epoch!==id||mode!=='search'||document.hidden)return;
        try{const data=await rpc('view',{revision:library?.revision});if(epoch!==id||mode!=='search')return;if(data.unchanged){if(library.busy===data.busy)return;library.busy=data.busy}else library=data;render()}catch(e){if(epoch===id)fail(e)}
      },6500);
    }catch(e){if(epoch===id)fail(e)}
  }
  function searchShell(){
    shell();const main=$('main');$('.setup').remove();
    const bar=el('div',null,'bar'),input=el('input');input.placeholder='Search course materials…';input.setAttribute('aria-label','Search course materials');input.value=query;
    input.oninput=()=>{query=input.value;row=hit=0;render()};
    const select=el('select');select.setAttribute('aria-label','Course filter');select.onchange=()=>{filter=select.value;row=hit=0;render()};
    const panes=el('div',null,'panes');panes.append(el('section',null,'results'),el('section',null,'preview'));
    bar.append(input,select);main.append(bar,panes,el('footer'));populate();render();input.focus();
  }
  function populate(){
    const select=$('select');select.replaceChildren(new Option('All courses',''));
    for(const c of library?.s.courses||[])select.add(new Option(c.name,c.id));
    select.value=filter;
  }
  function showSearch(){mode='search';searchShell()}
  function courseName(id){return library?.s.courses.find(c=>c.id===id)?.name||id}
  function highlight(text){
    const fragment=document.createDocumentFragment(),terms=words(query).sort((a,b)=>b.length-a.length),lower=text.toLowerCase();
    let i=0;while(i<text.length){
      let at=-1,term='';
      for(const t of terms){const pos=lower.indexOf(t,i);if(pos>=0&&(at<0||pos<at)){at=pos;term=t}}
      if(at<0){fragment.append(text.slice(i));break}
      fragment.append(text.slice(i,at),el('mark',text.slice(at,at+term.length)));i=at+term.length;
    }return fragment;
  }
  function render(){
    const left=$('.results');if(!left)return;
    results=search(library?.docs||[],query,filter);row=Math.max(0,Math.min(row,results.length-1));
    left.replaceChildren(el('div',results.length+' matching '+(results.length===1?'document':'documents'),'count'));
    results.forEach((d,i)=>{
      const b=button('',()=>{row=i;hit=0;render()},'result'),p=d.hits[0];b.setAttribute('aria-current',String(i===row));
      b.append(el('small',courseName(d.course)),el('strong',d.title),el('span',p.text.slice(Math.max(0,p.at-24),p.at+85)));left.append(b);
    });
    const right=$('.preview');right.replaceChildren();
    const d=results[row];
    if(d){
      hit=Math.min(hit,d.hits.length-1);const p=d.hits[hit],nav=el('div',null,'actions');
      const move=n=>{hit=(hit+n+d.hits.length)%d.hits.length;render()};
      nav.append(el('span','Match '+(hit+1)+' of '+d.hits.length,'meta'));
      if(d.hits.length>1)nav.append(button('Previous',()=>move(-1)),button('Next',()=>move(1)));
      const passage=el('p',null,'passage');
      passage.append(highlight(p.text.slice(Math.max(0,p.at-200),p.at+420)));
      right.append(el('small',courseName(d.course),'meta'),el('h2',d.title),nav,el('strong',p.label),passage,button('Open in Canvas ↗',openResult,'primary'));
    }else right.append(el('h2',query?'No matching passages':'Search your library'),el('p',query?'Try a shorter phrase or a different course.':'Enter words from a reading, lecture, or Canvas page.','hint'));
    const docs=library?.docs||[],total=Object.values(library?.s.catalogs||{}).flatMap(c=>c.items).filter(i=>selected(library.s.rules[i.course],i)).length;
    $('footer').textContent=library?[(library.busy||''),docs.filter(d=>!d.error).length+' indexed',docs.filter(d=>d.error).length+' skipped',Math.max(0,total-docs.length)+' queued','↑ ↓ navigate · ↵ open · esc close'].filter(Boolean).join('   ·   '):'Checking Canvas sign-in…';
  }
  function openResult(){const d=results[row];if(d){const url=new URL(d.url);if(d.hits[hit].anchor)url.hash=encodeURIComponent(d.hits[hit].anchor);window.open(url.href,'_blank','noopener,noreferrer')}}
  function manage(){
    mode='manage';shell();const box=$('.setup');
    box.append(el('h2','Your library'),el('p',library.s.courses.map(c=>c.name).join(' · ')),el('p',(library.bytes/1048576).toFixed(2)+' MiB of library data · 64 MiB total limit','meta'));
    const actions=el('div',null,'actions');
    actions.append(button('Change selection',chooseCourses,'primary'),button('Extension settings',()=>rpc('settings')),button('Clear library',()=>{box.replaceChildren(el('h2','Clear this library?'),el('p','Remove this account’s selection and extracted text from this device.'),button('Clear library',async()=>{await rpc('clear');await open()}),button('Cancel',manage))}));
    box.append(actions);
    for(const msg of [...library.issues,...library.docs.filter(d=>d.error).map(d=>d.title+' · '+d.error)])box.append(el('p',msg,'error'));
  }
  function check(text,checked,change){
    const label=el('label'),input=el('input');input.type='checkbox';input.checked=checked;input.onchange=()=>change(input.checked);label.append(input,document.createTextNode(text));return label;
  }
  async function chooseCourses(){
    const id=epoch;mode='courses';shell();const box=$('.setup');box.append(el('h2','Choose your courses'),el('p','Checking active student enrollments…','hint'));
    const data=await rpc('courses');if(id!==epoch||mode!=='courses')return;
    box.lastChild.textContent='Confirm the courses you want to search this semester.';
    const chosen=new Set();
    for(const c of data.courses){
      const initial=library.s.saved?library.s.courses.some(x=>x.id===c.id):c.current;
      if(initial)chosen.add(c.id);
      box.append(check(c.name+' · '+c.term,initial,v=>v?chosen.add(c.id):chosen.delete(c.id)));
    }
    box.append(button('Review materials',async()=>{
      if(!chosen.size){box.append(el('p','Select at least one course.','hint'));return}
      mode='loading';shell();$('.setup').append(el('h2','Reading course catalogs…'),el('p','Checking available sources and linked Canvas files.','hint'));
      const dataDraft=await rpc('refreshCatalog',{courses:data.courses.filter(c=>chosen.has(c.id))});
      if(id!==epoch||mode!=='loading')return;
      draft=dataDraft;rules={};
      for(const c of draft.courses)rules[c.id]=structuredClone(library.s.rules[c.id]||{all:true,categories:{},items:{}});
      selection();
    },'primary'));
  }
  function selection(){
    mode='selection';shell();const box=$('.setup');box.append(el('h2','Select materials'),el('p','Whole-course and category selections include future materials.','hint'));
    function branch(parent,name,on,change){const detail=el('details'),summary=el('summary');summary.append(check(name,on,change));detail.append(summary);parent.append(detail);return detail}
    const checks=[];
    for(const c of draft.courses){
      const rule=rules[c.id],items=draft.catalogs[c.id].items;
      function sync(){for(const fn of checks)fn()}
      function reflect(label,flag,members){checks.push(()=>{const i=label.querySelector('input');i.checked=flag();i.indeterminate=members.some(x=>selected(rule,x)!==i.checked)})}
      const course=branch(box,c.name,rule.all,v=>{rule.all=v;rule.categories={};rule.items={};sync()});course.open=true;reflect(course,()=>rule.all,items);
      for(const group of groups){
        const members=items.filter(i=>i.sources.includes(group));
        const cat=branch(course,group+' ('+members.length+')',rule.categories[group]??rule.all,v=>{
          rule.categories[group]=v;
          for(const i of members){delete rule.items[i.id];if(selected(rule,i)!==v)rule.items[i.id]=v}
          sync();
        });
        reflect(cat,()=>rule.categories[group]??rule.all,members);
        for(const i of members){const label=check(i.title,selected(rule,i),v=>{rule.items[i.id]=v;sync()});cat.append(label);checks.push(()=>label.firstChild.checked=selected(rule,i))}
      }
      for(const issue of draft.catalogs[c.id].issues)course.append(el('p',issue,'error'));
    }
    checks.forEach(fn=>fn());
    box.append(button('Save and index',async()=>{await rpc('save',{rules,draftId:draft.draftId});await open()},'primary'));
  }
  window.addEventListener('keydown',e=>{
    if((e.metaKey||e.ctrlKey)&&!e.shiftKey&&!e.altKey&&e.code==='KeyK'){e.preventDefault();e.stopImmediatePropagation();if(!host)open();else $('.bar input')?.focus();return}
    if(!host||mode!=='search'||!results.length||root.activeElement?.tagName==='SELECT')return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();row=Math.max(0,Math.min(results.length-1,row+(e.key==='ArrowDown'?1:-1)));hit=0;render();$('.result[aria-current=true]')?.scrollIntoView({block:'nearest'})}
    if(e.key==='Enter'&&root.activeElement?.tagName==='INPUT'){e.preventDefault();openResult()}
  },true);
  // The page sees our shadow host instead of the focused control. Keep its
  // shortcut listeners from cancelling native typing or acting on key release.
  function containPaletteKey(event) {
    if (host && event.target === host) event.stopImmediatePropagation();
  }
  for (const type of ['keydown', 'keypress', 'keyup']) {
    window.addEventListener(type, containPaletteKey, true);
  }
  window.addEventListener('pagehide',()=>{if(host)close()});
  chrome.runtime.onMessage.addListener(m=>{if(m.op==='open')open();if(m.op==='logoChanged')showLogo(m.logo)});
}
install();
