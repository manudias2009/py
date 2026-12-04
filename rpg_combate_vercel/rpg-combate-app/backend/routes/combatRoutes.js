const express = require('express');
const { createDefaultState, loadState, saveState } = require('../store/stateStore');
const { applyCalculator } = require('../services/statusService');
const { addSkill, activateSkill, reactivateSkill, clearCooldown, removeSkill } = require('../services/skillService');
const { passTurn, undoTurn } = require('../services/turnService');
const { normalizeState } = require('../services/combatRules');

const router = express.Router();

router.get('/state', (req, res) => {
  res.json(loadState());
});

router.put('/state', (req, res) => {
  const body = req.body;
  if (!body || !Array.isArray(body.combatants) || body.combatants.length === 0) {
    return res.status(400).json({ error: 'Estado inválido: combatants ausente ou vazio' });
  }
  const state = normalizeState(body);
  saveState(state);
  res.json({ ok: true });
});

router.post('/reset', (req, res) => {
  const fresh = createDefaultState();
  saveState(fresh);
  res.json(fresh);
});

router.post('/calculator', (req, res) => {
  const state = loadState();
  const result = applyCalculator(state, req.body);
  saveState(state);
  res.json(result);
});

router.post('/turn/next', (req, res) => {
  const state = loadState();
  passTurn(state);
  saveState(state);
  res.json(state);
});

router.post('/turn/undo', (req, res) => {
  const state = loadState();
  const updated = undoTurn(state);
  if (!updated) return res.status(400).json({ error: 'Sem histórico para desfazer' });
  saveState(state);
  res.json(state);
});

router.post('/combatants/:id/skills', (req, res) => {
  const state = loadState();
  const skill = addSkill(state, req.params.id, req.body);
  if (!skill) return res.status(404).json({ error: 'Combatente não encontrado' });
  saveState(state);
  res.json(skill);
});

router.post('/combatants/:id/skills/:skillId/activate', (req, res) => {
  const state = loadState();
  const skill = activateSkill(state, req.params.id, req.params.skillId);
  if (!skill) return res.status(400).json({ error: 'Não foi possível ativar a habilidade' });
  saveState(state);
  res.json(skill);
});

router.post('/combatants/:id/skills/:skillId/reactivate', (req, res) => {
  const state = loadState();
  const skill = reactivateSkill(state, req.params.id, req.params.skillId);
  if (!skill) return res.status(400).json({ error: 'Não foi possível reativar a habilidade' });
  saveState(state);
  res.json(skill);
});

router.post('/combatants/:id/skills/:skillId/clear-cooldown', (req, res) => {
  const state = loadState();
  const skill = clearCooldown(state, req.params.id, req.params.skillId);
  if (!skill) return res.status(404).json({ error: 'Habilidade não encontrada' });
  saveState(state);
  res.json(skill);
});

router.delete('/combatants/:id/skills/:skillId', (req, res) => {
  const state = loadState();
  const ok = removeSkill(state, req.params.id, req.params.skillId);
  if (!ok) return res.status(404).json({ error: 'Habilidade não encontrada' });
  saveState(state);
  res.json({ ok: true });
});

module.exports = router;
