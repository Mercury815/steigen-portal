import test from 'node:test';import assert from 'node:assert/strict';
import {service} from '../src/service.js';import {defaults} from '../src/demoScenarios.js';
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {createServer} from 'vite';
test('converted and refunded transitions clear trade-only state without changing order history or purchase',()=>{
 for(const startingPoint of ['trade20','trade-booked']){
  service.scenario('installed');const initial=structuredClone(service.getOrder());
  service.loadDemo({...defaults('trade',startingPoint),orderStatus:'converted',explicitFields:['orderStatus']});
  for(const status of ['refunded','converted','refunded','active','converted','refunded']){
   service.loadDemo({...defaults('trade','trade20'),orderStatus:status,explicitFields:['orderStatus']},{incremental:true});const o=service.getOrder();
   assert.equal(o.id,initial.id);assert.equal(o.status,status);assert.equal(o.price,initial.price);assert.deepEqual(o.past,initial.past);
   if(status==='converted'){assert.ok(o.convertedTo);assert.equal(service.getLinkedTradeOrders().length,2);}
   else{assert.equal(o.convertedTo,undefined);assert.equal(o.tradeUsed,false);assert.equal(o.tradeAwaitingInstallation,false);assert.equal(service.getLinkedTradeOrders().length,1);}
  }
 }
});
test('refund page suppresses new-order actions even with stale trade data',async()=>{
 const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true}});
 try{const {ArchivedOrder}=await server.ssrLoadModule('/src/Utility.jsx');service.scenario('installed');const order={...service.getOrder(),status:'refunded',convertedTo:'SHOULD-NOT-APPEAR',tradeAwaitingInstallation:true};
 const html=renderToStaticMarkup(React.createElement(ArchivedOrder,{order,onGuide(){},onHistory(){},onNewOrder(){}}));assert.match(html,/This order has been refunded/);assert.doesNotMatch(html,/SHOULD-NOT-APPEAR|New order|Go to new order|book your installation|Warranty|Manage services/);assert.match(html,/Download receipt/);assert.match(html,/Order history/);
 }finally{await server.close();}
});
