const fs = require('fs');
const path = require('path');
const { normalizeState } = require('../services/combatRules');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'state.json');

function createDefaultState() {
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

function loadState() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.combatants) && parsed.combatants.length > 0) {
        return normalizeState(parsed);
      }
    }
  } catch (err) {
    console.error('Erro ao carregar state.json:', err.message);
  }
  const initial = createDefaultState();
  saveState(initial);
  return initial;
}

function saveState(state) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.error('Erro ao salvar state.json:', err.message);
  }
}

module.exports = { createDefaultState, loadState, saveState };
