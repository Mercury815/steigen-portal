import React from 'react';
import {DotsThree,BookOpen,DownloadSimple} from '@phosphor-icons/react';
import {CopyOrder} from './WarrantyExtension';
import {Button} from './components';
import {day,money} from './service';
import {canIssueReceipt} from './serviceReceipts';

export function OrderOverview({order,complete,onDetails,onReceipt,onGuide}){

 return <><div className="order-basic-info">
  <div className="order-basic-heading"><h2>{order.id}</h2><CopyOrder id={order.id}/><button className="order-more" type="button" aria-label="View order details" title="Order details" onClick={onDetails}><DotsThree size={23} weight="bold"/></button></div>
  <div className="order-basic-meta"><time dateTime={order.created}>{day(order.created.slice(0,10)).toLocaleDateString('en-SG',{day:'numeric',month:'short',year:'numeric'})}</time><p><strong>{order.special?'Steigen':order.model}</strong> {!order.special&&<span>{order.variant}</span>}</p></div>
 </div><div className="order-primary-files">{canIssueReceipt(order.price)&&<Button kind="outline" onClick={onReceipt}><DownloadSimple size={18}/>Receipt</Button>}<Button kind="outline" onClick={onGuide}><BookOpen size={18}/>User guide</Button></div></>;
}

export function OrderDetails({order,onEditNote}){const product=order.special?'Steigen':[order.model,order.variant].filter(Boolean).join(' · '),orderDate=day(order.created.slice(0,10)).toLocaleDateString('en-SG',{day:'numeric',month:'short',year:'numeric'});return <div className="utility order-details-modal"><h1>Order details</h1><div className="order-details-identity"><div><span>Order ID</span><strong>#{order.id}</strong></div><div><span>Product</span><strong>{product}</strong></div></div><div className="order-details-list"><div className="order-detail-row"><span>Order date</span><span className="detail-value">{orderDate}</span></div><div className="order-detail-row"><span>Actual payment</span><span className="detail-value">{money(order.price)}</span></div><div className="order-detail-row"><span>E-mail</span><span className="detail-value">{order.email}</span></div><div className="order-detail-row separated"><span>Phone Number</span><span className="detail-value">{order.address.phone||'Not provided'}</span></div><button type="button" className="order-detail-row separated order-note-row" aria-label="Edit note information" onClick={onEditNote}><span>Note information</span><span className="detail-value">{order.notes||'No notes added'}</span></button>{order.convertedFrom&&<div className="order-detail-row"><span>Trade-in order</span><span className="detail-value">#{order.convertedFrom}</span></div>}</div></div>;}
