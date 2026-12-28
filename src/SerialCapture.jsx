import React,{useEffect,useRef,useState,useId} from 'react';
import {QrCode,Camera,X,CheckCircle} from '@phosphor-icons/react';
import jsQR from 'jsqr';

export default function SerialCapture({value,onChange}){
 const [open,setOpen]=useState(false),[active,setActive]=useState(false),[error,setError]=useState('');
 const [mode,setMode]=useState('scan'),labelId=useId();
 const video=useRef(null),stream=useRef(null),frame=useRef(0),generation=useRef(0);
 const stop=()=>{generation.current++;stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;cancelAnimationFrame(frame.current);setActive(false)};
 useEffect(()=>()=>{generation.current++;stream.current?.getTracks().forEach(t=>t.stop());cancelAnimationFrame(frame.current)},[]);
 const decode=(source,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.drawImage(source,0,0,w,h);const data=ctx.getImageData(0,0,w,h);return jsQR(data.data,w,h)?.data?.trim()};
 const accept=serial=>{onChange(serial);setError('');stop();setOpen(false)};
 async function scanImage(file){const current=++generation.current;setError('');try{const bitmap=await createImageBitmap(file);if(current!==generation.current){bitmap.close();return}const result=decode(bitmap,bitmap.width,bitmap.height);bitmap.close();if(result)accept(result);else setError('No QR code found. Try a clearer image or switch to manual entry.')}catch{if(current!==generation.current)return;setError('Unable to read this image. Please try a JPG or PNG.')}}
 async function start(){stop();const current=generation.current;setError('');try{const acquired=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});if(generation.current!==current||!video.current){acquired.getTracks().forEach(t=>t.stop());return}stream.current=acquired;const v=video.current;v.srcObject=acquired;await v.play();if(generation.current!==current)return;setActive(true);const tick=()=>{if(v.readyState>=2){const result=decode(v,v.videoWidth,v.videoHeight);if(result){accept(result);return}}frame.current=requestAnimationFrame(tick)};tick()}catch{if(generation.current!==current)return;stop();setError('Camera unavailable. Choose a QR image or enter the serial number manually.')}}
 const switchMode=next=>{stop();setOpen(false);setError('');setMode(next)};
 return <section className="repair-request-fields serial-capture" aria-labelledby={labelId}>
  <h3 id={labelId}>Machine serial number *</h3>
  {mode==='scan'?<>
   {value&&<div className="serial-captured"><CheckCircle size={20}/><strong>{value}</strong></div>}
   <button type="button" className="button outline" onClick={()=>{setOpen(!open);if(open)stop();setError('')}}><QrCode size={19}/>{value?'Scan again':'Scan QR code'}</button>
   {open&&<div className="serial-scanner"><div className="between"><strong>Scan serial number</strong><button type="button" aria-label="Close scanner" onClick={()=>{stop();setOpen(false)}}><X size={18}/></button></div><video ref={video} playsInline muted style={{display:active?'block':'none'}}/>{!active&&<button type="button" className="button outline" onClick={start}><Camera size={18}/>Open camera</button>}<label className="button outline serial-image-picker">Choose QR image<input type="file" accept="image/*" onChange={e=>{if(e.target.files?.[0])scanImage(e.target.files[0]);e.target.value=''}}/></label></div>}
   <button type="button" className="text-link serial-mode-switch" onClick={()=>switchMode('manual')}>Enter serial number manually</button>
  </>:<>
   <div className="field"><input aria-labelledby={labelId} required value={value||''} onChange={e=>onChange(e.target.value)} placeholder="Enter your machine’s serial number"/></div>
   <button type="button" className="text-link serial-mode-switch" onClick={()=>switchMode('scan')}>Scan QR code instead</button>
  </>}
  {error&&<p className="serial-error" role="alert">{error}</p>}
 </section>
}
