import { getActiveCombatant, formatNum } from './state.js';
import { applyStatusOp } from './rules.js';
import { addStatusLog } from './logs.js';

export function updateEaPreview(state) {
  const amount = Math.max(0, Number(document.getElementById('calc-ea-amount').value) || 0);
  const ref = Math.max(0, Math.min(100, Number(state.refinamento) || 0));
  const effective = Number((amount * (1 - ref / 100)).toFixed(2));
  document.getElementById('ea-preview-text').textContent =
    ref > 0
      ? `Efetivo E.A: ${formatNum(effective)} (-${ref}%)`
      : `Efetivo E.A: ${formatNum(effective)}`;
}

export function renderCalculator(state) {
  const refInput = document.getElementById('calc-ea-refinamento');
  if (document.activeElement !== refInput) {
    refInput.value = String(state.refinamento);
  }
  updateEaPreview(state);
}

export function bindCalculatorEvents(state, { renderAll, saveState, showToast }) {
  document.getElementById('calc-ea-amount').addEventListener('input', () => updateEaPreview(state));
  document.getElementById('calc-ea-refinamento').addEventListener('input', (e) => {
    state.refinamento = Math.max(0, Math.min(100, Number(e.target.value) || 0));
    updateEaPreview(state);
    saveState(state);
  });

  document.getElementById('btn-ref-minus').addEventListener('click', () => {
    state.refinamento = Math.max(0, (Number(state.refinamento) || 0) - 5);
    renderCalculator(state);
    saveState(state);
  });

  document.getElementById('btn-ref-plus').addEventListener('click', () => {
    state.refinamento = Math.min(100, (Number(state.refinamento) || 0) + 5);
    renderCalculator(state);
    saveState(state);
  });

  function runCalculator(op) {
    const combatant = getActiveCombatant(state);
    const items = applyStatusOp(combatant, {
      op,
      eaAmount: document.getElementById('calc-ea-amount').value,
      vidaAmount: document.getElementById('calc-vida-amount').value,
      sangueAmount: document.getElementById('calc-sangue-amount').value,
      refinamento: state.refinamento
    });

    if (items.length === 0) {
      showToast('Informe ao menos um valor maior que 0');
      return;
    }

    addStatusLog(state, { combatantName: combatant.name, op, items });
    renderAll();

    const resumo = items
      .map((it) => `${op === 'sub' ? '-' : '+'}${formatNum(it.effective)} ${it.statLabel}`)
      .join(', ');
    const limitado = items.some((it) => it.clamped);
    showToast(limitado ? `${resumo} (limite atingido)` : resumo);
  }

  document.getElementById('btn-calc-sub').addEventListener('click', () => runCalculator('sub'));
  document.getElementById('btn-calc-add').addEventListener('click', () => runCalculator('add'));
}
