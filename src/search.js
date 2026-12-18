export function words(text) {
  return text.toLowerCase().trim().split(/\s+/u).filter(Boolean);
}
// A small character-trigram Bloom filter per passage supports substring lookup.
export function mask(text) {
  let bits = 0;
  text = text.toLowerCase();
  for (let i=2;i<text.length;i++) bits |= 1 << ((text.charCodeAt(i-2)*31 + text.charCodeAt(i-1)*7 + text.charCodeAt(i)) & 31);
  return bits;
}
export function passages(parts) {
  const result = [];
  for(const {label,text,anchor} of parts) {
    const clean=text.replace(/\s+/gu,' ').trim();
    for(let i=0;i<clean.length;) {
      let end=Math.min(clean.length,i+1100);
      if(end<clean.length) {
        const space=clean.lastIndexOf(' ',end);
        if(space>i+700) end=space;
      }
      const value=clean.slice(i,end).trim();
      result.push({label,text:value,bits:mask(value),...(anchor?{anchor}:{})});
      i=end;
    }
  }
  return result;
}
export function search(docs,query,course) {
  const terms=words(query), phrase=terms.join(' ');
  if(!phrase) return [];
  const needed=terms.reduce((m,t)=>m|mask(t),0), results=[];
  for(const doc of docs) {
    if(course && doc.course!==course) continue;
    const hits=[];
    for(const p of doc.parts) {
      if((p.bits & needed)!==needed) continue;
      const lower=p.text.toLowerCase();
      if(!terms.every(t=>lower.includes(t))) continue;
      const offsets=[];
      for(let at=lower.indexOf(phrase);at>=0;at=lower.indexOf(phrase,at+phrase.length)) offsets.push(at);
      if(offsets.length) for(const at of offsets) hits.push({...p,at,score:2});
      else hits.push({...p,at:Math.min(...terms.map(t=>lower.indexOf(t))),score:1});
    }
    if(hits.length) {
      hits.sort((a,b)=>b.score-a.score);
      results.push({...doc,hits});
    }
  }
  return results.sort((a,b)=>b.hits[0].score-a.hits[0].score || b.hits.length-a.hits.length || a.title.localeCompare(b.title));
}
export function selected(rule,item) {
  if(!rule) return false;
  if(Object.hasOwn(rule.items,item.id)) return rule.items[item.id];
  return item.sources.some(s=>rule.categories[s] ?? rule.all);
}
