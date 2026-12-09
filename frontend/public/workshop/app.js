import { confirmAction } from '../assets/alerts.js';
import { mountSceneryAudio } from '../assets/scenery-audio.js';
import {MECHS} from '../legacy/data.js';
import {heroPreview} from '../legacy/render3d.js';
import {PAINTS,validBlueprint,cosmeticColor,workshopLink} from './catalog.js';
const $=id=>document.getElementById(id);let designs=[],signedIn=false,busy=false,preview=null,dirty=false;
let active={slot:'1',name:'Atlas One',chassis:'atlas',paint:'factory'};
const selected=()=>MECHS.find(m=>m.id===active.chassis);
const say=(value,kind='')=>{$('message').textContent=value;$('message').dataset.kind=kind;};
async function request(path='',method='GET',body){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);const options={method,credentials:'same-origin',headers:{Accept:'application/json'},signal:controller.signal};if(method==='POST'){options.headers['Content-Type']='application/json';options.headers['X-Forja-Client']='1';options.body=JSON.stringify(body)}try{const r=await fetch('/api/workshop'+path,options);if(r.status===204)return null;const data=await r.json();if(!r.ok)throw Object.assign(Error(data.message||'Solicitud rechazada'),{status:r.status});return data;}finally{clearTimeout(timer);}}
function make(tag,text,cls){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;}
function updateActions(){const valid=validBlueprint(active);$('save').disabled=!signedIn||busy||!valid;$('name').disabled=busy;$('try').setAttribute('aria-disabled',String(!valid));$('try').href=valid?workshopLink(active):'/arena/index.html';$('slot-label').textContent='ESPACIO '+active.slot.padStart(2,'0');}
function updatePreview(){$('download-chassis').href='/assets/chassis/'+active.chassis+'.glb';preview?.dispose();preview=null;const original=selected(),color=cosmeticColor(original,active.paint),m={...original,color};$('view').style.setProperty('--paint',color);$('robot-role').textContent=original.role;$('preview-name').textContent=active.name.trim()||original.name;$('finish-tag').textContent=PAINTS.find(p=>p.id===active.paint).name.toUpperCase();const old=$('model'),canvas=old.cloneNode(false);old.replaceWith(canvas);canvas.hidden=false;$('fallback').src=`/assets/${original.id}.svg`;try{preview=heroPreview(canvas,m)}catch{}canvas.hidden=!preview;$('fallback').hidden=!!preview;$('renderer').textContent=preview?'MODELO 3D':'ILUSTRACIÓN DE RESPALDO';}
function buildOptions() {
  function addOption(group, field, id, content) {
    const button = make('button');
    button.type = 'button';
    button.dataset[field] = id;
    button.append(...content);
    button.addEventListener('click', () => {
      if (busy || active[field] === id) return;
      active[field] = id;
      dirty = true;
      renderOptions();
      updatePreview();
      updateActions();
    });
    $(group).append(button);
  }

  for (const chassis of MECHS) {
    const image = make('img');
    image.src = `/assets/${chassis.id}.svg`;
    image.alt = '';
    addOption('chassis', 'chassis', chassis.id, [image, make('span', chassis.name)]);
  }
  for (const paint of PAINTS) {
    const swatch = make('span', undefined, 'swatch');
    if (paint.color) swatch.style.setProperty('--swatch', paint.color);
    addOption('paints', 'paint', paint.id, [swatch, make('span', paint.name)]);
  }
}

function renderOptions() {
  for (const button of $('chassis').querySelectorAll('[data-chassis]')) {
    button.setAttribute('aria-pressed', String(button.dataset.chassis === active.chassis));
  }
  for (const button of $('paints').querySelectorAll('[data-paint]')) {
    button.setAttribute('aria-pressed', String(button.dataset.paint === active.paint));
  }
  $('paints').querySelector('[data-paint="factory"] .swatch').style.setProperty('--swatch', selected().color);
  const paint = PAINTS.find(option => option.id === active.paint);
  $('paint-name').textContent = paint.name;
  $('paint-note').textContent = paint.desc;
}
async function choose(slot){if(busy||slot===active.slot)return;if(dirty&&!await confirmAction('Cambios sin guardar','Al cambiar de espacio se perderán los cambios de este diseño.','Cambiar de espacio'))return;if(busy||slot===active.slot)return;const stored=designs.find(b=>b.slot===slot);active=stored?{...stored}:{slot,name:'Atlas '+slot,chassis:'atlas',paint:'factory'};dirty=false;$('name').value=active.name;renderOptions();updatePreview();updateActions();renderSlots();say(stored?'Diseño cargado.':'Espacio disponible para un diseño nuevo.');}
function renderSlots(){const el=$('slots');el.replaceChildren();for(let i=1;i<=5;i++){const slot=String(i),b=designs.find(d=>d.slot===slot),wrap=make('div',undefined,'slot-wrap'),button=make('button',undefined,'slot');button.type='button';button.dataset.slot=slot;button.setAttribute('aria-pressed',String(active.slot===slot));button.append(make('small','ESPACIO 0'+i));const line=make('span',undefined,'line');if(b)line.style.setProperty('--slot-color',cosmeticColor(MECHS.find(m=>m.id===b.chassis),b.paint));button.append(line,make('b',b?b.name:'Sin diseño'),make('span',b?b.chassis.toUpperCase()+' · '+PAINTS.find(p=>p.id===b.paint).name:'Crear nuevo','sub'));button.onclick=()=>choose(slot);wrap.append(button);if(b){const del=make('button','Eliminar','delete');del.type='button';del.setAttribute('aria-label','Eliminar diseño del espacio '+slot);del.onclick=()=>remove(slot);wrap.append(del);}el.append(wrap);}$('count').textContent=designs.length+' / 5';}
function authUI(){ $('session-title').textContent=signedIn?'Garaje conectado':'Modo invitado';$('session-note').textContent=signedIn?'Tus diseños se guardan en la base de datos.':'Prueba cualquier acabado. Inicia sesión para guardar.';$('login').hidden=signedIn;updateActions();}
async function refresh(){try{const data=await request();if(!Array.isArray(data)||!data.every(validBlueprint))throw Error('Respuesta inválida');designs=data;signedIn=true;authUI();renderSlots();if(!dirty){const saved=designs.find(b=>b.slot===active.slot);if(saved){active={...saved};$('name').value=active.name;renderOptions();updatePreview();updateActions();}}}catch(e){signedIn=false;designs=[];authUI();renderSlots();if(e.status!==401)$('session-note').textContent='Servidor no disponible; puedes probar sin guardar.';}}
async function save(e){e.preventDefault();if(!signedIn||busy||!validBlueprint(active))return;busy=true;updateActions();say('Guardando diseño…');try{const saved=await request('/save','POST',{...active,name:active.name.trim().normalize('NFC')});if(!validBlueprint(saved))throw Error('Respuesta inválida');designs=designs.filter(b=>b.slot!==saved.slot).concat(saved);active={...saved};dirty=false;$('name').value=saved.name;renderSlots();say('Diseño guardado en SQL.','ok');}catch(e){if(e.status===401){signedIn=false;designs=[];authUI();renderSlots();}say(e.message||'No se pudo guardar.','error');}finally{busy=false;updateActions();}}
async function remove(slot){if(busy||!signedIn||!await confirmAction('Eliminar diseño','Se liberará este espacio del garaje.','Eliminar diseño'))return;if(busy||!signedIn)return;busy=true;updateActions();try{await request('/delete','POST',{slot});designs=designs.filter(b=>b.slot!==slot);if(active.slot===slot){active={slot,name:'Atlas '+slot,chassis:'atlas',paint:'factory'};dirty=false;$('name').value=active.name;renderOptions();updatePreview();}renderSlots();say('Diseño eliminado.','ok');}catch(e){say(e.message||'No se pudo eliminar.','error');}finally{busy=false;updateActions();}}
$('name').addEventListener('input',e=>{active.name=e.target.value;dirty=true;$('preview-name').textContent=active.name.trim()||selected().name;updateActions()});$('design').addEventListener('submit',save);$('try').addEventListener('click',e=>{if(!validBlueprint(active)){e.preventDefault();say('Escribe un nombre válido para probar tu diseño.','error')}});if(matchMedia('(prefers-reduced-motion:reduce)').matches)document.body.classList.add('reduce-motion');addEventListener('pagehide',()=>preview?.dispose());addEventListener('pageshow',e=>{if(e.persisted)updatePreview()});buildOptions();renderOptions();updatePreview();renderSlots();updateActions();refresh();

mountSceneryAudio('workshop');
