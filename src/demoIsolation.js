import {demoHousingAddress} from './demoScenarios.js';
const types={install:['install','followup'],repair:['repair'],move:['shifting','relocation']};
export function demoDependencies(state,d){
 const o=state.orders.find(o=>o.id===state.selectedOrder),changes=[],explicit=new Set(d.explicitFields||[]),legacy=explicit.has('orderType')?d.orderType!=='current':o.legacy;
 if(explicit.has('orderType')&&d.orderType!==(o.special?'special':o.legacy?'legacy':'current'))changes.push('订单共同条件：订单来源将应用到当前订单，各业务按该来源判断服务资格。');
 if(explicit.has('groupBuy')&&!!d.groupBuy!==!!o.groupBuy)changes.push('订单共同条件：购买方式将应用到原订单地址编辑；不会限制搬家新址或换购新订单。');
 if(explicit.has('housing'))changes.push('地址关联：同步演示地址和住宅类型；首次安装及跨址搬家预约提交后同步首页，其他预约地址只读；历史地址保留。');
 if(d.orderStatus==='converted'||d.preset==='trade-done')changes.push('必要关联：换购后原订单的所有新服务入口关闭；原记录保留，新订单独立服务。');
 if(d.orderStatus==='refunded')changes.push('必要关联：退款会关闭原订单服务，并取消尚未处理的预约。');
 return changes;
}
export function isolateDemoState(current,fixture,d,now){
 const state=structuredClone(current),selected=state.orders.find(o=>o.id===state.selectedOrder),o=(d.business==='trade'&&d.preset==='trade-booked'||d.explicitFields?.includes('orderStatus')&&d.orderStatus==='converted')&&selected.convertedFrom?state.orders.find(item=>item.id===selected.convertedFrom):selected,sample=fixture.orders[0],explicit=new Set(d.explicitFields||[]);
 if(o.status!=='active'&&d.orderStatus==='active'&&!explicit.has('orderStatus'))throw Error('当前订单服务已关闭。如需重新演示，请在订单服务状态中明确选择正常服务中。');
 if(explicit.has('orderType')){o.created=sample.created;o.legacy=sample.legacy;o.special=sample.special;if(o.special){o.sourceProduct=o.sourceProduct||{model:o.model,variant:o.variant,price:o.price};o.model='Steigen';o.variant='';o.specialSkuImported=true;o.price=0;}else{if(o.sourceProduct){Object.assign(o,o.sourceProduct);delete o.sourceProduct;}delete o.specialSkuImported;}o.warranty={...o.warranty,serviceYears:2,partsYears:5,...(d.orderType==='legacy'?{nonMotorYears:2}:{})};delete o.warranty.start;delete o.warranty.serviceEnd;delete o.warranty.partsEnd;}
 if(o.special){o.model='Steigen';o.variant='';}
 if(explicit.has('orderStatus')&&d.orderStatus==='converted'&&d.preset!=='trade-booked')state.selectedOrder=o.id;
 if(explicit.has('groupBuy')||d.groupBuy)o.groupBuy=d.groupBuy;
 if(o.legacy||o.special)o.groupBuy=false;
 if(explicit.has('housing'))o.address=demoHousingAddress(d.housing,o.address);
 if(d.business!=='install'&&d.orderStatus==='active'&&o.installationStatus!=='complete'&&!(o.special&&['repair','move'].includes(d.business)))throw Error('Complete installation before loading another service.');
 const own=d.orderStatus==='active'?types[d.business]:null;
 if(own){
  o.appointments=[...o.appointments.filter(a=>!own.includes(a.type)),...structuredClone(sample.appointments.filter(a=>own.includes(a.type))).map(a=>({...a,orderId:o.id}))];
  o.past=[...structuredClone(sample.past.filter(a=>own.includes(a.type))).map(a=>({...a,orderId:o.id})),...o.past.filter(a=>!own.includes(a.type))];
 }
 if(d.business==='install'&&d.orderStatus==='active'){
  o.installed=sample.installed;o.fulfilledAt=sample.installed?`${sample.installed}T00:00:00+08:00`:null;o.installationStatus=sample.installationStatus;o.multiVisit=sample.multiVisit;
  // Starting/restarting installation necessarily changes the coverage start, but never removes a purchased plan.
  delete o.warranty.start;delete o.warranty.serviceEnd;delete o.warranty.partsEnd;
  o.demoSupply=structuredClone(sample.demoSupply);
 }
 if(d.business==='repair'&&d.orderStatus==='active'){
  o.currentRepairId=d.preset==='repair-new'?null:d.preset==='repair-completed'?o.past.find(a=>a.id==='demo-repair')?.id||null:o.appointments.find(a=>a.type==='repair'&&a.status==='booked')?.id||null;
  o.parts=structuredClone(sample.parts);o.repairPolicy=d.repairPolicy;
  if(explicit.has('repairPolicy')||explicit.has('repairPeriod')||explicit.has('orderType')||o.special){o.warranty.serviceYears=d.groupBuy?3:2;o.warranty.partsYears=d.groupBuy?6:5;o.warranty.nonMotorYears=d.repairPolicy==='old'?2:undefined;}
  if(explicit.has('repairPeriod')&&d.repairPeriod!=='custom')o.installed=sample.installed;
  if(explicit.has('coverage')||explicit.has('repairPolicy')||explicit.has('repairPeriod')||o.special||d.preset==='repair-parts'){
   o.warranty.serviceEnd=sample.warranty.serviceEnd;o.warranty.partsEnd=sample.warranty.partsEnd;
  }
 }
 if(d.business==='warranty'&&d.orderStatus==='active'){
  o.warranty.extended=sample.warranty.extended;o.warranty.serviceYears=sample.warranty.serviceYears;
  delete o.warranty.serviceEnd;
  if(explicit.has('eligibility'))o.created=sample.created;
 }
 if(d.business==='move'&&d.orderStatus==='active'){
  if(explicit.has('shiftingAge')){o.installed=sample.installed;delete o.warranty.start;delete o.warranty.serviceEnd;delete o.warranty.partsEnd;}
  if(d.preset==='move-booked'&&d.moveStage==='complete'){o.latestRelocation=sample.latestRelocation;if(d.moveType==='relocation')o.address=structuredClone(sample.address);}
 }
 if(d.business==='trade'&&d.orderStatus==='active'){o.demoTradeDiscount=d.preset==='trade40'?.4:.2;}
 // Fixture address snapshots must match this real selected order, never another business's sample address.
 for(const a of o.appointments.filter(a=>own?.includes(a.type))){
  if(a.type!=='relocation'||a.purpose==='Dismantling')a.address={...o.address};
  if(a.type==='relocation')a.originAddress={...o.address};
 }
 if(d.orderStatus!=='active'||explicit.has('orderStatus')){
  if(d.orderStatus==='active'){o.status='active';delete o.convertedTo;o.tradeUsed=false;state.orders=state.orders.filter(item=>item.convertedFrom!==o.id);}
  else {
   o.status=d.orderStatus;for(const a of o.appointments)if(['booked','pending'].includes(a.status))a.status='cancelled';
   if(d.orderStatus==='refunded'){delete o.convertedTo;delete o.tradeAwaitingInstallation;o.tradeUsed=false;}
   if(d.orderStatus==='converted'){
    o.tradeUsed=true;const existing=state.orders.find(a=>a.convertedFrom===o.id);
    if(existing)o.convertedTo=existing.id;
    else{const next=structuredClone(fixture.orders.find(a=>a.convertedFrom));next.convertedFrom=o.id;next.id=`DEMO-NEW-${o.id}`;next.address={...o.address};state.orders.push(next);o.convertedTo=next.id;}
   }
  }
 }
 o.tradeAwaitingInstallation=o.status==='converted'&&d.preset==='trade-booked';
 if(d.preset==='trade-booked')state.selectedOrder=o.id;
 state.demo=d;state.demoByBusiness={...state.demoByBusiness,[d.business]:d};state.scenario=d.preset;state.fault=null;
 return state;
}
