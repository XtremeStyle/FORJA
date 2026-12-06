export interface CollisionBot {x:number;y:number;z:number;vx:number;vz:number;m:{scale:number;weight:number}}
export declare function resolveBotCollision(a:CollisionBot,b:CollisionBot):{nx:number;nz:number}|null;
