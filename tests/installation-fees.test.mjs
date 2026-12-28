import test from 'node:test';import assert from 'node:assert/strict';
import {service,config} from '../src/service.js';import {defaults} from '../src/demoScenarios.js';import {appointmentReceipts} from '../src/serviceReceipts.js';import {buildServiceReceipt} from '../src/orderReceipt.js';
config.delayMs=0;
test('only the first installation is free; additional bookings cannot bypass fees with install type',async()=>{
 service.scenario('new');const address={...service.getOrder().address,buildingCode:'R01'},form={address,date:'2026-09-28',time:'9:00 am – 11:00 am'};
 assert.equal(service.quote('install',form).total,0);assert.equal(service.quote('install',{...form,date:'2026-09-26'}).total,20);
 const first=await service.submit('install',form,'first-free');assert.equal(first.total,0);
 assert.equal(service.quote('install',form).total,80);assert.equal(service.quote('followup',form).total,80);
 assert.equal(service.quote('install',{...form,date:'2026-09-26'}).total,100);assert.equal(service.quote('followup',{...form,date:'2026-09-26'}).total,100);
 const extra=await service.submit('followup',{...form,date:'2026-10-03',time:'9:00 am – 10:30 am'},'saturday-extra');assert.equal(extra.total,100);assert.equal(extra.appointments[0].paid,100);assert.equal(extra.appointments[0].serviceFeePaid,80);assert.equal(extra.appointments[0].saturdayPaid,true);assert.equal(extra.appointments[0].receipts[0].total,100);
 await service.submit('followup',{date:'2026-10-10',time:'10:30 am – 12:00 pm'},'reschedule-paid',extra.appointments[0].id);assert.equal(extra.appointments[0].receipts[0].total,100);assert.equal(extra.appointments[0].receipts[1].total,0);
});
test('demo progress history and generated PDF show the additional installation payment',async()=>{
 service.scenario('installed');service.loadDemo(defaults('install','install-followup'));const order=service.getOrder(),first=order.past.find(a=>a.type==='install'),extra=order.past.find(a=>a.type==='followup');assert.equal(first.paid,0);assert.equal(extra.paid,80);
 const receipt=appointmentReceipts(order,extra)[0];assert.equal(receipt.total,80);assert.match(Buffer.from(await buildServiceReceipt(order,receipt)).toString('latin1'),/SGD 80.00/);
 service.scenario('progress');assert.equal(service.getOrder().past.find(a=>a.id==='P1').paid,80);assert.equal(service.getOrder().past.find(a=>a.id==='P2').paid,0);
});
