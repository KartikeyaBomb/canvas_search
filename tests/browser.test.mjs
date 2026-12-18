import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readdir} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {chromium} from 'playwright';
import {fixture} from './fixtures.mjs';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label){let last;for(let i=0;i<150;i++){try{last=await fn();if(last)return last}catch(e){last=e.message}await delay(200)}throw Error('Timed out: '+label+' ('+last+')')}
test('installed desktop extension indexes and searches the Canvas fixture', {timeout:180000},async()=>{
  const temp=await mkdtemp(path.join(os.tmpdir(),'canvas-browser-'));
  const {server,state,port}=await fixture(temp);
  let ctx;
  try{
    let exe=process.env.CHROME_FOR_TESTING;
    if(!exe&&process.platform==='darwin'){
      const cache=path.join(os.homedir(),'Library/Caches/ms-playwright');
      const versions=(await readdir(cache)).filter(s=>/^chromium-\d+$/.test(s)).sort().reverse();
      exe=path.join(cache,versions[0],'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
    }
    const dist=path.resolve('dist');
    ctx=await chromium.launchPersistentContext(temp+'/profile',{executablePath:exe,channel:'chromium',headless:false,ignoreHTTPSErrors:true,args:['--load-extension='+dist,'--disable-extensions-except='+dist,'--ignore-certificate-errors','--no-proxy-server','--host-resolver-rules=MAP school.test 127.0.0.1:'+port]});
    const worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker');
    const ext=new URL(worker.url()).host;
    const admin=await ctx.newPage();await admin.goto('chrome://extensions');
    await admin.evaluate(async id=>await chrome.developerPrivate.addHostPermission(id,'https://school.test/*'),ext);
    const settings=await ctx.newPage();await settings.goto('chrome-extension://'+ext+'/settings.html');
    await settings.locator('#site').fill('https://school.test');
    const [page]=await Promise.all([ctx.waitForEvent('page'),settings.getByRole('button',{name:'Connect school'}).click()]);
    await page.waitForURL('https://school.test/**');
    await page.bringToFront();
    const tabId=await worker.evaluate(async()=>(await chrome.tabs.query({url:'https://school.test/*'}))[0].id);
    // Inspect the extension's closed shadow tree from its own isolated world.
    const ui=(op,arg)=>worker.evaluate(async({tabId,op,arg})=>(await chrome.scripting.executeScript({target:{tabId},func:(op,arg)=>{
      const root=[...document.querySelectorAll('div')].map(n=>chrome.dom.openOrClosedShadowRoot(n)).find(r=>r?.querySelector('dialog'));
      if(!root)return '';
      const buttons=[...root.querySelectorAll('button')];
      if(op==='click'){const b=buttons.find(x=>x.textContent===arg);if(!b)throw Error('Missing button '+arg);b.click();return true}
      if(op==='check'){const label=[...root.querySelectorAll('label')].find(n=>n.textContent===arg);if(!label)throw Error('Missing '+arg);label.firstChild.click();return label.firstChild.checked}
      if(op==='value')return [...root.querySelectorAll('label')].find(n=>n.textContent===arg)?.firstChild.checked;
      if(op==='logo')return root.querySelector('.logo')?.getAttribute('src');
      if(op==='typed')return root.querySelector('.bar input')?.value;
      if(op==='focus')return root.activeElement?.getAttribute('aria-label');
      if(op==='query'){const i=root.querySelector('.bar input');i.value=arg;i.dispatchEvent(new Event('input'));return true}
      if(op==='select'){buttons.find(b=>b.className==='result'&&b.textContent.includes(arg)).click();return true}
      if(op==='mark')return root.querySelector('.passage mark')?.textContent;
      return arg?root.querySelector(arg)?.textContent:root.textContent;
    },args:[op,arg??null]}))[0].result,{tabId,op,arg});
    await page.keyboard.press('Meta+k');
    await until(async()=>(await ui('text')).includes('Review materials'),'Cmd+K setup');
    const defaultLogo=await ui('logo');
    await settings.locator('#logo').setInputFiles('static/icons/search-32.png');
    await until(async()=>(await settings.locator('#logo-status').innerText())==='Logo updated.','custom logo saved');
    const customLogo=await settings.locator('#preview').getAttribute('src');
    assert.notEqual(customLogo,defaultLogo);
    assert.equal(await ui('logo'),customLogo);
    await settings.reload();
    await until(async()=>await settings.locator('#preview').getAttribute('src')===customLogo,'saved logo preview');
    await settings.getByRole('button',{name:'Restore default logo'}).click();
    await until(async()=>await ui('logo')===defaultLogo,'default palette logo restored');
    await page.bringToFront();
    assert.equal(await ui('value','Old seminar · Past semester'),false);
    await ui('click','Review materials');
    await until(async()=>(await ui('text')).includes('Save and index'),'catalog');
    assert.deepEqual(state.downloads,[]);
    assert.equal(await ui('check','Exclude.txt'),false);
    await ui('click','Save and index');
    const origin='https://school.test';
    const send=(op,extra={})=>worker.evaluate(m=>chrome.runtime.sendMessage(m),{to:'engine',origin,op,...extra});
    await until(async()=>{const v=await send('view');return v.value?.s.saved},'saved');
    for(let i=0;i<12;i++){await send('tick');const v=await send('view');if(v.value.docs.length===9)break;await delay(200)}
    const view=(await send('view')).value;
    assert.equal(view.docs.length,9,JSON.stringify(view.docs.map(d=>[d.title,d.error])));
    assert.deepEqual(view.docs.filter(d=>d.error).map(d=>[d.title,d.error]),[]);
    assert.deepEqual(state.downloads.slice().sort(),[1,2,3,4,5]);
    assert.deepEqual(view.s.catalogs['42'].items.find(i=>i.id==='file/1').sources.sort(),['Assignments','Files','Modules']);
    await page.keyboard.press('Escape');await page.keyboard.press('Meta+k');
    await until(async()=>(await ui('text','footer'))?.includes('9 indexed'),'indexed panel');
    assert.equal(await ui('focus'),'Search course materials');
    // Page-level shortcuts see the shadow host as the target of search-field events.
    await page.evaluate(()=>{
      window.nShortcuts=0;
      document.addEventListener('keydown',event=>{
        if(event.key.toLowerCase()==='n' && !event.target.matches('input,textarea')){
          window.nShortcuts++;
          event.preventDefault();
        }
      },true);
    });
    await page.keyboard.type('banana');
    assert.equal(await ui('typed'),'banana');
    assert.equal(await page.evaluate(()=>window.nShortcuts),0);
    await page.keyboard.press('Escape');
    await page.keyboard.press('n');
    assert.equal(await page.evaluate(()=>window.nShortcuts),1);
    await page.keyboard.press('Meta+k');
    await until(async()=>(await ui('text','footer'))?.includes('9 indexed'),'reopened search');
    await page.keyboard.type('OCEAN CURRENT');
    assert.match(await ui('text','.results'),/9 matching documents/);
    for(const [title,label] of [['Notes.docx','Paragraph 1'],['Lecture.pptx','Slide 1'],['Data.xlsx','Atlantic · Row 7'],['Lab.txt','Line 1'],['Welcome back','Schedule'],['Fieldwork','Method'],['Reader.pdf','Page 2']]){
      await ui('select',title);assert.ok((await ui('text','.preview')).includes(label));assert.ok(await ui('mark'));
    }
    await ui('click','Next');assert.match(await ui('text','.preview'),/Match 2 of 2/);
    const [dest]=await Promise.all([ctx.waitForEvent('page'),ui('click','Open in Canvas ↗')]);await dest.waitForURL(origin+'/courses/42/files/1');await dest.close();
    await ui('select','Fieldwork');
    const [section]=await Promise.all([ctx.waitForEvent('page'),ui('click','Open in Canvas ↗')]);
    await section.waitForURL(origin+'/courses/42/assignments/8#field-method');
    assert.equal(await section.locator(':target').innerText(),'Method');await section.close();
    const before=state.downloads.length;
    await send('tick');assert.equal(state.downloads.length,before);
    state.version++;
    const draft=(await send('refreshCatalog',{courses:view.s.courses,key:view.key}));assert.ok(draft.value);
    await send('save',{rules:view.s.rules,key:view.key,draftId:draft.value.draftId});await send('tick');
    assert.deepEqual(state.downloads.slice(before),[5]);
    assert.equal((await send('view')).value.docs.find(d=>d.id==='file/5').parts[0].text,'New tide observation');
    state.account=8;assert.equal((await send('view')).value.docs.length,0);
    assert.match((await send('view',{key:view.key})).error,/account changed/);
    state.account=7;await send('clear',{key:view.key});assert.equal((await send('view')).value.docs.length,0);
    console.log('Verified desktop Chrome, Cmd+K, selection, pagination, six formats, grouped previews, original navigation, incremental refresh and account isolation.');
  }finally{await ctx?.close();server.closeAllConnections();server.close();await rm(temp,{force:true,recursive:true})}
});
