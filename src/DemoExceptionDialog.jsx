import React from 'react';
import {WarningCircle,ArrowUpRight,WhatsappLogo} from '@phosphor-icons/react';
import {Modal,Button} from './components';
import {exceptionCases} from './demoExceptions';

const wording={
 calendar:['We couldn’t load the calendar','Retry'],
 'no-slots':['No available times','Choose another date'],
 'slot-taken':['This time was just taken','Choose another time'],
 payment:['Payment was not completed','Try again'],
 timeout:['We couldn’t confirm your booking','Try again'],
 partial:['We couldn’t secure both visits','Choose visit times'],
 upload:['Your file couldn’t be uploaded','Return to upload']
};
export function DemoExceptionDialog({failure,onRetry,onClose}){
 const item=exceptionCases.find(e=>e.id===failure.id),[title,action]=wording[failure.id];
 return <Modal label={title} className="demo-exception-modal" onClose={onClose}><div className="utility exception-report"><WarningCircle className="exception-report-icon" size={35}/><h1>{title}</h1><p role="alert">{item.message}</p>{['calendar','no-slots','upload'].includes(item.id)&&<p className="muted">Your details and any existing appointment are unchanged.</p>}<div className="exception-report-actions"><Button onClick={onRetry}>{action}</Button>{['calendar','no-slots'].includes(item.id)&&<a className="whatsapp-external-link" href="https://wa.me/6588330005" target="_blank" rel="noreferrer"><WhatsappLogo size={19}/>{item.id==='calendar'?'Report via WhatsApp':'Open WhatsApp'}<ArrowUpRight size={15}/></a>}</div></div></Modal>;
}
