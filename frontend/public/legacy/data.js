// Fictional gameplay values, not real robot specifications.
export const MECHS=[
{id:'atlas',name:'ATLAS',role:'Elevador / A-04',hp:122,speed:4.6,damage:16,scale:1.05,color:'#ff9d51',ability:'Elevación',desc:'Chasis blindado y una pala animada. Resistente y estable.',kind:'flipper',charge:1.5,weight:1.1},
{id:'lynx',name:'LYNX',role:'Tambor / L-X',hp:128,speed:6.2,damage:15,scale:.93,color:'#54e3dc',ability:'Tambor giratorio',desc:'Tambor de contacto rápido. Puede encadenar golpes con menos pausa.',kind:'drum',charge:1.0,weight:0.91},
{id:'volt',name:'VOLT',role:'Disco vertical / V-02',hp:127,speed:5.5,damage:18,scale:1,color:'#f2d363',ability:'Disco giratorio',desc:'Una silueta baja con un disco animado y paneles de contraste.',kind:'vertical',charge:1.22,weight:1.05},
{id:'specter',name:'SPECTER',role:'Barra horizontal / S-9',hp:128,speed:5.85,damage:17,scale:1,color:'#b9a1fa',ability:'Barra giratoria',desc:'Perfil ancho, diseño asimétrico y un mecanismo de giro horizontal.',kind:'horizontal',charge:1.12,weight:0.97},
{id:'kestrel',name:'KESTREL',role:'Cañón / K-07',hp:144,speed:5.45,damage:19,scale:1,color:'#e8b34b',ability:'Cañón de eje largo',desc:'Mantén el mecanismo hasta cargarlo y apunta. Su pulso cruza la pista en línea recta.',kind:'cannon',charge:1.15,weight:1.14},
{id:'gavilan',name:'GAVILÁN',role:'Patada cinética / G-02',hp:122,speed:5.95,damage:17,scale:.98,color:'#c9d2da',ability:'Patada cinética',desc:'Silueta baja con zancos y zaga; golpea con el impulso del salto.',kind:'brawler',charge:1.22,weight:1.0},
{id:'harrier',name:'HARRIER',role:'Misil / H-10',hp:136,speed:5.9,damage:17,scale:1,color:'#7fd4ff',ability:'Misil guiado',desc:'Carga una descarga guiada que vira hacia el rival si tiene espacio.',kind:'missile',charge:1.28,weight:1.02},
{id:'bulldozer',name:'BULLDOZER',role:'Ferro / B-06',hp:148,speed:4.5,damage:19,scale:1.2,color:'#9aa7b2',ability:'Ferro cinético',desc:'Su martillo desplaza más al rival, con una recuperación más lenta.',kind:'rammer',charge:1.5,weight:1.27},
{id:'brasa',name:'BRASA',role:'Pinza orbital / BR-08',hp:142,speed:5.1,damage:18,scale:1.08,color:'#ef8459',ability:'Impulso orbital',desc:'Chasis asimétrico con aro cautivo y brazo de impacto. Aprovecha su impulso en corta distancia.',kind:'brawler',charge:1.22,weight:1.14},
{id:'cefiro',name:'CÉFIRO',role:'Doble pala / CF-11',hp:108,speed:5.3,damage:14,scale:.92,color:'#7dd9c5',ability:'Doble pala',desc:'Acabado verde frío, cabina ahusada y dos palas separadas. Maniobra rápido pero cede blindaje.',kind:'flipper',charge:1.45,weight:0.95}]

export const ARENAS=[{name:'La fundición',short:'Fundición',desc:'Acero oscuro, luces ámbar y perímetro industrial.',floor:[.16,.19,.22],accent:[.95,.45,.15],obstacles:[]},{name:'Sector neón',short:'Neón',desc:'Pista de acero azul, señales luminosas y esquinas marcadas.',floor:[.10,.17,.24],accent:[.18,.85,1],obstacles:[]},{name:'Hangar cero',short:'Hangar',desc:'Pista abierta con marcas verdes y postes laterales.',floor:[.18,.19,.15],accent:[.65,.85,.25],obstacles:[[-8,-5,1,2],[8,5,1,2]]}];
export const MODES=[{id:'solo',name:'Duelo contra IA',desc:'Tres rondas · tres dificultades',icon:'cpu'},{id:'local',name:'Multijugador local',desc:'Dos pilotos · teclado o mandos',icon:'users'},{id:'training',name:'Entrenamiento',desc:'Practica sin límite de tiempo',icon:'target'}];

// All numbers below are fictional arcade balance values, not hardware specifications.
export const POWERUPS=Object.freeze([
 Object.freeze({id:'repair',name:'REPARACIÓN',color:'#5cf29a',icon:'repair',duration:0,respawn:15,desc:'Recupera hasta el 22% del blindaje máximo.',short:'+22% HP',shape:'cross'}),
 Object.freeze({id:'shield',name:'ÉGIDA',color:'#67c9ff',icon:'shield',duration:6,respawn:14,desc:'Reduce el daño recibido un 40% durante 6 s.',short:'−40% daño / 6 s',shape:'shield'}),
 Object.freeze({id:'charge',name:'PULSO',color:'#c5a2ff',icon:'pulse',duration:7,respawn:13,desc:'Carga el mecanismo un 55% más rápido durante 7 s.',short:'+55% carga / 7 s',shape:'pulse'}),
 Object.freeze({id:'nitro',name:'NITRO',color:'#ffc45b',icon:'bolt',duration:6,respawn:12,desc:'Recupera 35 de energía y aumenta la velocidad un 18% durante 6 s.',short:'+35 energía / 6 s',shape:'bolt'}),
 Object.freeze({id:'coolant',name:'REFRIGERANTE',color:'#67ebe6',icon:'crystal',duration:0,respawn:16,desc:'Retira 32 puntos de calor del motor.',short:'−32 calor',shape:'crystal'}),
 Object.freeze({id:'capacitor',name:'CAPACITOR',color:'#ffe77b',icon:'capacitor',duration:0,respawn:17,desc:'Añade 45 puntos porcentuales de carga al mecanismo.',short:'+45% carga',shape:'capacitor'})
]);
export const AI_LEVELS=Object.freeze({
 easy:{name:'Recluta',description:'Reacciona despacio, ataca de frente y deja oportunidades para aprender.',interval:.48,aim:.55,boost:false},
 normal:{name:'Veterano',description:'Persigue módulos útiles, maniobra y aprovecha los momentos de ataque.',interval:.18,aim:1,boost:true},
 hard:{name:'Élite',description:'Anticipa desplazamientos, disputa módulos y se retira para recargar.',interval:.09,aim:1,boost:true}
});
export const CONTROL_GUIDE=Object.freeze([
 ['Avanzar / retroceder','W / S','↑ / ↓','Stick ↑ / ↓'],
 ['Girar izquierda / derecha','A / D','← / →','Stick ← / →'],
 ['Cargar mecanismo (mantener)','F','J','A / RT'],
 ['Turbo (mantener)','Q','L','B'],
 ['Enderezar si estás volcado','R','K','X'],
 ['Cambiar cámara','V','V','Botón en pantalla'],
 ['Pausar','Esc','Esc','Botón en pantalla']
]);
