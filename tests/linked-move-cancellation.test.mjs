import test from 'node:test';
import assert from 'node:assert/strict';
import {service,config} from '../src/service.js';

config.delayMs=0;

async function bookDifferentDayMove(key){
 service.scenario('installed');
 const origin={...service.getOrder().address};
 const destination={...origin,postcode:'560123',street:'123 ANG MO KIO AVENUE 6',unit:'#09-11'};
 const date='2026-09-28',date2='2026-09-29';
 const time=service.getSlots({date,type:'relocation',buildingCode:origin.buildingCode}).find(s=>s.available).time;
 const time2=service.getSlots({date:date2,type:'relocation',buildingCode:destination.buildingCode}).find(s=>s.available).time;
 const result=await service.submit('relocation',{originAddress:origin,address:destination,date,time,date2,time2,moveDays:'different',originRemarks:'Protect the floor.',installationRemarks:'Install at the destination.',originPhotos:[],installationPhotos:[]},key);
 assert.equal(result.appointments.length,2);
 assert.ok(result.appointments[0].group);
 assert.equal(result.appointments[0].group,result.appointments[1].group);
 return result.appointments;
}

for(const initiatingPurpose of ['Dismantling','Reinstallation']){
 test(`cancelling ${initiatingPurpose} cancels both pending/booked visits and leaves other bookings intact`,async()=>{
  const visits=await bookDifferentDayMove(`cancel-linked-${initiatingPurpose}`);
  const selected=visits.find(a=>a.purpose===initiatingPurpose);
  const sibling=visits.find(a=>a!==selected);
  sibling.status='pending';
  const unrelated={...structuredClone(selected),id:'unrelated-move',group:'another-move',history:[]};
  service.getOrder().appointments.push(unrelated);
  const untouched=structuredClone(unrelated);
  await service.cancel(selected.id,{reason:'unavailable'});
  for(const visit of visits){
   assert.equal(visit.status,'cancelled');
   assert.equal(visit.cancellation.reason,'unavailable');
   assert.equal(visit.cancellation.at,config.now);
   assert.equal(visit.history.at(-1).action,'cancelled');
  }
  assert.deepEqual(unrelated,untouched);
 });
}

test('cancelling reinstallation retains an already completed dismantling record',async()=>{
 const visits=await bookDifferentDayMove('cancel-after-dismantle');
 const dismantle=visits.find(a=>a.purpose==='Dismantling');
 const reinstall=visits.find(a=>a.purpose==='Reinstallation');
 dismantle.status='completed';
 dismantle.completedAt='2026-09-28T11:00:00+08:00';
 dismantle.history.push({action:'completed',at:dismantle.completedAt});
 const completedSnapshot=structuredClone(dismantle);
 await service.cancel(reinstall.id,{reason:'home-not-ready'});
 assert.equal(reinstall.status,'cancelled');
 assert.deepEqual(dismantle,completedSnapshot);
 assert.ok(service.getOrder().appointments.includes(dismantle));
});
