import test from 'node:test';
import assert from 'node:assert/strict';
import {service,config} from '../src/service.js';
import {defaults} from '../src/demoScenarios.js';
config.delayMs=0;

test('Saturday repair separates the surcharge from covered onsite service and does not charge it twice',async()=>{
 service.scenario('installed');
 service.loadDemo({...defaults('repair','repair-new'),housing:'hdb',explicitFields:['housing']});
 const form={address:{...service.getOrder().address},date:'2026-10-03',time:'9:00 am – 12:00 pm',remarks:'Motor stopped',remoteType:'missing',selfChecks:{restart:'no_beep'}};
 const quote=service.quote('repair',form);
 assert.equal(quote.serviceCovered,true);assert.equal(quote.serviceFee,0);assert.equal(quote.total,20);
 assert.equal(quote.lines.find(l=>l.label.startsWith('Saturday')).amount,20);
 const result=await service.submit('repair',form,'saturday-covered'),a=result.appointments[0];
 assert.equal(a.paid,20);assert.equal(a.serviceFeePaid,0);assert.equal(a.saturdayPaid,true);
 assert.equal(service.quote('repair',{date:'2026-10-10',time:form.time},a).total,0);
 // A surcharge-only payment cannot cover a later out-of-warranty onsite fee.
 const order=service.getOrder();order.warranty.serviceEnd='2026-10-04';
 const later=service.quote('repair',{date:'2026-10-10',time:form.time},a);
 assert.equal(later.serviceFee,80);assert.equal(later.total,80);
});

test('Saturday repair is S$100 outside coverage, S$20 for legacy onsite service, and free weekday legacy service',()=>{
 for(const source of ['current','legacy','special']){
  service.scenario('installed');
  service.loadDemo({...defaults('repair','repair-new'),orderType:source,housing:'hdb',explicitFields:['orderType','housing']});
  service.getOrder().warranty.serviceEnd='2026-09-01';
  const sat=service.quote('repair',{date:'2026-10-03'}),week=service.quote('repair',{date:'2026-10-05'});
  assert.equal(sat.total,source==='current'?100:20,source);
  assert.equal(week.total,source==='current'?80:0,source);
 }
});
