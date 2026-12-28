import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';

test('console setup, rules and exceptions expose the same eligible order options',async()=>{
 const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true}});
 try{
  const {DemoPanel}=await server.ssrLoadModule('/src/DemoPanel.jsx');
  const {DemoExceptions}=await server.ssrLoadModule('/src/DemoExceptions.jsx');
  const {service}=await server.ssrLoadModule('/src/service.js');
  const {defaults}=await server.ssrLoadModule('/src/demoScenarios.js');
  const render=(initialTab='setup')=>renderToStaticMarkup(React.createElement(DemoPanel,{store:service.getSnapshot(),initialTab,onClose(){},notify(){},closeModal(){},onOpen(){}}));
  for(const [source,blocked] of [['current',[]],['legacy',[]],['special',['安装','延保','以旧换新']]]){
   service.scenario('installed');service.loadDemo({...defaults('repair'),orderType:source,explicitFields:['orderType']});
   const html=render();assert.equal((html.match(/class="dc-order-question"/g)||[]).length,6);
   assert.equal((html.match(/>加载<\/button>/g)||[]).length,0);assert.doesNotMatch(html,/class="dc-current"/);
   for(const name of ['安装','维修','搬家／移位','延保','以旧换新']){
    const pattern=new RegExp('<button[^>]*>'+name+'</button>');
    if(blocked.includes(name))assert.doesNotMatch(html,pattern);else assert.match(html,pattern);
   }
   const exception=renderToStaticMarkup(React.createElement(DemoExceptions,{store:service.getSnapshot(),business:'warranty'}));
   for(const name of blocked)assert.doesNotMatch(exception,new RegExp('<option[^>]*>'+name+'</option>'));
   if(source==='special')assert.match(render('rules'),/disabled=""[^>]*title="特殊 SKU 旧订单仅支持维修、移位和搬家。"/);
  }
  service.loadDemo({...defaults('repair'),orderStatus:'refunded',explicitFields:['orderStatus']});
  const closed=render();assert.doesNotMatch(closed,/选择演示起点|更多条件/);assert.match(closed,/订单已退款/);
  const exceptions=renderToStaticMarkup(React.createElement(DemoExceptions,{store:service.getSnapshot(),business:'repair'}));
  assert.doesNotMatch(exceptions,/>模拟<\/button>/);assert.match(exceptions,/没有可模拟的新服务操作/);
 }finally{await server.close()}
});
