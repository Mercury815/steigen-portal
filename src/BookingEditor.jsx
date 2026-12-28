import React,{useState} from 'react';
import {AppointmentContacts} from './AppointmentContacts';
import {addressProblem,contactProblem} from './bookingValidation';
import {AddressFields,Button,Field,Notice,Upload,useDialogBusy} from './components';
import {formatDate} from './service';

export function BookingEditor({kind,contact,address,remarks='',photos=[],date,time,lockBuilding=false,allowExtra=false,onSave,onCancel}){
 const [person,setPerson]=useState(()=>({...contact})),[site,setSite]=useState(()=>({...address})),[notes,setNotes]=useState(remarks),[files,setFiles]=useState(()=>[...photos]),[error,setError]=useState(''),[busy,setBusy]=useState(false);useDialogBusy(busy);
 const withContacts=kind!=='address',withAddress=['address','service'].includes(kind),withNotes=kind==='appointment';
 const save=async()=>{if(busy)return;const message=(withContacts?contactProblem(person):'')||(withAddress?addressProblem(site):'');if(message){setError(message);return}setBusy(true);try{await onSave({contact:{...person,...(withNotes?{notes}:{})},address:site,remarks:notes,photos:files});}catch(e){setError(e.message);}finally{setBusy(false);}};
 return <><header className="flat-booking-header"><h1>{kind==='appointment'?'Edit appointment':kind==='address'?'Service address':kind==='service'?'Service details':'Edit contacts'}</h1><p>{date?`${formatDate(date)} · ${time}`:'Changes apply to this appointment only.'}</p>{allowExtra&&<p className="muted appointment-only-note">Only this appointment will use these contact details. Your order Contact &amp; notes stay unchanged.</p>}</header><div className="flat-booking booking-editor">
  {withContacts&&<AppointmentContacts value={person} onChange={setPerson} allowExtra={allowExtra}/>} 
  {withAddress&&<AddressFields value={site} onChange={setSite} showContact={false} lockBuilding={lockBuilding}/>}
  {withNotes&&<BookingNotesFields text={notes} photos={files} onText={setNotes} onPhotos={setFiles}/>}
  {error&&<Notice tone="red"><span role="alert">{error}</span></Notice>}
 </div><footer className="flat-booking-footer"><div className="booking-actions"><Button kind="outline" disabled={busy} onClick={onCancel}>Cancel</Button><Button className="full" disabled={busy} onClick={save}>{withNotes?'Use these details':withAddress?'Save details':'Use these contacts'}</Button></div></footer></>;
}
export function BookingNotesFields({text,photos,onText,onPhotos,label='Remarks (optional)'}){return <><Field label={label}><textarea rows={2} maxLength={400} placeholder="Anything the installer should know?" value={text} onChange={e=>onText(e.target.value)}/></Field><Upload photos={photos} setPhotos={onPhotos}/></>;}
