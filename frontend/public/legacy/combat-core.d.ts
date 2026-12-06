export interface Combatant {hp:number;damageStage:number;flipTimer:number;buffs:{shield:number};m:{hp:number;damage:number;kind:string}}
export interface MeleeImpact {damage:number;hp:number;stage:number;stageChanged:boolean;flipDuration:number;verticalImpulse:number;heavy:boolean}
export declare function damageLevel(bot:Pick<Combatant,'hp'|'m'>):0|1|2|3;
export declare function selectMeleeContacts<T extends Combatant&{i:number;x:number;z:number;face:number;charge:number;actionHeld:boolean;cd:number}>(a:T,b:T):Array<[T,T,1|-1]>;
export declare function resolveMeleeImpact(attacker:Combatant,defender:Combatant,previousHits?:number):MeleeImpact;
