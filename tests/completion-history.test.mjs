import test from 'node:test';
import assert from 'node:assert/strict';
import {service,config} from '../src/service.js';

config.delayMs=0;

test('each completed installation visit appears once in Past appointments',async()=>{
 service.scenario('progress');
 const order=service.getOrder();
 assert.equal(service.getPastInstallationAppointments().length,2);
 service.event('submit','AP-main');
 assert.equal(service.getPastInstallationAppointments().length,3);
 assert.equal(order.installationStatus,'in-progress');
 assert.equal(order.installed,null);
 const form={date:'2026-09-29',time:'9:00 am – 10:30 am',purpose:'Complete installation',address:{...order.address},photos:[],remarks:'Second visit'};
 const result=await service.submit('followup',form,'second-visit');
 assert.equal(service.getPastInstallationAppointments().length,3);
 service.event('submit');
 const visits=service.getPastInstallationAppointments();
 assert.equal(visits.length,4);
 assert.equal(visits.filter(a=>a.id===result.appointments[0].id).length,1);
});

test('each console completion click adds a distinct history record',()=>{
 service.scenario('progress');
 service.event('submit','AP-main');
 const before=JSON.stringify(service.getOrder().past.find(a=>a.id==='AP-main'));
 service.event('submit','AP-main');
 service.event('submit');
 const records=service.getPastInstallationAppointments();
 assert.equal(records.length,5);
 assert.equal(new Set(records.map(a=>a.id)).size,5);
 assert.equal(JSON.stringify(service.getOrder().past.find(a=>a.id==='AP-main')),before);
 assert.equal(service.getPastInstallationAppointments().filter(a=>a.id==='AP-main').length,1);
});

test('distinct repair completions accumulate without resetting installation or warranty',async()=>{
 service.scenario('repair');
 service.event('demo-pay-parts');
 const order=service.getOrder(),installed=order.installed,warranty=JSON.stringify(service.warranty());
 const installationCount=service.getPastInstallationAppointments().length;
 const repairs=()=>service.getRepairHistory().filter(a=>a.status==='completed');
 service.event('submit','AP-repair');
 assert.equal(repairs().length,1);
 const form={remoteType:'halo',selfChecks:{battery:'lit',power:'not_working',restart:'beep'},serialNumber:'SN-REPAIR-002',date:'2026-09-30',time:'9:00 am – 12:00 pm',address:{...order.address},photos:[{id:'machine',type:'image/jpeg',url:'/assets/halo.png'}],remarks:'Next repair',repairIssues:['remote']};
 const result=await service.submit('repair',form,'second-repair');
 service.event('submit',result.appointments[0].id);
 service.event('submit',result.appointments[0].id);
 assert.equal(repairs().length,3);
 assert.equal(new Set(repairs().map(a=>a.id)).size,3);
 assert.equal(order.installed,installed);
 assert.equal(JSON.stringify(service.warranty()),warranty);
 assert.equal(service.getPastInstallationAppointments().length,installationCount);
 assert.ok(repairs().every(a=>a.resultPhotos.length===1));
});

test('cancelled appointments cannot be submitted as completed',async()=>{
 service.scenario('repair');
 service.event('demo-pay-parts');
 await service.cancel('AP-repair',{reason:'unavailable'});
 assert.throws(()=>service.event('submit','AP-repair'),/booked or completed appointment/);
 assert.equal(service.getOrder().appointments[0].status,'cancelled');
});

test('archived completed installation can still confirm whole installation',()=>{
 service.scenario('progress');
 service.event('submit','AP-main');
 service.event('install-complete','AP-main');
 assert.equal(service.getOrder().installationStatus,'complete');
 assert.equal(service.getOrder().installed,'2026-09-28');
 assert.equal(service.getPastInstallationAppointments().length,3);
});

test('new installations use standard service without the old bracket fee',async()=>{
 service.scenario('new');
 const form={date:'2026-09-28',time:'9:00 am – 11:00 am',address:{...service.getOrder().address},photos:[],method:'reinforced'};
 assert.deepEqual(service.getMethods(form.address.postcode).map(method=>method.id),['standard']);
 assert.equal(service.quote('install',form).total,0);
 const result=await service.submit('install',form,'standard-installation');
 assert.equal(result.total,0);
 assert.equal(result.appointments[0].method,'standard');
});
