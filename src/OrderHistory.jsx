import React,{useState} from 'react';
import {DownloadSimple} from '@phosphor-icons/react';
import {service,formatDate,money} from './service';
import {appointmentReceipts,canIssueReceipt} from './serviceReceipts';
import {downloadServiceReceipt} from './orderReceipt';
import {Badge} from './components';

export function OrderHistory({open}){
 const order=service.getOrder();
 const all=[...new Map([...order.appointments,...order.past].map(a=>[a.id,a])).values()];
 const past=all.filter(a=>!['booked','pending'].includes(a.status)).sort((a,b)=>b.date.localeCompare(a.date));
 return <div className="utility order-ledger">
  <h1>Order history</h1><p className="muted">{order.model} · Order {order.id}</p>
  {[['Past and cancelled',past]].map(([title,rows])=><section key={title}>
   <h3 className="history-group">{title} · {rows.length}</h3>
   {!rows.length&&<p className="empty">No appointments</p>}
   {rows.map(a=><article className="history-appointment" key={a.id}>
    <button className="unified-history-row" onClick={()=>open('appointment',{appointment:a})}>
     <strong>{a.type==='followup'?'Extra installation':a.purpose||a.type}</strong>
     <span>{formatDate(a.date)}<small>{a.time}</small></span>
     <Badge tone={a.refund?.status==='refunded'?'green':a.status==='cancelled'?'grey':'blue'}>{a.refund?.status==='refunded'?'Refunded':a.status==='booked'?'Booked':a.status==='completed'?'Completed':a.status==='cancelled'?'Cancelled':a.status==='failed'?'Failed':'Pending'}</Badge>
    </button>
    <div className="history-receipts" aria-label="Appointment amounts and receipts">
     {appointmentReceipts(order,a).map((r,i)=><div key={r.id}>
      <span className="history-receipt-amount"><small>{i?'Additional transaction':'Amount'}</small><strong>{money(r.total)}</strong></span>
      {canIssueReceipt(r.total)&&<ReceiptButton label={`Download receipt ${r.id}`} download={()=>downloadServiceReceipt(order,r)}/>}
     </div>)}
    </div>
   </article>)}
  </section>)}
 </div>;
}

function ReceiptButton({label,download}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 return <span className="history-receipt-download"><button type="button" className="text-link" aria-label={label} disabled={busy} onClick={async()=>{setBusy(true);setError('');try{await download()}catch{setError('Receipt unavailable. Please try again.')}finally{setBusy(false)}}}><DownloadSimple size={16}/>{busy?'Preparing…':'Download receipt'}</button>{error&&<small role="alert">{error}</small>}</span>;
}
