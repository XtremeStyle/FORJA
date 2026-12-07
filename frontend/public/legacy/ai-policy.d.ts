export interface AIPickup {
  x: number;
  z: number;
  cooldown: number;
  type: { id: string };
}

export interface AIPilot {
  x: number;
  z: number;
  vx: number;
  vz: number;
  face: number;
  hp: number;
  energy: number;
  heat?: number;
  overheated?: boolean;
  charge: number;
  flipTimer: number;
  m: { hp: number };
}

export interface AIControls {
  throttle: number;
  turn: number;
  action: boolean;
  recover: boolean;
  boost: boolean;
}

export class ArenaAIPolicy {
  constructor(difficulty?: 'easy' | 'normal' | 'hard');
  reset(): void;
  decide(bot: AIPilot, opponent: AIPilot, context: {
    simTime: number;
    pickups: AIPickup[];
    canCollect: (bot: AIPilot, type: AIPickup['type']) => boolean;
  }): AIControls;
}
