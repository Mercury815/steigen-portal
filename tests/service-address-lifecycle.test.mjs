import test from 'node:test';import assert from 'node:assert/strict';import {service,config} from '../src/service.js';import {canEnterInstallationAddress} from '../src/serviceAddress.js';
config.delayMs=0;
test('first installation sets address, later visits cannot edit it, cancellation reopens first address',async()=>{
 service.scenario('new');const original={...service.getOrder().address},address={...original,...service.getAddressOptions('789012')[0],unit:'#04-05'},form={address,date:'2026-09-28',time:'9:00 am – 11:00 am'};
 const first=await service.submit('install',form,'address-first');assert.deepEqual(service.getInstallationAddress(),address);assert.equal(canEnterInstallationAddress(service.getOrder()),false);
 await assert.rejects(service.submit('followup',{...form,time:'9:00 am – 10:30 am',address:original},'address-forged'),/current service address/);
 await service.cancel(first.appointments[0].id,{reason:'unavailable'});assert.equal(canEnterInstallationAddress(service.getOrder()),true);assert.equal(service.getInstallationAddress(),null);assert.equal(service.getOrder().installationStatus,'unbooked');assert.equal(service.getServiceEligibility('install'),true);
 const rebook=await service.submit('install',{...form,address:original},'address-rebook');assert.deepEqual(service.getInstallationAddress(),original);assert.deepEqual(first.appointments[0].address,address);service.event('submit',rebook.appointments[0].id,{installationComplete:true});
 await assert.rejects(service.submit('repair',{...form,address,remoteType:'missing',remarks:'Fan rattles'},'repair-forged'),/current service address/);
});
test('group first booking edits only unit; relocation establishes a new address without rewriting booked snapshots',async()=>{
 service.scenario('new');const o=service.getOrder();o.groupBuy=true;const origin={...o.address},other={...origin,...service.getAddressOptions('789012')[0],unit:'#02-03'},form={date:'2026-09-28',time:'9:00 am – 11:00 am'};
 await assert.rejects(service.submit('install',{...form,address:other},'group-forged'),/only change the unit/);
 const first=await service.submit('install',{...form,address:{...origin,unit:'#03-04'}},'group-unit');assert.equal(o.address.unit,'#03-04');service.event('submit',first.appointments[0].id,{installationComplete:true});
 const previous={...o.address};const repair=await service.submit('repair',{...form,time:'9:00 am – 12:00 pm',address:previous,remoteType:'missing',remarks:'Fan rattles'},'repair-before-move');
 const move=await service.submit('relocation',{...form,originAddress:previous,address:other,moveDays:'different',date2:'2026-09-29',time2:'9:00 am – 11:00 am'},'address-move');assert.deepEqual(o.address,other);assert.deepEqual(move.appointments[0].address,previous);assert.deepEqual(repair.appointments[0].address,previous);
 const more=await service.submit('followup',{...form,time:'9:00 am – 10:30 am',address:other},'extra-after-move');assert.deepEqual(more.appointments[0].address,other);
 const previousVisits=structuredClone(move.appointments);const second=await service.submit('relocation',{...form,date:'2026-10-01',originAddress:other,address:origin,moveDays:'different',date2:'2026-10-02',time2:'9:00 am – 11:00 am'},'another-move');assert.notEqual(second.appointments[0].group,move.appointments[0].group);assert.deepEqual(move.appointments,previousVisits);assert.deepEqual(o.address,origin);
});
