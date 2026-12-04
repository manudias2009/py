/**
 * Regras de combate (fonte única no frontend).
 *
 * ATENÇÃO: o espelho destas regras no backend fica em
 * backend/services/combatRules.js. Alterou aqui, altere lá também.
 *
 * Ciclo de uma habilidade:
 *   Pronta → Ativar (gasta 1 uso, DC começa a contar)
 *          → DC cai 1 por turno
 *          → DC = 0: a habilidade apaga e a Recarga (CD) reinicia no CD base
 *          → CD cai 1 por turno até 0
 *          → Pronta de novo (Reativar gasta 1 uso e devolve o DC inicial)
 */

export function canActivate(sk) {
  return sk.dc > 0 && !sk.activated && sk.cooldown === 0 && (Number(sk.uses) || 0) > 0;
}

export function activateSkill(sk) {
  if (!canActivate(sk)) return false;
  sk.initialDc = sk.dc;
  sk.activated = true;
  sk.firstDcTurnSpent = true;
  sk.uses = Math.max(0, (Number(sk.uses) || 0) - 1);
  return true;
}

export function canReactivate(sk) {
  return sk.dc === 0 && sk.cooldown === 0 && Number(sk.initialDc) > 0 && (Number(sk.uses) || 0) > 0;
}

export function reactivateSkill(sk) {
  if (!canReactivate(sk)) return false;
  sk.dc = Number(sk.initialDc);
  sk.activated = true;
  sk.firstDcTurnSpent = true;
  sk.uses = Math.max(0, (Number(sk.uses) || 0) - 1);
  return true;
}

// Avança 1 turno para uma habilidade. DC tem prioridade sobre a recarga.
export function advanceSkillTurn(sk) {
  if (sk.dc > 0) {
    // DC preenchido na mão, sem passar pelo botão Ativar: registra o DC inicial
    // para que Reativar funcione depois (sem descontar uso).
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

export function skillStatus(sk) {
  if (sk.dc > 0) return 'ativa';
  if (sk.cooldown > 0) return 'recarga';
  return 'pronta';
}

/**
 * Aplica uma conta nos status do combatente, com clamp em [0, máx].
 * O Refinamento só reduz dano de E.A, e só na subtração.
 * Retorna os itens para o registro.
 */
export function applyStatusOp(combatant, { op, eaAmount = 0, vidaAmount = 0, sangueAmount = 0, refinamento = 0 }) {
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
      // true quando o valor bateu no piso (0) ou no teto (máx)
      clamped: Number(raw.toFixed(2)) !== stat.current
    });
  });

  return items;
}
