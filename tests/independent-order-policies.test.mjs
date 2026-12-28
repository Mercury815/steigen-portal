import test from 'node:test';import assert from 'node:assert/strict';
import {service,config} from '../src/service.js';
import {defaults,availableBusinesses} from '../src/demoScenarios.js';
import {repairPolicy,repairTripFree,SERVICE_START,REPAIR_START} from '../src/repairPolicy.js';
config.delayMs=0;
test('service availability and repair charging use separate cutoffs',()=>{
 assert.equal(SERVICE_START,'2026-06-01');assert.equal(REPAIR_START,'2025-12-12');
 assert.equal(repairPolicy({created:'2025-12-11'}),'old');assert.equal(repairPolicy({created:'2025-12-12'}),'new');
 assert.equal(repairPolicy({created:'2025-12-19'}),'new');
 assert.equal(repairTripFree({created:'2025-12-11'},false),true);
 assert.equal(repairTripFree({created:'2025-12-19'},false),false);
 assert.ok(availableBusinesses({orderType:'legacy',orderStatus:'active'}).some(([id])=>id==='warranty'));
});
test('repair stages drive trip fees, parts fees and entitlement years independently of source',()=>{
 for(const policy of ['old','new'])for(const period of ['under2','twoToFive','over5']){
  service.scenario('installed');service.loadDemo({...defaults('repair','repair-parts'),repairPolicy:policy,repairPeriod:period,explicitFields:['repairPolicy','repairPeriod']});
  const order=service.getOrder(),covered=period==='under2'||policy==='new'&&period==='twoToFive';
  assert.equal(service.quote('repair').total,policy==='old'||period==='under2'?0:80);
  assert.equal(order.parts.total,covered?0:120);assert.equal(order.warranty.partsYears,5);if(policy==='old')assert.equal(order.warranty.nonMotorYears,2);
 }
});
test('special SKU imports are zero value, permit only the three services and honor operator coverage dates',async()=>{
 service.scenario('special');assert.equal(service.getOrder().price,0);
 assert.equal(service.getServiceEligibility('repair'),true);assert.equal(service.getServiceEligibility('relocation'),true);
 assert.equal(service.getServiceEligibility('install'),false);assert.equal(service.getServiceEligibility('trade'),false);
 assert.equal(service.quote('repair').total,0);assert.equal(service.quote('shifting').total,100);assert.equal(service.quote('relocation').total,300);
 await assert.rejects(service.submit('install',{},'special-install'),/Special SKU/);
 for(const [end,total]of [['2026-09-24',120],['2026-09-26',0]]){
  service.loadDemo({...defaults('repair','repair-parts'),orderType:'special',specialWarrantyEnd:end,coverage:total?'neither':'both',explicitFields:['orderType','specialWarrantyEnd','coverage']});
  assert.equal(service.getOrder().parts.total,total);assert.equal(service.getOrder().warranty.partsEnd,end);assert.equal(service.quote('repair').total,0);
 }
});
