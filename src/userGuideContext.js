export function guideModel(order){
 const name=String(order.model||'').toLowerCase();
 return /\bhalo\b/.test(name)?'halo':/\bsolar\b/.test(name)?'solar':null;
}

export function guideRepairTarget(order,selectedModel){
 const model=guideModel(order);
 if(!model||selectedModel!==model||order.status!=='active'||order.installationStatus!=='complete')return null;
 const appointment=(order.appointments||[]).find(a=>a.type==='repair'&&['booked','pending'].includes(a.status));
 return appointment?{type:'appointment',appointment}:{type:'repair'};
}

export function userGuideUrl(order){
 const model=guideModel(order),params=new URLSearchParams({embed:'1'});
 if(model){
  params.set('model',model);params.set('original',model);
  const target=guideRepairTarget(order,model);
  if(target)params.set('service',target.type==='appointment'?'view':'book');
 }
 return '/guides/guide.html?'+params;
}
