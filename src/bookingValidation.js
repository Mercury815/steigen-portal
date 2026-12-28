import {isSentosa} from './propertyRules.js';
export function validDate(value){return /^\d{4}-\d{2}-\d{2}$/.test(value||'')&&!Number.isNaN(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value}
export function timeRange(time){const parts=String(time||'').split(/\s*[–—-]\s*/);const minutes=s=>{const m=s?.match(/^(\d{1,2}):(\d{2})\s*(am|pm)$/i);return m?Number(m[1])%12*60+Number(m[2])+(m[3].toLowerCase()==='pm'?720:0):NaN};return parts.length===2?parts.map(minutes):[NaN,NaN]}
export function followingSlot(first,slots){const end=timeRange(first?.time)[1];return slots.find(s=>s.available&&timeRange(s.time)[0]===end)}
export function sameAddress(a,b){const key=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]/g,'');return key(a?.postcode)===key(b?.postcode)&&key(a?.unit)===key(b?.unit)&&key(a?.street)===key(b?.street)}
export function addressProblem(a){return !/^\d{6}$/.test(a?.postcode||'')||!a?.unit?.trim()||!a?.street?.trim()||!a?.buildingCode?'Find and select a valid service address, including the unit number.':''}
export function contactProblem(c){const phone=v=>String(v||'').replace(/[^0-9]/g,'').replace(/^65(?=\d{8}$)/,'');if(!c?.name?.trim())return 'Enter the owner’s name.';if(!/^[3689]\d{7}$/.test(phone(c.phone)))return 'Enter an 8-digit Singapore mobile number.';if(c.alt||c.altName){if(!/^[3689]\d{7}$/.test(phone(c.alt)))return 'Enter an 8-digit alternate contact mobile number.';if(!c.altName?.trim())return 'Enter the alternate contact’s name.';if(phone(c.alt)===phone(c.phone))return 'Enter a different number for the alternate contact.';}if(c.pref==='alt'&&!c.alt)return 'Enter an alternate contact.';if(c.altRole==='Other'&&!c.altOther?.trim())return 'Enter the alternate contact’s relationship.';if(c.extraEnabled||c.extraPhone||c.extraName){if(!/^[3689]\d{7}$/.test(phone(c.extraPhone)))return 'Enter an 8-digit additional contact mobile number.';if(!c.extraName?.trim())return 'Enter the additional contact’s name.';if(phone(c.extraPhone)===phone(c.phone)||phone(c.extraPhone)===phone(c.alt))return 'Enter a different number for the additional contact.';}if(c.pref==='extra'&&!c.extraPhone)return 'Enter an additional contact.';if(c.extraRole==='Other'&&!c.extraOther?.trim())return 'Enter the additional contact’s relationship.';return ''}
export function scheduleProblem(type,form,getSlots,today){
 if(!validDate(form.date)||form.date<today)return 'Choose an available appointment date.';
 const moving=type==='relocation',paired=moving&&form.moveDays==='same',origin=moving?form.originAddress:form.address;
 const slots=getSlots({date:form.date,type,buildingCode:origin?.buildingCode,duration:paired?4:2,pairedBuildingCode:paired?form.address?.buildingCode:undefined});
 const slot=slots.find(s=>s.available&&s.time===form.time);if(!slot)return isSentosa(origin?.buildingCode)?'Sentosa requires a continuous 3-hour appointment: two 90-minute slots with the same technician.':'This time is no longer available. Choose another time.';
 if(moving){
  if(!['same','different'].includes(form.moveDays))return 'Choose same-day or different-day visits.';
  if(sameAddress(origin,form.address))return 'Choose a different address or select a move within your home.';
  if(!paired&&(!validDate(form.date2)||form.date2<=form.date))return 'Reinstallation must be on a later day than dismantling.';
  if(!paired){
   const second=getSlots({date:form.date2,type,buildingCode:form.address?.buildingCode,duration:2}).find(s=>s.available&&s.time===form.time2);
   if(!second)return 'Choose an available reinstallation time.';
  }
 }
 return '';
}
export function firstBookable(type,address,getSlots,today,addDays,extra={}){try{for(let i=0;i<180;i++){const date=addDays(today,i),slot=getSlots({type,date,buildingCode:address?.buildingCode,...extra}).find(s=>s.available);if(slot)return {date,time:slot.time}}}catch{/* The calendar renders its retry/contact state; keep the booking draft mounted. */}return {date:today,time:''}}
