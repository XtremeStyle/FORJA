/** The campaign rival is fictional; every attack uses the same bounded Arena resources. */
export const PACT_BOSS = Object.freeze({
  id: 'sombra',
  name: 'LUCIFER / FUNDICIÓN IX',
  role: 'Custodio / F-09',
  hp: 172,
  speed: 5.5,
  damage: 21,
  scale: 1.22,
  color: '#8e2520',
  kind: 'horizontal',
  charge: 1.12,
  weight: 1.35,
});

const PHASES = ['Citación', 'Cobro', 'Amago de ceniza', 'Cláusula final'];
const clamp = value => Math.max(-1, Math.min(1, value));

export function pactTactics(bot, opponent, input, time) {
  const health = bot.hp / bot.m.hp;
  const phase = health > .75 ? 0 : health > .5 ? 1 : health > .25 ? 2 : 3;
  const offsetX = opponent.x - bot.x;
  const offsetZ = opponent.z - bot.z;
  const distance = Math.hypot(offsetX, offsetZ);
  const angle = Math.atan2(offsetX, offsetZ) - bot.face;
  const heading = Math.atan2(Math.sin(angle), Math.cos(angle));
  const opening = Math.abs(heading) < .65;
  const feint = phase === 2 && distance < 3.1 && time % 3.7 < .7;
  const controls = {
    ...input,
    turn: clamp(heading * 1.5),
    throttle: feint ? -.62 : Math.abs(heading) > 1.15 ? .18 : 1,
    action: !feint && (opening || distance < 2.7),
    boost: opening && distance > (phase === 3 ? 2.4 : 4.2) && bot.energy > 24,
    recover: true,
  };
  return { phase, label: PHASES[phase], controls };
}
