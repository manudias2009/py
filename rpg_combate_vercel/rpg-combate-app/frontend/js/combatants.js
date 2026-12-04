import { getActiveCombatant, formatNum, calcPct, escapeHtml, clampStat, nextOpponentName } from './state.js';

export function renderCombatantsOverview(state) {
  const overviewEl = document.getElementById('combatants-overview');
  const opponents = state.combatants.filter((c) => c.role === 'opponent');

  document.getElementById('opponent-count').textContent = String(opponents.length);
  document.getElementById('btn-add-opponent').disabled = opponents.length >= 3;

  overviewEl.innerHTML = state.combatants
    .map((c) => {
      const isActive = c.id === state.activeCombatantId;
      const isPlayer = c.role === 'player';
      const activeSkills = c.skills.filter((s) => s.dc > 0).length;
      const cdSkills = c.skills.filter((s) => s.dc === 0 && s.cooldown > 0).length;
      const borderCls = isActive
        ? isPlayer
          ? 'bg-slate-900 border-indigo-500/80 ring-1 ring-indigo-500/30'
          : 'bg-slate-900 border-rose-500/80 ring-1 ring-rose-500/30'
        : 'bg-slate-900/50 border-slate-800/80 hover:border-slate-700';

      return `
        <button type="button" data-select-combatant="${escapeHtml(c.id)}" class="text-left px-2.5 py-1.5 rounded-xl border transition ${borderCls}">
          <div class="flex items-center justify-between gap-1.5 mb-1">
            <span class="text-xs font-bold truncate flex items-center gap-1.5 ${isPlayer ? 'text-indigo-300' : 'text-rose-300'}">
              <span class="w-1.5 h-1.5 rounded-full shrink-0 ${isPlayer ? 'bg-cyan-400' : 'bg-rose-400'}"></span>
              ${escapeHtml(c.name || (isPlayer ? 'Meu Personagem' : 'Oponente'))}
            </span>
            <span class="text-[10px] text-slate-400 font-medium shrink-0 tabular-nums">${activeSkills}DC · ${cdSkills}CD</span>
          </div>
          <div class="flex items-center justify-between gap-1 text-[11px] tabular-nums text-slate-300">
            <span><strong class="text-cyan-400">EA</strong> ${formatNum(c.ea.current)}</span>
            <span><strong class="text-emerald-400">VD</strong> ${formatNum(c.vida.current)}</span>
            <span><strong class="text-rose-400">SG</strong> ${formatNum(c.sangue.current)}</span>
          </div>
        </button>
      `;
    })
    .join('');
}

export function renderActiveCombatant(state) {
  const c = getActiveCombatant(state);
  const isPlayer = c.role === 'player';

  document.getElementById('turn-display').textContent = String(state.turn);
  document.getElementById('btn-undo-turn').disabled = state.history.length === 0;

  const badge = document.getElementById('active-role-badge');
  badge.textContent = isPlayer ? 'Meu Campo' : 'Oponente';
  badge.className = isPlayer
    ? 'px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shrink-0 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
    : 'px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shrink-0 bg-rose-500/20 text-rose-300 border border-rose-500/30';

  const nameInput = document.getElementById('active-name-input');
  if (document.activeElement !== nameInput) nameInput.value = c.name;
  document.getElementById('skills-owner-name').textContent = c.name;

  const removeBtn = document.getElementById('btn-remove-opponent');
  removeBtn.classList.toggle('hidden', isPlayer);
  removeBtn.classList.toggle('flex', !isPlayer);

  [
    { key: 'ea', curId: 'stat-ea-current', maxId: 'stat-ea-max', barId: 'ea-bar', lblId: 'ea-pct-label' },
    { key: 'vida', curId: 'stat-vida-current', maxId: 'stat-vida-max', barId: 'vida-bar', lblId: 'vida-pct-label' },
    { key: 'sangue', curId: 'stat-sangue-current', maxId: 'stat-sangue-max', barId: 'sangue-bar', lblId: 'sangue-pct-label' }
  ].forEach(({ key, curId, maxId, barId, lblId }) => {
    const curEl = document.getElementById(curId);
    const maxEl = document.getElementById(maxId);
    if (document.activeElement !== curEl) curEl.value = formatNum(c[key].current);
    if (document.activeElement !== maxEl) maxEl.value = formatNum(c[key].max);
    const pct = calcPct(c[key].current, c[key].max);
    document.getElementById(barId).style.width = `${pct}%`;
    document.getElementById(lblId).textContent = `${pct}%`;
  });
}

export function bindCombatantEvents(state, { renderAll, saveState, showToast }) {
  document.getElementById('btn-add-opponent').addEventListener('click', () => {
    const opponents = state.combatants.filter((c) => c.role === 'opponent');
    if (opponents.length >= 3) return;
    const name = nextOpponentName(state);
    const id = 'opp-' + Date.now();
    state.combatants.push({
      id,
      role: 'opponent',
      name,
      ea: { current: 400, max: 400 },
      vida: { current: 100, max: 100 },
      sangue: { current: 100, max: 100 },
      skills: []
    });
    state.activeCombatantId = id;
    renderAll();
    showToast(`${name} adicionado`);
  });

  document.getElementById('btn-remove-opponent').addEventListener('click', () => {
    const c = getActiveCombatant(state);
    if (c.role === 'player') return;
    state.combatants = state.combatants.filter((item) => item.id !== c.id);
    state.activeCombatantId = state.combatants[0].id;
    renderAll();
    showToast(`${c.name} removido`);
  });

  document.getElementById('active-name-input').addEventListener('input', (e) => {
    const c = getActiveCombatant(state);
    c.name = e.target.value;
    document.getElementById('skills-owner-name').textContent = c.name || 'Combatente';
    renderCombatantsOverview(state);
    saveState(state);
  });

  [
    ['stat-ea-current', 'ea'],
    ['stat-ea-max', 'ea'],
    ['stat-vida-current', 'vida'],
    ['stat-vida-max', 'vida'],
    ['stat-sangue-current', 'sangue'],
    ['stat-sangue-max', 'sangue']
  ].forEach(([elId, statKey]) => {
    const prop = elId.endsWith('-max') ? 'max' : 'current';
    const el = document.getElementById(elId);

    el.addEventListener('input', (e) => {
      const c = getActiveCombatant(state);
      const val = Number(e.target.value);
      c[statKey][prop] = Number.isFinite(val) ? val : 0;
      // Mantém o atual dentro de [0, máx] mesmo quando o máx é reduzido.
      clampStat(c[statKey]);
      renderCombatantsOverview(state);
      const pct = calcPct(c[statKey].current, c[statKey].max);
      document.getElementById(`${statKey}-bar`).style.width = `${pct}%`;
      document.getElementById(`${statKey}-pct-label`).textContent = `${pct}%`;
      saveState(state);
    });

    // Ao confirmar o campo, mostra o valor já limitado. O valor é escrito
    // direto no input porque renderActiveCombatant não mexe no campo em foco.
    el.addEventListener('change', () => {
      const c = getActiveCombatant(state);
      clampStat(c[statKey]);
      el.value = formatNum(c[statKey][prop]);
      renderActiveCombatant(state);
      renderCombatantsOverview(state);
      saveState(state);
    });
  });
}
