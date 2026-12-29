import React from 'react';
import {applicableSelfChecks} from './repairSelfChecks';

export function RemoteSelfChecks({remoteType,answers={},onChange,onComplete}){
 const step=applicableSelfChecks(remoteType)[0];
 return <section className="repair-self-checks" aria-label="Remote self-checks">
  <div className="repair-check-header flow-hint repair-self-check-hint" tabIndex={0} data-flow-hint="Remote 类型仅需首次填写，之后每次维修自动沿用；Restart the system and listen for a beep 每次维修申请都要重新回答，不会沿用上次的答案。"><h3>Quick check *</h3></div>
  <ol className="repair-check-list"><li><span className="repair-check-number" aria-hidden="true">1</span><div className="repair-check-body"><h3>{step.title}</h3>
   <img className="repair-step-art" src="/assets/repair-restart.svg" alt="Switch off, wait 5 seconds, then switch on and listen for a beep"/>
   <ol className="repair-check-sequence"><li>Turn the power switch <strong>off</strong>.</li><li>Wait <strong>5 seconds</strong>.</li><li>Turn it back <strong>on</strong> and listen.</li></ol>
   <p>If you hear a beep, the system has power. Try the remote again.</p>
   <fieldset className="repair-check-answer"><legend>What happened?</legend><div>{step.options.map(([value,label])=><button type="button" key={value} aria-pressed={answers.restart===value} className={answers.restart===value?'selected':''} onClick={()=>{const next={restart:value};onChange(next);onComplete?.(next)}}>{label}<span aria-hidden="true">→</span></button>)}</div></fieldset>
  </div></li></ol>
 </section>;
}
