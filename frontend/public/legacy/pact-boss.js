/** Fictional campaign-only rival. The four phases use ordinary combat resources. */
export const PACT_BOSS = Object.freeze({
  id: 'sombra',
  name: 'SOMBRA DE LA FUNDICIÓN',
  role: 'Custodio / F-09',
  hp: 164,
  speed: 5.1,
  damage: 19,
  scale: 1.18,
  color: '#b84a3f',
  kind: 'horizontal',
  charge: 1.35,
  weight: 1.23,
});

const PHASES = ['Citación', 'Amago', 'Carga por pulsos', 'Cláusula final'];

export function pactTactics(bot, opponent, input, time) {
  const health = bot.hp / bot.m.hp;
  const phase = health > .75 ? 0 : health > .5 ? 1 : health > .25 ? 2 : 3;
  const near = Math.hypot(bot.x - opponent.x, bot.z - opponent.z) < 3.4;
  const controls = { ...input };
  if (!bot.flipTimer) {
    if (phase === 0) controls.boost = false;
    if (phase === 1 && near && opponent.charge > .65) {
      controls.throttle = -.55;
      controls.action = false;
      controls.boost = false;
    }
    if (phase === 2) {
      const active = time % 3.2 > 1.25;
      controls.action = input.action && active;
      controls.throttle = active ? input.throttle : Math.min(input.throttle, .25);
      controls.boost = input.boost && active;
    }
  }
  return { phase, label: PHASES[phase], controls };
}
