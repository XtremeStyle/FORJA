export interface TimedBot {flipTimer:number;recover:number;roll:number;fxClock:number;damageStage:number;cd:number;active:number;hit:number;impactFlash:number;combo:number;comboTime:number;buffs:Record<string,number>}
export interface BotTimerEvents {damageEffect:boolean;recovered:boolean;flipTarget:number}
export declare function advanceBotTimers(bot:TimedBot,dt:number,recoverPressed?:boolean):BotTimerEvents;
