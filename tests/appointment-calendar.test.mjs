import test from 'node:test';
import assert from 'node:assert/strict';
import {calendarTitle,createAppointmentCalendar} from '../src/appointmentCalendarExport.js';
const order={id:'12345'};
const appointment=(overrides={})=>({id:'AP-1',type:'install',date:'2026-09-28',time:'9:00 am – 10:30 am',address:{street:'16B Upper Circular Road',unit:'#12-08',postcode:'058414'},...overrides});
const unfold=ics=>ics.replace(/\r\n /g,'');
test('all appointment types have explicit English calendar titles',()=>{
 for(const [type,label] of [['install','Installation'],['followup','Additional Installation'],['repair','Repair'],['shifting','Shifting'],['measurement','Site Measurement']])assert.equal(calendarTitle(order,appointment({type})),`Steigen ${label} · Order #12345`);
 assert.equal(calendarTitle(order,appointment({type:'relocation',moveDays:'same'})),'Steigen Removal · Order #12345');
 assert.equal(calendarTitle(order,appointment({type:'relocation',purpose:'Dismantling'})),'Steigen Dismantle · Order #12345');
 assert.equal(calendarTitle(order,appointment({type:'relocation',purpose:'Reinstallation'})),'Steigen Reinstall · Order #12345');
});
test('Singapore local time converts to UTC, including omitted start suffix',()=>{
 for(const time of ['9:00 am – 10:30 am','9:00 – 10:30 am']){
  const ics=createAppointmentCalendar(order,[appointment({time})]);
  assert.match(ics,/DTSTART:20260928T010000Z/);assert.match(ics,/DTEND:20260928T023000Z/);
 }
 const noon=createAppointmentCalendar(order,[appointment({time:'11:30 – 1:00 pm'})]);
 assert.match(noon,/DTSTART:20260928T033000Z/);assert.match(noon,/DTEND:20260928T050000Z/);
});
test('same-day Removal is a single three-hour event with both addresses',()=>{
 const ics=unfold(createAppointmentCalendar(order,[appointment({type:'relocation',moveDays:'same',time:'1:30 pm – 3:00 pm',originAddress:{street:'Old home'},destinationAddress:{street:'New home'}})]));
 assert.equal((ics.match(/BEGIN:VEVENT/g)||[]).length,1);assert.match(ics,/DTSTART:20260928T053000Z/);assert.match(ics,/DTEND:20260928T083000Z/);assert.match(ics,/LOCATION:Old home → New home/);
});
test('different-day move exports both independently timed visits',()=>{
 const visits=[appointment({type:'relocation',purpose:'Dismantling'}),appointment({id:'AP-2',type:'relocation',purpose:'Reinstallation',date:'2026-10-02',time:'3:00 pm – 4:30 pm'})];
 const ics=unfold(createAppointmentCalendar(order,visits));assert.equal((ics.match(/BEGIN:VEVENT/g)||[]).length,2);assert.match(ics,/DTSTART:20261002T070000Z/);assert.match(ics,/Steigen Reinstall/);
});
test('calendar content is escaped, UTF-8 folded, CRLF terminated and uses stable event UIDs',()=>{
 const visit=appointment({remarks:'中文备注'.repeat(50)+'\nBefore; after, final\\check',history:[{action:'rescheduled'}]});
 const ics=createAppointmentCalendar(order,[visit]),unfolded=unfold(ics);
 for(const line of ics.split('\r\n'))assert.ok(Buffer.byteLength(line,'utf8')<=75);
 assert.match(unfolded,/\\nBefore\\; after\\, final\\\\check/);assert.match(ics,/SEQUENCE:1/);assert.ok(ics.endsWith('END:VCALENDAR\r\n'));assert.equal(ics.replace(/\r\n/g,'').includes('\n'),false);
 assert.equal(ics.match(/UID:.*/)[0],createAppointmentCalendar(order,[visit]).match(/UID:.*/)[0]);
});
test('missing or malformed appointment data cannot create invalid calendar files',()=>{
 assert.throws(()=>createAppointmentCalendar(order,[]));assert.throws(()=>createAppointmentCalendar(order,[appointment({time:''})]));assert.throws(()=>createAppointmentCalendar(order,[appointment({date:''})]));
});
