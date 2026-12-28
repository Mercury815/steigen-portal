import {isSentosa,isCondo,propertySlots} from './propertyRules.js';
const businessTypes={install:['install','followup'],repair:['repair'],move:['relocation','shifting'],trade:['install']};
export function changedConditions(before={},after={}){return Object.keys(after).filter(key=>key!=='explicitFields'&&JSON.stringify(before[key])!==JSON.stringify(after[key]));}
export function preserveDemoProgress(current,next,conditions,changed){
 const old=current.orders.find(o=>o.id===current.selectedOrder),order=next.orders.find(o=>o.id===old.id),keys=new Set(changed),types=businessTypes[conditions.business]||[];
 if(!order||current.selectedOrder!==next.selectedOrder||old.status!==order.status)return next;
 const samples=order.appointments;
 const structural=['moveType','moveDays','moveStage'].some(key=>keys.has(key));
 if(!structural){order.appointments=old.appointments;order.past=old.past;}
 else order.past=[...new Map([...old.past,...order.past].map(a=>[a.id,a])).values()];
 if(keys.has('timing')&&!structural){order.appointments=old.appointments.map(a=>{if(!types.includes(a.type)||!['booked','pending'].includes(a.status))return a;const candidate=samples.find(b=>b.type===a.type&&b.purpose===a.purpose);return candidate?{...a,date:candidate.date,time:candidate.time}:a;});}
 if(keys.has('housing'))order.appointments=order.appointments.map(a=>{if(!types.includes(a.type)||!['booked','pending'].includes(a.status)||a.type==='relocation'&&a.purpose==='Reinstallation')return a;const address={...a.address,...order.address,contact:a.address.contact,phone:a.address.phone};return {...a,address,...(a.originAddress?{originAddress:{...a.originAddress,...address}}:{}),...(isSentosa(address.buildingCode)||isCondo(address.buildingCode)?{time:propertySlots(address.buildingCode)[0].time}:{} )};});
 if(conditions.business==='install'){
  for(const field of ['installed','fulfilledAt','installationStatus','multiVisit'])order[field]=old[field];
  order.warranty=old.warranty;if(!keys.has('stock'))order.demoSupply=old.demoSupply;
 }
 if(conditions.business==='repair'){
  order.currentRepairId=old.currentRepairId;
  const coverageChanged=['repairPolicy','repairPeriod','coverage','specialWarrantyEnd','orderType'].some(key=>keys.has(key));
  if(!coverageChanged)order.warranty=old.warranty;
  if(!coverageChanged&&!keys.has('partsPayment'))order.parts=old.parts;
 }
 if(conditions.business==='warranty')order.warranty={...order.warranty,extended:old.warranty.extended,serviceYears:old.warranty.serviceYears};
 return next;
}
