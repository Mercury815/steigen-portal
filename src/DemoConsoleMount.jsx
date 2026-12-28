import React,{useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
const findHost=()=>{try{return window.parent!==window&&window.parent.innerWidth>=1000?window.parent.document.getElementById('demo-console-host'):null}catch{return null}};
export function useConsoleHost(){
 const [host,setHost]=useState(()=>typeof window==='undefined'?null:findHost());
 useEffect(()=>{let parent;try{parent=window.parent;const update=()=>setHost(findHost());parent.addEventListener('resize',update);return()=>parent.removeEventListener('resize',update)}catch{}},[]);
 useEffect(()=>{
  if(!host)return;
  const parentHead=host.ownerDocument.head;
  const sync=()=>{
   parentHead.querySelectorAll('[data-mobile-shared-style]').forEach(n=>n.remove());
   const styles=[...document.head.querySelectorAll('style,link[rel="stylesheet"]')].map(n=>{const copy=n.cloneNode(true);copy.setAttribute('data-mobile-shared-style','');if(n.tagName==='LINK')copy.href=n.href;return copy});
   parentHead.prepend(...styles);
  };
  sync();const observer=new MutationObserver(sync);observer.observe(document.head,{childList:true,subtree:true,characterData:true});
  return()=>{observer.disconnect();parentHead.querySelectorAll('[data-mobile-shared-style]').forEach(n=>n.remove())};
 },[host]);
 return host;
}
export function DemoConsoleMount({host,children}){return host?createPortal(<div className="dc-docked">{children}</div>,host):children}
