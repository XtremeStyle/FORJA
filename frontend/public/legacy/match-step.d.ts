import type { Pilot, PilotControls, PilotPhysicsPort } from './pilot-simulation.js';
import type { Pickup, PickupType } from './pickup-core.js';
import type { ArenaSurge } from './arena-event.js';
export interface MatchStepState {bots:Pilot[];stats:{actions:number;hits:number;damage:number;control:number;pickups:number;bestCombo:number}[];pickups:Pickup[];roundBase:{damage:number;hits:number;control:number}[];round:number;simTime:number;timer:number;trainingMoved:boolean;arenaSurge?:ArenaSurge;pressed?:Set<string>;config?:{mode:string}}
export interface MatchStepEvents {pilots:{pilotIndex:number;damageEffect:null|{x:number;y:number;z:number;stage:number};recovered:boolean;boostStarted:boolean;actionStarted:boolean;overheatedStarted:boolean;overheatedEnded:boolean;boundaryHits:{x:number;z:number}[];controlTime:number;drive:number}[];pickups:{pilotIndex:number;x:number;z:number;type:PickupType;pilotName:string}[];impacts:unknown[];trainingKnockouts:number[];winner:number|null;surgeChanged:ArenaSurge|null}
export declare function advanceReadyPowerups(match:MatchStepState,dt:number,options?:{training?:boolean}):MatchStepEvents['pickups'];
export declare function resolveActiveContacts(match:MatchStepState,physics?:PilotPhysicsPort|null):unknown[];
export declare function advanceActiveMatch(match:MatchStepState,dt:number,options:{physics?:PilotPhysicsPort|null;arena:{obstacles:[number,number,number,number][]};getControls:(bot:Pilot,other:Pilot)=>PilotControls;training?:boolean}):MatchStepEvents;
export declare function resetTrainingPilots(match:MatchStepState,indices:number[],physics?:PilotPhysicsPort|null):void;
