'use strict';
const $=selector=>document.querySelector(selector);
const params=new URLSearchParams(location.search);
const embedded=window.parent!==window && params.get('embed')==='1';
const variant=params.get('model');
const model=variant==='halo'?'Halo':variant==='solar'?'Solar':null;
const original=params.get('original');
const service=embedded&&params.get('service');
const halo=model==='Halo';
const extraIcons={
  Search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  Link:'<path d="M9 15l6-6m-5-2 3-3a5 5 0 0 1 7 7l-3 3m-3 3-3 3a5 5 0 0 1-7-7l3-3"/>',
  Wifi:'<path d="M2 8q10-9 20 0M5 12q7-6.5 14 0M8.5 16q3.5-3.5 7 0"/><circle cx="12" cy="20" r=".7"/>',
  Mic:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0m-7 7v5m-3 0h6"/>',
  Up:'<path d="M5 15l7-7 7 7"/>', Down:'<path d="M5 9l7 7 7-7"/>', Stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>'
};
function icon(name,size=19){
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]||extraIcons[name]}</svg>`
}
function destination(key='',topic='',external=false){
  const link=new URL('guide.html',location.href);
  if(key)link.searchParams.set('model',key);
  if(embedded&&!external){
    link.searchParams.set('embed','1');
    if(['halo','solar'].includes(original))link.searchParams.set('original',original);
    if(['book','view'].includes(service))link.searchParams.set('service',service);
  }
  if(topic)link.hash=topic;
  return link.href;
}
function request(action){if(embedded&&['close','repair'].includes(action))window.parent.postMessage({type:'steigen-user-guide',action,model:variant},location.origin)}
const tools=$('#tools');
if(embedded){
  tools.innerHTML=`<button class="icon" aria-label="Close guide" id="dismiss">${icon('X',22)}</button>`;
  $('#dismiss').onclick=()=>request('close');
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!e.defaultPrevented&&!(e.target.type==='search'&&e.target.value))request('close');
  });
}
const verifiedModel=!!model;
if(verifiedModel){
  tools.insertAdjacentHTML('afterbegin',`<a class="change" href="${destination()}">Guides</a>`);
  document.title=model+' user guide · Steigen';
}
const serviceLink=original&&original!==variant?'':service==='view'?'Booking':service==='book'?'Repair':'';
$('footer').innerHTML=`<section class="support"><h2>Still need help?</h2>
  <p>${verifiedModel?'If a fault appears, send us a photo of the display or indicator.':'If neither remote matches, send us a photo of yours and we’ll help identify your system.'}</p>
  <div class="contactLinks">${serviceLink?`<button class="action" id="service">${icon('Wrench',17)}${serviceLink}</button>`:''}
  <a class="action light" href="https://wa.me/6588330005" target="_blank" rel="noopener noreferrer">${icon('MessageCircle',17)}WhatsApp Steigen</a></div>
  <small>Steigen Singapore · +65 8833 0005</small></section>`;
if(serviceLink)$('#service').onclick=()=>request('repair');

// The button positions and functions follow each printed guide, pages 5 and 6.
const front=[
 ['Heat / Cool','Heat<br>Cool','Choose warm air for a heated cycle or cool air for airflow alone. Then set the time and press Dry.'],
 null,
 ['Time','Time','Choose a drying time from 1 to 6 hours. Check the duration on the display, then press Dry.'],
 ['Up',icon('Up',23),'Raise the rack. Press the square stop button to pause it at any height.'],
 null,
 ['Dry','Dry','Press Dry to start with the mode and time on the display. Press it again to stop.'],
 ['Down',icon('Down',23),'Lower the rack. If it stops at your saved height, press Down again to continue.'],
 ['Stop',icon('Stop',22),'Press the square button to stop the rack while it’s moving.'],
 ['Light',icon('Sun',21),'Switch the light on or off. Press again within 15 seconds to cycle through cool, neutral and warm light.']
];
const back=[
 ['Voice','1','Hold button 1 for 5 seconds to turn voice prompts on or off. A beep confirms the change.'],
 ['Memory height','2','Lower the rack at least 20 cm from the top. Hold button 2 to save this height. Hold it again to clear it.'],
 ['Spare','3','Button 3 is a spare. It has no assigned function.'],
 ['Wi-Fi pairing','4','With your phone on home Wi-Fi and Bluetooth on, hold button 4 for 3 seconds. Add Halo in Steigen Home.'],
 ['Silent','5','Hold button 5 to turn the acknowledgement beeps on or off.'],
 ['Remote pairing','6','After switching on the main unit, hold button 6 for 3 seconds. A beep confirms that the remote is paired.']
];
const solar=[
 ['Up / Stop',icon('Up')+'Up / Stop','Press to raise the rack. Press again to pause it. Drying pauses while the rack moves.'],
 ['Solar Heat 3H',icon('Sun')+'Solar Heat 3H','Press for 3 hours of warm air. The blowers start automatically. Press again to end the cycle early.'],
 ['Cool Breeze 3H',icon('Wind')+'Cool Breeze 3H','Run the blowers for 3 hours without heat. Press again to stop the airflow.'],
 ['Down / Stop',icon('Down')+'Down / Stop','Lower the rack to load or collect your laundry. Press again to pause it.'],
 ['Solar Heat 6H',icon('Sun')+'Solar Heat 6H','Start a 6-hour heated cycle. Press again to stop early. The blowers continue briefly to cool the system.'],
 ['Light',icon('Sun')+'Light','Press to switch the light on or off. To connect to the app, hold until you hear a beep, then press Solar Heat 6H.']
];
function face(keys,preview=false){
  const type=keys===front?'halo':keys===back?'back':'solar';
  const tiles=keys.map((key,i)=>{
    if(!key)return i===1?'<span class="screen">HEAT <b>3</b> H</span>':'<span class="mark">Steigen<small>SolarCore AI</small></span>';
    if(preview)return `<span class="key">${key[1]}</span>`;
    return `<button type="button" class="key" data-idx="${i}" aria-pressed="false" aria-label="${key[0]}">${key[1]}</button>`;
  });
  if(type==='solar')tiles.splice(3,0,'<span class="mark">Steigen</span>');
  if(type==='back')tiles.push('<div class="battery">AAA</div>');
  return `<div class="device ${type}" ${preview?'aria-hidden="true"':''}>${tiles.join('')}</div>`
}
function finder(){
  $('main').innerHTML=`<div class="intro"><h1>Find your user guide</h1><p>Choose the remote that matches yours.</p></div>
    <section class="matches">${['Halo','Solar'].map((m,i)=>`<a class="match" href="${destination(m.toLowerCase())}">
      <div class="miniature">${face(i?solar:front,true)}</div>
      <div><h2>${m}</h2><p>${i?'Six buttons with Solar Heat 3H and 6H.':'A display with Heat / Cool, Time and Dry buttons.'}</p>
      <span>Open ${icon('ArrowRight',16)}</span></div></a>`).join('')}</section>`
}
function displayRemote(side){
  const keys=!halo?solar:side==='back'?back:front;
  $('#remote').innerHTML=face(keys);
  const select=i=>{
    for(const button of document.querySelectorAll('.key'))button.setAttribute('aria-pressed',Number(button.dataset.idx)===i);
    $('#instruction').innerHTML=`<h3>${keys[i][0]}</h3><p>${keys[i][2]}</p>`;
  };
  for(const btn of document.querySelectorAll('.key'))btn.onclick=()=>select(Number(btn.dataset.idx));
  for(const btn of document.querySelectorAll('[data-side]')){
    btn.setAttribute('aria-pressed',btn.dataset.side===side);
    btn.onclick=()=>displayRemote(btn.dataset.side);
  }
  select(halo?(side==='back'?1:5):1);
}
const steps=(...items)=>'<ol>'+items.map(i=>'<li>'+i+'</li>').join('')+'</ol>';
const text=s=>'<p>'+s+'</p>';
const topics=[
  ['start','Sun','Dry your first load','getting started first use settings load laundry heat cool dry cycle',
    steps('Lower the rack and hang clothes below the poles. Leave room between items for air to move.',
    halo?'Raise the rack and press <b>Heat / Cool</b> to choose warm or cool air.':'Press <b>Up / Stop</b> to raise the rack.',
    halo?'Press <b>Time</b> to set 1 to 6 hours, then <b>Dry</b> to start. Press Dry again to stop.':'Choose <b>Solar Heat 3H</b> or <b>6H</b> for warm air. For airflow alone, press <b>Cool Breeze 3H</b>. Press the same button to stop early.')],
  ['hanging','Layers','Hang sheets and small items','socks hangers clips poles rack bed linen bedding clearance blanket',
    '<img class="diagram" src="rack.jpeg" loading="lazy" alt="Rack with the centre poles in the everyday position on the left and lowered for sheets on the right">'+
    text('For sheets, gently lift both centre poles out of their catches and lower them. Return them to the catches after use.')+
    text('Slide socks up into the clips and pull down to release. Fit hangers through the clip openings.')+
    text('Keep at least <b>20 cm</b> clear above anything resting on top of the poles. Garments hanging below the poles can be raised fully.')],
  ['wifi','Wifi','Connect to Steigen Home','wifi wi-fi bluetooth app phone pairing network setup connection',
    steps('Install <b>Steigen Home</b> from the App Store or Google Play. Register or sign in.',
      ...(halo?['Stand near Halo. Connect your phone to home Wi-Fi and turn on Bluetooth.','On the back of the remote, hold <b>button 4</b> for 3 seconds.']:
      ['On the six-button remote, hold <b>Light</b> until you hear a beep. Press <b>Solar Heat 6H</b>. On models with a pairing indicator, it turns blue.']),
      'Choose your system in the app and follow the prompts to finish setup.')],
  ...(halo?[
    ['voice','Mic','Use voice commands','hello steady voice wake prompts light control raise down pause silent beeps',
      text('Say <b>“Hello Steady, Hello Steady”</b> within 5 seconds. When the voice icon blinks, say a command.')+
      text('<b>Drying</b> · “Begin drying” or “Turn off dryer”<br><b>Rack</b> · “Go up”, “Come down” or “Pause rack”<br><b>Light</b> · “Turn on light” or “Turn off light”')+
      text('Halo uses the mode and time shown on the display. After 20 seconds of silence, repeat the wake phrase. Hold rear button 1 for 5 seconds to toggle voice prompts.')],
    ['height','Ruler','Save a favourite rack height','adjust memory preset height lower clear position up down',
      steps('Lower the rack to your preferred height, at least 20 cm from the top.','Hold <b>button 2</b> on the back to save it. Hold again to clear it.','The rack stops at that height first. Press <b>Down</b> again to go lower.')],
    ['light','Sun','Change the light colour','cool neutral warm lighting tone lamp',
      text('Press <b>Light</b> on the bottom right of the remote. Press it again within 15 seconds to cycle through cool, neutral and warm tones.')],
  ]:[
    ['share','Users','Share access and set schedules','invite app family home management member schedule timer',
      text('Ask the other person to register for Steigen Home. Go to <b>Profile → Home Management</b>. Choose your home and tap <b>Add Member</b>.')+
      text('To set a schedule, open your device in the app, choose a time and action, then review and save.')],
    ['indicator','Sun','Read the Solar Evo indicator','led indicator rgb red purple green blue light status',
      text('On Solar Evo systems with a colour indicator, red means Solar Heat 3H, purple means Solar Heat 6H, green means Cool Breeze 3H and blue means Wi-Fi pairing.')+
      text('The light rotates as the rack moves. Drying pauses during movement.')]
  ]),
  ['air','Wind',halo?'Why does the airflow change?':'How do the heat and fans work?','troubleshooting drying fan heat cycle temperature cool cooling timer blower pause speed',
    halo?text('Both modes start with strong airflow. Halo senses the laundry load, temperature and humidity. The fan can ease as wet fabric warms up. SolarCore AI adjusts heat and airflow as the load dries, with a heat range of 45–65°C.')+
      text('<b>COOL</b> in the timer means the heater has stopped. Let the cooling phase finish. COOL in the mode area means you selected cool air.'):
      text('SolarCycle alternates heat between zones. The blowers start automatically with Solar Heat. On the six-button reference system, drying pauses as the rack moves and the fans run for 15 seconds after heating to cool the unit.')],
  ['support','CircleHelp','Troubleshooting and care','help remote pairing battery beeps no response error fault code service repair maintenance clean',
    text('<b>Remote not responding?</b> Check the batteries and their orientation.'+(halo?' To pair it again, turn on the main unit and hold rear <b>button 6</b> for 3 seconds. Listen for the confirmation beep.':''))+
    text('<b>Routine care</b> · Switch the unit off before wiping accessible surfaces with a soft, dry cloth. Keep liquids away from the controls.')+
    text('<b>Still having trouble?</b> Take a photo of any code or indicator and share it with Steigen using the support options below.')]
];
function showGuide(){
  const slug=model.toLowerCase();
  $('main').innerHTML=`
    <section class="cover ${slug}">
      <div><h1>${model}</h1><p>${halo?'SolarCore AI':'SolarCycle'}</p></div>
      <a href="Steigen-${model}-User-Guide.pdf" class="pdf" download>${icon('Download',16)}Download</a>
    </section>
    <label class="search">${icon('Search',20)}<input type="search" placeholder="Search drying, Wi-Fi, ${{Halo:'voice',Solar:'fans'}[model]}…" aria-label="Search user guide"><button hidden type="button" id="clear" aria-label="Clear search">${icon('X',18)}</button></label>
    <div class="guideBody">
      <section class="manual" id="handset">
        <div class="heading"><h2>Your remote</h2>
        ${halo?'<div class="toggle"><button data-side="front">Front</button><button data-side="back">Back</button></div>':''}</div>
        <p>Tap a button to see what it does.</p>
        <div id="remote"></div>
        <div id="instruction" aria-live="polite"></div>
        ${halo?'':'<p class="reference">For the six-button Solar remote. If your buttons differ, check with Steigen before pairing.</p>'}
      </section>
      <section class="topics"><h2 id="results" aria-live="polite">Guide topics</h2>
        <div class="list">${topics.map(([id,image,title,_,html])=>`
          <details id="${id}"><summary>${icon(image,19)}${title}${icon('ChevronDown',17)}</summary>
          <div class="answer">${html}<button class="copy" data-ref="${id}">${icon('Link',16)}Copy</button></div></details>`).join('')}</div>
        <p id="noResults" hidden>Try a shorter search, like “heat” or “Wi-Fi”.</p>
      </section>
    </div>`;
  displayRemote('front');
  const input=$('input');
  const normalise=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'');
  const update=()=>{
    const q=normalise(input.value);
    $('#handset').hidden=!!q;
    $('#clear').hidden=!input.value;
    let count=0;
    topics.forEach(([id,,title,synonyms])=>{
      const item=$('#'+id);
      const found=normalise(title+' '+synonyms+' '+item.querySelector('.answer').textContent.replace('Copy','')).includes(q);
      item.hidden=!found;
      if(found)count++;
    });
    $('#results').textContent=q?count+' matching topic'+(count===1?'':'s'):'Guide topics';
    $('#noResults').hidden=count>0;
    $('.guideBody').classList.toggle('filtered',!!q);
  };
  input.oninput=update;
  $('#clear').onclick=()=>{input.value='';update();input.focus()};
  for(const button of document.querySelectorAll('.copy'))button.onclick=async()=>{
    const url=destination(slug,button.dataset.ref,true);
    try{
      await navigator.clipboard.writeText(url);
      const old=button.innerHTML;
      button.innerHTML=icon('Check',16)+'Copied';
      button.disabled=true;
      setTimeout(()=>{button.innerHTML=old;button.disabled=false},2000);
    }catch{
      const field=document.createElement('input');
      field.readOnly=true;
      field.setAttribute('aria-label','Topic link');
      field.value=url;
      button.replaceWith(field);
      field.select();
    }
  };
  const openTopic=()=>{
    const id=location.hash.slice(1);
    if(!topics.some(t=>t[0]===id))return;
    const item=document.getElementById(id);
    item.open=true;
    requestAnimationFrame(()=>item.scrollIntoView({block:'start'}));
  };
  openTopic();
  window.addEventListener('hashchange',openTopic);
}
if(verifiedModel)showGuide();
else finder();
