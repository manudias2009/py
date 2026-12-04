import { getActiveCombatant, escapeHtml } from './state.js';
import { canActivate, canReactivate } from './rules.js';
import { renderCombatantsOverview } from './combatants.js';

export function renderSkills(state) {
  const c = getActiveCombatant(state);
  const listEl = document.getElementById('skills-list');

  if (c.skills.length === 0) {
    listEl.innerHTML = `
      <div class="text-center py-4 border border-dashed border-slate-800 rounded-lg text-slate-400 text-xs">
        Nenhuma habilidade catalogada para ${escapeHtml(c.name)}.
      </div>
    `;
    return;
  }

  listEl.innerHTML = c.skills
    .map((sk) => {
      const isLit = Boolean(sk.activated && sk.dc > 0);
      const semUsos = (Number(sk.uses) || 0) <= 0;
      let statusBadge = '';
      if (sk.dc > 0) {
        statusBadge = `<span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 whitespace-nowrap">Ativa · ${sk.dc}</span>`;
      } else if (sk.cooldown > 0) {
        statusBadge = `<span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30 whitespace-nowrap">Recarga · ${sk.cooldown}</span>`;
      } else if (semUsos) {
        statusBadge = `<span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-800 text-slate-500 border border-slate-700 whitespace-nowrap">Sem usos</span>`;
      } else {
        statusBadge = `<span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-800 text-slate-300 border border-slate-700 whitespace-nowrap">Pronta</span>`;
      }

      const rowCls = isLit
        ? 'bg-slate-900/95 border-emerald-400/70 ring-1 ring-emerald-400/25 opacity-100 shadow-md shadow-emerald-500/10'
        : 'bg-slate-950/90 border-slate-800/60 opacity-50 hover:opacity-75';

      const podeAtivar = canActivate(sk);
      const activateBtnCls = isLit
        ? 'bg-emerald-500 text-slate-950 border-emerald-400 cursor-default'
        : 'bg-indigo-600/90 hover:bg-indigo-500 text-white border-indigo-500/50 disabled:opacity-35 disabled:pointer-events-none';
      let activateTitle = 'Ativar: gasta 1 uso e inicia a contagem do DC';
      if (isLit) activateTitle = 'Habilidade acesa';
      else if (semUsos) activateTitle = 'Sem usos nesta batalha';
      else if (sk.cooldown > 0) activateTitle = `Em recarga (${sk.cooldown} turno(s))`;
      else if (sk.dc <= 0) activateTitle = 'Defina um DC maior que 0 para ativar';

      const podeReativar = canReactivate(sk);
      let reativarTitle = `Restaurar DC para ${sk.initialDc} (-1 uso)`;
      if (semUsos) reativarTitle = 'Sem usos nesta batalha';
      else if (sk.cooldown > 0) reativarTitle = `Em recarga (${sk.cooldown} turno(s))`;
      else if (!(Number(sk.initialDc) > 0)) reativarTitle = 'Ative a habilidade uma vez para registrar o DC inicial';

      const reativarBtn =
        sk.dc === 0
          ? `<button type="button" data-reactivate-skill="${escapeHtml(sk.id)}" ${podeReativar ? '' : 'disabled'} title="${escapeHtml(reativarTitle)}" class="px-2 py-1 rounded-md bg-emerald-600/90 hover:bg-emerald-500 disabled:opacity-35 disabled:pointer-events-none text-white text-[11px] font-semibold transition flex items-center gap-1 whitespace-nowrap"><i data-lucide="rotate-cw" class="w-3 h-3"></i><span>Reativar</span></button>`
          : '';

      const zerarCdBtn =
        sk.cooldown > 0
          ? `<button type="button" data-clear-cooldown="${escapeHtml(sk.id)}" title="Zerar a recarga desta habilidade" class="px-2 py-1 rounded-md bg-amber-600/80 hover:bg-amber-500 text-white text-[11px] font-semibold transition flex items-center gap-1 whitespace-nowrap"><i data-lucide="timer-off" class="w-3 h-3"></i><span>Zerar CD</span></button>`
          : '';

      return `
        <div class="${rowCls} border rounded-lg px-2.5 py-1.5 flex flex-wrap sm:flex-nowrap items-center gap-2 transition-all duration-200">
          <div class="flex-1 min-w-[160px] flex items-center gap-1.5">
            <button type="button" data-activate-skill="${escapeHtml(sk.id)}" ${podeAtivar ? '' : 'disabled'} title="${escapeHtml(activateTitle)}" class="px-2.5 py-1 rounded-md border text-[11px] font-semibold transition shrink-0 ${activateBtnCls}">Ativar</button>
            <input type="text" data-skill-id="${escapeHtml(sk.id)}" data-skill-field="name" value="${escapeHtml(sk.name)}" maxlength="60" aria-label="Nome da habilidade" class="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:outline-none rounded-md px-2.5 py-1 text-xs font-semibold text-white" />
          </div>
          <div class="flex flex-wrap sm:flex-nowrap items-center gap-1.5 shrink-0">
            <div class="flex items-center bg-slate-900 border border-slate-800 rounded-md px-2 py-1 w-20">
              <span class="text-[10px] font-semibold text-emerald-400 mr-1">DC</span>
              <input type="number" min="0" step="1" data-skill-id="${escapeHtml(sk.id)}" data-skill-field="dc" value="${sk.dc}" aria-label="DC" class="w-full bg-transparent text-xs font-bold text-emerald-300 focus:outline-none tabular-nums" />
            </div>
            <div class="flex items-center bg-slate-900 border border-slate-800 rounded-md px-2 py-1 w-20" title="Recarga base: valor que a recarga assume quando o DC chega a 0">
              <span class="text-[10px] font-semibold text-amber-400 mr-1">CD</span>
              <input type="number" min="0" step="1" data-skill-id="${escapeHtml(sk.id)}" data-skill-field="baseCooldown" value="${sk.baseCooldown}" aria-label="Cooldown base" class="w-full bg-transparent text-xs font-bold text-amber-300 focus:outline-none tabular-nums" />
            </div>
            <div class="flex items-center bg-slate-900 border border-slate-800 rounded-md px-2 py-1 w-32">
              <span class="text-[10px] font-semibold text-indigo-300 mr-1 whitespace-nowrap">Usos p. Batalha</span>
              <input type="number" min="0" step="1" data-skill-id="${escapeHtml(sk.id)}" data-skill-field="uses" value="${sk.uses ?? 0}" aria-label="Usos p. Batalha" class="w-full bg-transparent text-xs font-bold text-indigo-200 focus:outline-none tabular-nums" />
            </div>
            ${reativarBtn}
            ${zerarCdBtn}
            ${statusBadge}
            <button type="button" data-delete-skill="${escapeHtml(sk.id)}" title="Remover habilidade" class="p-1 rounded-md bg-slate-900 hover:bg-rose-950/70 text-slate-400 hover:text-rose-300 border border-slate-800 transition">
              <i data-lucide="x" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </div>
      `;
    })
    .join('');
}

export function bindSkillEvents(state, { renderAll, saveState, showToast }) {
  document.getElementById('add-skill-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const nameEl = document.getElementById('new-skill-name');
    const name = nameEl.value.trim();
    if (!name) return;

    const dc = Math.max(0, Math.floor(Number(document.getElementById('new-skill-dc').value) || 0));
    const baseCooldown = Math.max(0, Math.floor(Number(document.getElementById('new-skill-cd').value) || 0));
    const uses = Math.max(0, Math.floor(Number(document.getElementById('new-skill-uses').value) || 0));

    getActiveCombatant(state).skills.push({
      id: `sk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      dc,
      // Habilidade recém-catalogada entra Pronta: a recarga só começa
      // depois que o DC chegar a 0.
      cooldown: 0,
      baseCooldown,
      uses,
      initialDc: null,
      firstDcTurnSpent: false,
      activated: false
    });
    nameEl.value = '';
    renderAll();
    showToast(`Habilidade "${name}" catalogada`);
  });

  document.getElementById('skills-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-clear-cooldown]');
    if (!btn) return;
    const sk = getActiveCombatant(state).skills.find((s) => s.id === btn.getAttribute('data-clear-cooldown'));
    if (!sk) return;
    sk.cooldown = 0;
    renderAll();
    showToast(`Recarga de "${sk.name}" zerada`);
  });

  document.getElementById('skills-list').addEventListener('input', (e) => {
    const target = e.target;
    const skillId = target.getAttribute('data-skill-id');
    const field = target.getAttribute('data-skill-field');
    if (!skillId || !field) return;

    const skill = getActiveCombatant(state).skills.find((s) => s.id === skillId);
    if (!skill) return;

    if (field === 'name') {
      skill.name = target.value;
      saveState(state);
      return;
    }

    if (field === 'dc' || field === 'baseCooldown' || field === 'uses') {
      skill[field] = Math.max(0, Math.floor(Number(target.value) || 0));
      // DC zerado na mão apaga a habilidade.
      if (field === 'dc' && skill.dc === 0) skill.activated = false;
      renderCombatantsOverview(state);
      saveState(state);
    }
  });

  document.getElementById('skills-list').addEventListener('change', (e) => {
    const field = e.target.getAttribute('data-skill-field');
    if (field === 'dc' || field === 'baseCooldown' || field === 'uses') {
      renderSkills(state);
      if (window.lucide) window.lucide.createIcons();
    }
  });
}
