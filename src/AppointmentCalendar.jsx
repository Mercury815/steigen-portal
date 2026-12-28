import React,{useEffect,useState} from 'react';
import {CaretRight,CalendarBlank,ArrowClockwise,WhatsappLogo} from '@phosphor-icons/react';
import {service,formatDate,today,day} from './service';

export function readCalendar({month,date,minDate,...args},getSlots=service.getSlots){
 try{
  if(service.calendarQueryError(args.type))throw Error('Calendar unavailable');
  const first=day(month+'-01'),count=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
  const dates=Array.from({length:count},(_,i)=>`${month}-${String(i+1).padStart(2,'0')}`);
  return {slots:getSlots({...args,date}),dates:dates.map(value=>({value,available:value>=minDate&&getSlots({...args,date:value}).some(s=>s.available)})),error:''};
 }catch{return {slots:[],dates:[],error:'We couldn’t load the calendar. Your details and any existing appointment are unchanged. Please retry or contact Steigen for help.'};}
}

export function AppointmentCalendar({type,date,time,buildingCode,duration=2,pairedBuildingCode,minDate=today(),onDate,onTime,onStatusChange,saturdayFeePaid=false}){
 const [month,setMonth]=useState(date.slice(0,7)),[,retry]=useState(0);
 useEffect(()=>setMonth(date.slice(0,7)),[date]);
 const first=day(month+'-01'),offset=(first.getDay()+6)%7,{slots,dates,error}=readCalendar({month,date,minDate,type,buildingCode,duration,pairedBuildingCode});
 useEffect(()=>{onStatusChange?.(!!error);},[error,onStatusChange]);
 const saturdayEligible=buildingCode==='R01'&&(!pairedBuildingCode||pairedBuildingCode==='R01')&&['install','followup','repair','shifting','relocation'].includes(type),saturdaySelected=saturdayEligible&&day(date).getDay()===6;
 const shift=amount=>{const next=new Date(first);next.setMonth(next.getMonth()+amount);setMonth(`${next.getFullYear()}-${String(next.getMonth()+1).padStart(2,'0')}`);};
 if(error)return <div className="calendar-failure" role="alert"><CalendarBlank size={30}/><h3>We couldn’t load the calendar</h3><p>{error}</p><div className="calendar-recovery"><button type="button" className="button primary" onClick={()=>{service.retryCalendar(type);retry(n=>n+1);}}><ArrowClockwise size={18}/>Retry</button><a className="button outline" target="_blank" rel="noreferrer" href="https://wa.me/6588330005?text=I%20could%20not%20load%20the%20Steigen%20appointment%20calendar.%20Please%20help."><WhatsappLogo size={18}/>Report via WhatsApp</a></div></div>;
 return <div className="date-picker"><div className="calendar" tabIndex="0" aria-label="Appointment calendar" data-calendar-hint="可选日期和开始时间由运营端预设规则、住宅类型、Postal Code、区域容量及已占用时段共同生成；用户端不能自行定义时段。周六预约加收 S$20，确认时计入总价。"><div className="calendar-head"><button type="button" aria-label="Previous month" onClick={()=>shift(-1)}><CaretRight className="rotate"/></button><strong>{first.toLocaleDateString('en-SG',{month:'long',year:'numeric'})}</strong><button type="button" aria-label="Next month" onClick={()=>shift(1)}><CaretRight/></button></div><div className="calendar-grid">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=><small key={d}>{d}</small>)}{Array.from({length:offset},(_,i)=><span key={'e'+i}/>)}{dates.map(({value,available},i)=><button type="button" key={value} className={[value===date?'selected':'',available&&saturdayEligible&&day(value).getDay()===6?'calendar-saturday-date':''].filter(Boolean).join(' ')} disabled={!available} onClick={()=>onDate(value)} aria-label={formatDate(value)+(saturdayEligible&&day(value).getDay()===6?' · Saturday +S$20':'')} aria-pressed={value===date}>{available&&saturdayEligible&&day(value).getDay()===6&&<span className="calendar-saturday-badge">+S$20</span>}<span>{i+1}</span></button>)}</div></div>{saturdaySelected&&<p className="calendar-saturday-note">{saturdayFeePaid?'Saturday surcharge already paid for this appointment.':'Saturday surcharge: +S$20. Included in the total.'}</p>}<div className="time-slots"><strong>{formatDate(date)}</strong>{slots.some(s=>s.available)?slots.map((s,i)=><button type="button" key={s.id} disabled={!s.available} className={s.time===time?'selected':''} aria-pressed={s.time===time} onClick={()=>onTime(s.time,i,slots)}>{duration===4?s.end:s.time}</button>):<div className="empty"><p>No available times for this date.</p><p>Choose another date, or <a href="https://wa.me/6588330005" target="_blank" rel="noreferrer">contact Steigen</a>.</p></div>}</div></div>;
}

