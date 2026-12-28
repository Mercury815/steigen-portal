import test from 'node:test';import assert from 'node:assert/strict';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {createServer} from 'vite';
import {service,config} from '../src/service.js';import {defaults} from '../src/demoScenarios.js';
test('special onsite service is lifetime independent of expiry, start and parts coverage',()=>{
 for(const end of ['2000-01-01','2099-01-01']){service.scenario('special');service.loadDemo({...defaults('repair','repair-parts'),orderType:'special',specialWarrantyEnd:end,explicitFields:['orderType','specialWarrantyEnd']});const o=service.getOrder();o.fulfilledAt=null;o.warranty.start=null;o.warranty.serviceEnd='2000-01-01';const w=service.warranty();assert.equal(w.serviceLifetime,true);assert.equal(w.serviceActive,true);assert.equal(w.serviceEnd,null);assert.equal(w.partsEnd,end);assert.equal(service.quote('repair',{date:'2099-12-31'}).total,0);assert.equal(o.parts.total,end<config.now.slice(0,10)?120:0);}
 service.scenario('installed');assert.equal(service.warranty().serviceLifetime,false);assert.ok(service.warranty().serviceEnd);
});
test('lifetime coverage displays Active with no finite term or expiry even without start date',async()=>{
 const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true}});try{const {WarrantyCoverage}=await server.ssrLoadModule('/src/components.jsx');const html=renderToStaticMarkup(React.createElement(WarrantyCoverage,{label:'On-site service',years:2,start:null,end:null,active:true,lifetime:true}));assert.match(html,/Lifetime/);assert.match(html,/Active/);assert.doesNotMatch(html,/Expired|Not started|Until|2 years/);}finally{await server.close();}
});
