// Instructions recovered from the user's previously read Remote Help HTML.
// Answers describe customer observations; they do not diagnose the machine.
export const isKnownRemoteType=remoteType=>['halo','evo','solar','exalt'].includes(remoteType);
export const isRepairRemoteChoice=remoteType=>isKnownRemoteType(remoteType)||remoteType==='missing';
export const remoteIndicator=remoteType=>({halo:'green',solar:'blue',exalt:'blue'})[remoteType]||null;
export const needsBatteryRetest=(remoteType,answers)=>isKnownRemoteType(remoteType)&&remoteType!=='evo'&&answers.battery==='unlit';
export const selfCheckSteps=[
 {id:'battery',title:'Check the remote’s battery',options:[['lit','It lights up'],['unlit','Nothing lights up']]},
 {id:'power',title:'Make sure the power switch is on',options:[['working','Remote works now'],['not_working','Still not working']]},
 {id:'restart',title:'Restart the system and listen for a beep',options:[['beep','I heard a beep'],['no_beep','No beep']]},
 {id:'pairing',title:'Pair the remote again',solarOnly:true,options:[['paired','Double beep · paired'],['not_paired','No double beep']]},
];
export const applicableSelfChecks=remoteType=>remoteType==='missing'?[]:selfCheckSteps.filter(step=>!step.solarOnly||!remoteType||remoteType==='solar').map(step=>step.id==='battery'&&remoteType==='evo'?{...step,title:'Does your Steigen beep?',options:[['lit','I heard a beep'],['unlit','No beep']]}:step);
export function initialSelfCheckIndex(remoteType,answers={}){
 const steps=applicableSelfChecks(remoteType);
 const index=steps.findIndex(step=>!step.options.some(([value])=>value===answers[step.id])||step.id==='battery'&&needsBatteryRetest(remoteType,answers)&&!['lit','unlit'].includes(answers.batteryAfterReplacement));
 return index<0?steps.length:index;
}
export const areSelfChecksComplete=(remoteType,answers={})=>isRepairRemoteChoice(remoteType)&&initialSelfCheckIndex(remoteType,answers)===applicableSelfChecks(remoteType).length;
export function normalizeSelfChecks(remoteType,answers={}){
 return {...Object.fromEntries(applicableSelfChecks(remoteType).filter(step=>step.options.some(([value])=>value===answers[step.id])).map(step=>[step.id,answers[step.id]])),...(needsBatteryRetest(remoteType,answers)&&['lit','unlit'].includes(answers.batteryAfterReplacement)?{batteryAfterReplacement:answers.batteryAfterReplacement}:{})};
}
