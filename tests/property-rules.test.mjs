import test from 'node:test';import assert from 'node:assert/strict';import {service,config} from '../src/service.js';import {defaults} from '../src/demoScenarios.js';import {propertyTypes,housingForTypes,propertySlots} from '../src/propertyRules.js';
config.delayMs=0;
test('independent property choices combine restrictions without changing unrelated state',()=>{
 assert.deepEqual(propertyTypes(housingForTypes(['condos','sentosa'])),['condos','sentosa']);assert.equal(housingForTypes([]),'nonHdb');
 service.scenario('installed');const original=structuredClone(service.getOrder().past);for(const housing of ['condo','sentosaHouse','sentosaCondo','nonHdb']){service.loadDemo({...defaults('repair','repair-new'),housing,explicitFields:['housing']},{incremental:true});assert.deepEqual(service.getOrder().past,original);}
});
test('condos fixed starts and combined Sentosa duration apply across every booking calendar',()=>{
 service.scenario('installed');for(const type of ['install','followup','repair','shifting','relocation'])for(const [code,times] of [['CONDO',['11:00 am – 12:30 pm','3:00 pm – 4:30 pm']],['SENTOSA_CONDO',['11:00 am – 2:00 pm','3:00 pm – 6:00 pm']]]){assert.deepEqual(service.getSlots({type,date:'2026-09-28',buildingCode:code}).map(s=>s.time),times);assert.equal(service.getSlots({type,date:'2026-09-26',buildingCode:code}).length,0);}
 const partial=propertySlots('SENTOSA_CONDO',[{technicianId:'demo-technician-1',start:750,end:840}]);assert.equal(partial[0].available,false);assert.equal(partial[1].available,true);
});
test('Sentosa atomically reserves both 90-minute segments with one technician and releases them on cancellation',async()=>{
 service.scenario('installed');const o=service.getOrder();Object.assign(o.address,{postcode:'098001',street:'SENTOSA CONDO · DEMO ADDRESS',buildingCode:'SENTOSA_CONDO'});const form={address:{...o.address},date:'2026-09-28',time:'11:00 am – 2:00 pm',remoteType:'missing',remarks:'Check noise'};
 const r=await service.submit('repair',form,'sentosa-reserve'),a=r.appointments[0];assert.equal(a.reservedSegments.length,2);assert.equal(a.reservedSegments[0].end,a.reservedSegments[1].start);assert.equal(a.reservedSegments[0].end-a.reservedSegments[0].start,90);assert.equal(a.reservedSegments[0].technicianId,a.reservedSegments[1].technicianId);
 await assert.rejects(service.submit('repair',form,'sentosa-overlap'),/3-hour/);assert.equal(o.appointments.length,1);
 const moved=await service.submit('repair',{date:'2026-09-29',time:form.time},'sentosa-reschedule',a.id);assert.equal(moved.appointments[0].reservedSegments.length,2);assert.equal(service.getSlots({date:form.date,type:'repair',buildingCode:'SENTOSA_CONDO'})[0].available,true);assert.equal(service.getSlots({date:'2026-09-29',type:'repair',buildingCode:'SENTOSA_CONDO'})[0].available,false);
 await service.cancel(a.id,{reason:'unavailable'});assert.equal(service.getSlots({date:'2026-09-29',type:'repair',buildingCode:'SENTOSA_CONDO'})[0].available,true);
});
