// Each new repair captures a fresh restart observation; remote choice is remembered per order.
export const isKnownRemoteType=remoteType=>['halo','evo','solar','exalt'].includes(remoteType);
export const isRepairRemoteChoice=remoteType=>isKnownRemoteType(remoteType)||remoteType==='missing';
export const remoteIndicator=remoteType=>({halo:'green',solar:'blue',exalt:'blue'})[remoteType]||null;
// Kept for compatibility with older display components; battery questions are retired.
export const needsBatteryRetest=()=>false;
export const selfCheckSteps=[{id:'restart',title:'Restart the system and listen for a beep',options:[['beep','I heard a beep'],['no_beep','No beep']]}];
export const applicableSelfChecks=()=>selfCheckSteps;
export function initialSelfCheckIndex(remoteType,answers={}){return ['beep','no_beep'].includes(answers.restart)?1:0;}
export const areSelfChecksComplete=(remoteType,answers={})=>isRepairRemoteChoice(remoteType)&&initialSelfCheckIndex(remoteType,answers)===1;
export function normalizeSelfChecks(remoteType,answers={}){return ['beep','no_beep'].includes(answers.restart)?{restart:answers.restart}:{};}
export function getSavedRepairRemote(order){
 if(!order)return '';
 const scoped=order.repairRemoteTypes?.[order.deviceId];
 if(isRepairRemoteChoice(scoped))return scoped;
 if(isRepairRemoteChoice(order.repairRemoteType)&&(!order.repairRemoteDeviceId||!order.deviceId||order.repairRemoteDeviceId===order.deviceId))return order.repairRemoteType;
 const repairs=[...(order.appointments||[]),...(order.past||[])].filter(a=>a.type==='repair'&&isRepairRemoteChoice(a.remoteType)&&(!a.deviceId||!order.deviceId||a.deviceId===order.deviceId)).sort((a,b)=>String(b.createdAt||b.completedAt||b.date||'').localeCompare(String(a.createdAt||a.completedAt||a.date||'')));
 return repairs[0]?.remoteType||'';
}
