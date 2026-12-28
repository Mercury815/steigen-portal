import test from 'node:test';import assert from 'node:assert/strict';
import {service,config,addDays,today} from '../src/service.js';import {defaults} from '../src/demoScenarios.js';
config.delayMs=0;
test('day 30 permits a future service date; day 31 closes creation but preserves management',async()=>{
 service.scenario('installed');service.loadDemo(defaults('install','install-lastday'));
 assert.equal(service.getServiceEligibility('followup'),true);
 const form={address:{...service.getOrder().address},date:addDays(today(),40),time:'9:00 am – 10:30 am',remarks:'Extra visit',photos:[]};
 const result=await service.submit('followup',form,'window-last-day');const existing=result.appointments[0];
 assert.equal(existing.date,form.date);const installed=service.getOrder().installed;
 config.now='2026-09-26T10:00:00+08:00';
 try{
  assert.equal(service.getServiceEligibility('followup'),false);
  await assert.rejects(service.submit('followup',form,'window-closed'),/window.*closed/);
  const changed=await service.submit('followup',{date:form.date,time:'10:30 am – 12:00 pm'},'window-manage',existing.id);
  assert.equal(changed.appointments[0].id,existing.id);assert.equal(service.getOrder().installed,installed);
 }finally{config.now='2026-09-25T10:00:00+08:00'}
});
