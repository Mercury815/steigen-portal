import test from 'node:test';import assert from 'node:assert/strict';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {createServer} from 'vite';
test('compact appointment form exposes ZIP contacts, optional notes and policy without a stepper',async()=>{
 const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true}});
 try{const {service,config}=await server.ssrLoadModule('/src/service.js');config.delayMs=0;const {Flow}=await server.ssrLoadModule('/src/Flow.jsx');service.scenario('new');
 const html=renderToStaticMarkup(React.createElement(Flow,{type:'followup',onClose(){}}));
 assert.match(html,/Appointment date and time/);assert.match(html,/>Review appointment</);assert.doesNotMatch(html,/class="stepper"|Alternate number|Contact preference|What’s this visit for|Promo code|Visit notes &amp; photos/);
 const personalInfo={name:'Alex',phone:'+65 8123 4567',email:'jamie@example.com',altName:'Sam',alt:'+65 9123 4567',pref:'alt',notes:'Use the side entrance.'};
 const form={date:'2026-09-28',time:'9:00 am – 10:30 am',address:{...service.getOrder().address},personalInfo,remarks:'Check rack height.',photos:[]};
 assert.equal(service.quote('followup',form).total,80);assert.equal(service.quote('install',form).total,0);
 const r=await service.submit('followup',form,'flat-extra');const a=r.appointments[0];assert.equal(r.total,80);assert.equal(a.serviceFeePaid,80);assert.deepEqual(a.personalInfo,personalInfo);assert.equal(service.getOrder().address.contact,'Jamie Tan');

 }finally{await server.close()}
});
