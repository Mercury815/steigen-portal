import {followingSlot} from './bookingValidation.js';
// Rescheduling changes only date/time. All customer/service snapshots stay on the original record.
export function rescheduleContext(order,appointment){
 appointment=order.appointments.find(a=>a.id===appointment.id)||appointment;
 const linked=appointment.type==='relocation'&&appointment.moveDays==='same'&&appointment.group
  ?order.appointments.filter(a=>a.group===appointment.group&&a.status==='booked'):[];
 const pair=linked.length===2?linked:[];
 return {pair,anchor:pair.find(a=>a.purpose==='Dismantling')||appointment};
}
export function planReschedule(order,appointment,form,getSlots,today){
 if(appointment.status!=='booked')throw Error('Only a booked appointment can be rescheduled.');
 const {pair,anchor}=rescheduleContext(order,appointment),date=form.date,time=form.time;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')||date<today)throw Error('Please select an available appointment date.');
 if(date===anchor.date&&time===anchor.time)throw Error('Choose a different date or time.');const other=pair.find(a=>a!==anchor);const options=getSlots({date,type:anchor.type,buildingCode:anchor.address.buildingCode,duration:pair.length?4:2,pairedBuildingCode:other?.address.buildingCode});
 const slot=options.find(s=>s.available&&s.time===time);
 if(!slot&&!(date===anchor.date&&time===anchor.time))throw Error('Please select an available appointment time.');
 if(pair.length){
  const next=slot?followingSlot(slot,getSlots({date,type:anchor.type,buildingCode:other.address.buildingCode,duration:2})):null;
  if(slot&&!next)throw Error('Please select two consecutive available times.');
  return [{appointment:anchor,date,time},{appointment:other,date,time:next?.time||other.time}];
 }
 if(appointment.type==='relocation'&&appointment.moveDays==='different'){
  const sibling=[...order.appointments,...order.past].find(a=>a.group===appointment.group&&a.id!==appointment.id&&a.status!=='cancelled');
  if(sibling&&(appointment.purpose==='Dismantling'?date>=sibling.date:date<=sibling.date))throw Error('Reinstallation must be on a later day than dismantling.');
 }
 return [{appointment,date,time}];
}
