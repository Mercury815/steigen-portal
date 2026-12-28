import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';

test('customer history views render every console completion with working detail targets',async()=>{
 const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
 try{
  const {service}=await server.ssrLoadModule('/src/service.js');
  const {Utility}=await server.ssrLoadModule('/src/Utility.jsx');
  const {DemoPanel}=await server.ssrLoadModule('/src/DemoPanel.jsx');
  const {OrderHistory}=await server.ssrLoadModule('/src/OrderHistory.jsx');
  service.scenario('progress');
  const historical=renderToStaticMarkup(React.createElement(OrderHistory,{open(){}}));
  assert.doesNotMatch(historical,/Upcoming|All updates|Receipts<\/summary>/);
  assert.equal((historical.match(/class="history-appointment"/g)||[]).length,2);
  assert.equal((historical.match(/Download receipt<\/button>/g)||[]).length,1);
  assert.match(historical,/S\$0.00/);
  for(const [scenario,type,initial] of [['progress','installation',2],['repair','repair',0]]){
   service.scenario(scenario);
   if(scenario==='repair')service.event('demo-pay-parts');
   for(let click=1;click<=3;click++){
    const target=service.getDemoAppointments()[0];
    service.event('submit',target.id);
    const html=renderToStaticMarkup(React.createElement(Utility,{modal:{type:`${type}-history`},open(){},close(){},notify(){}}));
    assert.equal((html.match(/class="history-record"/g)||[]).length,initial+click);
    assert.doesNotMatch(html,/No appointments yet/);
    const records=type==='repair'?service.getRepairHistory():service.getInstallationHistory();
    for(const appointment of records){
     const details=renderToStaticMarkup(React.createElement(Utility,{modal:{type:'appointment',appointment},open(){},close(){},notify(){}}));
     assert.match(details,/Completed|complete|Preparation|Follow up required/);
     assert.match(details,/Singapore|Postal Code/);
    }
    const panel=renderToStaticMarkup(React.createElement(DemoPanel,{initialTab:'run',store:service.getSnapshot(),onClose(){},notify(){},closeModal(){}}));
    assert.match(panel,/<button[^>]*>提交<\/button>/);
   }
  }
 }finally{await server.close();}
});

test('free visits and free changes keep amounts but only original positive charges remain downloadable after refund',async()=>{
 const server=await createServer({configLoader:'runner',server:{middlewareMode:true,hmr:false},appType:'custom'});
 try{
  const {service,config}=await server.ssrLoadModule('/src/service.js');config.delayMs=0;
  const {OrderHistory}=await server.ssrLoadModule('/src/OrderHistory.jsx');
  const {OrderOverview}=await server.ssrLoadModule('/src/OrderOverview.jsx');
  const render=()=>renderToStaticMarkup(React.createElement(OrderHistory,{open(){}}));
  service.scenario('installed');assert.match(render(),/S\$0.00/);assert.doesNotMatch(render(),/Download receipt/);
  const order=service.getOrder(),form={address:{...order.address},date:'2026-09-30',time:'9:00 am – 10:30 am'};
  const booking=await service.submit('followup',form,'paid-history'),visit=booking.appointments[0];
  await service.submit('followup',{date:'2026-10-01',time:form.time},'free-change-history',visit.id);
  await service.cancel(visit.id,{reason:'unavailable'});
  const html=render();assert.match(html,/Refunded/);assert.match(html,/S\$80.00/);assert.match(html,/S\$0.00/);
  assert.equal((html.match(/Download receipt<\/button>/g)||[]).length,1);
  service.scenario('special');const overview=renderToStaticMarkup(React.createElement(OrderOverview,{order:service.getOrder()}));assert.doesNotMatch(overview,/>Receipt</);assert.match(overview,/User guide/);
 }finally{await server.close()}
});
