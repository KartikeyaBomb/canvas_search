import test from 'node:test';
import assert from 'node:assert/strict';
import {passages,search,selected} from '../src/search.js';
test('exact phrases outrank all-words passages, repeated hits share a document',()=>{
  const docs=['current of the ocean','Ocean current OCEAN CURRENT'].map((text,i)=>({course:'1',title:String(i),parts:passages([{text,label:'Page 1'}])}));
  const found=search(docs,' OCEAN Current ','1');
  assert.deepEqual(found.map(d=>[d.title,d.hits.length]),[['1',2],['0',1]]);
  assert.equal(search(docs,'ocean depth','').length,0);
  assert.equal(search(docs,'ocean','2').length,0);
});
test('selection inheritance and specific exceptions survive new items',()=>{
  const rule={all:false,categories:{Modules:true},items:{old:false,specific:true}};
  for(const [id,group,on] of [['new','Modules',true],['old','Modules',false],['new','Files',false],['specific','Files',true]]) assert.equal(selected(rule,{id,sources:[group]}),on);
});
