import test from 'node:test';
import assert from 'node:assert/strict';
import {service,config,addDays,today} from '../src/service.js';
import {defaults} from '../src/demoScenarios.js';
config.delayMs=0;
const apply=(business,preset,patch={})=>service.loadDemo({...defaults(business,preset),...patch,explicitFields:Object.keys(patch)});
const reset=()=>service.scenario('installed');
test('business loads preserve unrelated appointments, history, plan and original purchase identity',async()=>{
 reset();apply('warranty','warranty-owned');apply('move','move-booked');
 const before=structuredClone(service.getOrder());
 apply('repair','repair-booked');let o=service.getOrder();
 assert.equal(o.warranty.extended,true);assert.equal(o.warranty.serviceYears,5);assert.equal(o.installed,before.installed);
 assert.deepEqual(o.appointments.filter(a=>a.type==='relocation'),before.appointments.filter(a=>a.type==='relocation'));
 assert.deepEqual(o.past.filter(a=>a.type!=='repair'),before.past);
 const repairs=structuredClone(o.appointments.filter(a=>a.type==='repair'));
 apply('trade','trade40');o=service.getOrder();
 assert.equal(service.tradeDiscount(),.4);assert.equal(o.created,before.created);assert.equal(o.price,before.price);
 assert.deepEqual(o.appointments.filter(a=>a.type==='repair'),repairs);assert.equal(o.warranty.extended,true);
 const allBefore=structuredClone(o);service.resetDemo();
 assert.deepEqual(service.getOrder().appointments,allBefore.appointments);
 assert.deepEqual(service.getOrder().past,allBefore.past);
});
test('warranty toggles never discard repair or relocation progress',()=>{
 reset();apply('repair','repair-parts');service.event('demo-pay-parts');apply('move','move-booked',{moveStage:'dismantled'});
 const before=structuredClone(service.getOrder());apply('warranty','warranty-owned');const o=service.getOrder();
 assert.deepEqual(o.parts,before.parts);assert.deepEqual(o.appointments,before.appointments);assert.deepEqual(o.past,before.past);
 assert.equal(o.warranty.serviceYears,5);
});
test('repair defaults to booked, keeps current coverage, and its appointment is genuinely unfinished',()=>{
 reset();assert.equal(defaults('repair').preset,'repair-booked');const w=structuredClone(service.warranty());
 service.loadDemo(defaults('repair'));const o=service.getOrder();assert.equal(o.appointments.find(a=>a.type==='repair').status,'booked');assert.deepEqual(service.warranty(),w);
});
test('date-only repair changes preserve every service snapshot and do not recharge the trip',async()=>{
 reset();apply('repair','repair-booked',{coverage:'parts'});const o=service.getOrder(),a=o.appointments.find(a=>a.type==='repair');
 const before=structuredClone(a),next=addDays(a.date,1),time=service.getSlots({date:next,type:'repair',buildingCode:a.address.buildingCode})[0].time;
 const result=await service.submit('repair',{date:next,time,address:{street:'forged'},remoteType:'halo',selfChecks:{},remarks:'changed',serialNumber:'changed',personalInfo:{name:'changed'}},'date-only',a.id);
 assert.equal(result.total,0);assert.equal(a.date,next);assert.equal(a.time,time);assert.equal(a.status,'booked');
 for(const key of ['address','remoteType','selfChecks','serialNumber','remarks','personalInfo','purpose','type','photos'])assert.deepEqual(a[key],before[key]);
});
test('different-day relocation changes only the selected visit, never addresses or service type',async()=>{
 reset();apply('move','move-booked');const o=service.getOrder(),a=o.appointments.find(a=>a.purpose==='Dismantling'),sibling=o.appointments.find(a=>a.purpose==='Reinstallation');
 const siblingBefore=structuredClone(sibling),before=structuredClone(a),date=addDays(a.date,1),time=service.getSlots({date,type:'relocation',buildingCode:a.address.buildingCode})[0].time;
 await service.submit('relocation',{date,time,moveDays:'same',address:{street:'forged'},originAddress:{}},'one-stage',a.id);
 assert.deepEqual(sibling,siblingBefore);assert.deepEqual(a.address,before.address);assert.equal(a.moveDays,'different');
 await assert.rejects(service.submit('relocation',{date:sibling.date,time},'invalid-order',a.id),/later day/);
});
test('same-day relocation changes only linked dates and consecutive times',async()=>{
 reset();apply('move','move-booked',{moveDays:'same'});const o=service.getOrder(),a=o.appointments.find(a=>a.purpose==='Dismantling'),b=o.appointments.find(a=>a.purpose==='Reinstallation'),date=addDays(a.date,1);
 const before=structuredClone(o.appointments),time=service.getSlots({date,type:'relocation',buildingCode:a.address.buildingCode,duration:4}).find(s=>s.available).time;
 await service.submit('relocation',{date,time,moveDays:'different'},'pair-date-only',b.id);
 assert.equal(a.date,date);assert.equal(b.date,date);assert.equal(a.time.split(' – ')[1],b.time.split(' – ')[0]);
 for(const old of before){const now=o.appointments.find(a=>a.id===old.id);assert.deepEqual(now.address,old.address);assert.equal(now.moveDays,'same');}
});
test('group-buy fixed building metadata cannot be changed, but unit changes remain usable',async()=>{
 reset();apply('install','install-new',{groupBuy:true});const o=service.getOrder(),a=structuredClone(o.address);
 for(const key of ['postcode','street','building','buildingCode'])await assert.rejects(service.saveAddress({...a,[key]:'changed'}),/only change the unit/);
 await service.saveAddress({...a,unit:'#08-06',contact:'forged'});assert.equal(o.address.unit,'#08-06');assert.equal(o.address.contact,a.contact);
 const installation=await service.submit('install',{date:'2026-09-28',time:'9:00 am – 11:00 am',address:{...o.address}},'group-install');service.event('submit',installation.appointments[0].id,{installationComplete:true});
 apply('trade','trade20');const result=await service.submit('trade',{model:'halo-grey',address:{...a,street:'NEW DESTINATION'}},'new-group-order');
 assert.equal(service.getSnapshot().orders.find(o=>o.id===result.newOrder).groupBuy,false);
});

test('replacement order links exist only for a currently traded-in original order',()=>{
 reset();apply('trade','trade20');assert.equal(service.getLinkedTradeOrders().length,1);assert.equal(service.getSnapshot().orders.length,1);
 apply('trade','trade-booked');assert.equal(service.getLinkedTradeOrders().length,2);assert.equal(service.getOrder().status,'converted');assert.equal(service.getLinkedTradeOrders()[1].installationStatus,'unbooked');
 apply('trade','trade40',{orderStatus:'active'});assert.equal(service.getOrder().status,'active');assert.equal(service.getLinkedTradeOrders().length,1);assert.equal(service.getSnapshot().orders.length,1);assert.equal(service.getOrder().convertedTo,undefined);
});
