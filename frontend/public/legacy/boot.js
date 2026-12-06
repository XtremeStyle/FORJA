import { createApp } from './app.js';
const root=document.getElementById('app-root');
try { const r=await fetch('./shell.html'); if(!r.ok) throw new Error('No se pudo cargar la interfaz'); root.innerHTML=await r.text(); createApp(root); }
catch(e){root.textContent='No se pudo iniciar FORJA: '+e.message; console.error(e);}
