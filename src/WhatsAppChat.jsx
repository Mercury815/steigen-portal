import React from 'react';
import {WhatsappLogo,ArrowUpRight} from '@phosphor-icons/react';

export function WhatsAppChat(){
 return <a className="whatsapp-external-link" href="https://wa.me/6588330005" target="_blank" rel="noreferrer" aria-label="Open WhatsApp in a new tab"><WhatsappLogo size={19}/><span>Open WhatsApp</span><ArrowUpRight size={15}/></a>;
}
