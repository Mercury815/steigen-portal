import {firstBookable,followingSlot} from './bookingValidation.js';

export function rebaseHousingDraft(form,type,address,{firstInstallation=false}={}){
 const spatial=['postcode','street','building','buildingCode','number','unit'];
 const replace=prior=>({...prior,...Object.fromEntries(spatial.map(k=>[k,address[k]]))});
 if(type==='relocation')return {...form,originAddress:replace(form.originAddress)};
 return {...form,address:{...replace(form.address),...(firstInstallation?{unit:form.address.unit}:{})}};
}

export function reconcileBookingTimes(form,type,getSlots,today,addDays){
 const moving=type==='relocation',paired=moving&&form.moveDays==='same',source=moving?form.originAddress:form.address;
 const args={type,buildingCode:source.buildingCode,duration:paired?4:2,pairedBuildingCode:paired?form.address.buildingCode:undefined};
 const earliest=form.date>=today?form.date:today;
 const first=firstBookable(type,source,getSlots,earliest,addDays,args);
 const slots=getSlots({...args,date:first.date}),selected=first.date===form.date?slots.find(s=>s.available&&s.time===form.time):null;
 const chosen=selected||slots.find(s=>s.available),next={...form,date:first.date,time:chosen?.time||''};
 if(paired)next.time2=followingSlot(chosen,getSlots({type,date:next.date,buildingCode:form.address.buildingCode}))?.time||'';
 if(moving&&!paired){
  const minimum=addDays(next.date,1),date=form.date2>=minimum?form.date2:minimum;
  const second=firstBookable(type,form.address,getSlots,date,addDays);
  const choices=getSlots({type,date:second.date,buildingCode:form.address.buildingCode});
  next.date2=second.date;next.time2=second.date===form.date2&&choices.some(s=>s.available&&s.time===form.time2)?form.time2:second.time;
 }
 return next;
}
