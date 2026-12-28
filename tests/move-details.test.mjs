import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';

test('shifting and both relocation schedules retain complete, visit-specific details',async()=>{
 const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
 try{
  const {service,config}=await server.ssrLoadModule('/src/service.js');
  const {Utility}=await server.ssrLoadModule('/src/Utility.jsx');
  config.delayMs=0;
  const render=a=>renderToStaticMarkup(React.createElement(Utility,{modal:{type:'appointment',appointment:a},open(){},close(){},notify(){}}));
  for(const type of ['shifting','same','different']){
   service.scenario('installed');
   const origin={...service.getOrder().address},destination={...origin,postcode:'560123',street:'123 ANG MO KIO AVENUE 6',unit:'#09-11'};
   const form={address:type==='shifting'?origin:destination,originAddress:origin,date:'2026-09-28',time:'9:00 am – 11:00 am',date2:'2026-09-29',time2:'11:00 am – 1:00 pm',moveDays:type,remarks:'Customer remark',originRemarks:'Dismantling remark',installationRemarks:'Reinstallation remark',photos:[],originPhotos:[],installationPhotos:[]};
   if(type==='different'){
    form.time=service.getSlots({date:form.date,type:'relocation',buildingCode:origin.buildingCode}).find(s=>s.available).time;
    form.time2=service.getSlots({date:form.date2,type:'relocation',buildingCode:destination.buildingCode}).find(s=>s.available).time;
   }
   const booking=await service.submit(type==='shifting'?'shifting':'relocation',form,`detail-${type}`);
   for(const a of booking.appointments){
    const pending=render(a);
    assert.match(pending,/Change date or time/);
    if(type!=='shifting')assert.match(pending,/In progress/);
    assert.doesNotMatch(pending,/Completion time not recorded|Shifting Result|Relocation Result/);
    const completed=service.event('submit',a.id);
    completed.result='Visit completed successfully';
    completed.resultPhotos=[{id:'result',name:'Completion photo',url:'/result.jpg',type:'image/jpeg'}];
    service.getOrder().address={...destination,street:'NEW CURRENT ADDRESS'};
    const html=render(completed);
    assert.match(html,/Postal Code/);
    assert.match(html,/Completed/);
    assert.match(html,/Visit completed successfully/);
    assert.match(html,/View service result: Completion photo/);
    assert.doesNotMatch(html,/NEW CURRENT ADDRESS|Change date or time/);
    assert.match(html,/Relocation info/);
    assert.match(html,/Remark/);
    assert.doesNotMatch(html,/Installation Method|Relocation addresses|Remarks &amp; photos/);
    if(type!=='shifting'){
     const reinstall=a.purpose==='Reinstallation';
     assert.match(html,new RegExp(reinstall?'Installation Address':'Historical Address'));
     assert.match(html,new RegExp(reinstall?'Installation Result':'Relocation Result'));
     assert.match(html,new RegExp(reinstall?'Relocation\\(Installation\\) Detail':'Relocation\\(Dismantle\\) Detail'));
     assert.match(html,new RegExp(reinstall?'123 ANG MO KIO AVENUE 6':'16B UPPER CIRCULAR ROAD'));
     assert.doesNotMatch(html,new RegExp(reinstall?'16B UPPER CIRCULAR ROAD':'123 ANG MO KIO AVENUE 6'));
     assert.match(html,/Download receipt info 1/);
     assert.equal(a.receipts[0].id,booking.id);
     assert.equal(a.receipts[0].total,300);
     assert.equal(a.receipts[0].address.street,destination.street);

     assert.match(html,new RegExp(a.remarks));
    }
   }
   if(type==='shifting')assert.match(render(service.getInstallationHistory().find(a=>a.type==='shifting')),/Shifting Detail/);
   const missing=render({id:'old',type:type==='shifting'?'shifting':'relocation',status:'completed',date:'2026-09-28'});
   assert.match(missing,/Completion time not recorded/);
   assert.match(missing,/Address not recorded/);
   assert.match(missing,/No service result files available/);
  }
 }finally{await server.close();}
});
