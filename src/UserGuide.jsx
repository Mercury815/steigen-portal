import React,{useEffect,useRef} from 'react';
import {BookOpen,CaretRight} from '@phosphor-icons/react';
import {service} from './service';
import {guideModel,guideRepairTarget,userGuideUrl} from './userGuideContext.js';
import './userGuide.css';

export function UserGuideLink({onClick}){
 return <button type="button" className="user-guide-link" onClick={onClick} aria-label="Open user guide"><BookOpen size={20}/><span>Manual</span><CaretRight size={17}/></button>;
}

export function UserGuide({order,onClose,onOpen}){
 const frame=useRef();
 useEffect(()=>{
  const handle=e=>{
   if(e.origin!==location.origin||e.source!==frame.current?.contentWindow||e.data?.type!=='steigen-user-guide')return;
   if(e.data.action==='close'){onClose();return;}
   if(e.data.action!=='repair')return;
   const current=service.getOrder();
   if(current.id!==order.id)return;
   const target=guideRepairTarget(current,e.data.model);
   if(target){const {type,...extra}=target;onOpen(type,extra);}
  };
  addEventListener('message',handle);
  return()=>removeEventListener('message',handle);
 },[order.id,onClose,onOpen]);
 const model=guideModel(order);
 return <iframe ref={frame} className="user-guide-frame" src={userGuideUrl(order)} title={model?`${model==='halo'?'Halo':'Solar'} user guide`:'Choose a Steigen user guide'} allow="clipboard-write"/>;
}
