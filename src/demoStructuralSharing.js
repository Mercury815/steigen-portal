// Keep equal branches and DOM consumers stable when a reviewer loads a changed condition.
export function retainUnchanged(current,next){
 if(Object.is(current,next))return current;
 if(!current||!next||typeof current!=='object'||typeof next!=='object')return next;
 if(Array.isArray(next)){
  if(!Array.isArray(current))return next;
  const byId=new Map(current.filter(v=>v&&typeof v==='object'&&v.id!=null).map(v=>[v.id,v]));
  const values=next.map((v,i)=>retainUnchanged(v&&typeof v==='object'&&v.id!=null?byId.get(v.id):current[i],v));
  return current.length===values.length&&values.every((v,i)=>v===current[i])?current:values;
 }
 if(Array.isArray(current))return next;
 const keys=Object.keys(next),result=Object.fromEntries(keys.map(k=>[k,retainUnchanged(current[k],next[k])]));
 return keys.length===Object.keys(current).length&&keys.every(k=>result[k]===current[k])?current:result;
}
