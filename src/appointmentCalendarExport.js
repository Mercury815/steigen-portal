const labels={install:'Installation',followup:'Additional Installation',repair:'Repair',shifting:'Shifting',measurement:'Site Measurement'};
export function calendarTitle(order,appointment){
 const label=appointment.type==='relocation'
  ?appointment.moveDays==='same'?'Relocation':/reinstall|reinstallation/i.test(appointment.purpose||'')?'Relocation (Installation)':'Relocation (Dismantle)'
  :labels[appointment.type]||'Service Appointment';
 return `Steigen ${label} · Order #${appointment.orderId||order.id}`;
}
const escapeText=value=>String(value??'').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
const addressText=address=>typeof address==='string'?address:[address?.street,address?.unit,address?.postcode?`Singapore ${address.postcode}`:''].filter(Boolean).join(', ');
const stamp=date=>date.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
function minutes(hour,minute,meridiem){return meridiem?(Number(hour)%12+(meridiem.toLowerCase()==='pm'?12:0))*60+Number(minute):Number(hour)*60+Number(minute)}
function eventTimes(appointment){
 const match=String(appointment.time||'').match(/^\s*(\d{1,2}):(\d{2})\s*(am|pm)?\s*[-–—]\s*(\d{1,2}):(\d{2})\s*(am|pm)?\s*$/i);
 if(!match||!/^\d{4}-\d{2}-\d{2}$/.test(appointment.date||''))throw Error('Appointment date and time are unavailable.');
 const [,h1,m1,ampm1,h2,m2,ampm2]=match;
 let start=minutes(h1,m1,ampm1||ampm2),end=minutes(h2,m2,ampm2||ampm1);
 if(!ampm1&&ampm2&&start>=end)start-=720;
 if(!ampm2&&ampm1&&end<=start)end+=720;
 if(end<=start)end+=1440;
 if(appointment.type==='relocation'&&appointment.moveDays==='same')end=start+180;
 const [year,month,day]=appointment.date.split('-').map(Number),base=Date.UTC(year,month-1,day)-8*60*60*1000;
 return {start:stamp(new Date(base+start*60000)),end:stamp(new Date(base+end*60000))};
}
// RFC 5545 content lines are limited to 75 UTF-8 octets, including continuation whitespace.
function foldLine(line){let result='',current='',bytes=0;const encoder=new TextEncoder();for(const character of line){const size=encoder.encode(character).length;if(bytes+size>75){result+=current+'\r\n';current=' ';bytes=1}current+=character;bytes+=size}return result+current}
export function createAppointmentCalendar(order,appointments){
 if(!appointments?.length)throw Error('No appointments are available to add.');
 const now=stamp(new Date()),lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Steigen//Customer Appointments//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
 for(const appointment of appointments){
  const time=eventTimes(appointment),contact=appointment.personalInfo;
  const details=[`Order #${appointment.orderId||order.id}`,appointment.originAddress&&`Relocation (Dismantle) at: ${addressText(appointment.originAddress)}`,appointment.destinationAddress&&`Relocation (Installation) at: ${addressText(appointment.destinationAddress)}`,appointment.remarks,appointment.appointmentRemarks,contact?.notes].filter(Boolean);
  const selected=contact?.pref==='extra'?{name:contact.extraName,phone:contact.extraPhone}:contact?.pref==='alt'?{name:contact.altName,phone:contact.alt}:contact?{name:contact.name,phone:contact.phone}:{name:appointment.address?.contact,phone:appointment.address?.phone};
  if(selected?.name||selected?.phone)details.push(`Contact: ${[selected.name,selected.phone].filter(Boolean).join(' · ')}`);
  const location=appointment.type==='relocation'&&appointment.moveDays==='same'?[appointment.originAddress,appointment.destinationAddress].map(addressText).filter(Boolean).join(' → '):addressText(appointment.address);
  const uid=encodeURIComponent(`${appointment.orderId||order.id}-${appointment.id||`${appointment.type}-${appointment.purpose||''}-${appointment.date}`}`)+'@appointments.steigen.com';
  lines.push('BEGIN:VEVENT',`UID:${uid}`,`DTSTAMP:${now}`,`SEQUENCE:${appointment.history?.filter(entry=>entry.action==='rescheduled').length||0}`,`DTSTART:${time.start}`,`DTEND:${time.end}`,`SUMMARY:${escapeText(calendarTitle(order,appointment))}`,`LOCATION:${escapeText(location)}`,`DESCRIPTION:${escapeText(details.join('\n'))}`,'STATUS:CONFIRMED','END:VEVENT');
 }
 lines.push('END:VCALENDAR');
 return lines.map(foldLine).join('\r\n')+'\r\n';
}
export function downloadAppointmentCalendar(order,appointments){
 const calendar=createAppointmentCalendar(order,appointments),url=URL.createObjectURL(new Blob([calendar],{type:'text/calendar;charset=utf-8'})),link=document.createElement('a');
 link.href=url;link.download=`Steigen-appointments-${String(order.id).replace(/[^a-z0-9_-]/gi,'')}.ics`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
