import test from 'node:test';
import assert from 'node:assert/strict';
import {service,config} from '../src/service.js';
import {defaults,availableBusinesses} from '../src/demoScenarios.js';
import {areSelfChecksComplete,normalizeSelfChecks,initialSelfCheckIndex} from '../src/repairSelfChecks.js';
config.delayMs=0;
test('initially dark remote requires a battery retest and retains that observation',async()=>{
 for(const remote of ['halo','solar','exalt']){
  const answers={battery:'unlit',power:'not_working',restart:'no_beep',...(remote==='solar'?{pairing:'not_paired'}:{})};
  assert.equal(areSelfChecksComplete(remote,answers),false);assert.equal(initialSelfCheckIndex(remote,answers),0);
  for(const result of ['lit','unlit'])assert.equal(areSelfChecksComplete(remote,{...answers,batteryAfterReplacement:result}),true);
  assert.equal(normalizeSelfChecks(remote,{...answers,batteryAfterReplacement:'lit'}).batteryAfterReplacement,'lit');
 }
 assert.equal(normalizeSelfChecks('evo',{battery:'unlit',batteryAfterReplacement:'lit'}).batteryAfterReplacement,undefined);
 service.scenario('installed');const result=await service.submit('repair',{remoteType:'halo',selfChecks:{battery:'unlit',batteryAfterReplacement:'lit',power:'not_working',restart:'no_beep'},serialNumber:'HG7-204418',remarks:'Remote stopped working',address:{...service.getOrder().address},date:'2026-09-28',time:'9:00 am – 12:00 pm'},'retest-save');
 assert.equal(result.appointments[0].selfChecks.batteryAfterReplacement,'lit');
});
test('uninstalled orders allow only installation and reject all other service requests atomically',async()=>{
 for(const seed of ['new']){
  service.scenario(seed);const before=structuredClone(service.getOrder());
  for(const type of ['repair','shifting','relocation','trade','warranty','parts']){
   assert.equal(service.getServiceEligibility(type),false);
   await assert.rejects(service.submit(type,{},seed+type),/Complete installation/);
   assert.deepEqual(service.getOrder(),before);
  }
  assert.equal(service.warranty().eligible,false);
 }
 service.scenario('new');const before=structuredClone(service.getOrder());
 assert.throws(()=>service.loadDemo(defaults('repair')),/Complete installation/);assert.deepEqual(service.getOrder(),before);
 assert.deepEqual(availableBusinesses({orderType:'current',orderStatus:'active',installationStatus:'unbooked'}).map(([id])=>id),['install']);
 service.scenario('installed');assert.equal(service.getServiceEligibility('repair'),true);
});
