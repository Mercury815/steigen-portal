import React,{useState,useRef} from 'react';
import {FlatBooking} from './FlatBooking';
import {RescheduleFlow} from './RescheduleFlow';
import {WarrantyExtension} from './WarrantyExtension';
import {TradeRedirect} from './ReviewUpdates';
import {postInstallRequired} from './repairPolicy';
import {service,money} from './service';
import {Button,Notice,PartsList,downloadReceipt,useDialogBusy} from './components';

export function Flow(props){
 if(postInstallRequired(service.getOrder(),props.type))return <Notice>Complete installation before booking other services.</Notice>;
 if(props.type==='warranty')return <WarrantyExtension onClose={props.onClose}/>;
 if(props.type==='trade')return <TradeRedirect close={props.onClose}/>;
 if(props.existing?.status==='booked')return <RescheduleFlow existing={props.existing} onClose={props.onClose}/>;
 if(['install','followup','repair','relocation','shifting'].includes(props.type))return <FlatBooking {...props}/>;
 if(props.type==='parts')return <PartsCheckout onClose={props.onClose}/>;
 return <Notice>This service is not available.</Notice>;
}

function PartsCheckout({onClose}){
 const order=service.getOrder(),[review,setReview]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[result,setResult]=useState(null),key=useRef(crypto.randomUUID());useDialogBusy(busy);
 const confirm=async()=>{if(busy)return;setBusy(true);setError('');try{setResult(await service.submit('parts',{},key.current));}catch(e){setError(e.message);}finally{setBusy(false);}};
 if(result)return <div className="success-view"><h1>Your parts are confirmed</h1><p>{result.total>0?`${money(result.total)} paid`:'No payment required'}</p><Notice>Your technician can continue your repair.</Notice>{result.total>0&&<Button kind="outline" onClick={()=>downloadReceipt(order,result)}>Download receipt</Button>}<Button onClick={onClose}>Done</Button></div>;
 return <><header className="flat-booking-header"><h1>{review?'Review repair parts':'Your repair parts'}</h1><p>{order.model} · Order {order.id}</p></header><div className="flat-booking"><PartsList parts={order.parts}/><Notice>{order.parts?.total===0?'These parts are covered. No payment is required.':'Confirm payment for these parts so your technician can continue the repair.'}</Notice><div className="price-total"><strong>Total to pay</strong><strong>{money(order.parts?.total||0)}</strong></div>{error&&<Notice tone="red"><span role="alert">{error}</span></Notice>}</div><footer className="flat-booking-footer"><div className="booking-actions">{review&&<Button kind="outline" disabled={busy} onClick={()=>setReview(false)}>Back</Button>}<Button className="full" disabled={busy||!order.parts} onClick={review?confirm:()=>setReview(true)}>{busy?'Confirming…':review?order.parts?.total>0?`Pay ${money(order.parts.total)} & confirm`:'Confirm':'Continue'}</Button></div>{review&&<small className="muted">Test payment · no money will be taken.</small>}</footer></>;
}
