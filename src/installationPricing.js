export function installationBase(order,type){
 if(type==='followup')return 80;
 if(type!=='install')return 0;
 return order.installationStatus==='complete'||[...order.appointments,...order.past].some(a=>['install','followup'].includes(a.type)&&a.status!=='cancelled')?80:0;
}
export function demoInstallationPayment(visit){
 if(!['install','followup'].includes(visit.type))return visit;
 const base=visit.type==='followup'?80:0,saturday=new Date(visit.date+'T12:00:00+08:00').getUTCDay()===6;
 return {...visit,paid:base+(saturday?20:0),serviceFeePaid:base,saturdayPaid:saturday};
}
