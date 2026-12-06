export interface PickupType {id:string;duration:number;respawn:number}
export interface PickupBot {i:number;x:number;y:number;z:number;hp:number;energy:number;flipTimer:number;buffs:Record<string,number>;m:{hp:number}}
export interface Pickup {x:number;z:number;type:PickupType}
export declare function canCollectPower(bot:PickupBot,type:PickupType):boolean;
export declare function selectPickupCollector<T extends PickupBot>(bots:T[],pickup:Pickup,options?:{training?:boolean;canCollect?:(bot:T,type:PickupType)=>boolean;range?:number;tieDistance?:number}):T|null;
export declare function applyPowerUp(bot:PickupBot,type:PickupType):Partial<PickupBot>;
