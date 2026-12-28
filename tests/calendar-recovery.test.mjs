import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';
import {service,config} from '../src/service.js';
import {defaults} from '../src/demoScenarios.js';
config.delayMs=0;
test('reschedule conflict and query failure preserve the booked visit and payments until retry succeeds',async()=>{
 service.scenario('installed');service.loadDemo(defaults('repair','repair-booked'));
 const a=service.getOrder().appointments.find(a=>a.type==='repair'),before=structuredClone(a),payments=structuredClone(service.getSnapshot().transactions);
 const form={date:'2026-09-30',time:'9:00 am – 12:00 pm'};
 service.armDemoFault('slot-taken','repair');
 await assert.rejects(service.submit('repair',form,'conflict',a.id),e=>e.code==='SLOT_TAKEN');
 assert.deepEqual(a,before);assert.deepEqual(service.getSnapshot().transactions,payments);
 service.armDemoFault('calendar','repair');
 await assert.rejects(service.submit('repair',form,'query-failure',a.id),/load the calendar/);
 assert.deepEqual(a,before);assert.deepEqual(service.getSnapshot().transactions,payments);
 service.retryCalendar('install');assert.equal(service.calendarQueryError('repair'),true);
 service.retryCalendar('repair');assert.equal(service.calendarQueryError('repair'),false);
 const result=await service.submit('repair',{date:'2026-10-01',time:form.time},'retry',a.id);
 assert.equal(result.appointments.length,1);assert.equal(a.date,'2026-10-01');
});
test('query faults expose all recovery paths; thrown queries are handled as faults, not empty availability',async()=>{
 const server=await createServer({configLoader:'runner',server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true}});
 try{
  const module=await server.ssrLoadModule('/src/AppointmentCalendar.jsx');
  const svc=(await server.ssrLoadModule('/src/service.js')).service;svc.scenario('installed');svc.armDemoFault('calendar','repair');
  const html=renderToStaticMarkup(React.createElement(module.AppointmentCalendar,{type:'repair',date:'2026-09-30',time:'',buildingCode:'R01',onDate(){},onTime(){}}));
  assert.match(html,/We couldn’t load the calendar/);assert.match(html,/>Retry</);assert.match(html,/wa.me\/6588330005\?text=/);assert.doesNotMatch(html,/tel:|8877/);assert.doesNotMatch(html,/calendar-grid/);
  svc.retryCalendar('repair');
  const props={type:'repair',date:'2026-10-03',time:'9:00 am – 12:00 pm',buildingCode:'R01',onDate(){},onTime(){}};
  const saturday=renderToStaticMarkup(React.createElement(module.AppointmentCalendar,props));
  assert.match(saturday,/calendar-saturday-badge[^>]*>\+S\$20/);assert.match(saturday,/Saturday surcharge: \+S\$20. Included in the total/);
  const condo=renderToStaticMarkup(React.createElement(module.AppointmentCalendar,{...props,buildingCode:'CONDO'}));
  assert.doesNotMatch(condo,/calendar-saturday-badge|Saturday surcharge/);
  const paid=renderToStaticMarkup(React.createElement(module.AppointmentCalendar,{...props,saturdayFeePaid:true}));assert.match(paid,/Saturday surcharge already paid/);
  const {BookingBill}=await server.ssrLoadModule('/src/FlatBooking.jsx');
  const bill=renderToStaticMarkup(React.createElement(BookingBill,{type:'repair',quote:{serviceCovered:true,serviceFee:0,total:20,lines:[{label:'Repair service',amount:0},{label:'Saturday service (once per task)',amount:20}]}}));
  assert.match(bill,/On-site service<\/span><span>Covered/);assert.match(bill,/Saturday service/);assert.doesNotMatch(bill,/80/);
  const failed=module.readCalendar({month:'2026-09',date:'2026-09-30',minDate:'2026-09-25',type:'repair'},()=>{throw Error('Network down')});assert.ok(failed.error);assert.deepEqual(failed.dates,[]);
 }finally{await server.close()}
});
