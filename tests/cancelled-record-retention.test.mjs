import test from 'node:test';
import assert from 'node:assert/strict';
import {service,config} from '../src/service.js';
import {defaults} from '../src/demoScenarios.js';
config.delayMs=0;

test('paid additional visit remains in history after cancellation and refund and paid rebooking',async()=>{
 service.scenario('new');
 const form={address:{...service.getOrder().address},date:'2026-09-28',time:'9:00 am – 11:00 am',remarks:'Prepare the installation',photos:[]};
 const first=await service.submit('install',form,'history-first');
 service.event('submit',first.appointments[0].id,{installationComplete:false});
 const paid=await service.submit('followup',{...form,date:'2026-09-29',time:'9:00 am – 10:30 am'},'history-paid');
 const original=paid.appointments[0];assert.equal(original.paid,80);
 await service.cancel(original.id,{reason:'unavailable',details:''});
 const cancelled=structuredClone(original);
 const next=await service.submit('followup',{...form,date:'2026-09-30',time:'10:30 am – 12:00 pm'},'history-rebook',original.id);
 assert.equal(original.refund.status,'refunded');assert.equal(original.refund.amount,80);assert.equal(next.total,80);assert.notEqual(next.appointments[0].id,original.id);
 const history=service.getInstallationHistory();
 assert.deepEqual(history.find(a=>a.id===original.id),cancelled);
 assert.equal(history.find(a=>a.id===original.id).status,'cancelled');
 assert.equal(history.find(a=>a.id===original.id).paid,80);
 assert.ok(history.some(a=>a.id===next.appointments[0].id&&a.status==='booked'));
});
test('cancelled repair stays accessible with its reason and original self-check snapshot',async()=>{
 service.scenario('installed');service.loadDemo(defaults('repair','repair-booked'));
 const appointment=service.getOrder().appointments.find(a=>a.type==='repair'),answers=structuredClone(appointment.selfChecks);
 await service.cancel(appointment.id,{reason:'other',details:'Please arrange a later visit.'});
 const retained=service.getRepairHistory().find(a=>a.id===appointment.id);
 assert.equal(retained.status,'cancelled');assert.equal(retained.cancellation.details,'Please arrange a later visit.');
 assert.deepEqual(retained.selfChecks,answers);
});

test('paid appointment cancelled within 72 hours retains 100 percent and never asks for another payment',async()=>{
 service.scenario('new');
 const form={address:{...service.getOrder().address},date:'2026-09-25',time:'10:30 am – 12:00 pm',remarks:'Prepare the installation',photos:[]};
 const first=await service.submit('install',{...form,date:'2026-09-28',time:'9:00 am – 11:00 am'},'late-first');
 service.event('submit',first.appointments[0].id,{installationComplete:false});
 const paid=await service.submit('followup',form,'late-paid'),appointment=paid.appointments[0];
 await service.cancel(appointment.id,{reason:'unavailable',details:''});
 assert.equal(appointment.refund,undefined);assert.deepEqual(appointment.cancellationFee,{amount:80,rate:1,status:'retained'});
});

