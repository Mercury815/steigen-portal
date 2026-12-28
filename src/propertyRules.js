export const propertyTypes=housing=>housing==='condo'?['condos']:housing==='sentosaHouse'?['sentosa']:housing==='sentosaCondo'?['condos','sentosa']:[];
export const housingForTypes=types=>types.includes('condos')?(types.includes('sentosa')?'sentosaCondo':'condo'):types.includes('sentosa')?'sentosaHouse':'nonHdb';
export const housingFromAddress=a=>a.buildingCode==='R01'?'hdb':a.buildingCode==='CONDO'?'condo':a.buildingCode==='SENTOSA_CONDO'?'sentosaCondo':a.buildingCode==='SENTOSA_HOUSE'?'sentosaHouse':'nonHdb';
export const isSentosa=code=>['SENTOSA_HOUSE','SENTOSA_CONDO'].includes(code);
export const isCondo=code=>['CONDO','SENTOSA_CONDO'].includes(code);
export const isLanded=code=>code==='LANDED';
const clock=m=>`${Math.floor(m/60)%12||12}:${String(m%60).padStart(2,'0')} ${m>=720?'pm':'am'}`;
export function propertySlots(code,blocked=[]){
 const sentosa=isSentosa(code),landed=isLanded(code),starts=sentosa||landed?[900]:isCondo(code)?[660,900]:[540,660,810,900,990],duration=sentosa||landed?180:90;
 return starts.map((start,id)=>{const technicianId='demo-technician-1',segments=Array.from({length:sentosa||landed?2:1},(_,i)=>({technicianId,start:start+i*90,end:start+(i+1)*90}));return {id,time:`${clock(start)} – ${clock(start+duration)}`,technicianId,segments,available:segments.every(s=>!blocked.some(b=>b.technicianId===technicianId&&b.start<s.end&&b.end>s.start))};});
}




