// One transactional quota across every school and account, including catalogs.
const opened=new Promise((resolve,reject)=>{
  const r=indexedDB.open('canvas-search-v1',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('records');
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
});
const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
export async function get(key) {
  const db=await opened;
  return (await request(db.transaction('records').objectStore('records').get(key)))?.value;
}
export async function list(prefix) {
  const db=await opened;
  return (await request(db.transaction('records').objectStore('records').getAll(IDBKeyRange.bound(prefix,prefix+'\uffff')))).map(r=>r.value);
}
export async function write(changes) {
  const db=await opened,tx=db.transaction('records','readwrite'),store=tx.objectStore('records');
  const done=new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Local index limit reached (64 MiB). Clear a library or select fewer materials.'))});
  const total=await request(store.get('bytes'))||0;
  let next=total;
  for(const [key,value] of changes) {
    next-=(await request(store.get(key)))?.size||0;
    if(value===null) store.delete(key);
    else {
      const size=new Blob([JSON.stringify(value)]).size+key.length*2;
      next+=size;store.put({size,value},key);
    }
  }
  if(next>64*1024*1024) tx.abort();
  else store.put(next,'bytes');
  await done;
}
