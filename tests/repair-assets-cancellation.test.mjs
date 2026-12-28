import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';
import {service,config} from '../src/service.js';
import {defaults} from '../src/demoScenarios.js';
import {areSelfChecksComplete,normalizeSelfChecks} from '../src/repairSelfChecks.js';
config.delayMs=0;

test('a missing remote is an explicit reason for no checks, never an empty or unknown choice',async()=>{
 service.scenario('installed');const before=structuredClone(service.getOrder());
 assert.equal(areSelfChecksComplete('missing',{}),true);
 assert.equal(areSelfChecksComplete('',{}),false);assert.equal(areSelfChecksComplete('other',{}),false);
 assert.deepEqual(normalizeSelfChecks('missing',{battery:'lit',restart:'beep',pairing:'paired'}),{});
 const result=await service.submit('repair',{remoteType:'missing',selfChecks:{battery:'lit'},serialNumber:'HG7-204418',remarks:'My remote is lost.',address:{...before.address},date:'2026-09-28',time:'9:00 am – 12:00 pm'},'missing-remote');
 assert.equal(result.appointments[0].remoteType,'missing');assert.deepEqual(result.appointments[0].selfChecks,{});
 assert.equal(service.getOrder().model,before.model);assert.equal(service.getOrder().variant,before.variant);assert.deepEqual(service.getOrder().warranty,before.warranty);
});

test('cancellation requires a valid reason; Other requires detail; no invalid request changes the appointment',async()=>{
 service.scenario('installed');service.loadDemo(defaults('repair','repair-booked'));
 const appointment=service.getOrder().appointments[0],before=structuredClone(appointment);
 for(const input of [undefined,{}, {reason:'unknown'},{reason:'other',details:'   '}]){
  await assert.rejects(service.cancel(appointment.id,input),/reason/);assert.deepEqual(appointment,before);
 }
 await service.cancel(appointment.id,{reason:'other',details:'  I will be overseas.\nPlease cancel this visit.  '});
 assert.equal(appointment.status,'cancelled');assert.equal(appointment.cancellation.reason,'other');assert.equal(appointment.cancellation.details,'I will be overseas.\nPlease cancel this visit.');
 assert.equal(appointment.history.at(-1).reason,'Other');assert.equal(appointment.cancellation.at,config.now);
 await assert.rejects(service.cancel(appointment.id,{reason:'unavailable'}),/pending/);
});

test('cancellation records a reason on linked visits without modifying unrelated appointments',async()=>{
 service.scenario('installed');service.loadDemo(defaults('repair','repair-booked'));const repair=structuredClone(service.getOrder().appointments[0]);
 service.loadDemo(defaults('move','move-booked'));const relocation=service.getOrder().appointments.filter(a=>a.type==='relocation');
 await service.cancel(relocation[0].id,{reason:'home-not-ready',details:'Unneeded detail'});
 assert.ok(relocation.every(a=>a.status==='cancelled'&&a.cancellation.reason==='home-not-ready'&&a.cancellation.details===''));
 assert.deepEqual(service.getOrder().appointments.find(a=>a.id===repair.id),repair);
});

test('repair illustrations show model-specific indicators and explain missing-remote history',async()=>{
 const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true}});
 try{
  const {RemoteSelfChecks}=await server.ssrLoadModule('/src/RemoteSelfChecks.jsx');
  const {RepairSelfCheckSummary}=await server.ssrLoadModule('/src/components.jsx');
  const {RemoteTypePicker}=await server.ssrLoadModule('/src/RemoteTypePicker.jsx');
  const render=(C,props)=>renderToStaticMarkup(React.createElement(C,props));
  for(const [remoteType,colour] of [['halo','green'],['solar','blue'],['exalt','blue']]){
   const html=render(RemoteSelfChecks,{remoteType,answers:{},onChange(){}});assert.match(html,new RegExp('data-colour="'+colour+'"'));if(remoteType==='halo')assert.match(html,/check the screen/);else assert.match(html,/indicator light at the top/);
  }
  const evo=render(RemoteSelfChecks,{remoteType:'evo',answers:{},onChange(){}});assert.match(evo,/beep from the ceiling unit/);assert.doesNotMatch(evo,/repair-indicator-guide/);
  const missing=render(RepairSelfCheckSummary,{remoteType:'missing',selfChecks:{battery:'lit'}});assert.match(missing,/Not performed — remote missing/);assert.doesNotMatch(missing,/It lights up/);
  assert.match(render(RemoteTypePicker,{value:'',onChange(){}}),/My remote is missing/);
  assert.doesNotMatch(render(RemoteTypePicker,{value:'missing',onChange(){}}),/remote-missing\.png/);
 }finally{await server.close()}
});
