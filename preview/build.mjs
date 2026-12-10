import {readFileSync as read,writeFileSync as write,cpSync,mkdirSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';import path from 'node:path';
const project=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),front=path.join(project,'frontend'),site=path.join(project,'preview/site');
rmSync(site,{recursive:true,force:true});mkdirSync(site,{recursive:true});cpSync(path.join(front,'public'),site,{recursive:true});
// The standalone preview uses the checked-in Arena modules available without a Vite build.
const arenaPage=path.join(site,'arena/index.html'),arenaHtml=read(arenaPage,'utf8');
if(!arenaHtml.includes('src="./runtime/app.js"'))throw Error('Arena entry point changed');
write(arenaPage,arenaHtml.replace('src="./runtime/app.js"','src="./app.js"'));
const src=(p)=>read(path.join(front,'src',p),'utf8');
function convert(text){return text.replace(/routerLink="([^"]+)" fragment="([^"]+)"/g,'href="$1#$2"').replace(/routerLink="([^"]+)"/g,'href="$1"').replace(/\[type\]="[^"]+"/g,'type="password"').replace(/\[\(ngModel\)\]="[^"]+"/g,'').replace(/\((?:click|ngSubmit)\)="[^"]+"/g,'').replace(/\[attr\.aria-pressed\]="[^"]+"/g,'aria-pressed="false"').replace(/\[attr\.aria-label\]="[^"]+"/g,'aria-label="Mostrar contraseña"').replace(/\[attr\.aria-busy\]="[^"]+"/g,'aria-busy="false"').replace(/\{\{visible\(\) \? 'Ocultar' : 'Ver'\}\}/g,'Ver').replace(/\[disabled\]="[^"]+"/g,'').replace(/\[hidden\]="[^"]+"/g,'').replace(/\{\{busy\(\) \? 'Procesando…' : '([^']+)'\}\}/g,'$1').replace(/\{\{message\(\)\}\}/g,'').replace(/\{\{pilotName\(\)\}\}/g,'invitado').replace(/\{\{pilotStatus\(\)\}\}/g,'Comprobando sesión…').replace(/\{\{pilotEmail\(\)\}\}/g,'Puedes crear una cuenta cuando quieras.');}
const header=convert(src('app/shared/header.html')),footer=convert(src('app/shared/footer.html'));
for(const [filename,title,template] of [['index.html','FORJA — Bot League','features/landing/landing.html'],['login.html','Ingresar — FORJA','features/auth/login.html'],['register.html','Crear cuenta — FORJA','features/auth/register.html'],['hub.html','Centro de operaciones — FORJA','features/hub/hub.html'],['about.html','Sobre el desarrollador — FORJA','features/about/about.html']]){
 let markup=convert(src('app/'+template));if(markup.includes('{{')||markup.includes('routerLink='))throw Error('Unconverted Angular template: '+filename);
 write(path.join(site,filename),`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#191a17"><title>${title}</title><link rel="icon" href="/assets/logo.svg" type="image/svg+xml"><link rel="stylesheet" href="/tailwind.css"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/assets/ui.css"><link rel="stylesheet" href="/assets/scenes.css"></head><body><a class="skip-link" href="#main">Saltar al contenido</a>${header}${markup}${footer}<script type="module" src="/portal.js"></script></body></html>`);
}
for(const name of ['styles.css','opening.css','tailwind.css'])write(path.join(site,name),src(name));
write(path.join(site,'validation.js'),src('app/core/validation.js'));
write(path.join(site,'portal-audio.js'),src('app/shared/portal-audio.js'));
write(path.join(site,'intro.js'),src('app/shared/intro.js'));
write(path.join(site,'menu-music.js'),src('app/shared/menu-music.js'));
write(path.join(site,'auth-feedback.js'),src('app/core/auth-feedback.js'));cpSync(path.join(project,'preview/ui/portal.js'),path.join(site,'portal.js'));
console.log('Preview HTML generated from Angular templates.');
