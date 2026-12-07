import type { MotionPhysicsAdapter } from './motion-core.js';
import type { TimedBot } from './bot-timers.js';
import type { ResourceBot } from '../../src/app/arena/resource-core.js';
export type Pilot = TimedBot&ResourceBot&{i:number;x:number;y:number;z:number;vx:number;vy:number;vz:number;face:number;flip:number;wheel:number;m:{hp:number;speed:number;scale:number;charge:number;kind:string};buffs:Record<string,number>}
export type PilotPhysicsPort = MotionPhysicsAdapter&{recover?(bot:Pilot):void};
export interface PilotControls {throttle:number;turn:number;action:boolean;recover:boolean;boost:boolean}
export interface PilotStepEvents {damageEffect:null|{x:number;y:number;z:number;stage:number};recovered:boolean;boostStarted:boolean;actionStarted:boolean;overheatedStarted:boolean;overheatedEnded:boolean;boundaryHits:{x:number;z:number}[];controlTime:number;drive:number}
export declare function stepPilotSimulation(bot:Pilot,other:Pilot,controls:PilotControls,dt:number,options:{physics?:PilotPhysicsPort|null;arena:{obstacles:[number,number,number,number][]};energyRegenMultiplier?:number }):PilotStepEvents;
