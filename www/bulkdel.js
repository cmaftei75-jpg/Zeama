// Ștergere în masă pentru Încasări și Cheltuieli: alegi ce ștergi, cu „Selectează tot”.
(function () {
  'use strict';
  const recs = () => (Array.isArray(window.__accRecs) ? window.__accRecs : []);
  const setRecs = (fn) => { if (window.__accSetRecs) window.__accSetRecs(fn); };
  const eur = (c) => (Number(c || 0) / 100).toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const el = (t, css, txt) => { const e = document.createElement(t); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; return e; };
  const btn = (txt, css, fn) => { const b = el('button', 'font:inherit;border-radius:10px;padding:9px 12px;border:1px solid #d9d3e6;background:#fff;margin:4px 6px 4px 0;cursor:pointer;' + (css || ''), txt); b.type = 'button'; b.onclick = fn; return b; };

  let kind = 'revenue';
  const sel = new Set();
  let overlay = null, panel = null, msg = '';

  const list = () => recs().filter((r) => r.kind === kind).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  function close() { if (overlay) overlay.remove(); overlay = null; panel = null; msg = ''; }

  function render() {
    if (!overlay) return;
    panel.textContent = '';
    const all = list();
    const n = sel.size;
    panel.appendChild(el('div', 'display:flex;justify-content:space-between;align-items:center;margin-bottom:6px', ''));
    panel.firstChild.append(el('div', 'font-weight:800;font-size:17px', 'Șterge înregistrări'), btn('✕', 'border:0;font-size:18px;background:none', close));
    panel.appendChild(el('div', 'font-size:12.5px;color:#8a3b00;background:#fff4e5;border-radius:10px;padding:8px;margin:6px 0 10px', 'Fă întâi un backup complet. Ștergerea nu se poate anula din aplicație.'));

    const tabs = el('div', 'display:flex;gap:6px;margin-bottom:8px');
    [['revenue', 'Încasări'], ['expense', 'Cheltuieli']].forEach(([k, t]) => {
      const cnt = recs().filter((r) => r.kind === k).length;
      tabs.appendChild(btn(t + ' (' + cnt + ')', 'flex:1;' + (kind === k ? 'background:#6d3fd1;color:#fff;border-color:#6d3fd1;font-weight:700' : ''), () => { kind = k; sel.clear(); msg = ''; render(); }));
    });
    panel.appendChild(tabs);

    const bar = el('div', 'display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px');
    bar.appendChild(btn('Selectează tot (' + all.length + ')', 'font-weight:700', () => { all.forEach((r) => sel.add(r.id)); render(); }));
    bar.appendChild(btn('Deselectează tot', '', () => { sel.clear(); render(); }));
    panel.appendChild(bar);

    if (!all.length) panel.appendChild(el('div', 'color:#5c5270;padding:12px 0', 'Nu există înregistrări la această categorie.'));
    all.forEach((r) => {
      const row = el('label', 'display:flex;gap:8px;align-items:flex-start;padding:7px 0;border-top:1px solid #eee;font-size:13px');
      const cb = el('input'); cb.type = 'checkbox'; cb.checked = sel.has(r.id);
      cb.onchange = () => { cb.checked ? sel.add(r.id) : sel.delete(r.id); render(); };
      const txt = el('span', 'flex:1;min-width:0');
      txt.appendChild(el('b', 'display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap', (r.number ? r.number + ' · ' : '') + (r.name || '(fără nume)')));
      txt.appendChild(el('small', 'color:#5c5270', (r.date || '') + ' · ' + (r.status === 'paid' ? 'plătită' : r.status === 'draft' ? 'ciornă' : 'neplătită')));
      row.append(cb, txt, el('span', 'white-space:nowrap;font-weight:600', eur(r.gross)));
      panel.appendChild(row);
    });

    if (msg) panel.appendChild(el('div', 'font-size:13px;margin:8px 0;color:#1b6e34', msg));
    panel.appendChild(btn('🗑 Șterge selectate (' + n + ')', 'width:100%;margin-top:10px;background:#b3261e;color:#fff;border-color:#b3261e;font-weight:700;' + (n ? '' : 'opacity:.4;cursor:default'), () => {
      if (!n) return;
      if (!window.confirm('Ștergi ' + n + ' înregistrări din ' + (kind === 'revenue' ? 'încasări' : 'cheltuieli') + '? Nu se poate anula.')) return;
      const ids = new Set(sel);
      setRecs((prev) => prev.filter((r) => !ids.has(r.id)));
      sel.clear(); msg = '✔ Șterse ' + ids.size + ' înregistrări.'; render();
    }));
  }

  function open() {
    if (overlay) return;
    overlay = el('div', 'position:fixed;inset:0;z-index:2147483646;background:rgba(20,12,35,.45);display:flex;align-items:flex-end;justify-content:center;font:14px system-ui,sans-serif;color:#241b33');
    panel = el('div', 'width:min(100vw,520px);max-height:88vh;overflow:auto;background:#fff;border-radius:18px 18px 0 0;padding:14px;box-sizing:border-box');
    overlay.appendChild(panel);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    document.body.appendChild(overlay);
    render();
  }
  window.accBulkDelete = open;

  // intrare în meniu, ca la „Curse Onlogist”
  new MutationObserver(() => {
    const m = document.querySelector('.menu-list');
    if (m && !m.querySelector('.tx-bulkdel-entry')) {
      const b = el('button', '', '🗑 Șterge înregistrări'); b.className = 'tx-bulkdel-entry'; b.type = 'button'; b.onclick = open;
      const onl = m.querySelector('.tx-onl-entry');
      m.insertBefore(b, onl ? onl.nextSibling : m.firstChild);
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
