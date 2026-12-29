import test from 'node:test';
import assert from 'node:assert/strict';
import {service,config,today,addDays} from '../src/service.js';
import {defaults} from '../src/demoScenarios.js';
import {rebaseHousingDraft,reconcileBookingTimes} from '../src/bookingHousing.js';
import {exceptionCases} from '../src/demoExceptions.js';
config.delayMs=0;

test('housing changes reach submitted appointments across all services and preserve draft data and destination',async()=>{
 for(const type of ['install','followup','repair','shifting','relocation'])for(const housing of ['hdb','nonHdb','condo','sentosaHouse','sentosaCondo']){
  service.scenario('installed');const order=service.getOrder(),address={...order.address};
  const destination={...address,street:'New destination',postcode:'098099',unit:'#02-03',buildingCode:'CONDO'};
  const form={address:type==='relocation'?destination:address,originAddress:address,date:'2026-09-26',time:'9:00 am – 12:00 pm',date2:'2026-09-27',time2:'9:00 am – 11:00 am',moveDays:'different',remoteType:'missing',selfChecks:{restart:'no_beep'},remarks:'Keep this report',photos:[{id:'kept',url:'/keep.jpg'}]};
  service.loadDemo({...defaults('install','install-window'),housing,explicitFields:['housing']},{incremental:true});
  const draft=reconcileBookingTimes(rebaseHousingDraft(form,type,service.getOrder().address),type,service.getSlots,today(),addDays);
  assert.equal(draft.remarks,form.remarks);assert.deepEqual(draft.photos,form.photos);
  if(type==='relocation')assert.deepEqual(draft.address,destination);
  const result=await service.submit(type,draft,`housing-${type}-${housing}`),a=result.appointments[0];
  assert.equal(a.time,draft.time);assert.equal(a.address.buildingCode,service.getOrder().appointments.find(x=>x.id===a.id).address.buildingCode);
  if(['condo','sentosaCondo'].includes(housing))assert.match(a.time,/^(11:00 am|3:00 pm)/);
  if(['sentosaHouse','sentosaCondo'].includes(housing)){assert.equal(a.reservedSegments.length,2);assert.equal(a.reservedSegments[0].end,a.reservedSegments[1].start);}
 }
});

test('housing changes never fill a missing first-install unit or overwrite contacts',()=>{
 const address={postcode:'098001',street:'Sentosa',unit:'#99-99',buildingCode:'SENTOSA_CONDO'};
 const form={address:{unit:'',contact:'Appointment contact',phone:'91234567'},remarks:'Retain'};
 const next=rebaseHousingDraft(form,'install',address,{firstInstallation:true});assert.equal(next.address.unit,'');assert.equal(next.address.contact,'Appointment contact');assert.equal(next.remarks,'Retain');
});

test('every exception can report immediately without changing orders, bookings or payments',()=>{
 for(const c of exceptionCases){
  service.scenario('installed');const business=c.id==='partial'?'move':'install';
  const before=structuredClone(service.getSnapshot().orders),transactions=structuredClone(service.getSnapshot().transactions);
  const result=service.triggerDemoFault(c.id,business,{type:'followup',form:{date:'2026-09-28',time:'9:00 am – 10:30 am'}});
  assert.equal(result.id,c.id);assert.equal(service.getSnapshot().lastFault.id,c.id);assert.deepEqual(service.getSnapshot().orders,before);assert.deepEqual(service.getSnapshot().transactions,transactions);
 }
});
