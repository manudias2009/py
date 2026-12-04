/**
 * Regras de combate (espelho de frontend/js/rules.js).
 *
 * ATENÇÃO: estas regras existem em dois lugares porque o frontend usa
 * ES Modules e o backend usa CommonJS. Alterou aqui, altere em
 * frontend/js/rules.js também.
 */

function canActivate(sk) {
  return sk.dc > 0 && !sk.activated && sk.cooldown === 0 && (Number(sk.uses) || 0) > 0;
}

function activateSkill(sk) {
  if (!canActivate(sk)) return false;
  sk.initialDc = sk.dc;
  sk.activated = true;
  sk.firstDcTurnSpent = true;
  sk.uses = Math.max(0, (Number(sk.uses) || 0) - 1);
  return true;
}

function canReactivate(sk) {
  return sk.dc === 0 && sk.cooldown === 0 && Number(sk.initialDc) > 0 && (Number(sk.uses) || 0) > 0;
}

function reactivateSkill(sk) {
  if (!canReactivate(sk)) return false;
  sk.dc = Number(sk.initialDc);
  sk.activated = true;
  sk.firstDcTurnSpent = true;
  sk.uses = Math.max(0, (Number(sk.uses) || 0) - 1);
  return true;
}

function advanceSkillTurn(sk) {
  if (sk.dc > 0) {
    if (sk.initialDc === null) sk.initialDc = sk.dc;
    sk.firstDcTurnSpent = true;
    sk.dc = Math.max(0, sk.dc - 1);
    if (sk.dc === 0) {
      sk.activated = false;
      sk.cooldown = Math.max(0, Number(sk.baseCooldown) || 0);
    }
  } else if (sk.cooldown > 0) {
    sk.cooldown = Math.max(0, sk.cooldown - 1);
  }
  return sk;
}

function applyStatusOp(combatant, { op, eaAmount = 0, vidaAmount = 0, sangueAmount = 0, refinamento = 0 }) {
  const ref = Math.max(0, Math.min(100, Number(refinamento) || 0));
  const items = [];

  const stats = [
    { key: 'ea', label: 'E.A', amount: eaAmount, useRef: true },
    { key: 'vida', label: 'Vida', amount: vidaAmount, useRef: false },
    { key: 'sangue', label: 'Sangue', amount: sangueAmount, useRef: false }
  ];

  stats.forEach(({ key, label, amount, useRef }) => {
    const value = Math.max(0, Number(amount) || 0);
    if (value <= 0) return;

    const stat = combatant[key];
    const before = stat.current;
    const applyRef = useRef && op === 'sub' && ref > 0;
    const effective = applyRef ? Number((value * (1 - ref / 100)).toFixed(2)) : value;
    const raw = op === 'sub' ? before - effective : before + effective;
    const max = Number(stat.max) || 1;

    stat.current = Number(Math.max(0, Math.min(max, raw)).toFixed(2));

    items.push({
      statLabel: label,
      statKey: key,
      before,
      amount: value,
      effective,
      refinamento: applyRef ? ref : 0,
      after: stat.current,
      clamped: Number(raw.toFixed(2)) !== stat.current
    });
  });

  return items;
}

function clampStat(stat) {
  if (!stat || typeof stat !== 'object') return { current: 0, max: 1 };
  const rawMax = Number(stat.max);
  stat.max = Number.isFinite(rawMax) && rawMax >= 1 ? Number(rawMax.toFixed(2)) : 1;
  const rawCur = Number(stat.current);
  const cur = Number.isFinite(rawCur) ? rawCur : 0;
  stat.current = Number(Math.max(0, Math.min(stat.max, cur)).toFixed(2));
  return stat;
}

function normalizeSkill(sk) {
  const toInt = (v, fallback = 0) => {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  };
  sk.dc = toInt(sk.dc);
  sk.cooldown = toInt(sk.cooldown);
  sk.uses = toInt(sk.uses, 3);
  sk.baseCooldown = typeof sk.baseCooldown === 'undefined' ? sk.cooldown : toInt(sk.baseCooldown);
  if (typeof sk.initialDc === 'undefined') sk.initialDc = null;
  if (sk.initialDc !== null) {
    const n = Math.floor(Number(sk.initialDc));
    sk.initialDc = Number.isFinite(n) && n > 0 ? n : null;
  }
  if (typeof sk.firstDcTurnSpent !== 'boolean') sk.firstDcTurnSpent = false;
  if (typeof sk.activated !== 'boolean') sk.activated = false;
  if (sk.dc === 0) sk.activated = false;
  return sk;
}

function normalizeState(state) {
  if (!Array.isArray(state.history)) state.history = [];
  if (!Array.isArray(state.statusLogs)) state.statusLogs = [];
  const turn = Math.floor(Number(state.turn));
  state.turn = Number.isFinite(turn) && turn >= 1 ? turn : 1;
  const ref = Number(state.refinamento);
  state.refinamento = Number.isFinite(ref) ? Math.max(0, Math.min(100, Math.round(ref))) : 0;

  state.combatants.forEach((c) => {
    ['ea', 'vida', 'sangue'].forEach((key) => {
      if (!c[key] || typeof c[key] !== 'object') c[key] = { current: 0, max: 1 };
      clampStat(c[key]);
    });
    if (!Array.isArray(c.skills)) c.skills = [];
    c.skills.forEach(normalizeSkill);
  });

  if (!state.combatants.some((c) => c.id === state.activeCombatantId)) {
    state.activeCombatantId = state.combatants[0].id;
  }
  return state;
}

module.exports = {
  canActivate,
  activateSkill,
  canReactivate,
  reactivateSkill,
  advanceSkillTurn,
  applyStatusOp,
  clampStat,
  normalizeSkill,
  normalizeState
};
