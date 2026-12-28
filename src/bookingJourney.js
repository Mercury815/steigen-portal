// Customer pages recovered from the latest supplied Portal-demo source.
// Editors are returnable subviews, not additional compulsory booking pages.
export function bookingJourney(type,{moveDays='different',total=0}={}){
 if(type==='repair')return ['report','remote','checks','date','details','review'];
 if(type==='relocation')return ['route','move-details','date',...(moveDays==='different'?['reinstall']:[]),'review'];
 if(type==='shifting')return ['route','move-details','date','review'];
 return ['date','details','review',...(total>0?['payment']:[])];
}
