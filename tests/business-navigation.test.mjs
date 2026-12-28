import test from 'node:test';import assert from 'node:assert/strict';import {service,config} from '../src/service.js';import {defaults,availableBusinesses} from '../src/demoScenarios.js';
config.delayMs=0;
test('all eligible business pairs preserve orders, progress, receipts and available businesses',()=>{
 for(const orderType of ['current','legacy','special']){
  service.scenario('installed');service.loadDemo({...defaults('repair','repair-booked'),orderType,explicitFields:['orderType']});
  const choices=availableBusinesses({...service.getSnapshot().demo,installationStatus:service.getOrder().installationStatus}).map(([id])=>id),before=structuredClone(service.getSnapshot()),orders=service.getSnapshot().orders;
  for(const from of choices)for(const to of choices){service.selectDemoBusiness(from);service.selectDemoBusiness(to);assert.equal(service.getSnapshot().orders,orders);assert.deepEqual(service.getSnapshot().orders,before.orders);assert.deepEqual(service.getSnapshot().transactions,before.transactions);assert.deepEqual(availableBusinesses({...service.getSnapshot().demo,installationStatus:service.getOrder().installationStatus}).map(([id])=>id),choices);}
 }
});
test('repair to installation reflects actual installation and only explicit preset changes reset it',()=>{
 service.scenario('installed');service.loadDemo(defaults('repair','repair-booked'));const before=structuredClone(service.getOrder());
 service.selectDemoBusiness('install');assert.equal(service.getOrder().installationStatus,'complete');assert.deepEqual(service.getOrder(),before);assert.match(service.getSnapshot().demo.preset,/install-(window|lastday|closed)/);
 service.loadDemo(defaults('install','install-new'));assert.equal(service.getOrder().installationStatus,'unbooked');assert.throws(()=>service.selectDemoBusiness('repair'),/Complete installation/);
});
