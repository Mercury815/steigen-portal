import {isSentosa,isCondo,propertySlots} from './propertyRules.js';
import {demoInstallationPayment} from './installationPricing.js';
// Synthetic review fixtures, separate from production business rules.
import {repairCoverage} from './repairPolicy.js';
export const businesses=[['install','安装'],['repair','维修'],['move','搬家／移位'],['warranty','延保'],['trade','以旧换新']];
export const scenarios={
 install:[['install-new','首次安装 · 未预约'],['install-booked','首次安装 · 已预约'],['install-followup','安装未结束 · 未预约下次上门'],['install-next','安装未结束 · 已预约下次上门'],['install-window','已安装 · 30 天内'],['install-lastday','已安装 · 第 30 天'],['install-closed','已安装 · 第 31 天'],['install-existing','第 31 天 · 已有预约']],
 repair:[['repair-new','尚未申请维修'],['repair-booked','已预约维修'],['repair-parts','维修配件 · 等待用户付款'],['repair-completed','维修已完成']],
 move:[['move-shifting','同址移位 · 尚未预约'],['move-new','跨址搬家 · 尚未预约'],['move-booked','已有移位／搬家预约']],
 warranty:[['warranty-new','尚未购买延保'],['warranty-owned','已购买延保']],
 trade:[['trade20','换购优惠 20%'],['trade40','换购优惠 40%'],['trade-booked','已预约换新']]
};
export function businessBlockReason(d,business){
 if(d.orderStatus!=='active')return d.orderStatus==='converted'?'原订单已换购，服务已关闭；请在推进页切换新订单。':'订单已退款，服务已关闭。';
 if(d.orderType==='special'&&['install','warranty','trade'].includes(business))return '特殊 SKU 旧订单仅支持维修、移位和搬家。';
 if(business&&d.installationStatus&&d.installationStatus!=='complete'&&business!=='install'&&!(d.orderType==='special'&&['repair','move'].includes(business))&&!(d.installationMethod==='delivery'&&['move','trade'].includes(business)))return 'Complete installation before booking other services.';
 if(['warranty','trade'].includes(business)&&d.orderType==='special')return '特殊 SKU 旧订单仅支持维修、移位和搬家。';
 if(business==='install'&&d.orderType==='special')return '特殊旧订单不支持安装业务。';
 return '';
}
export const availableBusinesses=d=>businesses.filter(([id])=>!businessBlockReason(d,id));
export const availableScenarios=d=>d.orderStatus!=='active'?[]:(scenarios[d.business]||[]).map(([id,label])=>[id,id==='repair-parts'?(['both','parts'].includes(d.coverage)?'维修配件 · 保修内免费':d.partsPayment==='paid'?'维修配件 · 已付款':label):label]);
export const scenarioTitle=d=>d.preset==='trade-booked'?'已预约换新':d.orderStatus!=='active'?(d.orderStatus==='converted'?'已换购 · 原订单':'已退款 · 原订单'):availableScenarios(d).find(([id])=>id===d.preset)?.[1]||'自定义场景';
export const orderConditionKeys=['orderType','groupBuy','superGroupBuy','groupBuyRank','orderStatus','housing','installationMethod'];
export const housingAddresses={
 sentosaHouse:{postcode:'098000',street:'SENTOSA · DEMO ADDRESS',building:'Sentosa',buildingCode:'SENTOSA_HOUSE'},
 hdb:{postcode:'123456',street:'456 Example Avenue',building:'Example Residences',buildingCode:'R01',number:'456'},
 nonHdb:{postcode:'058414',street:'16B UPPER CIRCULAR ROAD',building:'JGP@UCR',buildingCode:'R02',number:'16B'},
 sentosaCondo:{postcode:'098001',street:'SENTOSA CONDO · DEMO ADDRESS',building:'Sentosa Condo',buildingCode:'SENTOSA_CONDO'},
 condo:{postcode:'058414',street:'16B UPPER CIRCULAR ROAD',building:'JGP@UCR',buildingCode:'CONDO',number:'16B'}
};
export const demoHousingAddress=(housing,current={})=>({...current,...housingAddresses[housing]});
export function changeDemoScenario(current,business,preset=defaults(business).preset,remembered={}){
 if(preset==='trade-done')preset='trade-booked';
 const next={...defaults(business,preset),...remembered,business,preset};
 const sharedKeys=orderConditionKeys;
 for(const key of sharedKeys)next[key]=current[key];
 next.explicitFields=[...new Set([...(remembered.explicitFields||[]).filter(key=>!sharedKeys.includes(key)),...(current.explicitFields||[]).filter(key=>sharedKeys.includes(key))])];
 // This starting point necessarily closes the original order; other switches never reopen it.
 if(['trade-done','trade-booked'].includes(preset)){next.orderStatus='converted';next.explicitFields=[...new Set([...next.explicitFields,'orderStatus'])];}
 return normalizeDemo(next);
}
export function defaults(business='install',preset=scenarios[business]?.[business==='repair'?1:0]?.[0]){
 if(preset==='trade-done')preset='trade-booked';
 if(!scenarios[business]?.some(([id])=>id===preset))throw Error('请选择有效的业务和场景。');
 return {business,preset,timing:'ahead',repairPolicy:'new',repairPeriod:'custom',specialWarrantyEnd:'',coverage:preset==='repair-parts'?'service':'both',eligibility:'eligible',shiftingAge:'within',housing:'nonHdb',groupBuy:false,superGroupBuy:false,groupBuyRank:null,installationMethod:'standard',stock:'ready',moveType:'relocation',moveDays:'different',moveStage:'booked',orderType:'current',orderStatus:['trade-done','trade-booked'].includes(preset)?'converted':'active',partsPayment:'pending',explicitFields:[]};
}
export function normalizeDemo(input){
 if(input.preset==='trade-done')input={...input,preset:'trade-booked'};
 const d={...defaults(input.business,input.preset),...input};if(!Array.isArray(d.explicitFields))throw Error('无效的场景条件。');
 // Payment history belongs to the appointment, not a selectable demo condition.
 delete d.saturdayPaid;d.explicitFields=d.explicitFields.filter(key=>key!=='saturdayPaid');
 if(['incoming','unknown'].includes(d.stock))d.stock='none';
 const enums={repairPolicy:['old','new'],repairPeriod:['custom','under2','twoToFive','over5'],timing:['ahead','exact','near'],coverage:['both','parts','service','neither'],eligibility:['eligible','lastday','closed'],shiftingAge:['within','lastday','closed'],housing:['hdb','nonHdb','condo','sentosaHouse','sentosaCondo'],stock:['ready','none'],moveType:['shifting','relocation'],moveDays:['same','different'],moveStage:['booked','dismantled','complete'],orderType:['current','legacy','special'],orderStatus:['active','converted','refunded'],partsPayment:['pending','paid'],installationMethod:['standard','delivery']};
 for(const [key,values] of Object.entries(enums))if(!values.includes(d[key]))throw Error('无效的场景条件：'+key);
 if(typeof d.groupBuy!=='boolean')throw Error('无效的购买方式。');
 if(typeof d.superGroupBuy!=='boolean')d.superGroupBuy=false;
 if(d.groupBuyRank!==null&&d.groupBuyRank!==undefined&&(!Number.isInteger(Number(d.groupBuyRank))||Number(d.groupBuyRank)<1))throw Error('无效的团购排名。');
 if(d.orderType!=='current'){d.groupBuy=false;d.explicitFields=[...new Set([...d.explicitFields,'groupBuy'])];}
 if(!d.groupBuy){d.superGroupBuy=false;d.groupBuyRank=null;}
 if(['trade-done','trade-booked'].includes(d.preset))d.orderStatus='converted';
 const available=availableBusinesses(d);
 if(d.orderStatus==='active'&&!available.some(([id])=>id===d.business)){d.business=available[0][0];d.preset=defaults(d.business).preset;}
 if(d.business==='repair'&&d.orderType==='legacy'&&!d.explicitFields.includes('repairPolicy'))d.repairPolicy='old';
 if(d.business!=='repair'){d.coverage='both';d.repairPeriod='custom';d.specialWarrantyEnd='';}
 else {if(d.orderType==='special'){d.repairPolicy='old';d.repairPeriod='custom';if(!d.specialWarrantyEnd)d.coverage='neither';}if(d.repairPeriod!=='custom')d.coverage=repairCoverage(d.repairPolicy,d.repairPeriod);if(d.repairPolicy==='old'&&['parts','service'].includes(d.coverage))d.coverage='neither';}
 if(d.preset!=='repair-parts')d.partsPayment='pending';
 else if(['both','parts'].includes(d.coverage))d.partsPayment='paid';
 if(!['install-new','install-booked'].includes(d.preset))d.stock='ready';
 if(d.business==='warranty'&&d.preset==='warranty-new'&&d.orderType!=='current')d.eligibility='closed';
 if(d.business!=='warranty'||d.preset!=='warranty-new'){d.eligibility='eligible';d.explicitFields=d.explicitFields.filter(key=>key!=='eligibility');}
 if(d.business!=='move'){d.moveStage='booked';d.moveDays='different';d.moveType='relocation';}
 if(d.preset==='move-shifting')d.moveType='shifting';
 if(d.preset==='move-new')d.moveType='relocation';
 if(d.moveType==='shifting'&&d.moveStage==='dismantled')d.moveStage='booked';
 if(d.moveType==='shifting')d.moveDays='different';
 if(!(d.business==='move'&&(d.preset==='move-shifting'||d.preset==='move-booked'&&d.moveType==='shifting'))){d.shiftingAge='within';d.explicitFields=d.explicitFields.filter(key=>key!=='shiftingAge');}
 if(!['install-booked','install-next','repair-booked','repair-parts','move-booked'].includes(d.preset))d.timing='ahead';
 return d;
}
const plus=(date,n)=>new Date(new Date(date+'T12:00:00+08:00').getTime()+n*86400000).toISOString().slice(0,10);
export function buildDemoState(base,input,now){
 const d=normalizeDemo(input),s=structuredClone(base),o=s.orders[0],today=now.slice(0,10),later=plus(today,3);
 s.demo=d;s.scenario=d.preset;s.lastResult=null;s.transactions=[];s.events=[];
 const photo=(id)=>({id,name:'演示服务结果',url:'/assets/reference1.jpg',type:'image/jpeg',source:'technician',demo:true});
 const visit=(id,type,purpose,date=later,time='9:00 am – 11:00 am',addr=o.address)=>({id,taskId:id,orderId:o.id,type,purpose,date,time,address:{...addr},status:'booked',operational:'Booked',audit:'none',remarks:'演示预约：请在上门前联系。',photos:[],paid:0,serviceFeePaid:0,saturdayPaid:false,createdAt:now,history:[]});
 const finished=(a,stage)=>({...a,status:'completed',operational:'Done',audit:'approved',completedAt:a.date+'T12:00:00+08:00',completedAddress:{...a.address},resultPhotos:[photo(a.id+'-result')],...(stage?{installationStage:stage,followup:stage!=='complete'}:{})});
 o.address=demoHousingAddress(d.housing,o.address);
 o.created=plus(today,-15);o.installed=plus(today,-1);o.installationStatus='complete';o.past=[finished(visit('demo-original','install','Installation',o.installed),'complete')];o.appointments=[];o.parts=null;
 o.groupBuy=!!d.groupBuy;o.superGroupBuy=!!d.superGroupBuy;o.groupBuyRank=d.groupBuyRank==null?null:Number(d.groupBuyRank);o.installationMethod=d.installationMethod;o.deliveryOnly=d.installationMethod==='delivery';
 if(o.groupBuy){o.warranty.serviceYears=o.superGroupBuy&&o.groupBuyRank<=10?6:5;o.warranty.partsYears=o.superGroupBuy&&o.groupBuyRank<=10?3:2;}
 o.demoSupply={status:d.stock,availableFrom:null};
 if(d.orderType!=='current'){o.legacy=true;o.special=d.orderType==='special';o.model='Steigen';o.variant=o.special?'':'Original system';o.created=d.orderType==='special'?'2016-05-01':'2021-06-12';o.warranty={serviceYears:2,partsYears:5,nonMotorYears:2,extended:false};}
 const timed=a=>{const hours={ahead:96,exact:72,near:48}[d.timing],at=new Date(new Date(now).getTime()+hours*3600000+8*3600000);a.date=at.toISOString().slice(0,10);const h=at.getUTCHours(),m=String(at.getUTCMinutes()).padStart(2,'0');a.time=`${h%12||12}:${m} ${h>=12?'pm':'am'} – ${(h+2)%12||12}:${m} ${h+2>=12?'pm':'am'}`;return a;};
 if(d.business==='install'){
  const windowDays={'install-window':10,'install-lastday':30,'install-closed':31,'install-existing':31}[d.preset];
  if(windowDays!==undefined){o.installed=plus(today,-windowDays);o.installationStatus='complete';o.past=[finished(visit('demo-original','install','Installation',o.installed),'complete')];if(d.preset==='install-existing')o.appointments=[timed(visit('demo-extra','followup','Installation'))];}
  else {o.installed=null;o.installationStatus='unbooked';o.past=[];}
  if(['install-followup','install-next'].includes(d.preset)){
   o.installationStatus='in-progress';o.multiVisit=true;
   o.past=[finished(visit('demo-preparation','install','Installation',plus(today,-7)),'preparation'),finished(visit('demo-followup','followup','Installation',plus(today,-2)),'followup')];
  }
  if(['install-booked','install-next'].includes(d.preset)&&!(d.orderType==='special'&&d.preset==='install-booked')){o.appointments=[timed(visit('demo-install',d.preset==='install-next'?'followup':'install','Installation'))];if(d.preset==='install-booked')o.installationStatus='booked';}
  if(d.installationMethod==='delivery'){o.installed=null;o.fulfilledAt=null;o.installationStatus='unbooked';o.appointments=[];o.past=[];}
 }
 if(d.business==='repair'){
  o.repairPolicy=d.repairPolicy;o.warranty.serviceYears=d.groupBuy?(d.superGroupBuy&&d.groupBuyRank<=10?6:5):2;o.warranty.partsYears=d.groupBuy?(d.superGroupBuy&&d.groupBuyRank<=10?3:2):5;o.warranty.nonMotorYears=d.repairPolicy==='old'?2:undefined;
  o.warranty.serviceEnd=plus(today,['both','service'].includes(d.coverage)?365:-1);o.warranty.partsEnd=plus(today,['both','parts'].includes(d.coverage)?1095:-1);
  if(d.repairPeriod!=='custom'){o.installed=plus(today,-({under2:365,twoToFive:1096,over5:2192}[d.repairPeriod]));const end=years=>{const at=new Date(o.installed+'T12:00:00+08:00');at.setUTCFullYear(at.getUTCFullYear()+years);return at.toISOString().slice(0,10)};o.warranty.serviceEnd=end(2);o.warranty.partsEnd=end(d.repairPolicy==='old'?2:5);}
  if(d.orderType==='special'){o.price=0;o.specialSkuImported=true;o.repairPolicy='old';if(d.specialWarrantyEnd){o.warranty.serviceEnd=d.specialWarrantyEnd;o.warranty.partsEnd=d.specialWarrantyEnd;}else{o.warranty.serviceEnd=plus(today,-1);o.warranty.partsEnd=plus(today,-1);}}
  const data={serialNumber:'HG7-204418',remoteType:'solar',selfChecks:{battery:'lit',power:'not_working',restart:'beep',pairing:'paired'},repairDescription:'机器运行时出现异响，请检查风扇。',question:'机器运行时出现异响，请检查风扇。',remarks:'机器运行时出现异响，请检查风扇。'};
  // Use customer adapter answer IDs (remote IDs are lower-case).
  o.past.unshift({...finished(visit('demo-repair-history','repair','Repair service',plus(today,-5))),...data,result:'已检查连接并完成测试。'});
  if(d.preset!=='repair-new'){const tripPaid=d.orderType!=='current'||d.repairPolicy==='old'||['both','service'].includes(d.coverage)?0:80;o.appointments=[{...timed(visit('demo-repair','repair','Repair service')),...data,paid:tripPaid,serviceFeePaid:tripPaid}];}
  if(d.preset==='repair-completed'){o.past.unshift(finished({...o.appointments[0],date:plus(today,-1),time:'9:00 am – 12:00 pm'}));o.appointments=[];}
  if(d.preset==='repair-parts'){
   const covered=d.orderType==='special'?!!d.specialWarrantyEnd&&d.specialWarrantyEnd>=today:['both','parts'].includes(d.coverage),price=covered?0:120;
   o.parts={status:covered?'paid':d.partsPayment==='paid'?'paid':'awaiting-payment',items:[{name:'Replacement lifting motor',quantity:1,price}],total:price};
   // Parts-only coverage still has an uncovered trip; a quoted covered part needs no customer confirmation.
  }
 }
 if(d.business==='warranty'){
  if(d.orderType==='current'&&d.eligibility==='closed')o.created=plus(today,-91);
  if(d.orderType==='current'&&d.eligibility==='lastday')o.created=plus(today,-90);
  if(d.preset==='warranty-owned'){o.warranty.extended=true;o.warranty.serviceYears=5;}
 }
 if(d.business==='move'){
  o.installed=plus(today,-({within:1,lastday:30,closed:31}[d.shiftingAge]));
  o.past=[finished(visit('demo-original','install','Installation',o.installed),'complete')];
 }
 if(d.business==='move'&&d.preset==='move-booked'){
  if(d.moveType==='shifting')o.appointments=[timed(visit('demo-shift','shifting','Shifting (Same address)'))];
  else {
   const dest={...o.address,postcode:'789012',street:'789A Sample Road',building:'Sample Residences',unit:'#03-12',buildingCode:'R01'},group='demo-move';
   const first=timed(visit('demo-dismantle','relocation','Dismantling'));
   const start=new Date(new Date(now).getTime()+8*3600000).getUTCHours()+2,clock=h=>`${h%12||12}:00 ${h>=12?'pm':'am'}`;
   const second=visit('demo-reinstall','relocation','Reinstallation',d.moveDays==='same'?first.date:plus(first.date,7),d.moveDays==='same'?`${clock(start)} – ${clock(start+2)}`:'1:30 pm – 3:30 pm',dest);
   o.appointments=[first,second].map(a=>({...a,group,moveDays:d.moveDays,originAddress:{...o.address},destinationAddress:{...dest},receipts:[{id:'demo-move-receipt',orderId:o.id,total:300,lines:[{label:'Relocation',amount:300}]}]}));
  }
  const done=d.moveStage==='complete'?o.appointments.length:d.moveStage==='dismantled'?1:0;
  o.past.unshift(...o.appointments.slice(0,done).map(a=>finished(a)));o.appointments=o.appointments.slice(done);
  if(d.moveStage==='complete'){o.latestRelocation=today;const last=o.past.find(a=>a.purpose==='Reinstallation');if(last)o.address={...last.address};}
 }
 if(d.business==='trade'){o.created=d.preset==='trade40'?'2022-06-12':'2024-06-12';}
 if(d.orderStatus==='refunded'){o.status='refunded';o.appointments.forEach(a=>a.status='cancelled');}
 if(d.orderStatus==='converted'){
  const discount=o.created>='2021-06-01'&&o.created<='2022-12-31'?.4:.2;
  const next={...structuredClone(o),id:'DEMO-NEW',created:today,price:Math.round(o.price*(1-discount)*100)/100,discount,convertedFrom:o.id,status:'active',installed:null,installationStatus:'unbooked',appointments:[],past:[],parts:null,tradeUsed:false,groupBuy:false,legacy:false,special:false,multiVisit:false,warranty:{serviceYears:2,partsYears:5,extended:false},demoSupply:{status:'ready',availableFrom:null}};
  if(d.preset==='trade-booked')o.tradeAwaitingInstallation=true;next.fulfilledAt=null;delete next.convertedTo;o.status='converted';o.tradeUsed=true;o.convertedTo=next.id;o.appointments.forEach(a=>a.status='cancelled');s.orders.push(next);
 }
 // Historical addresses keep their own building type, including independent relocation destinations.
 for(const a of o.appointments)if(isSentosa(a.address?.buildingCode)||isCondo(a.address?.buildingCode)){const slots=propertySlots(a.address.buildingCode);a.time=slots.find(s=>s.time===a.time)?.time||slots[0].time;}o.appointments=o.appointments.map(demoInstallationPayment);o.past=o.past.map(demoInstallationPayment);o.fulfilledAt=o.installed?`${o.installed}T00:00:00+08:00`:null;return s;
}
export function expectedDemo(input){
 const d=normalizeDemo(input),show=[],hide=[],steps=[];
 if(d.preset==='repair-completed')return {show:['Book a repair：可再次申请','History：已完成维修、独立详情、金额和小票下载'],hide:['Repair completed 状态块','My appointments 中的已完成预约'],fees:['完成记录保留该次实际金额；首次安装与维修费用分别计算。'],steps:['打开 History 查看完成记录；页面不另设维修完成提示。']};
 if(d.preset==='trade-booked')return {show:['原订单已换购页面、详情、Receipt 和 History','提示：请到新订单预约上门安装','Go to new order 入口'],hide:['原订单所有服务及保修','自动生成的换新安装预约'],fees:['原订单金额及历史保留，新订单首次安装按正常规则预约。'],steps:['原订单显示服务已关闭；进入新订单后由用户预约安装。']};
 if(d.orderStatus!=='active')return {show:['原订单详情、原订单 Receipt',...(d.orderStatus==='converted'?['控制台的新旧订单入口']:[])],hide:['新建安装、维修、延保及换购入口'],steps:[d.orderStatus==='converted'?'查看原订单；可在控制台切换到新订单。':'查看退款原订单详情、Receipt 和 History；不显示关联新订单。'],fees:['关闭原订单服务不会改变原订单购买金额。']};
 if(d.business==='install'){
  show.push('Installation appointments',...(['install-booked','install-next'].includes(d.preset)?['下次预约、改期、备注与图片入口']:['安装预约入口']),...(['install-followup','install-next'].includes(d.preset)?['Preparation 和 Follow up required 历史记录']:[]));
  hide.push('Installation（安装完成信息）');if(['install-booked','install-next'].includes(d.preset))show.push('Book appointment · +$80：已有预约时仍可新增');
  steps.push('在用户页面完成预约；控制台选择本次是否结束安装，再提交。','未结束：新增一次历史；结束：切换 Installation，保修按 Fulfill 起算。');
 }else if(d.business==='repair'){
  show.push('Warranty','History：过往维修的独立详情',d.preset==='repair-new'?'Book a repair：问题 → 遥控器自检 → 日期 → 确认':'已有维修预约及 Book a repair 新增入口');
  if(d.preset==='repair-parts')show.push(['both','parts'].includes(d.coverage)?'免费配件自动确认，无付款入口':d.partsPayment==='paid'?'配件已付款，可提交完成':'配件报价和付款入口；付款前禁止提交维修完成');
  steps.push('查看或填写维修申请；查看历史；提交完成后核对新增记录。');
 }else if(d.business==='move'){
  show.push('Installation 和完整安装历史',d.preset==='move-booked'?'本次移位／搬家的独立预约及记录':'Relocate my current device');
  steps.push(d.preset==='move-shifting'?'打开同址移位预约表单。':'拆机、新址安装分开记录；可分别查看、改期及提交结果。');
 }else if(d.business==='warranty'){
  show.push(d.preset==='warranty-owned'?'Extended 状态，5 年上门及配件保障':d.eligibility==='closed'?'现有保修；延保购买期限已过':'S$299 延保购买入口');
  if(d.preset==='warranty-owned'||d.eligibility==='closed')hide.push('购买延保入口');
  steps.push('查看保障范围、开始／截止日期；可购买时完成确认并核对更新。');
 }else{show.push(`换购优惠 ${d.preset==='trade40'?'40%':'20%'}`,'换购确认弹窗及外部购买页入口（链接待配置）');steps.push('确认换购提示；提供购买链接后携带优惠外跳。成功购买后才关闭原订单。');}
 if(d.business==='install'&&['install-window','install-lastday','install-closed','install-existing'].includes(d.preset)){show.splice(0,show.length,'Installation 和安装历史',d.preset==='install-existing'?'已有预约：查看、改期、取消':d.preset==='install-closed'?'第 31 天申请窗口已关闭':'Book another appointment · S$80');hide.splice(0,hide.length,...(['install-closed','install-existing'].includes(d.preset)?['新增安装预约入口']:[]));steps.splice(0,steps.length,'窗口按当前日期判断新增资格；服务日期按正常日历选择，可以晚于第 30 天。');}
 const fees=[];
 if(['install','move'].includes(d.business))fees.push(`改期条件：${{ahead:'超过 72 小时，改期费 S$0',exact:'刚好 72 小时，改期费 S$0',near:'不足 72 小时，每次改期费 S$80'}[d.timing]}；追加安装预约适用相同改期规则。`);
 if(d.business==='repair'&&d.preset!=='repair-new')hide.push('当前维修尚未完成：不显示 Repair completed 摘要；过往记录保留在历史入口');
 if(d.business==='repair')fees.push(`上门：${['both','service'].includes(d.coverage)||d.repairPolicy==='old'||['legacy','special'].includes(d.orderType)?'S$0':'S$80／次'}；配件：${['both','parts'].includes(d.coverage)?'保修涵盖，无需付款':'需另行报价，付款后才可完成维修'}。维修本身改期不收 72 小时改期费。`);
 if(d.business==='install')fees.push('新增申请窗口：安装后第 30 天仍可申请，第 31 天起禁止新增；日历服务日期不按此窗口截断，已有预约仍可管理。');
 if(d.business==='install')fees.push('首次安装 S$0；追加上门 S$80；适用的周六附加费 S$20 单独计算。');
 if(d.installationMethod==='delivery'){
  show.push('仅送货：不包含安装；涉及换购、移位或搬家时显示相同提示');
  fees.push('仅送货不可预约安装；由运营 Fulfill 确认保修起始时间，Fulfill 后才开启维修、移位、搬家和延保等其他服务。');
  if(d.business==='install')hide.push('安装预约入口');
 }
 if(d.groupBuy)fees.push('团购订单标准保修：配件 6 年、上门 3 年；延保后两项均为 6 年。延保价格 S$299，购买期仍为安装后 30 天。');
 if(d.business==='move')fees.push(d.preset==='move-shifting'||d.moveType==='shifting'?(d.orderType==='special'?'特殊 SKU 旧订单同址移位收费 S$100。':'同址移位固定收费 S$100。'):'搬家两次上门共 S$300；适用的周六费用按既有规则计算。');
 if(['install','move'].includes(d.business))fees.push('周六附加费按预约的实际付款记录判断：同一任务已缴费，正常改期不重复收取；尚未缴费且改至适用的周六时，收取 S$20。周六附加费与 72 小时改期费分别计算。');
 if(d.business==='warranty')fees.push('延保 S$299，将上门服务从 2 年延长到 5 年；配件仍为 5 年。90 天购买期限从订单日期计算。');
 if(d.business==='trade')fees.push('以符合条件的 Shopify 原订单创建时间（新加坡日期）判定：2021-06-01 至 2022-12-31 含首尾两天，优惠 40%；其他日期优惠 20%。');
 if(d.business==='install'&&d.stock!=='ready')fees.push('无库存，暂不展示可约时段；用户端不显示到货日期。');
 if(d.groupBuy)show.push('Group Buy 标识；编辑原订单地址时邮编和楼宇锁定，仅单元号可修改；新址及换购新订单不受此限制');
 if(d.orderType==='special'&&d.business==='install'&&['install-new','install-booked'].includes(d.preset)){show.splice(0,show.length,'特殊旧订单的保修及维修入口');hide.push('首次安装入口及首次安装预约');steps.splice(0,steps.length,'特殊订单不能预约首次安装；可切换维修业务演示后续服务。');}
 return {show,hide,steps,fees};
}
export const ruleRoutes=[
 {title:'安装、到访记录与完成安装',business:'install',preset:'install-next',action:'提交未结束／结束安装，查看安装历史',result:'Preparation / Follow up required；结束后显示 Installation，；保修按后台 Order Fulfill 起算',status:'可交互'},
 {title:'已有待处理安装预约',business:'install',preset:'install-next',action:'保留当前预约，再新增一次预约',result:'预约入口持续开放；每次预约独立保留，可分别改期、取消',status:'可交互'},
 {title:'72 小时改期边界',business:'install',preset:'install-booked',condition:'timing',action:'分别选择超过／刚好／不足 72 小时，修改日期',result:'S$0 / S$0 / S$80；最终费用以确认页为准',status:'可交互'},
 {title:'维修自检与序列号',business:'repair',preset:'repair-new',action:'Self-check → Details → Date & time → Review & pay',result:'遥控器必选；Solar 四题、其他三题；序列号与问题描述必填',status:'可交互'},
 {title:'上门与配件分别判断保修',business:'repair',preset:'repair-parts',action:'调整保修范围，查看维修费用及配件付款',result:'免费配件自动确认；付费配件等待用户付款',status:'可交互'},
 {title:'拆机与新址安装独立记录',business:'move',preset:'move-booked',action:'调整进度，分别提交与查看两个阶段',result:'每次上门独立详情、地址快照、结果与 Receipt',status:'可交互'},
 {title:'延保购买资格',business:'warranty',preset:'warranty-new',action:'选择期限内／超过期限，查看购买入口',result:'订单起算 90 天；超期隐藏入口；购买后上门服务变为 5 年',status:'可交互'},
 {title:'20%／40% 换购及新旧订单',business:'trade',preset:'trade40',action:'选择优惠档位，完成换购，控制台切换订单',result:'旧订单关闭服务、保留 Receipt；新订单有独立安装和保修',status:'可交互'},
 {title:'退款订单',business:'repair',preset:'repair-booked',patch:{orderStatus:'refunded'},action:'明确将当前订单切换为已退款',result:'原预约取消，服务入口关闭，保留订单信息',status:'可交互'},
 {title:'预售、库存与可约日期',business:'install',preset:'install-new',action:'选择现货／已确认到货日／未确认到货日',result:'日历过滤；到货日为演示值，未连接实际仓库',status:'本地模拟'},
 {title:'区域排期、连续时段与实际库存同步',business:'install',preset:'install-new',action:'查阅细节说明中的预售、连续时段要求',result:'现有日历有住宅类型及连续时段逻辑；区域人力、实时库存联动未实现',status:'部分实现'},
 {title:'真实付款、邮件、扫码及外部系统',business:'repair',preset:'repair-new',action:'检查表单、付款确认、模拟邮件入口',result:'二维码使用相机识别；支付与邮件为模拟，未连接 Shopify / Acuity',status:'外部集成未实现'},
 {title:'付款失败、超时、时段冲突、上传异常',business:'install',preset:'install-new',tab:'exceptions',action:'异常 → 选择业务 → 模拟，按触发条件完成操作，再按恢复提示重试',result:'保留已填内容、不重复扣款／预约；可核对已触发、待恢复、恢复成功',status:'可交互模拟'}
];

export function routeForRequirement(group,label){
 const text=group+' '+label;
 if(/换新|换购|已转换/.test(label))return {...ruleRoutes.find(r=>r.business==='trade')};
 if(/退款/.test(label))return ruleRoutes.find(r=>r.title==='退款订单');
 if(/配件|维修|自检|遥控/.test(label))return {...ruleRoutes.find(r=>r.business==='repair'),preset:/配件/.test(label)?'repair-parts':'repair-new'};
 if(/保修|加保|延保/.test(text))return {...ruleRoutes.find(r=>r.business==='warranty')};
 if(/搬迁|移位|搬家|拆装/.test(text))return {...ruleRoutes.find(r=>r.business==='move')};
 return {...ruleRoutes.find(r=>r.business==='install'),preset:/改期|72/.test(label)?'install-booked':'install-new'};
}
export function requirementMeta(group,label,source){
 const route=routeForRequirement(group,label);
 let status='可交互核对',action=route.action;
 if(/演示预设/.test(source))status='演示暂定值';
 if(/安装方式变更|安装方式费用变更|客户照片与参考图/.test(label)){status='部分旧规则已被后续要求替代';action='当前首次安装仅标准安装；客户上传保留，不恢复复杂安装或参考图选择。';}
 if(/连续时段/.test(label))status='部分实现：未连接实际技师排期';
 if(/最早可预约/.test(label)){status='部分实现：可选日期需手动核对';action='打开安装日历，查看日期与时段；当前不保证自动定位最近可约日期。';}
 if(/邮编变更依赖/.test(label)){status='部分实现；安装方式选择已移除';action='修改地址后核对现有时段；不恢复已删除的复杂安装和参考图功能。';}
 if(/默认地址来源|地址选择与 Unit/.test(label))status='本地地址样例，未连接实际查询';
 if(/旧订单同步|保修日期来源/.test(label)){status='外部同步未接入';action='使用旧订单预设查看本地结果；Shopify 同步与运营保修覆盖尚未接入。';}
 if(/加保购买资格/.test(label))action='延保 → 尚未购买 → 调整 90 天内／第 90 天／超过期限 → 加载，核对入口。';
 if(/同址移位资格/.test(label)){route.business='move';route.preset='move-shifting';action='同址移位 → 调整距安装完成日期 → 加载 → 查看费用。';}
 if(/已转换订单|换新与新旧订单/.test(label)){route.business='trade';route.preset='trade-booked';action='已预约换新 → 推进，切换原订单和新订单，核对服务入口及 Receipt。';}
 if(/换购优惠/.test(label))status='规则已确认';
 if(/邮件/.test(label)){status='本地路由模拟；真实邮件未接入';action='推进 → 邮件，模拟打开已有预约的改期页或未预约的安装页；不发送邮件。';}
 if(/测量预约/.test(label)){status='未在用户端提供完整交互';action='仅查看要求；不新增测量场景或虚假操作按钮。';}
 if(/预售产品/.test(label))status='本地日期过滤，未连接实际库存';
 if(/取消后重约/.test(label)){status='部分实现；实际退款流程未接入';action='已预约 → 用户端详情 → 取消，再重新预约；核对已付服务费和周六费用，付费追加安装取消后显示已退费，其他退款由运营处理。';}
 if(/预约失败与重试|无时段与上传失败/.test(label)){status='可交互模拟';action='打开控制台「异常」，按预约可用性、支付、提交、上传分类模拟，再按提示恢复。';route.tab='exceptions';}
 if(/会话与外部集成/.test(label)){status='外部服务未接入';action='数据与支付均为会话内模拟；真实 Shopify、Acuity 和邮件尚未接入。';}
 return {route,status,action};
}
