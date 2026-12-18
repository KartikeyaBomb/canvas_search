import {zipSync,strToU8} from 'fflate';
import https from 'node:https';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const zip=files=>Buffer.from(zipSync(Object.fromEntries(Object.entries(files).map(([k,s])=>[k,strToU8(s)]))));
const rel=(id,path)=>'<Relationship Id="'+id+'" Target="'+path+'"/>';
const officeNS='xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
function pdf(){
  const objects=[];
  const add=s=>objects.push(s);
  add('<< /Type /Catalog /Pages 2 0 R >>');add('<< /Type /Pages /Count 2 /Kids [3 0 R 4 0 R] >>');
  for(let n of [6,7])add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Resources << /Font << /F1 5 0 R >> >> /Contents '+n+' 0 R >>');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  for(const text of ['Introduction','Ocean current ocean current']){
    const stream='BT /F1 16 Tf 50 750 Td ('+text+') Tj ET';add('<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream');
  }
  let result='%PDF-1.4\n';const offsets=[0];
  objects.forEach((s,i)=>{offsets.push(result.length);result+=(i+1)+' 0 obj\n'+s+'\nendobj\n'});
  const at=result.length;
  result+='xref\n0 8\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 8 /Root 1 0 R >>\nstartxref\n'+at+'\n%%EOF';
  return Buffer.from(result);
}
export async function fixture(dir){
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-keyout',dir+'/key','-out',dir+'/cert','-subj','/CN=school.test'],{stdio:'ignore'});
  const payloads=[pdf(),zip({'word/document.xml':'<document><p><r><t>Ocean current notes</t></r></p></document>'}),zip({
    'ppt/presentation.xml':'<presentation '+officeNS+'><sldId r:id="a"/></presentation>',
    'ppt/_rels/presentation.xml.rels':'<Relationships>'+rel('a','slides/slide3.xml')+'</Relationships>',
    'ppt/slides/slide3.xml':'<sld><p><r><t>Ocean current circulation</t></r></p></sld>'
  }),zip({'xl/workbook.xml':'<workbook '+officeNS+'><sheet name="Atlantic" r:id="a"/></workbook>',
    'xl/_rels/workbook.xml.rels':'<Relationships>'+rel('a','worksheets/sheet2.xml')+'</Relationships>',
    'xl/sharedStrings.xml':'<sst><si><t>Ocean current</t></si></sst>',
    'xl/worksheets/sheet2.xml':'<worksheet><row r="7"><c r="A7" t="s"><v>0</v></c></row></worksheet>'
  }),Buffer.from('Current measurements in the ocean'),Buffer.from('Ocean current excluded')];
  const names=['Reader.pdf','Notes.docx','Lecture.pptx','Data.xlsx','Lab.txt','Exclude.txt'];
  const state={account:7,downloads:[],version:1,paths:[]};
  const file=i=>({id:i,display_name:names[i-1],updated_at:i===5?String(state.version):'1',size:payloads[i-1].length,url:'https://school.test/files/'+i+'/download'});
  const server=https.createServer({key:readFileSync(dir+'/key'),cert:readFileSync(dir+'/cert')},(req,res)=>{
    const u=new URL(req.url,'https://school.test'),path=u.pathname.replace('/api/v1',''),base='/courses/42';
    state.paths.push(req.url);
    const json=data=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data))};
    if(!u.pathname.startsWith('/api/v1')){
      if(/^\/files\/\d+\/download$/.test(path)){const id=+path.split('/')[2];state.downloads.push(id);res.setHeader('Content-Type','application/octet-stream');return res.end(id===5&&state.version>1?'New tide observation':payloads[id-1])}
      res.setHeader('Content-Type','text/html');return res.end(path.endsWith('/assignments/8')?'<h2 id="field-method">Method</h2><p>Ocean current observation</p>':'<h1>Course home</h1>');
    }
    if(path==='/users/self/profile')return json({id:state.account});
    if(path==='/courses')return json([{id:42,name:'Oceanography',term:{name:'Current semester'}},{id:43,name:'Old seminar',term:{name:'Past semester',end_at:'2020-01-01'}}]);
    if(path===base+'/files'){if(!u.searchParams.has('page')){res.setHeader('Link','<https://school.test'+u.pathname+'?page=2>; rel="next"');return json([file(1)])}return json(names.slice(1).map((_,i)=>file(i+2)))}
    if(path.startsWith(base+'/files/'))return json(file(+path.split('/').pop()));
    const assignment={id:8,name:'Fieldwork',description:'<h2 id="field-method">Method</h2><p>Ocean current observation</p><a href="/courses/42/files/1">Reader</a>'};
    if(path===base+'/assignments')return json([assignment]);
    if(path===base+'/assignments/8')return json(assignment);
    if(path===base+'/modules')return json([{id:4,items_count:1,items:[{type:'File',content_id:1}]}]);
    if(path===base+'/pages')return json([{url:'welcome'}]);
    if(path===base+'/pages/welcome')return json({page_id:3,title:'Welcome',body:'<h2>Week one</h2><p>Ocean current basics</p>'});
    const announcement={id:9,title:'Welcome back',message:'<h2>Schedule</h2><p>Ocean current lab</p>'};
    if(path==='/announcements')return json([announcement]);
    if(path===base+'/discussion_topics/9')return json(announcement);
    if(path===base)return json({syllabus_body:'<h2>Reading</h2><p>Ocean current overview</p>'});
    res.statusCode=404;json({});
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  return {server,state,port:server.address().port};
}
