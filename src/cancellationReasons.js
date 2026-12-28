export const cancellationReasons=[
 ['home-not-ready','My home isn’t ready'],
 ['unavailable','I’m unavailable'],
 ['building-access','Building access issue'],
 ['no-longer-needed','I no longer need this visit'],
 ['other','Other']
];
export function cancellationReason(input={}){
 const found=cancellationReasons.find(([id])=>id===input.reason);
 if(!found)throw Error('Please select a cancellation reason.');
 const details=typeof input.details==='string'?input.details.trim():'';
 if(found[0]==='other'&&!details)throw Error('Please describe your cancellation reason.');
 return {reason:found[0],label:found[1],details:found[0]==='other'?details:''};
}
