const active=a=>['booked','pending','completed'].includes(a.status);
export function canEnterInstallationAddress(order){return order.installationStatus!=='complete'&&![...order.appointments,...order.past].some(a=>a.type==='install'&&active(a));}
export function hasServiceAddress(order){return !canEnterInstallationAddress(order);}
export function addressChangeProblem(order,type,form){
 const first=type==='install'&&canEnterInstallationAddress(order);
 const fixed=['postcode','street','building','buildingCode',...(first&&order.groupBuy?[]:['unit'])];
 if(type==='relocation')return ['postcode','street','building','buildingCode','unit'].some(k=>form.originAddress?.[k]!==order.address[k])?'Dismantling uses your current service address.':'';
 if(first&&!order.groupBuy)return '';
 return fixed.some(k=>form.address?.[k]!==order.address[k])?first?'Group Buy orders can only change the unit number.':'This appointment uses your current service address. Only relocation can change it.':'';
}
