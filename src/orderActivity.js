import {appointmentReceipts} from './serviceReceipts.js';
const serviceName=a=>a.type==='followup'?'Extra installation':a.purpose||({repair:'Repair',install:'Installation',shifting:'Shifting'})[a.type]||'Appointment';
export function orderActivity(order){const entries=[{id:'placed',title:'Order placed',at:order.created,lines:[`${order.model} · ${order.variant}`],orderReceipt:true}];
 for(const a of [...new Map([...(order.appointments||[]),...(order.past||[])].map(a=>[a.id,a])).values()]){
  const changes=(a.history||[]).filter(h=>h.action==='rescheduled'),receipts=appointmentReceipts(order,a),booking=receipts[0];
  const bookedAt=a.createdAt&&(!a.completedAt||a.createdAt<=a.completedAt)?a.createdAt:null;
  entries.push({id:`${a.id}-booked`,title:`${serviceName(a)} booked`,at:bookedAt,lines:[`${changes[0]?.oldDate||a.date} · ${changes[0]?.oldTime||a.time}`],appointment:a,receipt:booking});
  for(const [i,h] of changes.entries()){const next=changes[i+1];entries.push({id:`${a.id}-change-${i}`,title:`${serviceName(a)} rescheduled`,at:h.at,lines:[`From ${h.oldDate} · ${h.oldTime}`,`To ${h.newDate||next?.oldDate||a.date} · ${h.newTime||next?.oldTime||a.time}`],appointment:a,receipt:receipts.find(r=>r.id===h.receiptId)});}
  for(const [i,h] of (a.history||[]).entries())if(h.action==='updated')entries.push({id:`${a.id}-update-${i}`,title:'Appointment details updated',at:h.at,lines:[h.message||'Remarks and attachments updated.'],appointment:a});
  if(a.status==='completed')entries.push({id:`${a.id}-complete`,title:`${serviceName(a)} completed`,at:a.completedAt||a.date,lines:[a.result||'Visit completed.'],appointment:a});
  if(a.status==='cancelled'){entries.push({id:`${a.id}-cancelled`,title:`${serviceName(a)} cancelled`,at:a.cancellation?.at,lines:[a.cancellation?.label,a.cancellation?.details].filter(Boolean),appointment:a});if(a.refund)entries.push({id:`${a.id}-refund`,title:a.refund.status==='refunded'?'Payment refunded':'Refund pending',at:a.refund.at,lines:[`S$${Number(a.refund.amount).toFixed(2)}${a.refund.demo?' · Demo refund':''}`],appointment:a});}
 }
 for(const r of order.receipts||[])if(!r.appointmentIds?.length)entries.push({id:`receipt-${r.id}`,title:r.type==='warranty'?'On-site service extended':r.type==='parts'?'Repair parts confirmed':'Payment confirmed',at:r.issuedAt,lines:r.lines.map(l=>l.label),receipt:r});
 for(const [i,e] of (order.customerUpdates||[]).entries())entries.push({id:`order-update-${i}`,title:e.title,at:e.at,lines:e.lines||[]});
 if(order.fulfilledAt)entries.push({id:'fulfilled',title:'Order fulfilled',at:order.fulfilledAt,lines:[]});
 if(order.status!=='active')entries.push({id:'closed',title:order.status==='converted'?'Order traded in':'Order refunded',at:order.closedAt,lines:[order.convertedTo?`Replacement order ${order.convertedTo}`:'Order services closed.']});
 const seenReceipts=new Set();for(const entry of entries){if(!entry.receipt)continue;if(seenReceipts.has(entry.receipt.id)){entry.receipt=undefined;entry.lines.push('Included in the linked service booking.');}else seenReceipts.add(entry.receipt.id);}
 return entries.map((e,i)=>({...e,sequence:i})).sort((a,b)=>(b.at||'').localeCompare(a.at||'')||b.sequence-a.sequence);
}
