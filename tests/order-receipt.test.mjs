import test from 'node:test';
import assert from 'node:assert/strict';
import {buildOrderReceipt} from '../src/orderReceipt.js';
import {service,config} from '../src/service.js';

test('traded-in order receipt remains a PDF for the original purchase',async()=>{
 config.delayMs=0;service.scenario('installed');
 const original=service.getOrder();
 const trade=await service.submit('trade',{model:'halo-grey',address:{...original.address}},'receipt-trade');
 service.selectOrder(trade.newOrder);
 const bytes=await buildOrderReceipt(original),pdf=Buffer.from(bytes).toString('latin1');
 assert.ok(pdf.startsWith('%PDF-'));
 assert.match(pdf,/%%EOF/);assert.match(pdf,/RECEIPT/);assert.match(pdf,/RCT-SS11511390005/);
 assert.match(pdf,/SGD 1149\.00/);assert.doesNotMatch(pdf,/SGD 919\.20/);
 assert.match(pdf,/Demo receipt/);
 assert.ok(!pdf.includes(`Order: #${trade.newOrder}`));
});

test('zero-value imported orders have no invoice PDF',async()=>{
 service.scenario('special');assert.equal(service.getOrder().price,0);
 await assert.rejects(buildOrderReceipt(service.getOrder()),/No receipt is issued/);
});
