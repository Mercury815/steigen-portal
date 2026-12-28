import {canIssueReceipt} from './serviceReceipts.js';
export async function buildOrderReceipt(order){
 if(!canIssueReceipt(order.price))throw Error('No receipt is issued when no payment was collected.');
 const {jsPDF}=await import('jspdf');
 const doc=new jsPDF({unit:'mm',format:'a4'});
 const total=`SGD ${Number(order.price).toFixed(2)}`;
 doc.setFont('helvetica','bold');doc.setFontSize(24);doc.text('Steigen',20,24);
 doc.setFontSize(17);doc.text('RECEIPT',190,24,{align:'right'});
 doc.setFont('helvetica','normal');doc.setFontSize(11);
 doc.text(`Receipt: RCT-${order.id}`,20,40);doc.text(`Order: #${order.id}`,20,47);
 doc.text(`Order date: ${order.created}`,20,54);
 doc.setFontSize(10);doc.text(`Email: ${order.email||'-'}`,20,67);
 doc.text(`Phone: ${order.address?.phone||'-'}`,20,74);
 const address=[order.address?.street,order.address?.unit,order.address?.postcode?`Singapore ${order.address.postcode}`:''].filter(Boolean).join(', ');
 doc.text(doc.splitTextToSize(address,170),20,81);
 doc.setDrawColor(210,220,232);doc.line(20,101,190,101);
 doc.setFont('helvetica','bold');doc.text('Description',20,110);doc.text('Qty',150,110);doc.text('Amount',190,110,{align:'right'});
 doc.setFont('helvetica','normal');doc.text(doc.splitTextToSize(`${order.model} - ${order.variant}`,115),20,123);doc.text('1',150,123);doc.text(total,190,123,{align:'right'});
 doc.line(20,142,190,142);doc.setFont('helvetica','bold');doc.setFontSize(13);doc.text('Total paid',20,154);doc.text(total,190,154,{align:'right'});
 doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(110,120,135);
 doc.text('Demo receipt - generated from this order. No real payment was processed.',20,182);
 return new Uint8Array(doc.output('arraybuffer'));
}

export async function downloadOrderReceipt(order){
 const bytes=await buildOrderReceipt(order);
 const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
 const link=document.createElement('a');link.href=url;link.download=`Steigen-receipt-${String(order.id).replace(/[^\w-]/g,'_')}.pdf`;
 document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
}

export async function buildServiceReceipt(order,receipt){
 if(!canIssueReceipt(receipt.total))throw Error('No receipt is issued when no payment was collected.');
 const {jsPDF}=await import('jspdf');const doc=new jsPDF({unit:'mm',format:'a4'});const clean=v=>String(v||'').replace(/[–—]/g,'-');
 doc.setFont('helvetica','bold');doc.setFontSize(24);doc.text('Steigen',20,24);doc.setFontSize(17);doc.text('RECEIPT',190,24,{align:'right'});doc.setFont('helvetica','normal');doc.setFontSize(11);
 doc.text(`Receipt: ${receipt.id}`,20,42);doc.text(`Order: #${receipt.orderId||order.id}`,20,50);doc.text(`Issued: ${receipt.issuedAt||receipt.date||'-'}`,20,58);
 doc.text(clean(`${receipt.model||order.model} - ${receipt.variant||order.variant}`),20,70);doc.text(clean(`Appointment: ${receipt.date||'-'} ${receipt.time||''}`),20,79);
 const a=receipt.address||order.address;doc.text(doc.splitTextToSize([a?.street,a?.unit,a?.postcode?`Singapore ${a.postcode}`:''].filter(Boolean).join(', '),170),20,88);
 doc.setDrawColor(210,220,232);doc.line(20,106,190,106);let y=119;
 for(const line of receipt.lines||[]){const lines=doc.splitTextToSize(clean(line.label),125);doc.text(lines,20,y);doc.text(`SGD ${Number(line.amount).toFixed(2)}`,190,y,{align:'right'});y+=Math.max(10,lines.length*6);}
 doc.line(20,y+2,190,y+2);doc.setFont('helvetica','bold');doc.text(receipt.total===0?'No payment required':'Total paid',20,y+14);doc.text(`SGD ${Number(receipt.total).toFixed(2)}`,190,y+14,{align:'right'});doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(110,120,135);doc.text('Demo receipt - no real payment was processed.',20,y+34);return new Uint8Array(doc.output('arraybuffer'));
}
export async function downloadServiceReceipt(order,receipt){const bytes=await buildServiceReceipt(order,receipt);const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));const link=document.createElement('a');link.href=url;link.download=`Steigen-receipt-${String(receipt.id).replace(/[^\w-]/g,'_')}.pdf`;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);}
