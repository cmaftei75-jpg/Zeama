// Backup separat: doar Încasări sau doar Cheltuieli, cu toate fișierele și pozele lor.
// Același format ca backup-ul complet (v3), deci se restaurează din Setări → Restaurare.
(function () {
  'use strict';
  const DB = 'accountable-ledger';
  const el = (t, css, txt) => { const e = document.createElement(t); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; return e; };
  const btn = (txt, css, fn) => { const b = el('button', 'font:inherit;border-radius:12px;padding:12px;border:1px solid #d9d3e6;background:#fff;margin:4px 0;width:100%;cursor:pointer;text-align:left;' + (css || ''), txt); b.type = 'button'; b.onclick = fn; return b; };
  const safe = (s) => String(s || 'document').replace(/[\\/:*?"<>|]/g, '_').slice(0, 100) || 'document';
  const isPdf = (f) => /\.pdf$/i.test(f.name || '') || f.type === 'application/pdf';
  const ledgerRecs = () => (Array.isArray(window.__accRecs) ? window.__accRecs : []);

  function openDb() {
    return new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  }
  function getOne(db, store, key) {
    return new Promise((res, rej) => { const q = db.transaction(store).objectStore(store).get(key); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  }
  async function sha256Hex(buf) {
    const d = new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
    return Array.from(d, (x) => x.toString(16).padStart(2, '0')).join('');
  }
  // previzualizare JPEG a primei pagini, pentru PDF-urile care nu au una salvată
  async function renderPreview(blob) {
    const lib = await import(new URL('./vendor/pdfjs/pdf.min.mjs', document.baseURI).href);
    lib.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs/pdf.worker.min.mjs', document.baseURI).href;
    const doc = await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false }).promise;
    const page = await doc.getPage(1);
    const vp1 = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale: 700 / vp1.width });
    const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    return await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.8));
  }

  async function build(kind, say) {
    const db = await openDb();
    const ledger = (await getOne(db, 'state', 'ledger')) || {};
    const recs = (ledger.records && ledger.records.length ? ledger.records : ledgerRecs()).filter((r) => r.kind === kind);
    const snapshot = {
      records: recs,
      transactions: [],
      profile: ledger.profile || {},
      balances: Array.isArray(ledger.balances) ? ledger.balances : [],
      uiState: ledger.uiState || {},
    };
    const fileIds = [...new Set(recs.map((r) => r.fileId).filter(Boolean))];
    const zip = new window.JSZip();
    const files = [];
    let missing = 0;
    for (let i = 0; i < fileIds.length; i++) {
      const id = fileIds[i];
      say('Adun fișierul ' + (i + 1) + ' / ' + fileIds.length + '…');
      const f = await getOne(db, 'files', id);
      if (!f || typeof f.arrayBuffer !== 'function') { missing++; continue; }
      const bytes = new Uint8Array(await f.arrayBuffer());
      const entry = {
        id: String(id), name: f.name || 'document-' + id, type: f.type || (isPdf(f) ? 'application/pdf' : 'application/octet-stream'),
        size: f.size, hash: await sha256Hex(bytes), path: 'pdfs/' + id + '__' + safe(f.name),
      };
      zip.file(entry.path, bytes, { binary: true, compression: 'STORE' });
      if (isPdf(f)) {
        let pv = await getOne(db, 'files', 'preview:' + id);
        if (!pv || typeof pv.arrayBuffer !== 'function') pv = await renderPreview(f);
        const pb = new Uint8Array(await pv.arrayBuffer());
        entry.previewHash = await sha256Hex(pb);
        entry.previewType = pv.type || 'image/jpeg';
        entry.previewPath = 'pdfs/previews/' + id + '.jpg';
        zip.file(entry.previewPath, pb, { binary: true, compression: 'STORE' });
      }
      files.push(entry);
    }
    const doc = { format: 'accountable-full-backup', version: 3, createdAt: new Date().toISOString(), snapshot, files };
    zip.file('database.json', JSON.stringify(doc));
    say('Fac ZIP-ul…');
    const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
    const name = 'Accountable-' + (kind === 'revenue' ? 'incasari' : 'cheltuieli') + '-' + new Date().toISOString().slice(0, 10) + '.zip';
    return { blob, name, count: recs.length, files: files.length, missing };
  }

  // Adaugă înregistrările dintr-un backup fără să șteargă nimic (dublurile sunt sărite)
  function putOne(db, key, val) {
    return new Promise((res, rej) => { const t = db.transaction('files', 'readwrite'); t.objectStore('files').put(val, key); t.oncomplete = () => res(); t.onerror = () => rej(t.error); });
  }
  async function mergeFrom(file, say) {
    const zip = await window.JSZip.loadAsync(file);
    const dbf = zip.file('database.json'); if (!dbf) throw new Error('ZIP-ul nu are database.json');
    const doc = JSON.parse(await dbf.async('string'));
    if (doc.format !== 'accountable-full-backup' || !doc.snapshot || !Array.isArray(doc.snapshot.records)) throw new Error('Nu e un backup Accountable');
    const have = ledgerRecs(), ids = new Set(have.map((r) => r.id));
    const norm = (x) => String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const same = (a, b) => a.kind === b.kind && Math.round(a.gross) === Math.round(b.gross) && ((norm(a.number) && norm(a.number) === norm(b.number)) || (a.fileHash && a.fileHash === b.fileHash));
    const add = [], skip = [];
    doc.snapshot.records.forEach((r) => { if (ids.has(r.id) || have.some((h) => same(h, r))) skip.push(r); else add.push(r); });
    const need = new Set(add.map((r) => r.fileId).filter(Boolean));
    const db = await openDb(); let n = 0;
    for (const f of doc.files || []) {
      if (!need.has(f.id)) continue;
      say('Copiez fișierul ' + (++n) + ' / ' + need.size + '…');
      if (!(await getOne(db, 'files', f.id))) {
        const zf = zip.file(f.path); if (!zf) continue;
        await putOne(db, f.id, new File([await zf.async('blob')], f.name, { type: f.type || 'application/octet-stream' }));
        if (f.previewPath && zip.file(f.previewPath)) await putOne(db, 'preview:' + f.id, await zip.file(f.previewPath).async('blob'));
      }
    }
    if (add.length) window.__accSetRecs((prev) => prev.concat(add));
    return { add: add.length, skip: skip.length };
  }

  let overlay = null, panel = null, status = '';
  function close() { if (overlay) overlay.remove(); overlay = null; panel = null; status = ''; }
  function render() {
    if (!panel) return;
    panel.textContent = '';
    const top = el('div', 'display:flex;justify-content:space-between;align-items:center;margin-bottom:8px');
    top.append(el('div', 'font-weight:800;font-size:17px', 'Backup separat'), btn('✕', 'width:auto;border:0;font-size:18px;background:none;padding:4px 8px', close));
    panel.appendChild(top);
    panel.appendChild(el('div', 'font-size:12.5px;color:#5c5270;margin-bottom:10px', 'Salvează doar încasările sau doar cheltuielile, cu toate PDF-urile și pozele lor. Îl restaurezi din Setări → Restaurare, la o aplicație goală.'));
    const nRev = ledgerRecs().filter((r) => r.kind === 'revenue').length, nExp = ledgerRecs().filter((r) => r.kind === 'expense').length;
    [['revenue', '💾 Backup doar încasări (' + nRev + ')'], ['expense', '💾 Backup doar cheltuieli (' + nExp + ')']].forEach(([k, t]) => {
      panel.appendChild(btn(t, 'font-weight:700', async () => {
        try {
          status = 'Încep…'; render();
          const r = await build(k, (m) => { status = m; render(); });
          window.accSave(r.name, r.blob, 'application/zip');
          status = '✔ ' + r.count + ' înregistrări, ' + r.files + ' fișiere salvate în ' + r.name + '.' + (r.missing ? '\n⚠ ' + r.missing + ' fișiere lipsesc din aplicație și nu au intrat.' : '');
        } catch (e) { status = '⚠ Eroare: ' + (e && e.message || e); }
        render();
      }));
    });
    const inp = el('input'); inp.type = 'file'; inp.accept = '.zip,application/zip'; inp.style.display = 'none';
    inp.onchange = async () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      try { status = 'Citesc backup-ul…'; render(); const r = await mergeFrom(f, (m) => { status = m; render(); }); status = '✔ Adăugate ' + r.add + ' înregistrări.' + (r.skip ? ' ' + r.skip + ' existau deja și au fost sărite.' : '') + ' Nimic nu a fost șters.'; }
      catch (e) { status = '⚠ Eroare: ' + (e && e.message || e); }
      render();
    };
    panel.appendChild(inp);
    panel.appendChild(el('div', 'height:1px;background:#ece8f3;margin:12px 0'));
    panel.appendChild(btn('📥 Adaugă dintr-un backup (nu șterge nimic)', 'font-weight:700;color:#1b6e34', () => inp.click()));
    panel.appendChild(el('div', 'font-size:12px;color:#5c5270', 'Adaugă doar ce lipsește. Ce ai deja în aplicație rămâne neatins.'));
    if (status) panel.appendChild(el('div', 'font-size:13px;margin-top:8px;white-space:pre-wrap;color:' + (/^✔/.test(status) ? '#1b6e34' : '#8a5a00'), status));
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
  window.accPartialBackup = open;

  new MutationObserver(() => {
    const m = document.querySelector('.menu-list');
    if (m && !m.querySelector('.tx-partial-entry')) {
      const b = el('button', '', '💾 Backup încasări / cheltuieli'); b.className = 'tx-partial-entry'; b.type = 'button'; b.onclick = open;
      const anchor = m.querySelector('.tx-bulkdel-entry') || m.querySelector('.tx-onl-entry');
      m.insertBefore(b, anchor ? anchor.nextSibling : m.firstChild);
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
