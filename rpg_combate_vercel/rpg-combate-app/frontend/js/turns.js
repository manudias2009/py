import { resetStateInPlace } from './state.js';
import { advanceSkillTurn } from './rules.js';

export function bindTurnEvents(state, { renderAll, showToast }) {
  document.getElementById('btn-next-turn').addEventListener('click', () => {
    // O snapshot guarda tudo o que a passagem de turno afeta,
    // incluindo o registro de contas e o refinamento.
    const snapshot = JSON.parse(
      JSON.stringify({
        turn: state.turn,
        refinamento: state.refinamento,
        combatants: state.combatants,
        statusLogs: state.statusLogs
      })
    );
    state.history.push(snapshot);
    if (state.history.length > 20) state.history.shift();

    state.turn += 1;
    state.combatants.forEach((c) => c.skills.forEach(advanceSkillTurn));

    renderAll();
    const turnBox = document.getElementById('turn-display').parentElement;
    turnBox.classList.remove('pulse-update');
    void turnBox.offsetWidth;
    turnBox.classList.add('pulse-update');
    showToast(`Turno ${state.turn} iniciado`);
  });

  document.getElementById('btn-undo-turn').addEventListener('click', () => {
    if (state.history.length === 0) return;
    const prev = state.history.pop();
    state.turn = prev.turn;
    state.combatants = prev.combatants;
    if (Array.isArray(prev.statusLogs)) state.statusLogs = prev.statusLogs;
    if (typeof prev.refinamento === 'number') state.refinamento = prev.refinamento;
    if (!state.combatants.some((c) => c.id === state.activeCombatantId)) {
      state.activeCombatantId = state.combatants[0].id;
    }
    renderAll();
    showToast(`Retornou ao Turno ${state.turn}`);
  });

  document.getElementById('btn-open-reset').addEventListener('click', () => {
    document.getElementById('reset-modal').classList.remove('hidden');
  });
  document.getElementById('btn-cancel-reset').addEventListener('click', () => {
    document.getElementById('reset-modal').classList.add('hidden');
  });
  document.getElementById('btn-confirm-reset').addEventListener('click', () => {
    // Reset sem trocar a referência: os listeners já registrados
    // continuam enxergando o mesmo objeto de estado.
    resetStateInPlace(state);
    document.getElementById('reset-modal').classList.add('hidden');
    renderAll();
    showToast('Combate resetado');
  });
}
