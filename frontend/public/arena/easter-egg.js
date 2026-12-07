// Hidden fictional prototype code: short industrial phrase. State machine is pure and testable.

export const EASTER_EGG_SEQUENCE=['G','H','O','S','T'];
export const EASTER_EGG_MESSAGE='CÓDIGO DE FÁBRICA: MODO GHOST ACTIVADO';

export function createEasterEggState(){return {position:0,fired:false}}

export function feedEasterEggKey(state,key){
 const current=state.fired?{position:0,fired:false}:state;
 const expected=EASTER_EGG_SEQUENCE[current.position];
 if(!expected||key!=='Key'+expected)return {position:0,fired:false};
 const next=current.position+1;
 if(next>=EASTER_EGG_SEQUENCE.length)return {position:0,fired:true};
 return {position:next,fired:false};
}
