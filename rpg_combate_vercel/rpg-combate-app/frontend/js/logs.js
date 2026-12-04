import { formatNum, escapeHtml } from './state.js';

export function addStatusLog(state, { combatantName, op, items }) {
  state.statusLogs.unshift({
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    turn: state.turn,
    time: new Date().toTimeString().slice(0, 8),
    combatantName,
    op,
    items
  });
  if (state.statusLogs.length > 50) state.statusLogs.length = 50;
}

export function renderStatusLogs(state) {
  const listEl = document.getElementById('status-logs-list');
  document.getElementById('btn-clear-logs').disabled = state.statusLogs.length === 0;

  if (state.statusLogs.length === 0) {
    listEl.innerHTML = `
      <div class="text-center py-3 border border-dashed border-slate-800 rounded-lg text-slate-500 text-xs">
        Nenhuma conta realizada nos status ainda.
      </div>
    `;
    return;
  }

  const badgeStyles = {
    ea: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    vida: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    sangue: 'bg-rose-500/15 text-rose-300 border-rose-500/30'
  };

  listEl.innerHTML = state.statusLogs
    .map((log) => {
      const sign = log.op === 'sub' ? '-' : '+';
      const opColor = log.op === 'sub' ? 'text-rose-300' : 'text-emerald-300';
      const items = Array.isArray(log.items) ? log.items : [];

      const seqHtml = items
        .map((it) => {
          const refText = it.refinamento > 0 ? ` <span class="text-cyan-400/90">(${formatNum(it.amount)} - ${it.refinamento}% Ref)</span>` : '';
          const clampText = it.clamped
            ? ` <span class="text-amber-400/90 text-[10px] font-semibold" title="Valor limitado entre 0 e o máximo">(limite)</span>`
            : '';
          return `
            <span class="inline-flex items-center gap-1.5 bg-slate-900/90 border border-slate-800 rounded px-2 py-0.5">
              <span class="px-1 py-0.2 rounded border text-[10px] font-bold ${badgeStyles[it.statKey] || ''}">${escapeHtml(it.statLabel)}</span>
              <span class="text-slate-300">${formatNum(it.before)} <span class="font-bold ${opColor}">${sign} ${formatNum(it.effective)}</span>${refText} = <strong class="text-white">${formatNum(it.after)}</strong>${clampText}</span>
            </span>
          `;
        })
        .join('<span class="text-slate-600">&rarr;</span>');

      return `
        <div class="bg-slate-950/60 border border-slate-800/80 rounded-lg px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
          <div class="flex flex-wrap items-center gap-1.5 min-w-0">
            <span class="px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300 text-[10px] font-bold">T${log.turn}</span>
            <span class="font-semibold text-slate-200 truncate max-w-[130px]">${escapeHtml(log.combatantName)}</span>
            ${seqHtml}
          </div>
          <span class="text-[10px] text-slate-500 shrink-0">${escapeHtml(log.time)}</span>
        </div>
      `;
    })
    .join('');
}

export function bindLogEvents(state, { saveState, showToast }) {
  document.getElementById('btn-clear-logs').addEventListener('click', () => {
    state.statusLogs = [];
    renderStatusLogs(state);
    saveState(state);
    showToast('Registro de contas limpo');
  });
}
