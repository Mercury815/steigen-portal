import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';
test('warranty rows are independent; group restrictions are scoped; rescheduling has only date/time controls',async()=>{
 const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true}});
 try{
  const {service,config}=await server.ssrLoadModule('/src/service.js');config.delayMs=0;
  const {WarrantyCoverage,AddressFields}=await server.ssrLoadModule('/src/components.jsx');
  const {Flow}=await server.ssrLoadModule('/src/Flow.jsx');
  const render=(C,p)=>renderToStaticMarkup(React.createElement(C,p));
  const expired=render(WarrantyCoverage,{label:'On-site service',years:2,start:'2023-01-01',end:'2025-01-01',active:false});
  const active=render(WarrantyCoverage,{label:'All parts',years:5,start:'2023-01-01',end:'2028-01-01',active:true});
  assert.match(expired,/Expired/);assert.doesNotMatch(expired,/>Active</);assert.match(active,/>Active</);assert.doesNotMatch(active,/Expired/);
  const pending=render(WarrantyCoverage,{label:'All parts',years:5,start:null,active:false});assert.equal((pending.match(/Not started/g)||[]).length,1);
  service.scenario('installed');service.getOrder().groupBuy=true;const address={...service.getOrder().address};
  const original=render(AddressFields,{value:address,onChange(){},lockBuilding:true,showContact:false});
  const destination=render(AddressFields,{value:address,onChange(){},showContact:false});
  assert.match(original,/<input[^>]*aria-label="Postal code"[^>]*disabled/);assert.doesNotMatch(original,/<input[^>]*aria-label="Unit number"[^>]*disabled/);
  assert.doesNotMatch(destination,/<input[^>]*aria-label="Postal code"[^>]*disabled/);
  service.loadDemo({business:'repair',preset:'repair-booked'});
  const html=render(Flow,{type:'repair',existing:service.getOrder().appointments.find(a=>a.type==='repair'),onClose(){},notify(){}});
  assert.match(html,/Reschedule repair/);assert.match(html,/Currently booked/);
  assert.doesNotMatch(html,/Self-check|Confirm your details|Describe the problem|<textarea|name="remote/);
 }finally{await server.close()}
});
