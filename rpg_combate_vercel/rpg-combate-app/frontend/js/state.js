export const STORAGE_KEY = 'rpg_status_cooldown_tracker_v1';

export function createDefaultState() {
  return {
    turn: 1,
    activeCombatantId: 'player',
    refinamento: 0,
    history: [],
    statusLogs: [],
    combatants: [
      {
        id: 'player',
        role: 'player',
        name: 'Meu Personagem',
        ea: { current: 500, max: 500 },
        vida: { current: 100, max: 100 },
        sangue: { current: 100, max: 100 },
        skills: [
          { id: 'sk-1', name: 'Corte Concentrado', dc: 2, cooldown: 0, baseCooldown: 4, uses: 3, initialDc: 2, firstDcTurnSpent: true, activated: true },
          { id: 'sk-2', name: 'Barreira de E.A', dc: 0, cooldown: 0, baseCooldown: 2, uses: 2, initialDc: 2, firstDcTurnSpent: true, activated: false }
        ]
      },
      {
        id: 'opp-1',
        role: 'opponent',
        name: 'Oponente 1',
        ea: { current: 400, max: 400 },
        vida: { current: 120, max: 120 },
        sangue: { current: 100, max: 100 },
        skills: [
          { id: 'sk-3', name: 'Investida Sombria', dc: 1, cooldown: 0, baseCooldown: 3, uses: 2, initialDc: 1, firstDcTurnSpent: true, activated: true }
        ]
      }
    ]
  };
}

// Mantém o status entre 0 e o máximo, e o máximo sempre >= 1.
export function clampStat(stat) {
  if (!stat || typeof stat !== 'object') return { current: 0, max: 1 };
  const rawMax = Number(stat.max);
  stat.max = Number.isFinite(rawMax) && rawMax >= 1 ? Number(rawMax.toFixed(2)) : 1;
  const rawCur = Number(stat.current);
  const cur = Number.isFinite(rawCur) ? rawCur : 0;
  stat.current = Number(Math.max(0, Math.min(stat.max, cur)).toFixed(2));
  return stat;
}

export function clampCombatantStats(combatant) {
  ['ea', 'vida', 'sangue'].forEach((key) => {
    if (!combatant[key] || typeof combatant[key] !== 'object') {
      combatant[key] = { current: 0, max: 1 };
    }
    clampStat(combatant[key]);
  });
  return combatant;
}

function normalizeSkill(sk) {
  const toInt = (v, fallback = 0) => {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  };
  sk.dc = toInt(sk.dc);
  sk.cooldown = toInt(sk.cooldown);
  sk.uses = toInt(sk.uses, 3);
  // CD base: valor catalogado que reinicia a recarga quando o DC chega a 0.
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

// Normaliza um estado vindo do localStorage (ou de uma versão anterior do app).
export function normalizeState(state) {
  if (!Array.isArray(state.history)) state.history = [];
  if (!Array.isArray(state.statusLogs)) state.statusLogs = [];
  const turn = Math.floor(Number(state.turn));
  state.turn = Number.isFinite(turn) && turn >= 1 ? turn : 1;
  const ref = Number(state.refinamento);
  state.refinamento = Number.isFinite(ref) ? Math.max(0, Math.min(100, Math.round(ref))) : 0;

  state.combatants.forEach((c) => {
    clampCombatantStats(c);
    if (!Array.isArray(c.skills)) c.skills = [];
    c.skills.forEach(normalizeSkill);
  });

  if (!state.combatants.some((c) => c.id === state.activeCombatantId)) {
    state.activeCombatantId = state.combatants[0].id;
  }
  return state;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.combatants) && parsed.combatants.length > 0) {
        return normalizeState(parsed);
      }
    }
  } catch (e) {}
  return createDefaultState();
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {}
}

// Reseta sem trocar a referência do objeto, para que os listeners
// já registrados continuem apontando para o estado em uso.
export function resetStateInPlace(state) {
  const fresh = createDefaultState();
  Object.keys(state).forEach((key) => delete state[key]);
  Object.assign(state, fresh);
  return state;
}

export function getActiveCombatant(state) {
  let found = state.combatants.find((c) => c.id === state.activeCombatantId);
  if (!found) {
    found = state.combatants[0];
    state.activeCombatantId = found.id;
  }
  return found;
}

// Próximo nome livre de oponente, sem repetir números já usados.
export function nextOpponentName(state) {
  const used = new Set(state.combatants.map((c) => String(c.name || '').trim()));
  let idx = 1;
  while (used.has(`Oponente ${idx}`)) idx += 1;
  return `Oponente ${idx}`;
}

export function formatNum(n) {
  const val = Number(n);
  if (!Number.isFinite(val)) return '0';
  return Number.isInteger(val) ? String(val) : String(Number(val.toFixed(2)));
}

export function calcPct(current, max) {
  const m = Number(max);
  const c = Number(current);
  if (!Number.isFinite(m) || m <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((c / m) * 100)));
}

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
