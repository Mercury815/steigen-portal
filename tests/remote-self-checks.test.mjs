import test from 'node:test';
import assert from 'node:assert/strict';
import {service,config,validateRepairSelfCheck} from '../src/service.js';
import {applicableSelfChecks,normalizeSelfChecks,initialSelfCheckIndex,areSelfChecksComplete,getSavedRepairRemote} from '../src/repairSelfChecks.js';
config.delayMs=0;

test('each remote retains only the required restart observation, including missing remote',()=>{
 for(const remote of ['halo','evo','solar','exalt','missing']){
  assert.deepEqual(applicableSelfChecks(remote).map(step=>step.id),['restart']);
  assert.equal(areSelfChecksComplete(remote,{}),false);
  for(const restart of ['beep','no_beep']){
   const input={restart,battery:'unlit',batteryAfterReplacement:'lit',power:'working',pairing:'paired'};
   assert.deepEqual(normalizeSelfChecks(remote,input),{restart});
   assert.equal(areSelfChecksComplete(remote,input),true);
   assert.equal(initialSelfCheckIndex(remote,input),1);
  }
  assert.deepEqual(normalizeSelfChecks(remote,{restart:'forged'}),{});
 }
 assert.equal(areSelfChecksComplete('',{restart:'beep'}),false);
 assert.equal(areSelfChecksComplete('forged',{restart:'beep'}),false);
});

test('saved remote lookup is isolated by order and selected device, with latest repair fallback',()=>{
 const order={deviceId:'living',repairRemoteType:'halo',repairRemoteDeviceId:'living',appointments:[],past:[]};
 assert.equal(getSavedRepairRemote(order),'halo');
 assert.equal(getSavedRepairRemote({...order,deviceId:'yard'}),'');
 assert.equal(getSavedRepairRemote({...order,deviceId:'yard',repairRemoteTypes:{yard:'solar'}}),'solar');
 assert.equal(getSavedRepairRemote({}),'');
 assert.equal(getSavedRepairRemote({past:[{type:'repair',remoteType:'halo',createdAt:'2026-09-01'},{type:'repair',remoteType:'exalt',createdAt:'2026-09-02'},{type:'install',remoteType:'evo',createdAt:'2026-09-03'}]}),'exalt');
});

test('first remote choice is remembered immediately and a later repair still requires a fresh restart answer',async()=>{
 service.scenario('installed');
 const o=service.getOrder(),before=structuredClone(o),revision=service.getSnapshot().revision;
 service.saveRepairRemoteType('solar');
 assert.equal(service.getSavedRepairRemote(),'solar');
 assert.equal(o.repairRemoteType,'solar');
 assert.equal(service.getSnapshot().revision,revision+1);
 assert.deepEqual(o.appointments,before.appointments);
 assert.deepEqual(o.past,before.past);
 assert.throws(()=>service.saveRepairRemoteType('forged'),/select your remote/);
 const form={address:{...o.address},date:'2026-09-28',time:'9:00 am – 12:00 pm',remoteType:service.getSavedRepairRemote(),selfChecks:{restart:'no_beep',battery:'lit'},remarks:'Remote does not respond',photos:[]};
 const a=(await service.submit('repair',form,'minimal-repair')).appointments[0];
 assert.deepEqual(a.selfChecks,{restart:'no_beep'});
 assert.equal(a.remoteType,'solar');
 assert.match(validateRepairSelfCheck({remoteType:service.getSavedRepairRemote(),selfChecks:{}}),/answer every/);
 assert.equal(validateRepairSelfCheck({remoteType:'missing',selfChecks:{restart:'beep'}}),'');
 await assert.rejects(service.submit('repair',{...form,selfChecks:{}},'fresh-restart-required'),/answer every/);
 await service.submit('repair',{...form,remoteType:'halo',selfChecks:{restart:'beep'}},'second-minimal-repair');
 assert.equal(service.getSavedRepairRemote(),'halo');
 assert.deepEqual(a.selfChecks,{restart:'no_beep'},'new repair cannot overwrite old answer snapshot');
 assert.equal(a.remoteType,'solar');
});
