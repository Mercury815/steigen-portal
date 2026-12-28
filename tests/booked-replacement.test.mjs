import test from 'node:test';import assert from 'node:assert/strict';
import {service,config} from '../src/service.js';
import {defaults,availableScenarios,scenarioTitle,expectedDemo} from '../src/demoScenarios.js';
config.delayMs=0;
test('replacement scenario archives original and directs customer to an unbooked new order',()=>{
 service.scenario('installed');const original=structuredClone(service.getOrder()),d=defaults('trade','trade-booked');
 assert.ok(availableScenarios(defaults('trade')).some(([id])=>id==='trade-booked'));assert.equal(scenarioTitle(d),'已预约换新');assert.ok(expectedDemo(d).show.some(s=>s.includes('请到新订单')));
 service.loadDemo(d);assert.equal(service.getOrder().id,original.id);assert.equal(service.getOrder().tradeAwaitingInstallation,true);const next=service.getLinkedTradeOrders()[1];assert.equal(next.convertedFrom,original.id);assert.equal(next.status,'active');assert.equal(next.installationStatus,'unbooked');assert.equal(next.installed,null);assert.equal(service.warranty(next).start,null);assert.equal(next.appointments.length,0);
 const old=service.getSnapshot().orders.find(o=>o.id===original.id);assert.equal(old.status,'converted');assert.equal(old.price,original.price);assert.deepEqual(old.past,original.past);
 service.resetDemo();assert.equal(service.getOrder().id,original.id);assert.equal(service.getSnapshot().orders.length,2);assert.equal(next.appointments.length,0);service.selectOrder(next.id);service.selectDemoBusiness('install');assert.equal(service.getServiceEligibility('install'),true);
});
