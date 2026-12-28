import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';

test('upcoming list excludes onsite and terminal visits, orders real times, and retains a history entry when empty',async()=>{
 const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true}});
 try{const {upcomingAppointments,MyAppointments}=await server.ssrLoadModule('/src/MyAppointments.jsx');const base={date:'2026-09-28',type:'repair',status:'booked',address:{street:'16B UPPER CIRCULAR ROAD',unit:'#12-08',postcode:'058414'}};
 const rows=[{...base,id:'late',time:'1:00 pm – 4:00 pm'},{...base,id:'early',time:'9:00 am – 12:00 pm'},{...base,id:'onsite',operational:'Onsite'},{...base,id:'cancelled',status:'cancelled'},{...base,id:'completed',status:'completed'}];assert.deepEqual(upcomingAppointments(rows).map(a=>a.id),['early','late']);const html=renderToStaticMarkup(React.createElement(MyAppointments,{appointments:rows,open(){}}));assert.equal((html.match(/<article/g)||[]).length,2);assert.match(html,/Singapore.*058414/);assert.match(html,/Reschedule/);assert.match(html,/Cancel/);assert.equal((html.match(/>History</g)||[]).length,1);const empty=renderToStaticMarkup(React.createElement(MyAppointments,{appointments:[],open(){}}));assert.match(empty,/No upcoming appointments/);assert.match(empty,/>History</);
 }finally{await server.close()}
});

test('default contact reference and warranty comparison bind to actual state, with independent call-first radio groups',async()=>{
 const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true}});
 try{const {service}=await server.ssrLoadModule('/src/service.js');service.scenario('installed');const {WarrantyExtension}=await server.ssrLoadModule('/src/WarrantyExtension.jsx');const {ContactEditor}=await server.ssrLoadModule('/src/ReviewUpdates.jsx');const {CallSummary}=await server.ssrLoadModule('/src/AppointmentContacts.jsx');const render=C=>renderToStaticMarkup(React.createElement(C,{onClose(){},close(){}}));const warranty=render(WarrantyExtension);assert.match(warranty,/Coverage/);assert.match(warranty,/Current plan/);assert.match(warranty,/Extended plan/);assert.match(warranty,/Visits in years 3–5/);assert.match(warranty,/Pay \$299 &amp; extend/);assert.match(warranty,/fulfilled/);const contact=render(ContactEditor);assert.match(contact,/For future appointments. Existing bookings stay the same./);assert.match(contact,/Alternate contact/);assert.match(contact,/Visit notes \(optional\)/);assert.match(contact,/Save details/);
 const c={name:'Owner',phone:'81234567',altName:'Backup',alt:'91234567',pref:'primary'};const radios=renderToStaticMarkup(React.createElement(React.Fragment,null,React.createElement(CallSummary,{value:c,onChange(){}}),React.createElement(CallSummary,{value:c,onChange(){}})));const names=[...radios.matchAll(/name="([^"]+)"/g)].map(m=>m[1]);assert.equal(names.length,4);assert.equal(new Set(names).size,2);
 }finally{await server.close()}
});
