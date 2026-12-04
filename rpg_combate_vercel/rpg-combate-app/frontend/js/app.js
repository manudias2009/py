import { loadState, saveState, getActiveCombatant } from './state.js';
import { activateSkill, reactivateSkill } from './rules.js';
import { renderCombatantsOverview, renderActiveCombatant, bindCombatantEvents } from './combatants.js';
import { renderCalculator, bindCalculatorEvents } from './calculator.js';
import { renderSkills, bindSkillEvents } from './skills.js';
import { renderStatusLogs, bindLogEvents } from './logs.js';
import { bindTurnEvents } from './turns.js';

// Uma única referência de estado para toda a vida da página.
// O reset muta este objeto no lugar (ver resetStateInPlace), nunca o substitui.
const state = loadState();
let toastTimer = null;

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.remove('opacity-0', 'translate-y-2');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('opacity-0', 'translate-y-2'), 2000);
}

function renderAll() {
  renderCombatantsOverview(state);
  renderActiveCombatant(state);
  renderCalculator(state);
  renderSkills(state);
  renderStatusLogs(state);
  if (window.lucide) window.lucide.createIcons();
  saveState(state);
}

document.addEventListener('click', (e) => {
  const selectBtn = e.target.closest('[data-select-combatant]');
  if (selectBtn) {
    state.activeCombatantId = selectBtn.getAttribute('data-select-combatant');
    renderAll();
    return;
  }

  const delSkillBtn = e.target.closest('[data-delete-skill]');
  if (delSkillBtn) {
    const id = delSkillBtn.getAttribute('data-delete-skill');
    const c = getActiveCombatant(state);
    c.skills = c.skills.filter((s) => s.id !== id);
    renderAll();
    showToast('Habilidade removida');
    return;
  }

  const activateBtn = e.target.closest('[data-activate-skill]');
  if (activateBtn) {
    const id = activateBtn.getAttribute('data-activate-skill');
    const sk = getActiveCombatant(state).skills.find((item) => item.id === id);
    if (!sk) return;
    if (activateSkill(sk)) {
      renderAll();
      showToast(`"${sk.name}" ativada (DC ${sk.dc}, ${sk.uses} uso(s) restante(s))`);
    } else if ((Number(sk.uses) || 0) <= 0) {
      showToast(`"${sk.name}" sem usos nesta batalha`);
    } else if (sk.cooldown > 0) {
      showToast(`"${sk.name}" em recarga (${sk.cooldown})`);
    } else if (sk.dc <= 0) {
      showToast('Defina um DC maior que 0 para ativar');
    }
    return;
  }

  const reactivateBtn = e.target.closest('[data-reactivate-skill]');
  if (reactivateBtn) {
    const id = reactivateBtn.getAttribute('data-reactivate-skill');
    const sk = getActiveCombatant(state).skills.find((item) => item.id === id);
    if (!sk) return;
    if (reactivateSkill(sk)) {
      renderAll();
      showToast(`"${sk.name}" reativada (DC ${sk.dc}, -1 uso)`);
    } else if (sk.cooldown > 0) {
      showToast(`"${sk.name}" em recarga (${sk.cooldown})`);
    } else if ((Number(sk.uses) || 0) <= 0) {
      showToast(`"${sk.name}" sem usos nesta batalha`);
    } else {
      showToast('Passe 1 turno com DC > 0 para registrar o DC inicial');
    }
  }
});

const ctx = { renderAll, saveState, showToast };
bindCombatantEvents(state, ctx);
bindCalculatorEvents(state, ctx);
bindSkillEvents(state, ctx);
bindLogEvents(state, ctx);
bindTurnEvents(state, ctx);

renderAll();
