import {unzipSync,strFromU8} from 'fflate';
import {getDocument,GlobalWorkerOptions} from 'pdfjs-dist/build/pdf.mjs';
import {passages} from './search.js';
GlobalWorkerOptions.workerSrc=chrome.runtime.getURL('pdf.worker.mjs');
const elements=(node,name)=>Array.from(node.getElementsByTagNameNS('*',name));
const texts=(node,name)=>elements(node,name).map(n=>n.textContent).join('');
export function htmlParts(html) {
  const doc=new DOMParser().parseFromString(html||'','text/html');
  doc.querySelectorAll('script,style,nav,iframe,template,[hidden],[aria-hidden=true]').forEach(e=>e.remove());
  const parts=[];
  let label='Canvas content',anchor='',buffer='';
  function flush(){if(buffer.trim()) parts.push({label,anchor,text:buffer});buffer=''}
  function walk(node) {
    if(node.nodeType===3) {buffer+=node.nodeValue;return}
    if(/^H[1-6]$/.test(node.tagName)) {flush();label=node.textContent.trim()||'Section';anchor=node.id}
    const block=/^(P|DIV|LI|BR|TR|TD|H[1-6])$/.test(node.tagName);
    if(block) buffer+=' ';
    node.childNodes.forEach(walk);
    if(block) buffer+=' ';
  }
  walk(doc.body);flush();
  return parts;
}
function office(bytes,format) {
  let total=0;
  const files=unzipSync(bytes,{filter:f=>{
    if(!/^(word\/document\.xml|ppt\/(presentation\.xml|_rels\/presentation\.xml\.rels|slides\/slide\d+\.xml)|xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/sheet\d+\.xml))$/.test(f.name)) return false;
    total+=f.originalSize;
    if(total>48*1024*1024) throw Error('Expanded document exceeds 48 MiB');
    return true;
  }});
  const xml=path=>{
    if(!files[path]) throw Error('Missing document part '+path);
    const root=new DOMParser().parseFromString(strFromU8(files[path]),'application/xml');
    if(root.querySelector('parsererror')) throw Error('Invalid Office XML');
    return root;
  };
  if(format==='docx') return elements(xml('word/document.xml'),'p').map((p,i)=>({label:'Paragraph '+(i+1),text:texts(p,'t')}));
  const slides=format==='pptx', base=slides?'ppt':'xl', main=slides?'presentation':'workbook';
  const rels=new Map(elements(xml(base+'/_rels/'+main+'.xml.rels'),'Relationship').map(rel=>[rel.getAttribute('Id'),new URL(rel.getAttribute('Target'),'https://package.local/'+base+'/').pathname.slice(1)]));
  const entries=elements(xml(base+'/'+main+'.xml'),slides?'sldId':'sheet');
  const strings=files['xl/sharedStrings.xml']?elements(xml('xl/sharedStrings.xml'),'si').map(s=>texts(s,'t')):[];
  return entries.flatMap((entry,i)=>{
    const id=entry.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||entry.getAttribute('r:id');
    const path=rels.get(id);
    if(!slides && !path?.startsWith('xl/worksheets/')) return [];
    const part=xml(path);
    if(slides) return [{label:'Slide '+(i+1),text:elements(part,'p').map(p=>texts(p,'t')).join(' ')}];
    return elements(part,'row').map(row=>({label:entry.getAttribute('name')+' · Row '+row.getAttribute('r'),text:elements(row,'c').map(c=>{
      const value=texts(c,'v'),type=c.getAttribute('t');
      return type==='s'?strings[Number(value)]:type==='inlineStr'?texts(c,'t'):value||texts(c,'f');
    }).join(' ')}));
  });
}
export async function extract(format,bytes) {
  let parts=[];
  if(format==='pdf') {
    const pdf=await getDocument({data:bytes,isEvalSupported:false,useSystemFonts:true,cMapUrl:chrome.runtime.getURL('cmaps/'),cMapPacked:true,standardFontDataUrl:chrome.runtime.getURL('standard_fonts/')}).promise;
    try {
      for(let i=1;i<=pdf.numPages;i++) {
        const page=await pdf.getPage(i), content=await page.getTextContent();
        parts.push({label:'Page '+i,text:content.items.map(t=>t.str).join(' ')});
        page.cleanup();
      }
    } finally {await pdf.destroy()}
  } else if(format==='txt') parts=new TextDecoder().decode(bytes).split(/\r?\n/).map((text,i)=>({label:'Line '+(i+1),text}));
  else parts=office(bytes,format);
  return passages(parts);
}
