import test from 'node:test';import assert from 'node:assert/strict';import {service,config} from '../src/service.js';import {defaults} from '../src/demoScenarios.js';
config.delayMs=0;
test('explicit converted status stays on closed original even when a linked replacement was selected',async()=>{
 service.scenario('installed');const original=service.getOrder().id;service.loadDemo(defaults('trade','trade-booked'));service.selectOrder(service.getOrder().convertedTo);assert.notEqual(service.getOrder().id,original);
 service.loadDemo({...defaults('trade','trade20'),orderStatus:'converted',explicitFields:['orderStatus']},{incremental:true});assert.equal(service.getOrder().id,original);assert.equal(service.getOrder().status,'converted');assert.equal(service.warranty().eligible,false);
 for(const type of ['install','followup','repair','relocation','shifting','warranty','trade'])assert.equal(service.getServiceEligibility(type),false);
 await assert.rejects(service.submit('followup',{date:'2026-09-28',time:'9:00 am – 10:30 am',address:{...service.getOrder().address}},'closed-booking'),/no longer available/);
});
test('special SKU has only Steigen identity and switching back restores real product metadata',()=>{
 service.scenario('installed');const {model,variant,price}=service.getOrder();service.loadDemo({...defaults('repair','repair-new'),orderType:'special',explicitFields:['orderType']});assert.equal(service.getOrder().model,'Steigen');assert.equal(service.getOrder().variant,'');assert.equal(service.getOrder().price,0);
 service.loadDemo({...defaults('repair','repair-new'),orderType:'current',explicitFields:['orderType']});assert.equal(service.getOrder().model,model);assert.equal(service.getOrder().variant,variant);assert.equal(service.getOrder().price,price);
});
