import test from 'node:test';
import assert from 'node:assert/strict';
import {service,config} from '../src/service.js';
import {defaults,availableBusinesses} from '../src/demoScenarios.js';
import {areSelfChecksComplete,normalizeSelfChecks,initialSelfCheckIndex} from '../src/repairSelfChecks.js';
config.delayMs=0;
test('removed battery and pairing answers are not required or submitted',async()=>{
 for(const remote of ['halo','solar','exalt','evo','missing']){
  const answers={restart:'no_beep',battery:'unlit',power:'not_working',pairing:'not_paired',batteryAfterReplacement:'lit'};
  assert.equal(areSelfChecksComplete(remote,answers),true);
  assert.equal(initialSelfCheckIndex(remote,{}),0);
  assert.deepEqual(normalizeSelfChecks(remote,answers),{restart:'no_beep'});
 }
 service.scenario('installed');const result=await service.submit('repair',{remoteType:'halo',selfChecks:{restart:'no_beep',batteryAfterReplacement:'lit'},remarks:'Remote stopped working',address:{...service.getOrder().address},date:'2026-09-28',time:'9:00 am – 12:00 pm'},'restart-save');
 assert.deepEqual(result.appointments[0].selfChecks,{restart:'no_beep'});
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
