import test from 'node:test';
import assert from 'node:assert/strict';
import {service,config} from '../src/service.js';
import {defaults} from '../src/demoScenarios.js';
config.delayMs=0;
function install(){service.scenario('installed');service.loadDemo(defaults('install','install-new'));return {date:'2026-09-28',time:'9:00 am – 11:00 am',address:{...service.getOrder().address},remarks:'Keep this draft',photos:[{id:'saved',url:'/saved.jpg'}]};}
test('slot taken creates neither booking nor charge, disables only that slot, and recovers by choosing another',async()=>{
 const form=install();service.armDemoFault('slot-taken','install');
 await assert.rejects(service.submit('install',form,'lost'),e=>e.code==='SLOT_TAKEN');
 assert.equal(service.getOrder().appointments.length,0);assert.equal(service.getSnapshot().transactions.length,0);
 const slots=service.getSlots({date:form.date,type:'install',buildingCode:'R02'});
 assert.equal(slots.find(s=>s.time===form.time).available,false);
 await assert.rejects(service.submit('install',form,'same-slot'),/no longer available/);
 const result=await service.submit('install',{...form,time:slots.find(s=>s.available).time},'new-slot');
 assert.equal(result.appointments.length,1);assert.equal(result.appointments[0].remarks,'Keep this draft');assert.deepEqual(result.appointments[0].photos,form.photos);
 assert.equal(service.getSnapshot().lastFault.resolved,true);
});
test('first payment failure waits through free operations and retry charges exactly once',async()=>{
 const form=install();service.armDemoFault('payment','install');
 const first=await service.submit('install',form,'free-first');assert.equal(first.total,0);assert.equal(service.getSnapshot().fault,'payment');
 service.event('submit',first.appointments[0].id,{installationComplete:false});
 form.time='9:00 am – 10:30 am';const count=service.getSnapshot().transactions.length;
 await assert.rejects(service.submit('followup',form,'paid-first'),/Payment was not completed/);
 assert.equal(service.getSnapshot().transactions.length,count);assert.equal(service.getOrder().appointments.length,0);
 const paid=await service.submit('followup',form,'paid-first');assert.equal(paid.total,80);assert.equal(service.getSnapshot().transactions.length,count+1);assert.equal(service.getOrder().appointments.length,1);
 const repeated=await service.submit('followup',form,'paid-first');assert.equal(repeated.id,paid.id);assert.equal(service.getSnapshot().transactions.length,count+1);
});
test('timeout preserves the draft and retries without a failed transaction or duplicate booking',async()=>{
 const form=install();service.armDemoFault('timeout','install');
 await assert.rejects(service.submit('install',form,'timeout'),/timed out/);assert.equal(service.getOrder().appointments.length,0);assert.equal(service.getSnapshot().transactions.length,0);
 await service.submit('install',form,'timeout');assert.equal(service.getOrder().appointments.length,1);assert.equal(service.getOrder().appointments[0].remarks,form.remarks);
});
test('second relocation failure rolls back the entire pair before a successful retry',async()=>{
 service.scenario('installed');const address={...service.getOrder().address},form={address:{...address,street:'New home'},originAddress:address,date:'2026-09-28',time:'9:00 am – 11:00 am',date2:'2026-09-29',time2:'9:00 am – 11:00 am',moveDays:'different'};
 service.armDemoFault('partial','move');await assert.rejects(service.submit('relocation',form,'partial'),e=>e.code==='PARTIAL_BOOKING');
 assert.equal(service.getOrder().appointments.length,0);assert.equal(service.getSnapshot().transactions.length,0);
 const result=await service.submit('relocation',form,'partial');assert.equal(result.appointments.length,2);assert.equal(service.getSnapshot().transactions.length,1);
});
test('empty availability and failure injection are scoped to the selected business and can be cleared',async()=>{
 const form=install();service.armDemoFault('no-slots','install');const args={date:form.date,buildingCode:'R02'};
 assert.equal(service.getSlots({...args,type:'install'}).length,0);assert.ok(service.getSlots({...args,type:'repair'}).length);
 service.clearDemoFault();assert.ok(service.getSlots({...args,type:'install'}).length);
 service.scenario('installed');service.armDemoFault('payment','move');await service.submit('warranty',{},'different-business');assert.equal(service.getSnapshot().fault,'payment');
});
test('upload failure is consumed once, preserves saved state and records successful retry',()=>{
 install();const before=structuredClone(service.getOrder());service.armDemoFault('upload','install');
 assert.equal(service.failUpload('repair'),false);assert.equal(service.failUpload('install'),true);assert.equal(service.failUpload('install'),false);
 assert.deepEqual(service.getOrder(),before);assert.equal(service.getSnapshot().lastFault.id,'upload');
 service.noteUploadSuccess();assert.equal(service.getSnapshot().lastFault.resolved,true);
});
