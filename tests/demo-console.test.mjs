import test from 'node:test';
import assert from 'node:assert/strict';
import {service,config,addDays,today} from '../src/service.js';
import {scenarios,defaults,expectedDemo,changeDemoScenario,normalizeDemo,housingAddresses,availableBusinesses,availableScenarios} from '../src/demoScenarios.js';
import {areSelfChecksComplete} from '../src/repairSelfChecks.js';
config.delayMs=0;
const load=(business,preset,patch={})=>{service.scenario('installed');service.loadDemo({...defaults(business,preset),...patch,explicitFields:Object.keys(patch)});};
test('order-first choices survive business normalization while invalid legacy Group Buy clears',()=>{
 service.scenario('installed');const before=structuredClone(service.getSnapshot());
 let draft={...defaults(),orderType:'special',groupBuy:true,orderStatus:'refunded',explicitFields:['orderType','groupBuy','orderStatus']};
 for(const business of Object.keys(scenarios)){
  draft=changeDemoScenario(draft,business,defaults(business).preset,{...defaults(business),orderType:'current',groupBuy:false,orderStatus:'active'});
  assert.equal(draft.orderType,'special');assert.equal(draft.groupBuy,false);assert.equal(draft.orderStatus,'refunded');
  assert.ok(['orderType','groupBuy','orderStatus'].every(key=>draft.explicitFields.includes(key)));
 }
 assert.deepEqual(service.getSnapshot(),before);
 draft=changeDemoScenario(draft,'repair','repair-booked');service.loadDemo(draft);
 const o=service.getOrder();assert.equal(o.special,true);assert.equal(o.legacy,true);assert.equal(o.groupBuy,false);assert.equal(o.status,'refunded');
 assert.ok(o.appointments.every(a=>a.status==='cancelled'));
});
test('order-wide source and purchase mode apply before service prerequisites without erasing unrelated records',()=>{
 service.scenario('installed');service.loadDemo(defaults('move','move-booked'));
 const original=structuredClone(service.getOrder()),draft={...defaults(),orderType:'special',groupBuy:true,explicitFields:['orderType','groupBuy']};
 service.loadDemo(changeDemoScenario(draft,'repair','repair-booked'));
 const o=service.getOrder();assert.equal(o.special,true);assert.equal(o.groupBuy,false);assert.equal(service.warranty().eligible,false);
 assert.deepEqual(o.appointments.filter(a=>a.type==='relocation'),original.appointments);
 assert.deepEqual(o.past.filter(a=>a.type!=='repair'),original.past);
 service.loadDemo(changeDemoScenario(draft,'install','install-booked'));
 assert.equal(service.getServiceEligibility('install'),false);assert.equal(service.getOrder().appointments.some(a=>a.type==='install'),false);
 assert.equal(service.getSnapshot().demo.orderType,'special');
});
test('completed trade closes the order and switching to another preset never implicitly reopens it',()=>{
 let draft=changeDemoScenario(defaults(),'trade','trade-done');assert.equal(draft.orderStatus,'converted');
 draft=changeDemoScenario(draft,'trade','trade20');assert.equal(draft.orderStatus,'converted');
 draft=changeDemoScenario(draft,'repair');assert.equal(draft.orderStatus,'converted');
 const clean=normalizeDemo({...draft,saturdayPaid:true,explicitFields:[...draft.explicitFields,'saturdayPaid']});
 assert.equal('saturdayPaid' in clean,false);assert.equal(clean.explicitFields.includes('saturdayPaid'),false);
});
test('housing changes the address evidence and Saturday eligibility together, preserving unrelated snapshots',async()=>{
 service.scenario('installed');service.loadDemo(defaults('repair','repair-booked'));
 const before=structuredClone(service.getOrder()),saturday=addDays(today(),1);
 let draft={...defaults('install','install-booked'),housing:'hdb',explicitFields:['housing']};
 draft=changeDemoScenario(draft,'install','install-booked');service.loadDemo(draft);
 let o=service.getOrder();
 for(const [key,value] of Object.entries(housingAddresses.hdb))assert.equal(o.address[key],value);
 for(const key of ['unit','contact','phone'])assert.equal(o.address[key],before.address[key]);
 assert.deepEqual(o.appointments.find(a=>a.type==='repair'),before.appointments[0]);
 assert.deepEqual(o.past.filter(a=>a.type==='repair'),before.past.filter(a=>a.type==='repair'));
 assert.deepEqual(o.appointments.find(a=>a.type==='install').address,o.address);
 assert.ok(service.getSlots({date:saturday,type:'install',buildingCode:o.address.buildingCode}).length);
 const resolved=await service.resolveAddress(o.address.postcode);assert.equal(resolved.street,o.address.street);assert.equal(resolved.buildingCode,o.address.buildingCode);
 draft={...draft,housing:'condo'};service.loadDemo(draft);o=service.getOrder();
 for(const [key,value] of Object.entries(housingAddresses.condo))assert.equal(o.address[key],value);
 assert.equal(service.getSlots({date:saturday,type:'install',buildingCode:o.address.buildingCode}).length,0);
 assert.deepEqual(o.appointments.find(a=>a.type==='repair'),before.appointments[0]);
});
test('housing updates relocation origin without relabelling its independent destination',()=>{
 load('move','move-booked',{housing:'condo'});let o=service.getOrder();
 assert.equal(o.address.buildingCode,'CONDO');
 const first=o.appointments.find(a=>a.purpose==='Dismantling'),second=o.appointments.find(a=>a.purpose==='Reinstallation');
 assert.deepEqual(first.address,o.address);assert.equal(second.address.buildingCode,'R01');assert.equal(second.address.postcode,'789012');
 assert.deepEqual(second.originAddress,o.address);
 load('move','move-booked',{housing:'condo',moveStage:'complete'});o=service.getOrder();
 assert.equal(o.address.postcode,'789012');assert.equal(o.address.buildingCode,'R01');
 const historical=o.past.find(a=>a.purpose==='Dismantling');assert.equal(historical.address.postcode,'058414');assert.equal(historical.address.buildingCode,'CONDO');
});
test('every selectable starting point loads a valid isolated order and advertised records',()=>{
 for(const [business,presets] of Object.entries(scenarios))for(const [preset] of presets){
  load(business,preset);const s=service.getSnapshot(),o=service.getOrder();
  assert.equal(s.demo.preset,preset);assert.equal(o.id,s.selectedOrder);
  assert.equal(new Set([...o.appointments,...o.past].map(a=>a.id)).size,o.appointments.length+o.past.length);
  if(business==='repair'){assert.equal(service.getRepairHistory().filter(a=>a.status==='completed').length,preset==='repair-completed'?2:1);assert.ok(areSelfChecksComplete('solar',service.getRepairHistory()[0].selfChecks));}
  if(preset==='trade-done'){assert.equal(o.status,'converted');assert.equal(s.orders.length,2);assert.equal(s.orders[1].convertedFrom,o.id);}
 }
});
test('installation entry, history accumulation, final completion and reset describe actual state',()=>{
 load('install','install-next');assert.equal(service.getServiceEligibility('followup'),true);
 let a=service.event('submit',service.getOrder().appointments[0].id,{installationComplete:false});
 assert.equal(a.installationStage,'followup');assert.equal(service.getServiceEligibility('followup'),true);
 const n=service.getInstallationHistory().length;
 a=service.event('submit',a.id,{installationComplete:true});
 assert.equal(service.getInstallationHistory().length,n+1);assert.equal(service.warranty().start,null);service.fulfillOrder(today());assert.equal(service.warranty().start,today());
 assert.equal(service.getServiceEligibility('followup'),true);
 service.resetDemo();assert.equal(service.getInstallationHistory().length,3);assert.equal(service.getOrder().installed,null);assert.equal(service.getServiceEligibility('followup'),true);
});
test('exact 72-hour fixtures drive the real rescheduling calculation, including repair exemption',()=>{
 for(const [timing,price] of [['ahead',0],['exact',0],['near',80]]){
  load('install','install-booked',{timing});const a=service.getOrder().appointments[0];
  assert.equal(service.quote('install',{date:addDays(a.date,1),time:a.time},a).lines.find(l=>l.label==='Rescheduling within 72 hours')?.amount||0,price);
 }
 load('repair','repair-booked',{timing:'near'});const a=service.getOrder().appointments[0];
 assert.equal(service.quote('repair',{date:addDays(a.date,1),time:a.time},a).total,0);
});
test('service and parts coverage remain independent and pending payment prevents final submission',()=>{
 for(const coverage of ['both','parts','service','neither']){
  load('repair','repair-parts',{coverage});const o=service.getOrder(),a=o.appointments[0];
  assert.equal(service.quote('repair').total,['both','service'].includes(coverage)?0:80);
  assert.equal(o.parts.total,['both','parts'].includes(coverage)?0:120);
  if(o.parts.total){assert.throws(()=>service.event('submit',a.id),/配件尚未付款/);service.event('demo-pay-parts');assert.equal(o.parts.status,'paid');}
  assert.equal(service.event('submit',a.id).type,'repair');assert.equal(service.getRepairHistory().length,2);
 }
});
test('relocation completes independently in order, preserving original and destination snapshots',()=>{
 load('move','move-booked');const o=service.getOrder(),[first,second]=o.appointments;
 assert.notEqual(first.address.street,second.address.street);
 assert.throws(()=>service.event('submit',second.id),/先提交拆机/);
 const old=o.address.street;service.event('submit',first.id);assert.equal(o.address.street,old);assert.equal(o.appointments.length,1);
 service.event('submit',second.id);assert.equal(o.address.street,second.address.street);assert.equal(o.appointments.length,0);
 assert.equal(service.getInstallationHistory().length,3);
 for(const a of service.getInstallationHistory().filter(a=>a.type==='relocation')){assert.ok(a.receipts.length);assert.equal(a.completedAddress.street,a.address.street);}
 load('move','move-booked',{moveStage:'dismantled'});assert.equal(service.getOrder().appointments.length,1);assert.equal(service.getOrder().appointments[0].purpose,'Reinstallation');
});
test('trade presets use their actual existing discount calculation and new orders have independent service state',async()=>{
 for(const [preset,discount] of [['trade20',.2],['trade40',.4]]){
  load('trade',preset);const o=service.getOrder(),before=o.price;assert.equal(service.tradeDiscount(),discount);
  const result=await service.submit('trade',{model:'halo-grey',address:{...o.address}},preset);
  const next=service.getSnapshot().orders.find(x=>x.id===result.newOrder);assert.equal(o.price,before);assert.equal(o.status,'converted');
  assert.equal(next.price,Math.round(1149*(1-discount)*100)/100);assert.equal(next.installed,null);assert.equal(next.past.length,0);
 }
});
test('inventory conditions filter actual booking slots and do not affect repairs',()=>{
 load('install','install-new',{stock:'incoming'});const args={type:'install',buildingCode:'R01'};
 assert.equal(service.getSlots({...args,date:addDays(today(),29)}).length,0);assert.ok(service.getSlots({...args,date:addDays(today(),31)}).length);
 load('install','install-new',{stock:'unknown'});assert.equal(service.getSlots({...args,date:addDays(today(),40)}).length,0);
 assert.ok(service.getSlots({...args,type:'repair',date:addDays(today(),3)}).length);
});
test('warranty boundary and old orders do not claim purchase eligibility they do not have',()=>{
 for(const [eligibility,eligible] of [['eligible',true],['lastday',true],['closed',false]]){load('warranty','warranty-new',{eligibility});assert.equal(service.warranty().eligible,eligible);}
 load('warranty','warranty-new',{orderType:'legacy'});assert.equal(service.warranty().eligible,false);
 load('warranty','warranty-owned');assert.equal(service.warranty().eligible,false);assert.equal(service.getOrder().warranty.serviceYears,5);
});
test('invalid loads are atomic and group-buy building locks work in the adapter',async()=>{
 load('install','install-new',{groupBuy:true});const before=service.getSnapshot();
 assert.throws(()=>service.loadDemo({...defaults(),timing:'garbage'}));assert.equal(service.getSnapshot(),before);
 const a=service.getOrder().address;await assert.rejects(service.saveAddress({...a,street:'Another road'}),/only change the unit/);
 await service.saveAddress({...a,unit:'#01-01'});assert.equal(service.getOrder().address.unit,'#01-01');
});
test('closed orders cannot submit and expected outcomes do not advertise active service entries',()=>{
 load('repair','repair-booked');service.loadDemo({...defaults('repair','repair-booked'),orderStatus:'refunded',explicitFields:['orderStatus']});const o=service.getOrder();assert.ok(o.appointments.every(a=>a.status==='cancelled'));
 assert.throws(()=>service.event('submit',o.appointments[0].id),/no longer available/);
 assert.ok(expectedDemo({...defaults('repair'),orderStatus:'refunded'}).hide.some(s=>s.includes('维修')));
});
test('every order source/status exposes only eligible businesses and normalizes stale selections',()=>{
 for(const orderType of ['current','legacy','special'])for(const orderStatus of ['active','converted','refunded'])for(const groupBuy of [false,true])for(const housing of ['hdb','condo']){
  const conditions={orderType,orderStatus,groupBuy,housing},available=availableBusinesses(conditions).map(([id])=>id);
  assert.equal(available.includes('warranty'),orderStatus==='active'&&orderType!=='special');
  assert.equal(available.includes('install'),orderStatus==='active'&&orderType!=='special');
  assert.equal(available.length,orderStatus!=='active'?0:orderType==='special'?2:5);
  for(const business of ['install','repair','move','warranty','trade']){
   const d=normalizeDemo({...defaults(business),...conditions});
   if(orderStatus==='active')assert.ok(available.includes(d.business));else assert.deepEqual(availableScenarios(d),[]);
   assert.equal(d.orderType,orderType);assert.equal(d.groupBuy,orderType==='current'&&groupBuy);assert.equal(d.housing,housing);
  }
 }
});
test('hidden conditional values cannot alter relocation dates or advertise paid covered parts',()=>{
 const owned=normalizeDemo({...defaults('warranty','warranty-owned'),eligibility:'closed',explicitFields:['eligibility']});
 assert.equal(owned.eligibility,'eligible');assert.equal(owned.explicitFields.includes('eligibility'),false);
 const relocation=normalizeDemo({...defaults('move','move-booked'),moveType:'relocation',shiftingAge:'closed',explicitFields:['shiftingAge']});
 assert.equal(relocation.shiftingAge,'within');assert.equal(relocation.explicitFields.includes('shiftingAge'),false);
 const shifting=normalizeDemo({...defaults('move','move-booked'),moveType:'shifting',moveDays:'same',moveStage:'dismantled'});
 assert.equal(shifting.moveDays,'different');assert.equal(shifting.moveStage,'booked');
 for(const [coverage,partsPayment,text] of [['both','pending','保修内免费'],['parts','pending','保修内免费'],['service','paid','已付款'],['service','pending','等待用户付款']]){
  const d=normalizeDemo({...defaults('repair','repair-parts'),coverage,partsPayment});
  assert.ok(availableScenarios(d).find(([id])=>id==='repair-parts')[1].includes(text));
 }
});
test('closing an order preserves service records instead of loading a hidden service preset',()=>{
 service.scenario('installed');service.loadDemo(defaults('repair','repair-booked'));service.loadDemo(defaults('move','move-booked'));
 const before=structuredClone(service.getOrder());
 service.loadDemo({...defaults('install','install-new'),orderStatus:'refunded',explicitFields:['orderStatus']});
 const o=service.getOrder();assert.equal(o.installed,before.installed);assert.deepEqual(o.warranty,before.warranty);assert.deepEqual(o.past,before.past);
 assert.deepEqual(o.appointments.map(a=>a.id),before.appointments.map(a=>a.id));assert.ok(o.appointments.every(a=>a.status==='cancelled'));
});
test('exception arming cannot bypass unavailable businesses or unsupported exception scopes',()=>{
 service.scenario('special');assert.throws(()=>service.armDemoFault('payment','warranty'),/特殊/);
 service.scenario('special');assert.throws(()=>service.armDemoFault('timeout','install'),/特殊/);
 service.scenario('installed');assert.throws(()=>service.armDemoFault('partial','repair'),/不适用/);assert.throws(()=>service.armDemoFault('upload','warranty'),/不适用/);
 service.scenario('refunded');assert.throws(()=>service.armDemoFault('payment','repair'),/关闭/);
});

test('repeating a completed installation never restarts the original warranty',()=>{
 service.scenario('installed');const before=service.getOrder().installed;
 service.event('submit',service.getDemoAppointments()[0].id,{installationComplete:false});
 assert.equal(service.getOrder().installationStatus,'complete');assert.equal(service.getOrder().installed,before);
});

test('same-day relocation reserves four contiguous hours and shifting respects its 30-day boundary',()=>{
 load('move','move-booked',{moveDays:'same'});const [a,b]=service.getOrder().appointments;
 assert.equal(a.date,b.date);assert.equal(a.time.split(' – ')[1],b.time.split(' – ')[0]);
 for(const [shiftingAge,price] of [['within',100],['lastday',100],['closed',100]]){load('move','move-shifting',{shiftingAge});assert.equal(service.quote('shifting').total,price);}
});
