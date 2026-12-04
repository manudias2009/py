const { advanceSkillTurn } = require('./combatRules');

function passTurn(state) {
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

  return state;
}

function undoTurn(state) {
  if (!Array.isArray(state.history) || state.history.length === 0) return null;
  const prev = state.history.pop();
  state.turn = prev.turn;
  state.combatants = prev.combatants;
  if (Array.isArray(prev.statusLogs)) state.statusLogs = prev.statusLogs;
  if (typeof prev.refinamento === 'number') state.refinamento = prev.refinamento;
  if (!state.combatants.some((c) => c.id === state.activeCombatantId)) {
    state.activeCombatantId = state.combatants[0].id;
  }
  return state;
}

module.exports = { passTurn, undoTurn };
