// 🧾 ELSTER: cifrele din aplicație, gata de copiat în scriptul Tampermonkey „Accountable → ELSTER”.
(function () {
  'use strict';
  const recs = () => (Array.isArray(window.__accRecs) ? window.__accRecs : []);
  const ke = (r) => (window.accAmounts ? window.accAmounts(r) : { net: 0, vat: 0, credit: 0, deductible: 0, gross: 0 });
  const euro = (c) => String(Math.trunc((Number(c) || 0) / 100));                         // bază: euro întregi
  const ct = (c) => { const n = Math.round(Number(c) || 0), s = n < 0 ? '-' : '', a = Math.abs(n); return s + Math.floor(a / 100) + ',' + String(a % 100).padStart(2, '0'); }; // sumă cu cenți
  const show = (c) => (Math.round(Number(c) || 0) / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const inYear = (d, y) => String(d || '').slice(0, 4) === String(y);

  function ustva(y, q) {
    const v = window.accYe(recs(), y, q);
    const b81 = Math.trunc(v.paidNet19 / 100), b86 = Math.trunc(v.paidNet7 / 100);
    const tax = Math.round(b81 * 19) + Math.round(b86 * 7);           // ELSTER calculează taxa din baza în euro întregi
    const kz83 = tax - v.input;
    return {
      app: 'accountable', v: 1, form: 'ustva', year: y, period: 'Q' + q,
      title: 'Umsatzsteuer-Voranmeldung ' + y + ' · ' + q + '. Quartal',
      fields: { 81: euro(v.paidNet19), 86: euro(v.paidNet7), 66: ct(v.input), 83: ct(kz83) },
      labels: { 81: 'Umsätze 19 % (Bemessungsgrundlage)', 86: 'Umsätze 7 % (Bemessungsgrundlage)', 66: 'Vorsteuer aus Rechnungen', 83: 'Verbleibende Vorauszahlung (ELSTER rechnet selbst)' },
      check: { output: v.output, input: v.input, appVat: v.vat },
    };
  }
  function ustYear(y) {
    const v = window.accYe(recs(), y);
    return {
      app: 'accountable', v: 1, form: 'ust', year: y, period: 'Jahr',
      title: 'Umsatzsteuererklärung ' + y,
      fields: { 177: euro(v.paidNet19), ...(v.paidNet7 ? { 86: euro(v.paidNet7) } : {}), 320: ct(v.input) },
      labels: { 177: 'Lieferungen und sonstige Leistungen zu 19 % (Bemessungsgrundlage)', 86: 'Umsätze 7 %', 320: 'Vorsteuerbeträge aus Rechnungen von anderen Unternehmern' },
      note: 'Vorauszahlungssoll (Summe der angemeldeten Vorauszahlungen) und 7 %-Umsätze bitte in ELSTER prüfen.',
    };
  }
  function euer(y) {
    const all = recs();
    const rev = all.filter((r) => r.kind === 'revenue' && r.status === 'paid' && inYear(r.paymentDate, y));
    const exp = all.filter((r) => r.kind === 'expense' && r.status === 'paid' && inYear(r.paymentDate, y));
    const net = rev.reduce((s, r) => s + ke(r).net, 0), out = rev.reduce((s, r) => s + ke(r).vat, 0);
    const byCat = {}; let vst = 0;
    exp.forEach((r) => { const a = ke(r); byCat[r.category || 'Other business costs'] = (byCat[r.category || 'Other business costs'] || 0) + a.deductible; vst += a.credit; });
    const isSub = (k) => /^subcontract/i.test(k); const sub = Object.entries(byCat).filter(([k]) => isSub(k)).reduce((s, [, v]) => s + v, 0), rest = Object.entries(byCat).filter(([k]) => !isSub(k)).reduce((s, [, v]) => s + v, 0);
    return {
      app: 'accountable', v: 1, form: 'euer', year: y, period: 'Jahr',
      title: 'Anlage EÜR ' + y + ' (Zufluss-/Abflussprinzip)',
      fields: { 112: ct(net), 140: ct(out), ...(sub ? { 110: ct(sub) } : {}), 183: ct(rest), 185: ct(vst) },
      labels: { 112: 'Umsatzsteuerpflichtige Betriebseinnahmen (netto)', 140: 'Vereinnahmte Umsatzsteuer', 110: 'Bezogene Fremdleistungen', 183: 'Übrige unbeschränkt abziehbare Betriebsausgaben', 185: 'Gezahlte Vorsteuerbeträge' },
      breakdown: byCat,
      note: 'Kz 186 (an das Finanzamt gezahlte USt) und Kz 141 (vom Finanzamt erstattete USt) bitte aus dem Kontoauszug eintragen. Kategorien bei Bedarf in ELSTER auf eigene Zeilen verteilen.',
      profit: net + out - sub - rest - vst,
    };
  }

  async function copy(pkg) {
    const text = 'ACCOUNTABLE-ELSTER ' + JSON.stringify(pkg);
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } ta.remove(); return ok;
    }
  }

  const el = (t, css, txt) => { const e = document.createElement(t); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; return e; };
  let ov = null, year = new Date().getFullYear(), msg = '';
  function card(p, pkg) {
    const c = el('div', 'border:1px solid #ece8f3;border-radius:14px;padding:12px;margin:8px 0;background:#fbf9ff');
    c.appendChild(el('div', 'font-weight:800;margin-bottom:6px', pkg.title));
    Object.entries(pkg.fields).forEach(([k, v]) => {
      const r = el('div', 'display:flex;justify-content:space-between;gap:8px;font-size:13px;padding:2px 0');
      r.append(el('span', 'color:#5c5270', 'Kz ' + k + ' · ' + (pkg.labels[k] || '')), el('b', 'white-space:nowrap', v + (/,/.test(v) ? ' €' : ' € (întregi)')));
      c.appendChild(r);
    });
    if (pkg.breakdown) {
      const d = el('details', 'font-size:12.5px;margin-top:6px'); d.appendChild(el('summary', 'cursor:pointer;color:#6d3fd1', 'Cheltuieli pe categorii'));
      Object.entries(pkg.breakdown).forEach(([k, v]) => d.appendChild(el('div', 'display:flex;justify-content:space-between', '')).append(el('span', '', k), el('span', '', show(v))));
      c.appendChild(d);
    }
    if (pkg.note) c.appendChild(el('div', 'font-size:12px;color:#8a5a00;margin-top:6px', pkg.note));
    const b = el('button', 'margin-top:8px;width:100%;padding:11px;border-radius:12px;border:0;background:#6d3fd1;color:#fff;font:inherit;font-weight:700', '📋 Copiază pentru ELSTER');
    b.type = 'button'; b.onclick = async () => { msg = (await copy(pkg)) ? '✔ Copiat: ' + pkg.title + '. Deschide formularul în Mein ELSTER și apasă „⬇ Completează” în scriptul Accountable.' : '⚠ Nu am putut copia. Încearcă din nou.'; render(); };
    c.appendChild(b); p.appendChild(c);
  }
  function render() {
    if (!ov) return; const p = ov.firstChild; p.textContent = '';
    const h = el('div', 'display:flex;justify-content:space-between;align-items:center'); h.appendChild(el('b', 'font-size:17px', '🧾 Completare automată ELSTER'));
    const x = el('button', 'border:0;background:none;font-size:18px', '✕'); x.onclick = () => { ov.remove(); ov = null; }; h.appendChild(x); p.appendChild(h);
    p.appendChild(el('div', 'font-size:12.5px;color:#5c5270;margin:6px 0 10px', '1) Copiezi aici declarația. 2) În Mein ELSTER deschizi același formular. 3) În panoul „Accountable” al scriptului apeși „⬇ Completează”. Verifici și trimiți tu. Pentru rectificare bifezi „Berichtigte Anmeldung” în script.'));
    const years = [...new Set(recs().map((r) => String(r.paymentDate || r.date || '').slice(0, 4)).filter((s) => /^\d{4}$/.test(s)))].sort().reverse();
    const sel = el('select', 'padding:8px;border-radius:10px;margin-bottom:6px'); (years.length ? years : [String(year)]).forEach((y) => { const o = el('option', '', y); o.value = y; o.selected = String(year) === y; sel.appendChild(o); });
    sel.onchange = () => { year = Number(sel.value); msg = ''; render(); }; p.appendChild(sel);
    if (msg) p.appendChild(el('div', 'font-size:13px;margin:6px 0;color:' + (/^✔/.test(msg) ? '#1b6e34' : '#8a5a00'), msg));
    if (!window.accYe) { p.appendChild(el('div', 'color:#b3261e', 'Calculul nu e disponibil în această versiune.')); return; }
    p.appendChild(el('div', 'font-weight:700;margin-top:8px', 'Voranmeldung (trimestrial)'));
    [1, 2, 3, 4].forEach((q) => card(p, ustva(year, q)));
    p.appendChild(el('div', 'font-weight:700;margin-top:12px', 'Declarații anuale'));
    card(p, ustYear(year)); card(p, euer(year));
  }
  function open() {
    if (ov) return; ov = el('div', 'position:fixed;inset:0;z-index:2147483646;background:rgba(20,12,35,.45);display:flex;align-items:flex-end;justify-content:center;font:14px system-ui,sans-serif;color:#241b33');
    ov.appendChild(el('div', 'width:min(100vw,540px);max-height:90vh;overflow:auto;background:#fff;border-radius:18px 18px 0 0;padding:16px;box-sizing:border-box'));
    ov.onclick = (e) => { if (e.target === ov) { ov.remove(); ov = null; } };
    document.body.appendChild(ov); render();
  }
  window.accElster = { open, ustva, ustYear, euer };
  new MutationObserver(() => {
    const m = document.querySelector('.menu-list');
    if (m && !m.querySelector('.tx-elster-entry')) {
      const b = el('button', '', '🧾 ELSTER (completare automată)'); b.className = 'tx-elster-entry'; b.type = 'button'; b.onclick = open;
      const a = m.querySelector('.tx-onl-entry'); m.insertBefore(b, a ? a.nextSibling : m.firstChild);
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
