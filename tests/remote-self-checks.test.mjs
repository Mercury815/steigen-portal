import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';
import {normalizeSelfChecks,initialSelfCheckIndex,areSelfChecksComplete} from '../src/repairSelfChecks.js';

test('self-checks do not retain invalid answers or Solar pairing for other remotes',()=>{
 const answers={battery:'lit',power:'not_working',restart:'no_beep',pairing:'not_paired',extra:'bad'};
 assert.deepEqual(normalizeSelfChecks('solar',answers),{battery:'lit',power:'not_working',restart:'no_beep',pairing:'not_paired'});
 for(const remote of ['halo','evo','exalt'])assert.deepEqual(normalizeSelfChecks(remote,answers),{battery:'lit',power:'not_working',restart:'no_beep'});
 assert.deepEqual(normalizeSelfChecks('solar',{battery:'unknown',restart:'',pairing:undefined}),{});
 assert.equal(initialSelfCheckIndex('solar',{battery:''}),0,'a skipped or blank result must be answered');
 assert.equal(areSelfChecksComplete('solar',{...answers,pairing:''}),false);
 assert.equal(areSelfChecksComplete('halo',{battery:'lit',power:'working',restart:'beep'}),true);
 assert.equal(initialSelfCheckIndex('solar',answers),4);
 assert.equal(areSelfChecksComplete('',answers),false);
 assert.equal(areSelfChecksComplete('unknown',answers),false);
});

test('source-based guide scope, booking, rescheduling and completed repair history preserve self-check evidence',async()=>{
 const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true}});
 try{
  const {RemoteSelfChecks}=await server.ssrLoadModule('/src/RemoteSelfChecks.jsx');
  const {service,config,validateRepairSelfCheck,validateRepairRequest}=await server.ssrLoadModule('/src/service.js');config.delayMs=0;
  const {Flow}=await server.ssrLoadModule('/src/Flow.jsx');
  const {Utility}=await server.ssrLoadModule('/src/Utility.jsx');
  const render=(Component,props)=>renderToStaticMarkup(React.createElement(Component,props));
  const guide=(remoteType,answers={},extra={})=>render(RemoteSelfChecks,{remoteType,answers,onChange(){},...extra});
  for(const type of ['halo','evo','exalt']){
   assert.equal((guide(type).match(/<fieldset/g)||[]).length,1);
   assert.match(guide(type),/Question 1 of 3/);
   assert.doesNotMatch(guide(type),/Within 10 seconds/);
   assert.match(guide(type,{battery:'lit',power:'not_working',restart:'beep'}),/Self-check complete/);
  }
  assert.match(guide('solar'),/Question 1 of 4/);
  assert.doesNotMatch(guide('solar'),/Not sure \/ skip/);
  assert.doesNotMatch(guide('solar'),/Make sure the power switch is on/);
  const power=guide('solar',{battery:'lit'});
  assert.match(power,/Question 2 of 4/);assert.match(power,/Make sure the power switch is on/);
  assert.doesNotMatch(power,/Pair the remote again/);
  const solar=guide('solar',{battery:'lit',power:'not_working',restart:'beep'});
  assert.equal((solar.match(/<fieldset/g)||[]).length,1);
  assert.match(solar,/Question 4 of 4/);
  assert.match(solar,/5 seconds/);assert.match(solar,/Within 10 seconds/);
  assert.match(solar,/Light<\/strong>, then <strong>Up/);assert.match(solar,/double beep/);
  assert.match(guide('solar',{battery:'lit',power:'not_working',restart:'beep'},{activeIndex:2}),/Go to step 4 to pair the remote again/);
  assert.match(guide('halo',{battery:'lit',power:'not_working',restart:'beep'},{activeIndex:2}),/WhatsApp Steigen at 8833 0005/);
  assert.match(guide('halo',{battery:'lit',power:'not_working',restart:'no_beep'},{activeIndex:2}),/system may need a repair/);
  assert.match(power,/Keep ON/);
  service.scenario('installed');
  const initialRepair=render(Flow,{type:'repair',onClose(){},notify(){}});
  assert.doesNotMatch(initialRepair,/class="stepper"|Appointment date and time|Which remote do you have/);assert.match(initialRepair,/What did you notice/);assert.doesNotMatch(initialRepair,/serial number|Serial number/);
  const checksOnly={remoteType:'halo',selfChecks:{battery:'lit',power:'not_working',restart:'no_beep'}};
  assert.equal(validateRepairSelfCheck(checksOnly),'','the self-check step does not require later repair detail fields');
  assert.match(validateRepairRequest(checksOnly),/describe/);
  assert.match(validateRepairSelfCheck({...checksOnly,selfChecks:{battery:'lit'}}),/answer every/);
  for(const remoteType of ['',null,'unknown'])assert.match(validateRepairSelfCheck({...checksOnly,remoteType}),/select your remote type/);
  const selfChecks={battery:'lit',power:'not_working',restart:'beep',pairing:'not_paired'};
  const form={address:{...service.getOrder().address},date:'2026-09-28',time:'9:00 am – 12:00 pm',remoteType:'solar',selfChecks,serialNumber:'SELF-CHECK-001',remarks:'Remote not responding',photos:[]};
  for(const remoteType of ['', 'unknown'])await assert.rejects(service.submit('repair',{...form,remoteType},`missing-remote-${remoteType}`),/select your remote type/);
  const result=await service.submit('repair',form,'self-check-booking');
  const a=result.appointments[0];
  selfChecks.battery='unlit';
  assert.equal(a.selfChecks.battery,'lit','appointment has its own answer snapshot');
  const reschedule=render(Flow,{type:'repair',existing:a,onClose(){},notify(){}});assert.match(reschedule,/Currently booked/);assert.doesNotMatch(reschedule,/Which remote|Describe the problem|Self-check complete/);
  await service.submit('repair',{...form,selfChecks:{...a.selfChecks},date:'2026-09-29'},'self-check-reschedule',a.id);
  assert.equal(a.selfChecks.pairing,'not_paired');
  service.event('submit',a.id);
  const record=service.getRepairHistory().find(record=>record.id===a.id);
  assert.ok(record);assert.equal(record.selfChecks.restart,'beep');
  const history=render(Utility,{modal:{type:'appointment',appointment:record},open(){},close(){},notify(){}});
  assert.match(history,/Repair Completed/);assert.match(history,/Self-check results/);
  assert.match(history,/Solar series/);assert.match(history,/No double beep/);
  assert.doesNotMatch(history,/SELF-CHECK-001/);
  // Neither blank nor forged answers may bypass the booking adapter.
  for(const selfChecks of [{},{battery:''},{battery:'lit',power:'not_working',restart:'beep'},{battery:'lit',power:'not_working',restart:'beep',pairing:'invalid'}]){
   await assert.rejects(service.submit('repair',{...form,selfChecks},`incomplete-${JSON.stringify(selfChecks)}`),/answer every self-check question/);
  }
  await service.submit('repair',{...form,remoteType:'halo',selfChecks:{battery:'unlit',batteryAfterReplacement:'unlit',power:'not_working',restart:'no_beep'}},'required-three-checks');
 }finally{await server.close();}
});
