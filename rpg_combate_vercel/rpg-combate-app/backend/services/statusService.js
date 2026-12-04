const { applyStatusOp } = require('./combatRules');

function applyCalculator(state, { combatantId, op, eaAmount = 0, vidaAmount = 0, sangueAmount = 0, refinamento = 0 }) {
  const combatant = state.combatants.find((c) => c.id === combatantId) || state.combatants[0];
  const items = applyStatusOp(combatant, { op, eaAmount, vidaAmount, sangueAmount, refinamento });

  if (items.length > 0) {
    state.statusLogs.unshift({
      id: `log-${Date.now()}`,
      turn: state.turn,
      time: new Date().toTimeString().slice(0, 8),
      combatantName: combatant.name,
      op,
      items
    });
    if (state.statusLogs.length > 50) state.statusLogs.length = 50;
  }

  return { state, items };
}

module.exports = { applyCalculator };
