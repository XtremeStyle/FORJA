export function combatCondition(bot) {
  if (bot.hp <= 0) return { label: 'BAJA', state: 'critical' };
  if (bot.flipTimer > 0) return { label: 'VOLCADO · RECUPÉRATE', state: 'warning' };
  if (bot.damageStage >= 2) return { label: 'SISTEMA CRÍTICO', state: 'critical' };
  if (bot.damageStage > 0) return { label: 'BLINDAJE DAÑADO', state: 'warning' };
  if (bot.charge >= .75) return { label: 'MECANISMO LISTO', state: 'ready' };
  return { label: '', state: 'normal' };
}
