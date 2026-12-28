import test from 'node:test';
import assert from 'node:assert/strict';
import {service,config} from '../src/service.js';
import {contactProblem,scheduleProblem,followingSlot,validDate} from '../src/bookingValidation.js';
config.delayMs=0;
function move(overrides={}){service.scenario('installed');const origin={...service.getOrder().address};return {originAddress:origin,address:{...origin,street:'123 ANG MO KIO AVENUE 6',postcode:'560123'},date:'2026-09-28',time:'9:00 am – 11:00 am',date2:'2026-09-29',time2:'11:00 am – 1:00 pm',moveDays:'same',...overrides}}
test('same-day relocation rejects nonconsecutive or unavailable second visits without creating bookings or charges',async()=>{
 let form=move({time2:'1:30 pm – 3:30 pm'});await assert.rejects(service.submit('relocation',form,'nonconsecutive'),/consecutive/);assert.equal(service.getOrder().appointments.length,0);assert.equal(service.getSnapshot().transactions.length,0);
 form=move({date:'2026-09-26',originAddress:{...service.getOrder().address,buildingCode:'R01'}});assert.match(scheduleProblem('relocation',form,service.getSlots,'2026-09-25'),/no longer available/);
 form=move();const r=await service.submit('relocation',form,'pair-valid');assert.equal(r.appointments.length,2);assert.equal(r.appointments[1].time,'11:00 am – 1:00 pm');
});
test('Sentosa House same-day relocation uses two genuinely consecutive three-hour visits',async()=>{
 const form=move({time:'9:00 am – 12:00 pm',time2:'12:00 pm – 3:00 pm'});form.originAddress.buildingCode='SENTOSA_HOUSE';form.address.buildingCode='SENTOSA_HOUSE';
 const pair=service.getSlots({type:'relocation',date:form.date,buildingCode:'SENTOSA_HOUSE',duration:4});assert.equal(pair[0].end,'9:00 am – 3:00 pm');assert.equal(followingSlot(pair[0],service.getSlots({type:'relocation',date:form.date,buildingCode:'SENTOSA_HOUSE'})).time,form.time2);
 Object.assign(service.getOrder().address,form.originAddress);const r=await service.submit('relocation',form,'sentosa-pair');assert.deepEqual(r.appointments.map(a=>a.time),[form.time,form.time2]);
});
test('same-address moves and reversed dates are rejected before payment',async()=>{
 let form=move();form.address={...form.originAddress};await assert.rejects(service.submit('relocation',form,'same-address'),/different address/);
 form=move({moveDays:'different',date2:'2026-09-27'});await assert.rejects(service.submit('relocation',form,'reverse'),/later day/);assert.equal(service.getSnapshot().transactions.length,0);
 assert.equal(validDate('2026-02-30'),false);
});
test('contact validation handles Singapore prefixes, complete alternates and conditional relationship details',()=>{
 const c={name:'Jamie',phone:'+65 8123 4567',altName:'Alex',alt:'91234567',pref:'alt'};assert.equal(contactProblem(c),'');assert.match(contactProblem({...c,alt:'+65 8123 4567'}),/different number/);assert.match(contactProblem({...c,altName:''}),/name/);assert.match(contactProblem({...c,altRole:'Other',altOther:' '}),/relationship/);
});
test('each relocation leg keeps its own call-first choice while default contacts remain unchanged',async()=>{
 const form=move(),defaults=structuredClone(service.getContacts());form.originContact={name:'Owner',phone:'81234567',altName:'Contractor',alt:'91234567',pref:'alt'};form.destinationContact={name:'New site',phone:'87654321',pref:'primary'};form.originAddress.contact='Contractor';form.originAddress.phone='91234567';form.address.contact='New site';form.address.phone='87654321';
 const r=await service.submit('relocation',form,'independent-legs');assert.equal(r.appointments[0].personalInfo.pref,'alt');assert.equal(r.appointments[1].personalInfo.name,'New site');assert.deepEqual(service.getContacts(),defaults);
});
test('changing defaults leaves existing appointment snapshots untouched and later drafts inherit call-first',async()=>{
 service.scenario('new');const r=await service.submit('install',{address:{...service.getOrder().address},date:'2026-09-28',time:'9:00 am – 11:00 am'},'before-contact-edit');const before=structuredClone(r.appointments[0]);await service.saveContacts([{name:'Jamie',phone:'81234567',pref:'alt'},{name:'Alex',phone:'91234567',role:'Contractor'}],{notes:'Call 15 minutes ahead.'});assert.deepEqual(r.appointments[0],before);assert.equal(service.getContacts()[0].pref,'alt');assert.equal(service.getOrder().notes,'Call 15 minutes ahead.');
});
test('changing the scenario while confirmation is pending cannot charge or book against the new data',async()=>{
 service.scenario('new');config.delayMs=30;const form={address:{...service.getOrder().address},date:'2026-09-28',time:'9:00 am – 11:00 am'};const pending=service.submit('install',form,'pending-order-switch');service.scenario('installed');await assert.rejects(pending,/selected order changed/);assert.equal(service.getOrder().appointments.length,0);assert.equal(service.getSnapshot().transactions.length,0);config.delayMs=0;
});
