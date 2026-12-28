import React from 'react';
import {WhatsappLogo,ArrowUpRight} from '@phosphor-icons/react';

const SUPPORT_URL='https://wa.me/6588330005?text=The%20address%20shown%20for%20my%20appointment%20is%20incorrect.';

export function AddressSupportHint(){
 return <div className="address-support-hint"><span>Address synced from your order. Not your address?</span><a className="whatsapp-external-link" href={SUPPORT_URL} target="_blank" rel="noreferrer" aria-label="Contact support via WhatsApp"><WhatsappLogo size={17}/><span>Contact support via WhatsApp</span><ArrowUpRight size={14}/></a></div>;
}
