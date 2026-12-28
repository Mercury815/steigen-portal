import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';

test('editable installation contacts, required repair evidence and trade-in order isolation',async()=>{
 const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true}});
 try{
  const {service,config}=await server.ssrLoadModule('/src/service.js');config.delayMs=0;
  const {Flow}=await server.ssrLoadModule('/src/Flow.jsx');
  const {ArchivedOrder}=await server.ssrLoadModule('/src/Utility.jsx');
  const {DemoPanel}=await server.ssrLoadModule('/src/DemoPanel.jsx');
  service.scenario('new');
  const form={remoteType:'solar',selfChecks:{battery:'lit',power:'not_working',restart:'beep',pairing:'not_paired'},serialNumber:'SN-TEST-001',address:{...service.getOrder().address},date:'2026-09-28',time:'9:00 am – 11:00 am',photos:[],remarks:'Ready'};
  const render=type=>renderToStaticMarkup(React.createElement(Flow,{type,onClose(){},notify(){}}));
  const details=render('install');
  assert.match(details,/Installation address/);assert.doesNotMatch(details,/class="stepper"|Alternate number|Contact preference|Promo code/);

  const personalInfo={name:'Alex Tan',phone:'+65 9123 4567',email:'alex@example.com'};
  await assert.rejects(service.submit('install',{...form,personalInfo:{...personalInfo,email:'bad'}},'bad-contact'),/valid email/);
  const booked=await service.submit('install',{...form,personalInfo},'install-contact');
  assert.equal(service.getOrder().email,'jamie@example.com');assert.equal(service.getOrder().address.contact,'Jamie Tan');
  assert.equal(booked.appointments[0].address.phone,personalInfo.phone);
  assert.deepEqual(booked.appointments[0].personalInfo,personalInfo);
  service.scenario('installed');form.time='9:00 am – 12:00 pm';
  const machine={id:'machine',type:'image/jpeg',url:'/assets/halo.png'};
  await assert.rejects(service.submit('repair',{...form,photos:[machine],remarks:'   '},'no-description'),/describe/);
  assert.match(render('repair'),/What did you notice/);assert.doesNotMatch(render('repair'),/serial number|Serial number/);assert.doesNotMatch(render('repair'),/class="stepper"|Appointment date and time|Which remote do you have/);

  const repaired=await service.submit('repair',{...form,photos:[],remarks:'Motor stuck'},'valid-repair');
  assert.equal(repaired.appointments[0].remoteType,'solar');assert.deepEqual(repaired.appointments[0].selfChecks,form.selfChecks);assert.equal(repaired.appointments[0].remarks,'Motor stuck');assert.equal(repaired.appointments[0].serialNumber,undefined);
  const old=service.getOrder(),oldPrice=old.price,oldHistory=JSON.stringify(old.past);
  const trade=await service.submit('trade',{...form,model:'halo-grey'},'trade');
  assert.equal(service.getOrder().id,old.id);
  assert.equal(old.status,'converted');assert.equal(old.convertedTo,trade.newOrder);
  assert.equal(old.price,oldPrice);assert.equal(JSON.stringify(old.past),oldHistory);
  const archived=renderToStaticMarkup(React.createElement(ArchivedOrder,{order:old}));
  assert.match(archived,/Download receipt/);assert.match(archived,/Order details/);
  assert.doesNotMatch(archived,/Request a repair|Compare upgrade options|Book installation|View new order/);
  const panel=renderToStaticMarkup(React.createElement(DemoPanel,{initialTab:'run',store:service.getSnapshot(),onClose(){},notify(){},closeModal(){}}));
  assert.ok(panel.includes(trade.newOrder));assert.ok(panel.includes(old.id));
  await assert.rejects(service.submit('repair',{...form,photos:[machine]},'closed-order'),/no longer available/);
  service.selectOrder(trade.newOrder);
  assert.equal(service.getOrder().convertedFrom,old.id);
  assert.equal(service.getOrder().installationStatus,'unbooked');
  assert.equal(service.getOrder().appointments.length,0);
  const installed=await service.submit('install',{...form,time:'9:00 am – 11:00 am'},'new-install');
  assert.equal(service.getOrder().appointments[0].id,installed.appointments[0].id);
  assert.equal(installed.appointments[0].orderId,trade.newOrder);
  assert.equal(old.appointments.length,1);
  service.selectOrder(old.id);await service.login(old.email,trade.newOrder);
  assert.equal(service.getOrder().id,trade.newOrder);
 }finally{await server.close();}
});
