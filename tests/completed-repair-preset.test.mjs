import test from 'node:test';import assert from 'node:assert/strict';import {service} from '../src/service.js';import {defaults,availableScenarios} from '../src/demoScenarios.js';import {appointmentReceipts} from '../src/serviceReceipts.js';
test('completed repair starting point archives the paid record and stays completed across business navigation',()=>{
 service.scenario('installed');assert.ok(availableScenarios(defaults('repair')).some(([id])=>id==='repair-completed'));
 service.loadDemo({...defaults('repair','repair-completed'),coverage:'neither',explicitFields:['coverage']});const o=service.getOrder(),record=o.past.find(a=>a.id==='demo-repair');
 assert.equal(record.status,'completed');assert.ok(record.completedAt);assert.equal(o.appointments.filter(a=>a.type==='repair').length,0);assert.equal(record.paid,80);assert.equal(appointmentReceipts(o,record)[0].total,80);
 service.selectDemoBusiness('install');service.selectDemoBusiness('repair');assert.equal(service.getSnapshot().demo.preset,'repair-completed');assert.equal(service.getOrder().past.find(a=>a.id===record.id),record);
});
