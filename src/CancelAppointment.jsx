import {useDialogBusy} from './components';
import React,{useState} from 'react';
import {service,formatDate,money,appointmentWithin72Hours} from './service';
import {Button,Field,Notice} from './components';
import {cancellationReasons} from './cancellationReasons';

export function CancellationSummary({appointment}){
 const record=appointment.cancellation;if(!record)return null;
 const paid=typeof appointment.paid==='number'?appointment.paid:null;
 return <section className="cancellation-summary"><h3>Cancelled appointment</h3><dl className="cancellation-record"><div><dt>Booked</dt><dd>{appointment.createdAt?formatDate(appointment.createdAt.slice(0,10)):'Not recorded'}</dd></div><div><dt>Cancelled</dt><dd>{record.at?formatDate(record.at.slice(0,10)):'Not recorded'}</dd></div>{paid!==null&&<div><dt>Paid</dt><dd>{money(paid)}</dd></div>}</dl>{appointment.refund&&<Notice tone="green">{appointment.refund.status==='refunded'?'Refunded':'Refund pending'} · {money(appointment.refund.amount)}{appointment.refund.demo&&<small> · Demo refund</small>}</Notice>}{appointment.cancellationFee&&<Notice tone="red">Cancellation fee retained · 100% · {money(appointment.cancellationFee.amount)}. No refund was issued.</Notice>}<h3>Cancellation reason</h3><p>{record.label}</p>{record.details&&<p>{record.details}</p>}</section>;
}
export function CancelAppointment({appointment,onKeep,onCancelled}){
 const [reason,setReason]=useState(''),[details,setDetails]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useDialogBusy(busy);
 const valid=!!reason&&(reason!=='other'||!!details.trim());const latePaid=appointment.paid>0&&appointmentWithin72Hours(appointment);const refundEligible=['followup','repair'].includes(appointment.type)&&appointment.serviceFeePaid>0&&!latePaid;
 const submit=async()=>{setBusy(true);setError('');try{await service.cancel(appointment.id,{reason,details});onCancelled()}catch(e){setError(e.message)}finally{setBusy(false)}};
 return <div className="cancel-confirm"><Notice tone={latePaid?'red':'amber'}>{latePaid?'This paid appointment starts within 72 hours. Cancelling retains 100% of the amount paid as a cancellation fee. No refund will be issued and no additional payment is required.':<>Cancel this appointment? {appointment.group?'Both linked relocation visits will be cancelled. ':''}The reserved time will be released. {refundEligible?'Your payment will be refunded.':appointment.paid>0?'Your paid amount will not be refunded after cancellation.':'No payment was taken; there is no refund.'}</>}</Notice><Field label="Reason *"><select aria-label="Cancellation reason" required value={reason} disabled={busy} onChange={e=>{setReason(e.target.value);setError('')}}><option value="">Select a reason</option>{cancellationReasons.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></Field>{reason==='other'&&<Field label="Details *"><textarea aria-label="Cancellation details" required rows={3} value={details} disabled={busy} onChange={e=>{setDetails(e.target.value);setError('')}} placeholder="Tell us why you need to cancel"/></Field>}{error&&<p role="alert" className="error-text">{error}</p>}{latePaid&&<p className="muted cancellation-fee-note">Cancellation fee: 100% of the paid amount.</p>}<Button kind="danger" className="full" disabled={busy||!valid} onClick={submit}>{busy?'Cancelling…':'Cancel'}</Button><Button kind="outline" className="full" disabled={busy} onClick={onKeep}>Keep</Button></div>;
}
