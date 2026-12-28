import React,{useState,useEffect} from 'react';
import {businesses,availableBusinesses,businessBlockReason} from './demoScenarios';
import {exceptionCases} from './demoExceptions';
import {service} from './service';
export function DemoExceptions({store,business:initialBusiness}){
 const [business,setBusiness]=useState(initialBusiness||'install');
 useEffect(()=>setBusiness(initialBusiness||'install'),[initialBusiness]);
 const o=service.getOrder(),conditions={orderType:o.special?'special':o.legacy?'legacy':'current',orderStatus:o.status},available=availableBusinesses(conditions),selected=available.some(([id])=>id===business)?business:available[0]?.[0];
 if(!available.length)return <section className="dc-section"><h3>异常与恢复</h3><p className="dc-scope">{businessBlockReason(conditions,business)}没有可模拟的新服务操作。</p>{store.fault&&<button className="button outline full" onClick={()=>service.clearDemoFault()}>解除</button>}</section>;
 return <section className="dc-section dc-rule-index"><h3>异常与恢复</h3><p>点击模拟直接显示所选异常，无需再提交或付款；保留订单及正在填写的资料，可在提示中重试。</p><label className="dc-field"><span>作用业务</span><select value={selected} onChange={e=>setBusiness(e.target.value)}>{available.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
 {store.fault&&<div className="dc-warning" role="status">{store.lastFault?.id===store.fault?'已触发：':'已设置：'}{exceptionCases.find(e=>e.id===store.fault)?.title} · {businesses.find(([id])=>id===store.faultScope)?.[1]||'所有业务'}<small>可在异常提示中重试，表单资料保持不变。</small></div>}
 {store.lastFault&&<div className={store.lastFault.resolved?'dc-feedback':'dc-warning'} role="status"><strong>{exceptionCases.find(e=>e.id===store.lastFault.id)?.title} · {store.lastFault.resolved?'已恢复成功':'已触发，等待恢复'}</strong><p>{store.lastFault.message}</p><small>{store.lastFault.resolved?'重试已成功，正常结果已保存；失败操作没有重复扣款或创建预约。':store.lastFault.outcome}</small></div>}
 {(store.fault||store.lastFault||store.demoUnavailableSlots?.length>0)&&<button className="button outline full" onClick={()=>service.clearDemoFault()}>解除</button>}
 {[...new Set(exceptionCases.map(c=>c.group))].map(group=><div key={group} className="dc-exception-group"><h4>{group}</h4>{exceptionCases.filter(c=>c.group===group).map(c=><article key={c.id}><div><strong>{c.title}</strong><span>{store.lastFault?.id===c.id?store.lastFault.resolved?'已恢复':'已触发':store.fault===c.id?'已设置':'可模拟'}</span></div><dl><dt>触发</dt><dd>{c.trigger}</dd><dt>页面提示</dt><dd>{c.message}</dd><dt>恢复</dt><dd>{c.recovery}</dd><dt>数据走向</dt><dd>{c.outcome}</dd></dl><button disabled={c.id==='partial'&&selected!=='move'||['slot-taken','no-slots','calendar'].includes(c.id)&&!['install','repair','move'].includes(selected)||c.id==='upload'&&selected==='warranty'} onClick={()=>window.dispatchEvent(new CustomEvent('demo-simulate-exception',{detail:{id:c.id,business:selected}}))}>模拟</button></article>)}</div>)}
 <p className="dc-scope">真实支付、库存锁定和上传服务尚未接入；这里验证界面提示、数据保留与重试流程。</p>
 </section>;
}
