import React,{useState} from 'react';

// Names and year ranges read from the supplied Steigen Remote Help reference.
export const remoteTypes=[
 {id:'halo',name:'Halo series',years:'2026 to now',cue:'Glass panel with a small screen'},
 {id:'evo',name:'Evo series',years:'2022 to now',cue:'Three long panels'},
 {id:'solar',name:'Solar series',years:'2017 to 2022',cue:'Round buttons around a centre button'},
 {id:'exalt',name:'Exalt series',years:'2011 to 2017',cue:'Six square buttons in two columns'},
 {id:'missing',name:'Remote missing'},
];
export function RemoteTypePicker({value,onChange,immediate=false}){
 const [expanded,setExpanded]=useState(immediate),selected=remoteTypes.find(remote=>remote.id===value);
 if(selected&&!expanded)return <div className="repair-remote-selected"><img src={selected.id==='missing'?'/assets/repair-missing.svg':`/assets/remote-${selected.id}.png`} alt=""/><div><span className="muted small">Your remote</span><strong>{selected.name}</strong></div><button type="button" className="text-link" onClick={()=>setExpanded(true)}>Change</button></div>;
 return <fieldset className="repair-remote-picker"><legend className="flow-hint repair-self-check-hint" tabIndex={0} data-flow-hint="Remote 类型在第一次填写后会记住，后续每次 repair 无需重复选择；Restart the system and listen for a beep 问题每次都会保留，需重新回答。">Which remote do you have? *</legend><p className="muted small">Choose the one with matching buttons.</p><div className="repair-remote-grid">{remoteTypes.filter(remote=>remote.id!=='missing').map(remote=><label key={remote.id} className={value===remote.id?'selected':''}><input type="radio" required name="repair-remote-type" value={remote.id} checked={value===remote.id} onClick={()=>{if(immediate)onChange(remote.id);setExpanded(false)}} onChange={()=>{if(!immediate)onChange(remote.id);setExpanded(false)}}/><img src={`/assets/remote-${remote.id}.png`} alt=""/><strong>{remote.name}</strong></label>)}</div><button type="button" className="text-link repair-remote-missing" onClick={()=>{onChange('missing');setExpanded(false)}}>My remote is missing</button></fieldset>;
}
