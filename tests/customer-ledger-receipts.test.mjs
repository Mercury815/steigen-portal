import test from 'node:test';import assert from 'node:assert/strict';
import {service,config} from '../src/service.js';
import {orderActivity} from '../src/orderActivity.js';
import {buildServiceReceipt} from '../src/orderReceipt.js';
config.delayMs=0;
test('free records retain amounts, while only paid transactions issue PDFs through changes and refunds',async()=>{
 service.scenario('new');const form={date:'2026-09-28',time:'9:00 am – 11:00 am',address:{...service.getOrder().address}};
 const first=await service.submit('install',form,'ledger-free');const free=structuredClone(first.appointments[0].receipts[0]);assert.equal(free.total,0);service.event('submit',first.appointments[0].id,{installationComplete:false});
 const paid=await service.submit('followup',{...form,time:'10:30 am – 12:00 pm'},'ledger-paid');const a=paid.appointments[0],original=structuredClone(a.receipts[0]);assert.equal(original.total,80);
 await service.submit('followup',{date:'2026-09-29',time:'10:30 am – 12:00 pm'},'ledger-change',a.id);assert.deepEqual(a.receipts[0],original);assert.equal(a.receipts[1].total,0);assert.equal(a.receipts[1].date,'2026-09-29');
 await service.editAppointment(a.id,{remarks:'Please use the side entrance.'});await service.cancel(a.id,{reason:'unavailable'});assert.deepEqual(a.receipts[0],original);assert.equal(a.refund.amount,80);
 const entries=orderActivity(service.getOrder());for(const title of ['Order placed','Extra installation booked','Extra installation rescheduled','Extra installation cancelled','Payment refunded','Appointment details updated'])assert.ok(entries.some(e=>e.title===title),title);const changed=entries.find(e=>e.title==='Extra installation rescheduled');assert.match(changed.lines[0],/2026-09-28/);assert.match(changed.lines[1],/2026-09-29/);assert.equal(changed.receipt.total,0);
 await assert.rejects(buildServiceReceipt(service.getOrder(),free),/No receipt is issued/);
 for(const receipt of [original]){const pdf=Buffer.from(await buildServiceReceipt(service.getOrder(),receipt)).toString('latin1');assert.ok(pdf.startsWith('%PDF-'));assert.match(pdf,new RegExp(`SGD ${receipt.total.toFixed(2)}`));assert.match(pdf,/RECEIPT/);assert.match(pdf,/Demo receipt/);if(!receipt.total)assert.match(pdf,/No payment required/);}
});
test('out-of-warranty current orders pay for repair visits; legacy orders remain free',()=>{
 service.scenario('installed');const o=service.getOrder();o.warranty.serviceEnd='2026-09-24';assert.equal(service.quote('repair').total,80);o.legacy=true;assert.equal(service.quote('repair').total,0);o.legacy=false;o.warranty.serviceEnd='2026-09-26';assert.equal(service.quote('repair').total,0);
});
test('trade replacement does not inherit original order receipt history',async()=>{
 service.scenario('new');const original=service.getOrder();const form={date:'2026-09-28',time:'9:00 am – 11:00 am',address:{...original.address}};const booked=await service.submit('install',form,'pre-trade');service.event('submit',booked.appointments[0].id,{installationComplete:true});const trade=await service.submit('trade',{model:'halo-grey',address:{...original.address}},'ledger-trade');const replacement=service.getSnapshot().orders.find(o=>o.id===trade.newOrder);assert.deepEqual(replacement.receipts,[]);assert.equal(original.receipts.length,2);assert.equal(replacement.closedAt,undefined);
});
test('shared relocation payment appears once and invalid historical booking timestamps are not presented as facts',async()=>{
 service.scenario('installed');const o=service.getOrder();const destination={...o.address,street:'456 Example Avenue',postcode:'560123'};await service.submit('relocation',{originAddress:{...o.address},address:destination,date:'2026-09-28',time:'9:00 am – 11:00 am',date2:'2026-09-29',time2:'11:00 am – 1:00 pm',moveDays:'different'},'shared-receipt');const entries=orderActivity(o);assert.equal(entries.filter(e=>e.receipt?.total===300).length,1);const old=entries.find(e=>e.id==='past-1-booked');assert.equal(old.at,null);
});
