const rules = require('./combatRules');

function addSkill(state, combatantId, { name, dc = 0, cooldown = 0, baseCooldown, uses = 3 }) {
  const combatant = state.combatants.find((c) => c.id === combatantId);
  if (!combatant) return null;
  const toInt = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const skill = {
    id: `sk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: String(name || '').trim(),
    dc: toInt(dc),
    // Habilidade recém-catalogada entra Pronta.
    cooldown: 0,
    baseCooldown: toInt(typeof baseCooldown === 'undefined' ? cooldown : baseCooldown),
    uses: toInt(uses),
    initialDc: null,
    firstDcTurnSpent: false,
    activated: false
  };
  combatant.skills.push(skill);
  return skill;
}

function findSkill(state, combatantId, skillId) {
  const combatant = state.combatants.find((c) => c.id === combatantId);
  return combatant ? combatant.skills.find((s) => s.id === skillId) : undefined;
}

function activateSkill(state, combatantId, skillId) {
  const skill = findSkill(state, combatantId, skillId);
  if (!skill || !rules.activateSkill(skill)) return null;
  return skill;
}

function reactivateSkill(state, combatantId, skillId) {
  const skill = findSkill(state, combatantId, skillId);
  if (!skill || !rules.reactivateSkill(skill)) return null;
  return skill;
}

function clearCooldown(state, combatantId, skillId) {
  const skill = findSkill(state, combatantId, skillId);
  if (!skill) return null;
  skill.cooldown = 0;
  return skill;
}

function removeSkill(state, combatantId, skillId) {
  const combatant = state.combatants.find((c) => c.id === combatantId);
  if (!combatant) return false;
  const prevLen = combatant.skills.length;
  combatant.skills = combatant.skills.filter((s) => s.id !== skillId);
  return combatant.skills.length < prevLen;
}

module.exports = { addSkill, activateSkill, reactivateSkill, clearCooldown, removeSkill };
