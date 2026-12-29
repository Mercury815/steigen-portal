import test from 'node:test';import assert from 'node:assert/strict';
import {service,config} from '../src/service.js';import {defaults,normalizeDemo} from '../src/demoScenarios.js';
import {orderSource} from '../src/repairPolicy.js';
config.delayMs=0;
test('original system launched June 1: inclusive new-order boundary and synchronized demo dates',()=>{
 assert.equal(orderSource('2026-05-31'),'legacy');assert.equal(orderSource('2026-06-01'),'current');assert.equal(orderSource('2026-06-02'),'current');assert.equal(orderSource('2016-01-01',true),'special');assert.equal(config.launchDate,'2026-06-01');
 for(const orderType of ['legacy','current']){service.scenario('installed');service.loadDemo({...defaults('repair'),orderType,explicitFields:['orderType']});assert.equal(orderSource(service.getOrder().created),orderType);}
});
test('first installation booking establishes the current address and leaves appointment snapshots untouched',async()=>{
 service.scenario('new');const original={...service.getOrder().address},actual={...original,...service.getAddressOptions('789012')[0],unit:'#05-06'};
 assert.equal(service.getInstallationAddress(),null);
 const first=await service.submit('install',{date:'2026-09-28',time:'9:00 am – 11:00 am',address:actual},'actual-installation');
 assert.deepEqual(service.getInstallationAddress(),actual);
 const later=await service.submit('followup',{date:'2026-09-29',time:'9:00 am – 10:30 am',address:actual},'another-installation');
 service.event('submit',first.appointments[0].id,{installationComplete:true});assert.equal(service.getInstallationAddress().street,actual.street);assert.equal(service.getInstallationAddress().unit,actual.unit);assert.equal(later.appointments[0].address.street,actual.street);assert.equal(service.warranty().start,null);
});
test('multiple repair requests create independent bookings and receipts',async()=>{
 service.scenario('installed');const form={address:{...service.getOrder().address},date:'2026-09-28',time:'9:00 am – 12:00 pm',remoteType:'missing',selfChecks:{restart:'no_beep'},remarks:'Check the fan'};
 const a=await service.submit('repair',form,'repair-one'),b=await service.submit('repair',{...form,date:'2026-09-29'},'repair-two');
 assert.notEqual(a.appointments[0].id,b.appointments[0].id);assert.equal(service.getOrder().appointments.filter(v=>v.type==='repair').length,2);assert.notEqual(a.id,b.id);
});
test('old order classification removes Group Buy and its fixed-building restriction',()=>{
 for(const orderType of ['legacy','special']){const d=normalizeDemo({...defaults('repair'),orderType,groupBuy:true,explicitFields:['orderType','groupBuy']});assert.equal(d.groupBuy,false);service.scenario('installed');service.loadDemo(d);assert.equal(service.getOrder().groupBuy,false);}
 service.scenario('installed');assert.ok(service.getSlots({date:'2026-09-26',type:'install',buildingCode:'R01'}).length);for(const buildingCode of ['R02','SENTOSA_HOUSE'])assert.equal(service.getSlots({date:'2026-09-26',type:'install',buildingCode}).length,0);
});
