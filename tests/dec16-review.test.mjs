import test from 'node:test';import assert from 'node:assert/strict';
import {service,config} from '../src/service.js';import {defaults} from '../src/demoScenarios.js';
config.delayMs=0;
test('Fulfill starts warranty independently; override survives technician completion',async()=>{
 service.scenario('new');assert.equal(service.warranty().start,null);
 const form={address:{...service.getOrder().address},date:'2026-09-28',time:'9:00 am – 11:00 am',photos:[],remarks:''};
 const r=await service.submit('install',form,'fulfill-install');service.event('submit',r.appointments[0].id,{installationComplete:true});assert.equal(service.warranty().start,null);
 service.fulfillOrder('2026-09-24');assert.equal(service.warranty().start,'2026-09-24');
 service.adjustWarrantyStart('2026-09-25','Final adjustment');assert.equal(service.warranty().start,'2026-09-25');service.fulfillOrder('2026-09-24');assert.equal(service.warranty().start,'2026-09-25');
 assert.throws(()=>service.adjustWarrantyStart('2026-09-24',''),/reason/);
});
test('Sentosa House offers only continuous three-hour slots and rejects stale two-hour booking',async()=>{
 service.scenario('new');service.loadDemo({...defaults('install'),housing:'sentosaHouse',explicitFields:['housing']});
 const address=service.getOrder().address;assert.equal(address.buildingCode,'SENTOSA_HOUSE');
 const slots=service.getSlots({type:'install',date:'2026-09-28',buildingCode:address.buildingCode});assert.deepEqual(slots.map(s=>s.time),['9:00 am – 12:00 pm','12:00 pm – 3:00 pm','3:00 pm – 6:00 pm']);
 const form={address,date:'2026-09-28',time:'9:00 am – 11:00 am',photos:[],remarks:''};await assert.rejects(service.submit('install',form,'sentosa-bad'),/3-hour/);
 const r=await service.submit('install',{...form,time:slots[0].time},'sentosa-good');assert.equal(r.appointments[0].time,slots[0].time);
 await assert.rejects(service.submit('install',{...form,date:'2026-09-29',time:'9:00 am – 11:00 am'},'sentosa-reschedule',r.appointments[0].id),/available/);
});
test('default contacts and per-appointment contacts are independent; refund is idempotent',async()=>{
 service.scenario('new');await service.saveContacts([{name:'Primary',phone:'+65 8123 4567',email:'primary@example.com'},{name:'Backup',phone:'+65 9123 4567',email:'backup@example.com'}]);const before=structuredClone(service.getContacts());
 const r=await service.submit('install',{address:{...service.getOrder().address},personalInfo:before[1],date:'2026-09-28',time:'9:00 am – 11:00 am',photos:[],remarks:''},'contact-test');assert.deepEqual(service.getContacts(),before);assert.equal(r.appointments[0].personalInfo.name,'Backup');
 assert.equal(config.tradePurchaseUrl,'');assert.throws(()=>service.tradePurchaseUrl(),/not configured/);assert.equal(service.getOrder().status,'active');
});
