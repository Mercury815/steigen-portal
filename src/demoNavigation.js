import {housingFromAddress} from './propertyRules.js';
import {defaults,normalizeDemo,businessBlockReason} from './demoScenarios.js';
export function businessView(order,business,remembered={},today){
 const source={orderType:order.special?'special':order.legacy?'legacy':'current',groupBuy:!!order.groupBuy,orderStatus:order.status,housing:housingFromAddress(order.address)};
 const blocked=businessBlockReason({...source,installationStatus:order.installationStatus},business);if(blocked)throw Error(blocked);
 const pending=order.appointments.filter(a=>['booked','pending'].includes(a.status)),age=order.installed?Math.floor((new Date(today)-new Date(order.installed))/86400000):0;
 let preset;
 if(business==='install')preset=order.installationStatus==='complete'?(age>30?(pending.some(a=>['install','followup'].includes(a.type))?'install-existing':'install-closed'):age===30?'install-lastday':'install-window'):order.installationStatus==='unbooked'?'install-new':order.installationStatus==='in-progress'?(pending.some(a=>['install','followup'].includes(a.type))?'install-next':'install-followup'):'install-booked';
 if(business==='repair')preset=order.parts?.status==='awaiting-payment'?'repair-parts':pending.some(a=>a.type==='repair')?'repair-booked':order.currentRepairId&&order.past.some(a=>a.id===order.currentRepairId&&a.status==='completed')?'repair-completed':'repair-new';
 if(business==='move')preset=pending.some(a=>['relocation','shifting'].includes(a.type))?'move-booked':'move-new';
 if(business==='warranty')preset=order.warranty.extended?'warranty-owned':'warranty-new';
 if(business==='trade')preset=order.demoTradeDiscount===.4?'trade40':'trade20';
 return normalizeDemo({...defaults(business,preset),...remembered,...source,business,preset,explicitFields:[]});
}
