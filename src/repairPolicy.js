// Order source follows the original system's launch; repair charging is independent.
export const SERVICE_START='2026-06-01';
export const REPAIR_START='2025-12-12';
export function orderSource(created,special=false){return special?'special':created?.slice(0,10)>=SERVICE_START?'current':'legacy';}
export function repairPolicy(order){return order.special?'old':order.repairPolicy||((order.created||'')<REPAIR_START?'old':'new');}
export function repairTripFree(order,serviceActive){return order.special||order.legacy||repairPolicy(order)==='old'||serviceActive;}
export function repairCoverage(policy,period){return period==='under2'?'both':period==='twoToFive'&&policy==='new'?'parts':'neither';}
export function postInstallRequired(order,type){if(order.deliveryOnly||order.installationMethod==='delivery')return !['install','followup'].includes(type)&&!order.fulfilledAt;return !['install','followup'].includes(type)&&!(order.special&&['repair','relocation','shifting','parts'].includes(type))&&order.installationStatus!=='complete';}
