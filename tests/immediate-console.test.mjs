import test from 'node:test';import assert from 'node:assert/strict';
import {service,config} from '../src/service.js';import {defaults} from '../src/demoScenarios.js';import {bookingJourney} from '../src/bookingJourney.js';
config.delayMs=0;
test('immediate condition changes keep customer progress, unrelated records and unchanged references',async()=>{
 service.scenario('installed');const d=defaults('repair','repair-booked');service.loadDemo(d);
 const original=service.getOrder(),repair=original.appointments.find(a=>a.type==='repair');await service.editAppointment(repair.id,{remarks:'Retain my customer draft'});
 const past=service.getOrder().past,w=service.getOrder().warranty;service.loadDemo({...d,groupBuy:true,explicitFields:['groupBuy']},{incremental:true});
 assert.equal(service.getOrder().past,past);assert.equal(service.getOrder().warranty,w);assert.equal(service.getOrder().appointments.find(a=>a.id===repair.id).remarks,'Retain my customer draft');
 const oldDate=service.getOrder().appointments[0].date;service.loadDemo({...d,groupBuy:true,timing:'near',explicitFields:['timing']},{incremental:true});
 assert.notEqual(service.getOrder().appointments[0].date,oldDate);assert.equal(service.getOrder().appointments[0].remarks,'Retain my customer draft');assert.equal(service.getOrder().past,past);
 service.loadDemo({...d,groupBuy:true,timing:'near',housing:'sentosaHouse',explicitFields:['housing']},{incremental:true});assert.equal(service.getOrder().appointments[0].time,'9:00 am – 12:00 pm');assert.equal(service.getOrder().appointments[0].address.buildingCode,'SENTOSA_HOUSE');assert.equal(service.getOrder().past,past);
});
test('booking journeys match source screens without a compulsory installation details screen',()=>{
 assert.deepEqual(bookingJourney('install'),['date','review']);assert.deepEqual(bookingJourney('followup',{total:80}),['date','review','payment']);assert.deepEqual(bookingJourney('repair'),['report','remote','checks','date','review']);assert.deepEqual(bookingJourney('relocation'),['route','move-details','date','reinstall','review']);assert.deepEqual(bookingJourney('relocation',{moveDays:'same'}),['route','move-details','date','review']);
});
