export interface ResourceBot {energy:number;charge:number;spinAngle:number;boostHeld:boolean;actionHeld:boolean;flipTimer:number;hp:number;damageStage:number;cd:number;active:number;buffs:{charge:number};m:{charge:number;kind:string}}
export declare function resolveBoostState(bot:ResourceBot,controls:{boost?:boolean}):{boost:boolean;started:boolean};
export declare function advancePilotResources(bot:ResourceBot,controls:{action?:boolean},dt:number,boost:boolean,energyRegenMultiplier?:number):{actionStarted:boolean};
