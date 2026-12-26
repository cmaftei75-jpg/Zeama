// 🧾 ELSTER: toate declarațiile anului, cu pașii din Mein ELSTER, date de completat de mână și copiere pentru scriptul Tampermonkey.
(function () {
  'use strict';
  const recs = () => (Array.isArray(window.__accRecs) ? window.__accRecs : []);
  const ke = (r) => (window.accAmounts ? window.accAmounts(r) : { net: 0, vat: 0, credit: 0, deductible: 0, gross: 0 });
  const euro = (c) => String(Math.trunc((Number(c) || 0) / 100));
  const ct = (c) => { const n = Math.round(Number(c) || 0), s = n < 0 ? '-' : '', a = Math.abs(n); return s + Math.floor(a / 100) + ',' + String(a % 100).padStart(2, '0'); };
  const show = (c) => (Math.round(Number(c) || 0) / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const inYear = (d, y) => String(d || '').slice(0, 4) === String(y);
  const cents = (v) => { const s = String(v == null ? '' : v).trim().replace(/\s|€/g, ''); if (!s) return 0; const n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s); return isFinite(n) ? Math.round(n * 100) : 0; };
  const yes = (v) => /^(da|ja|yes|y)\b/i.test(String(v || '').trim());

  // ---------- date de completat de mână (salvate pe telefon, pe an) ----------
  const MKEY = 'accountable-elster-manual';
  const loadAll = () => { try { return JSON.parse(localStorage.getItem(MKEY) || '{}') || {}; } catch (e) { return {}; } };
  const man = (y) => loadAll()[y] || {};
  const saveMan = (y, k, v) => { const a = loadAll(); a[y] = { ...(a[y] || {}), [k]: v }; try { localStorage.setItem(MKEY, JSON.stringify(a)); } catch (e) {} };
  const MANUAL = [
    { id: 'n', sec: '💼 Lohnsteuerbescheinigung 1 (primul angajator)', hint: 'Foaia de la fostul angajator (vine până la sfârșitul lui februarie, sau o vezi în ELSTER la Belegabruf). Numărul rândului e scris pe foaie.' },
    { k: 'n_ag', t: 'Angajator (nume)', text: true },
    { k: 'n_zeit', t: 'Perioada (ex. 01.01.–28.02.)', text: true },
    { k: 'n_brutto', t: 'Rând 3 · Bruttoarbeitslohn' },
    { k: 'n_lst', t: 'Rând 4 · Einbehaltene Lohnsteuer' },
    { k: 'n_soli', t: 'Rând 5 · Solidaritätszuschlag' },
    { k: 'n_kist', t: 'Rând 6 · Kirchensteuer' },
    { k: 'n_rv', t: 'Rând 23a · Arbeitnehmeranteil Rentenversicherung' },
    { k: 'n_kv', t: 'Rând 25 · Arbeitnehmerbeiträge Krankenversicherung' },
    { k: 'n_pv', t: 'Rând 26 · Arbeitnehmerbeiträge Pflegeversicherung' },
    { k: 'n_av', t: 'Rând 27 · Arbeitnehmerbeiträge Arbeitslosenversicherung' },
    { id: 'n2', sec: '💼 Lohnsteuerbescheinigung 2 (al doilea angajator)', hint: 'Doar dacă ai avut două locuri de muncă în același an (două foi). Încarcă aici a doua foaie.' },
    { k: 'n2_ag', t: 'Al 2-lea angajator (nume)', text: true },
    { k: 'n2_brutto', t: 'Angajator 2 · Rând 3 Bruttoarbeitslohn' },
    { k: 'n2_lst', t: 'Angajator 2 · Rând 4 Lohnsteuer' },
    { k: 'n2_soli', t: 'Angajator 2 · Rând 5 Solidaritätszuschlag' },
    { k: 'n2_kist', t: 'Angajator 2 · Rând 6 Kirchensteuer' },
    { k: 'n2_rv', t: 'Angajator 2 · Rând 23a Rentenversicherung' },
    { k: 'n2_kv', t: 'Angajator 2 · Rând 25 Krankenversicherung' },
    { k: 'n2_pv', t: 'Angajator 2 · Rând 26 Pflegeversicherung' },
    { k: 'n2_av', t: 'Angajator 2 · Rând 27 Arbeitslosenversicherung' },
    { id: 'n3', sec: '💼 Lohnsteuerbescheinigung 3 (al treilea angajator)', hint: 'Doar dacă ai avut și un al treilea loc de muncă în același an.' },
    { k: 'n3_ag', t: 'Al 3-lea angajator (nume)', text: true },
    { k: 'n3_brutto', t: 'Angajator 3 · Rând 3 Bruttoarbeitslohn' },
    { k: 'n3_lst', t: 'Angajator 3 · Rând 4 Lohnsteuer' },
    { k: 'n3_soli', t: 'Angajator 3 · Rând 5 Solidaritätszuschlag' },
    { k: 'n3_kist', t: 'Angajator 3 · Rând 6 Kirchensteuer' },
    { k: 'n3_rv', t: 'Angajator 3 · Rând 23a Rentenversicherung' },
    { k: 'n3_kv', t: 'Angajator 3 · Rând 25 Krankenversicherung' },
    { k: 'n3_pv', t: 'Angajator 3 · Rând 26 Pflegeversicherung' },
    { k: 'n3_av', t: 'Angajator 3 · Rând 27 Arbeitslosenversicherung' },
    { id: 'kg', sec: '🏥 Krankengeld și drumul la muncă', hint: 'Krankengeld: de pe adeverința de la AOK (Leistungsbescheinigung). Km: o singură dată, nu dus-întors.' },
    { k: 'kgeld_amt', t: 'Krankengeld primit de la AOK cât ai fost în concediu medical (adeverința „Leistungsbescheinigung” de la AOK)' },
    { k: 'n_km', t: 'Km dus până la fostul loc de muncă (o singură dată, nu dus-întors)', int: true },
    { k: 'n_tage', t: 'Zile în care ai mers la muncă în perioada aceea', int: true },
    { k: 'n_wk', t: 'Alte cheltuieli de muncă (haine de lucru, sindicat, unelte). Motorina NU se trece separat: e inclusă în km.' },
    { id: 'aok', biz: true, sec: '🏥 AOK ca independent (cât ai plătit tu în anul ăsta)', hint: 'Din extrasul de cont sau din adeverința anuală AOK (Beitragsbescheinigung).' },
    { k: 'kv', t: 'Krankenversicherung plătită' },
    { k: 'pv', t: 'Pflegeversicherung plătită' },
    { k: 'kgeld', t: 'Ai drept la Krankengeld? (da/nu)', text: true },
    { id: 'd', noai: true, biz: true, sec: '🍽️ Diurnă (Verpflegungsmehraufwand)', hint: 'Zile cu curse departe de casă. Peste 8 ore: 14 €/zi. Zi de plecare sau sosire cu noapte afară: 14 €. Zi întreagă de 24 h afară: 28 €. Păstrează o listă cu datele (ți-o poate cere Finanzamt).' },
    { k: 'd8', t: 'Zile peste 8 h, plus zile de plecare/sosire', int: true },
    { k: 'd24', t: 'Zile întregi de 24 h', int: true },
    { id: 'ust', biz: true, sec: '🏛️ TVA la Finanzamt (din extrasul de cont)', hint: 'Tot ce ai plătit la Finanzamt pentru TVA în anul ăsta. Plata pentru T4 făcută până pe 10 ianuarie intră tot în anul ăsta (regula celor 10 zile).' },
    { k: 'ust_paid', t: 'TVA plătit la Finanzamt (Kz 186)' },
    { k: 'ust_back', t: 'TVA primit înapoi de la Finanzamt (Kz 141)' },
    { k: 'vz_soll', t: 'Suma totală din cele 4 Voranmeldungen (Vorauszahlungssoll)' },
    { id: 'w', who: 'w', sec: '👩 Soția (doar dacă depuneți împreună)', hint: 'De pe Lohnsteuerbescheinigung a soției și de pe hârtia de la Elterngeld.' },
    { k: 'w_brutto', t: 'Soția · Rând 3 Bruttoarbeitslohn' },
    { k: 'w_lst', t: 'Soția · Rând 4 Lohnsteuer' },
    { k: 'w_soli', t: 'Soția · Rând 5 Solidaritätszuschlag' },
    { k: 'w_rv', t: 'Soția · Rând 23a Rentenversicherung' },
    { k: 'w_kv', t: 'Soția · Rând 25 Krankenversicherung' },
    { k: 'w_pv', t: 'Soția · Rând 26 Pflegeversicherung' },
    { k: 'w_km', t: 'Soția · km dus până la muncă', int: true },
    { k: 'w_tage', t: 'Soția · zile la muncă', int: true },
    { k: 'w_eg', t: 'Elterngeld / Mutterschaftsgeld primit în anul ăsta' },
    { id: 'kid', sec: '👶 Copil și familie', hint: 'Pentru Anlage Kind și Hauptvordruck.' },
    { k: 'kind_name', t: 'Prenumele copilului', text: true },
    { k: 'kind_geb', t: 'Data nașterii copilului (ZZ.LL.AAAA)', text: true },
    { k: 'kgeld_rec', t: 'Kindergeld primit în anul ăsta' },
    { k: 'zus', t: 'Declarație comună cu soția? (da/nu)', text: true },
  ];

  const SECKEYS = (() => { const o = {}; let cur = null; MANUAL.forEach((f) => { if (f.sec) { cur = f.id; o[cur] = []; } else if (cur) o[cur].push(f.k); }); return o; })();
  // ---------- calcule ----------
  // AOK / asigurarea de sănătate NU e cheltuială a firmei: o scoatem din EÜR și o folosim la Vorsorgeaufwand
  const AOK_RE = /\bAOK\b|Krankenkasse|Krankenversicherung|Pflegeversicherung|Kranken- und Pflege/i;
  const kvOf = (y) => { const m = man(y); if (String(m.kv || '').trim()) return { kv: cents(m.kv), pv: cents(m.pv), from: 'manual' }; const b = yearBase(y); return b.aok ? { kv: b.aok, pv: 0, from: 'app' } : { kv: 0, pv: cents(m.pv), from: '' }; };
  function yearBase(y) {
    const all = recs();
    const rev = all.filter((r) => r.kind === 'revenue' && r.status === 'paid' && inYear(r.paymentDate, y));
    const expAll = all.filter((r) => r.kind === 'expense' && r.status === 'paid' && inYear(r.paymentDate, y));
    const isAok = (r) => AOK_RE.test([r.name, r.description, r.category].filter(Boolean).join(' '));
    const aokRecs = expAll.filter(isAok), exp = expAll.filter((r) => !isAok(r));
    const aok = aokRecs.reduce((s, r) => s + (Number(r.gross) || 0), 0);
    const net = rev.reduce((s, r) => s + ke(r).net, 0), out = rev.reduce((s, r) => s + ke(r).vat, 0);
    const byCat = {}; let vst = 0;
    exp.forEach((r) => { const a = ke(r), c = r.category || 'Other business costs'; byCat[c] = (byCat[c] || 0) + a.deductible; vst += a.credit; });
    const isSub = (k) => /^subcontract/i.test(k);
    const sub = Object.entries(byCat).filter(([k]) => isSub(k)).reduce((s, [, v]) => s + v, 0);
    const rest = Object.entries(byCat).filter(([k]) => !isSub(k)).reduce((s, [, v]) => s + v, 0);
    const m = man(y), verpf = (parseInt(m.d8, 10) || 0) * 1400 + (parseInt(m.d24, 10) || 0) * 2800;
    const paid = cents(m.ust_paid), back = cents(m.ust_back);
    const profit = net + out + back - sub - rest - vst - paid - verpf;
    return { net, out, sub, rest, vst, byCat, verpf, paid, back, profit, m, aok, aokN: aokRecs.length };
  }
  // anul are firmă? (venituri sau cheltuieli în aplicație)
  const bizYear = (y) => recs().some((r) => (r.kind === 'revenue' || r.kind === 'expense') && (inYear(r.paymentDate, y) || inYear(r.date, y)));
  // estimare impozit pe venit (tarif oficial pe an, aproximativ)
  function tarif(x, y) {
    x = Math.floor(x);
    if (Number(y) <= 2025) {
      if (x <= 12096) return 0;
      if (x <= 17443) { const a = (x - 12096) / 10000; return Math.floor((932.30 * a + 1400) * a); }
      if (x <= 68480) { const b = (x - 17443) / 10000; return Math.floor((176.64 * b + 2397) * b + 1015.13); }
      if (x <= 277825) return Math.floor(0.42 * x - 10911.92);
      return Math.floor(0.45 * x - 19246.67);
    }
    if (x <= 12348) return 0;
    if (x <= 17799) { const y = (x - 12348) / 10000; return Math.floor((914.51 * y + 1400) * y); }
    if (x <= 69878) { const z = (x - 17799) / 10000; return Math.floor((173.10 * z + 2397) * z + 1034.87); }
    if (x <= 277825) return Math.floor(0.42 * x - 11135.63);
    return Math.floor(0.45 * x - 19470.38);
  }
  function estimate(y) {
    const b = yearBase(y), m = b.m, E = (k) => cents(m[k]) / 100, z = yes(m.zus);
    const perKm = (km) => y <= 2025 ? Math.min(km, 20) * 0.30 + Math.max(0, km - 20) * 0.38 : km * 0.38;
    const wk = (br, km, tage, extra) => br > 0 ? Math.max(1230, perKm(parseInt(km, 10) || 0) * (parseInt(tage, 10) || 0) + extra) : 0;
    const biz = bizYear(y), brutto = E('n_brutto') + E('n2_brutto') + E('n3_brutto');
    const me = brutto - wk(brutto, m.n_km, m.n_tage, E('n_wk'));
    const wife = z ? E('w_brutto') - wk(E('w_brutto'), m.w_km, m.w_tage, 0) : 0;
    const kvp = kvOf(y);
    const vors = E('n_rv') + E('n_kv') + E('n_pv') + E('n2_rv') + E('n2_kv') + E('n2_pv') + E('n3_rv') + E('n3_kv') + E('n3_pv') + (biz ? kvp.kv / 100 * (yes(m.kgeld) ? 0.96 : 1) + kvp.pv / 100 : 0) + (z ? E('w_rv') + E('w_kv') + E('w_pv') : 0);
    const income = (biz ? Math.max(0, b.profit / 100) : 0) + me + wife;
    const zve = Math.max(0, income - vors - (z ? 72 : 36));
    const eg = (z ? E('w_eg') : 0) + E('kgeld_amt');
    const base = z ? 2 * tarif(zve / 2, y) : tarif(zve, y);
    let tax = base;
    if (eg > 0 && zve > 0) { const t2 = z ? 2 * tarif((zve + eg) / 2, y) : tarif(zve + eg, y); tax = Math.floor(zve * t2 / (zve + eg)); }
    const withheld = E('n_lst') + E('n_soli') + E('n2_lst') + E('n2_soli') + E('n3_lst') + E('n3_soli') + (z ? E('w_lst') + E('w_soli') : 0);
    return { zve, tax, withheld, diff: withheld - tax, profit: biz ? b.profit / 100 : 0, vors, z, biz };
  }
  const it = (kz, match, value, label) => ({ kz: kz ? String(kz) : '', match: match || '', value: value == null ? '' : String(value), label });
  const todo = (match, hint, kz) => ({ kz: kz ? String(kz) : '', match, hint });
  const needs = (m, ks) => ks.some((k) => !String(m[k] || '').trim());

  const STEPS = {
    start: 'Intri pe elster.de → „Login” → te loghezi cu certificatul tău.',
    forms: 'Sus apeși „Formulare & Leistungen” → „Alle Formulare”.',
    send: 'La final: „Prüfen” → corectezi ce e roșu → „Weiter zum Versenden” → „Absenden”. Salvează PDF-ul de confirmare.',
    script: 'Pe fiecare pagină a formularului apeși butonul mov „🧾 Accountable” → „⬇ Completează”. Verde = completat de script, roșu = completezi tu.',
  };
  function ustva(y, q) {
    const v = window.accYe(recs(), y, q);
    const b81 = Math.trunc(v.paidNet19 / 100), b86 = Math.trunc(v.paidNet7 / 100);
    const kz83 = b81 * 19 + b86 * 7 - v.input;
    const due = q === 4 ? '10.01.' + (y + 1) : '10.' + String(q * 3 + 1).padStart(2, '0') + '.' + y;
    return {
      app: 'accountable', v: 2, form: 'ustva', year: y, period: 'Q' + q, berichtigbar: true,
      title: 'Umsatzsteuer-Voranmeldung ' + y + ' · ' + q + '. Quartal', due,
      where: [STEPS.start, STEPS.forms, 'Alegi „Umsatzsteuer” → „Umsatzsteuer-Voranmeldung ' + y + '”.', 'Dacă te întreabă de preluare date: „Ohne Datenübernahme fortfahren”.',
        'Pagina „Allgemeine Angaben”: Steuernummer (o alegi din listă), la „Voranmeldungszeitraum” alegi „' + q + '. Kalendervierteljahr”. Pentru rectificare bifezi în script „Berichtigte Anmeldung” (Kz 10).',
        'Pagina cu „Lieferungen und sonstige Leistungen” și apoi cea cu „Abziehbare Vorsteuerbeträge”: ' + STEPS.script, 'Kz 83 (Zeile 50) îl completează scriptul din aplicație: trebuie să arate ' + ct(kz83) + ' €.', STEPS.send],
      items: [it(81, 'Steuersatz von 19', euro(v.paidNet19), 'Umsätze 19 % (bază, euro întregi)'), it(86, 'Steuersatz von 7', euro(v.paidNet7), 'Umsätze 7 % (bază, euro întregi)'), it(66, 'Vorsteuerbeträge aus Rechnungen', ct(v.input), 'Vorsteuer (TVA plătit)'), it(83, 'verbleibende Umsatzsteuer-Vorauszahlung|verbleibender Überschuss', ct(kz83), 'Zeile 50: verbleibende Vorauszahlung'), it('', 'Voranmeldungszeitraum', q + '. Kalendervierteljahr', 'Anmeldungszeitraum: ' + q + '. Quartal')],
      todo: [todo('Steuernummer', 'alegi Steuernummer-ul tău')],
      expect: { 83: ct(kz83) },
    };
  }
  function ustYear(y) {
    const v = window.accYe(recs(), y), m = man(y);
    return {
      app: 'accountable', v: 2, form: 'ust', year: y, period: 'Jahr', berichtigbar: false,
      title: 'Umsatzsteuererklärung ' + y + ' (TVA pe tot anul)', due: '31.07.' + (y + 1),
      where: [STEPS.start, STEPS.forms, 'Alegi „Umsatzsteuer” → „Umsatzsteuererklärung ' + y + '”.', 'Pagina „Allgemeine Angaben”: Steuernummer; la întrebarea Kleinunternehmer răspunzi NU (tu plătești TVA). Besteuerungsart: „vereinnahmte Entgelte” (Ist-Besteuerung).', STEPS.script, 'Pagina „Berechnung der zu entrichtenden Umsatzsteuer”: Vorauszahlungssoll = suma din cele 4 Voranmeldungen (cu rectificări).', STEPS.send],
      items: [it(177, 'Lieferungen und sonstige Leistungen zu 19', euro(v.paidNet19), 'Venituri 19 % (bază)'), ...(v.paidNet7 ? [it('', 'Lieferungen und sonstige Leistungen zu 7', euro(v.paidNet7), 'Venituri 7 %')] : []), it(320, 'Vorsteuerbeträge aus Rechnungen von anderen', ct(v.input), 'Vorsteuer (TVA plătit)'), ...(m.vz_soll ? [it('', 'Vorauszahlungssoll', ct(cents(m.vz_soll)), 'Vorauszahlungssoll')] : [])],
      todo: [todo('Steuernummer', 'alegi Steuernummer-ul tău'), todo('Kleinunternehmer', 'răspunzi NU'), todo('vereinnahmten Entgelten|Besteuerung nach vereinnahmten', 'Ist-Besteuerung: DA'), ...(m.vz_soll ? [] : [todo('Vorauszahlungssoll', 'suma celor 4 Voranmeldungen (o poți pune în aplicație la Date de mână)')])],
      missing: m.vz_soll ? [] : ['Vorauszahlungssoll'],
    };
  }
  function euer(y) {
    const b = yearBase(y), m = b.m;
    const items = [it(100, 'Art des Betriebs', 'Fahrzeugüberführungen', 'Art des Betriebs'), it(112, 'Umsatzsteuerpflichtige Betriebseinnahmen', ct(b.net), 'Venituri fără TVA'), it(140, 'Vereinnahmte Umsatzsteuer', ct(b.out), 'TVA încasat')];
    if (b.back) items.push(it(141, 'Vom Finanzamt erstattete', ct(b.back), 'TVA primit înapoi de la Finanzamt'));
    if (b.sub) items.push(it(110, 'Bezogene Fremdleistungen', ct(b.sub), 'Fremdleistungen (subcontractare)'));
    if (b.verpf) items.push(it('', 'Mehraufwendungen für Verpflegung|Verpflegungsmehraufwend', ct(b.verpf), 'Diurnă (' + (parseInt(m.d8, 10) || 0) + '×14 € + ' + (parseInt(m.d24, 10) || 0) + '×28 €)'));
    items.push(it(183, 'Übrige unbeschränkt abziehbare Betriebsausgaben', ct(b.rest), 'Alte cheltuieli (fără TVA)'), it(185, 'Gezahlte und nach § 15 UStG abziehbare Vorsteuer', ct(b.vst), 'TVA plătit pe cheltuieli'));
    if (b.paid) items.push(it(186, 'An das Finanzamt gezahlte', ct(b.paid), 'TVA plătit la Finanzamt'));
    return {
      app: 'accountable', v: 2, form: 'euer', year: y, period: 'Jahr', title: 'Anlage EÜR ' + y + ' (calculul profitului)', due: '31.07.' + (y + 1),
      where: [STEPS.start, STEPS.forms, 'Alegi „Einkommensteuer” → „Einkommensteuererklärung ' + y + '”. La „Anlagen auswählen” bifezi „Anlage EÜR” (împreună cu G, N, Vorsorgeaufwand, Kind).', 'În Anlage EÜR: pagina „Allgemeine Angaben” (Art des Betriebs, Einkunftsart = Gewerbebetrieb), apoi „Betriebseinnahmen”, „Betriebsausgaben”, „Ermittlung des Gewinns”. ' + STEPS.script, 'Profitul calculat de ELSTER trebuie să-ți dea cam ' + show(b.profit) + '.', STEPS.send],
      items, profit: b.profit, breakdown: b.byCat,
      todo: [todo('Einkunftsart', 'alegi „Gewerbebetrieb” (2)'), todo('Betriebsinhaber|Steuerpflichtige Person', 'alegi persoana: tu'), todo('Veräußerung|Entnahme', 'de obicei 0 / nimic, verifică')],
      missing: [...(b.paid ? [] : ['TVA plătit la Finanzamt (Kz 186)']), ...(b.verpf ? [] : ['Diurnă (zile cu curse)'])],
    };
  }
  function anlageG(y) {
    const b = yearBase(y);
    return {
      app: 'accountable', v: 2, form: 'g', year: y, period: 'Jahr', title: 'Anlage G ' + y + ' (venitul din firmă)', due: '31.07.' + (y + 1),
      where: ['În aceeași Einkommensteuererklärung ' + y + ' deschizi „Anlage G”.', 'Pagina „Gewinn aus Gewerbebetrieb” / „Einzelunternehmen”: ' + STEPS.script, 'Dacă ELSTER preia singur profitul din Anlage EÜR, verifici doar să fie aceeași sumă.'],
      items: [it('', 'Art des Gewerbebetriebs|Bezeichnung des Gewerbes|Art des Gewerbes', 'Fahrzeugüberführungen, Kurierdienste', 'Felul activității'), it('', 'Gewinn aus Gewerbebetrieb|Einzelunternehmen|Gewinn laut', euro(b.profit), 'Profit (euro întregi)')],
      todo: [todo('Gewerbesteuer|Hebesatz', 'la Gewerbesteuer lași gol (profitul e sub 24.500 €, nu se plătește)'), todo('Betriebsstätte|Gemeinde', 'Rastatt')],
    };
  }
  function anlageN(y) {
    const m = man(y), p = (k) => (m[k] ? ct(cents(m[k])) : '');
    return {
      app: 'accountable', v: 2, form: 'n', year: y, period: 'Jahr', title: 'Anlage N ' + y + (bizYear(y) ? ' (salariul de dinainte de firmă)' : ' (salariul)'), due: '31.07.' + (y + 1),
      where: ['În Einkommensteuererklärung ' + y + ' bifezi „Anlage N”.', 'Sfat: la început alege „Belegabruf” (datele trimise de angajator și AOK). ELSTER poate încărca singur Lohnsteuerbescheinigung. Atunci verifici doar cifrele.', 'Pagina „Angaben zum Arbeitslohn”: ' + STEPS.script, 'Pagina „Werbungskosten”: drumul la fostul loc de muncă (Entfernungspauschale), dacă e cazul.'],
      items: [it('', 'Bruttoarbeitslohn', p('n_brutto'), 'Rând 3 Brutto'), it('', 'Arbeitstage|Arbeitstagen', m.n_tage || '', 'Zile la muncă'), it('', 'einfache Entfernung|Entfernung', m.n_km || '', 'Km dus (o singură dată)'), it('', 'Weitere Werbungskosten|Sonstige Werbungskosten|Arbeitsmittel', p('n_wk'), 'Alte cheltuieli de muncă'), it('', 'Einbehaltene Lohnsteuer|Lohnsteuer', p('n_lst'), 'Rând 4 Lohnsteuer'), it('', 'Solidaritätszuschlag', p('n_soli'), 'Rând 5 Soli'), it('', 'Kirchensteuer', p('n_kist'), 'Rând 6 Kirchensteuer')].filter((x) => x.value),
      todo: [todo('Arbeitgeber|Zeitraum|Dauer', 'angajator ' + (m.n_ag || '…') + ', perioada ' + (m.n_zeit || '…')), todo('eTIN|Identifikationsnummer', 'de pe Lohnsteuerbescheinigung'), todo('Tätigkeitsstätte|Ort der', 'adresa fostului loc de muncă'), ...(m.n2_brutto ? [todo('weiteren Dienstverhältnis|weitere Lohnsteuerbescheinigung|zweites', 'al doilea angajator (' + (m.n2_ag || '…') + '): Brutto ' + ct(cents(m.n2_brutto)) + ', Lohnsteuer ' + ct(cents(m.n2_lst)) + '. Cu Belegabruf vine singur.')] : []), ...(m.n3_brutto ? [todo('weiteren Dienstverhältnis|weitere Lohnsteuerbescheinigung|drittes', 'al treilea angajator (' + (m.n3_ag || '…') + '): Brutto ' + ct(cents(m.n3_brutto)) + ', Lohnsteuer ' + ct(cents(m.n3_lst)) + '. Cu Belegabruf vine singur.')] : []), todo('Verkehrsmittel|PKW|Pkw', 'cu ce mergeai la muncă (Pkw)'), ...(m.n_km ? [] : [todo('Entfernung|Arbeitstage', 'km până la fostul loc de muncă și zile lucrate (opțional, dar îți aduce bani)')])],
      missing: needs(m, ['n_brutto', 'n_lst']) ? ['Salariul (Lohnsteuerbescheinigung)'] : [],
    };
  }
  function anlageNW(y) {
    const m = man(y), p = (k) => (m[k] ? ct(cents(m[k])) : '');
    return {
      app: 'accountable', v: 2, form: 'nw', year: y, period: 'Jahr', title: 'Anlage N ' + y + ' · Soția (Ehefrau / Person B)', due: '31.07.' + (y + 1),
      where: ['În Einkommensteuererklärung ' + y + ' (comună) adaugi a doua „Anlage N” pentru soție (Person B / Ehefrau).', 'Cu „Belegabruf” ELSTER aduce singur Lohnsteuerbescheinigung și Elterngeld-ul ei. Verifici cifrele.', 'Pagina „Angaben zum Arbeitslohn”: ' + STEPS.script, 'Elterngeld-ul se trece la „Lohn-/Entgeltersatzleistungen” (nu se impozitează, doar mărește puțin procentul).'],
      items: [it('', 'Bruttoarbeitslohn', p('w_brutto'), 'Rând 3 Brutto'), it('', 'Einbehaltene Lohnsteuer|Lohnsteuer', p('w_lst'), 'Rând 4 Lohnsteuer'), it('', 'Solidaritätszuschlag', p('w_soli'), 'Rând 5 Soli'), it('', 'Arbeitstage|Arbeitstagen', m.w_tage || '', 'Zile la muncă'), it('', 'einfache Entfernung|Entfernung', m.w_km || '', 'Km dus'), it('', 'Elterngeld|Entgeltersatzleistungen', p('w_eg'), 'Elterngeld')].filter((x) => x.value),
      todo: [todo('Arbeitgeber|Zeitraum|Dauer', 'angajatorul și perioada ei'), todo('eTIN|Identifikationsnummer', 'de pe Lohnsteuerbescheinigung ei'), todo('Tätigkeitsstätte|Ort der', 'adresa locului ei de muncă')],
      missing: needs(m, ['w_brutto', 'w_lst']) ? ['Lohnsteuerbescheinigung soției'] : [],
    };
  }
  function vorsorge(y) {
    const m = man(y), p = (k) => (m[k] ? ct(cents(m[k])) : '');
    return {
      app: 'accountable', v: 2, form: 'vorsorge', year: y, period: 'Jahr', title: 'Anlage Vorsorgeaufwand ' + y + ' (AOK, pensie)', due: '31.07.' + (y + 1),
      where: ['În Einkommensteuererklärung ' + y + ' bifezi „Anlage Vorsorgeaufwand”.', 'Partea de salariu (rândurile 23a–27) vine de obicei singură prin Belegabruf.', 'Pagina „Beiträge zur inländischen gesetzlichen Kranken- und Pflegeversicherung” (fără angajator): ' + STEPS.script, 'Dacă ai Krankengeld, bifezi că ai drept la Krankengeld: ELSTER scade singur 4 %.'],
      items: [it('', 'Arbeitnehmeranteil.*Rentenversicherung|Rentenversicherung.*Arbeitnehmer', p('n_rv'), 'RV din salariu'), it('', 'Beiträge zur (inländischen )?gesetzlichen Krankenversicherung', kvOf(y).kv ? ct(kvOf(y).kv) : '', kvOf(y).from === 'app' ? 'AOK (din cheltuielile din aplicație, KV+PV împreună)' : 'Krankenversicherung AOK'), it('', 'Beiträge zur (inländischen )?sozialen Pflegeversicherung|gesetzlichen Pflegeversicherung', kvOf(y).pv ? ct(kvOf(y).pv) : '', 'Pflegeversicherung AOK'), it('', 'Arbeitslosenversicherung', p('n_av'), 'AV din salariu')].filter((x) => x.value),
      todo: [todo('Krankengeld', yes(m.kgeld) ? 'ai drept la Krankengeld: bifezi DA' : 'răspunzi dacă ai drept la Krankengeld'), todo('Wahlleistungen|Zusatzversicherung', 'dacă nu ai asigurare privată suplimentară, lași gol')],
      missing: kvOf(y).from === 'manual' ? [] : [kvOf(y).from === 'app' ? 'Împărțirea AOK pe KV și PV (după adeverința AOK)' : 'Contribuții AOK'],
    };
  }
  function kind(y) {
    const m = man(y);
    return {
      app: 'accountable', v: 2, form: 'kind', year: y, period: 'Jahr', title: 'Anlage Kind ' + y, due: '31.07.' + (y + 1),
      where: ['În Einkommensteuererklärung ' + y + ' bifezi „Anlage Kind”.', 'Pagina „Angaben zum Kind”: ' + STEPS.script, 'Identifikationsnummer (de pe scrisoarea primită după naștere), Familienkasse și Kindergeld le completezi tu.'],
      items: [it('', 'Vorname', m.kind_name || '', 'Prenume'), it('', 'Geburtsdatum', m.kind_geb || '', 'Data nașterii'), ...(m.kgeld_rec ? [it('', 'Kindergeld', ct(cents(m.kgeld_rec)), 'Kindergeld primit')] : [])].filter((x) => x.value),
      todo: [todo('Identifikationsnummer', 'IdNr copilului (de pe scrisoarea de la Bundeszentralamt)'), todo('Familienkasse', 'Familienkasse care plătește Kindergeld-ul'), todo('Kindschaftsverhältnis', 'leibliches Kind'), todo('Wohnort|Haushalt', 'locuiește la voi: da')],
      missing: needs(m, ['kind_name', 'kind_geb']) ? ['Datele copilului'] : [],
    };
  }
  function haupt(y) {
    const m = man(y), z = yes(m.zus);
    return {
      app: 'accountable', v: 2, form: 'haupt', year: y, period: 'Jahr', title: 'Einkommensteuererklärung ' + y + ' · Hauptvordruck (date personale)', due: '31.07.' + (y + 1),
      where: [STEPS.start, STEPS.forms, 'Alegi „Einkommensteuer” → „Einkommensteuererklärung ' + y + '”. Recomandat: „Belegabruf” / „mit Datenübernahme” (ELSTER încarcă singur salariul, AOK, datele personale).', 'Bifezi Anlagen: ' + (bizYear(y) ? 'G, EÜR, N, Vorsorgeaufwand, Kind' : 'N, Vorsorgeaufwand' + (kidIn(y) ? ', Kind' : '')) + (z ? ' (și pentru soție, dacă a avut venituri)' : '') + '.', 'Hauptvordruck: date personale, ' + (z ? 'Zusammenveranlagung cu soția, ' : '') + 'contul bancar. ' + STEPS.script, 'Krankengeld de la AOK (și Elterngeld) se trece la „Sonstige Angaben und Anträge” → „Einkommensersatzleistungen”. Nu se impozitează, doar mărește puțin procentul. Cu Belegabruf vine de obicei singur.', 'Apoi treci pe rând prin ' + (bizYear(y) ? 'Anlage EÜR, G, N, Vorsorgeaufwand, Kind' : 'Anlage N, Vorsorgeaufwand' + (kidIn(y) ? ', Kind' : '')) + ' (cardurile de mai jos).', STEPS.send],
      items: [it('', 'Einkommensersatzleistungen|Krankengeld', m.kgeld_amt ? ct(cents(m.kgeld_amt)) : '', 'Krankengeld de la AOK (Sonstige Angaben → Einkommensersatzleistungen)')].filter((x) => x.value),
      todo: [todo('Religion|Konfession', 'religia (sau „VD” = fără Kirchensteuer)'), todo('IBAN', 'contul unde vrei banii înapoi'), todo('Veranlagungsart|Zusammenveranlagung', z ? 'Zusammenveranlagung' : 'alegi felul declarației'), todo('Elterngeld|Entgeltersatzleistungen', 'Elterngeld / Krankengeld primit, dacă e cazul'), todo('Telefonnummer', 'telefonul (opțional)')],
      missing: String(m.kgeld_amt || '').trim() ? [] : ['Krankengeld primit de la AOK (dacă ai primit)'],
    };
  }

  const PAGES = { haupt: 'Hauptvordruck|ESt 1 A|Allgemeine Angaben|Sonstige Angaben', euer: 'Anlage EÜR|Einnahmenüberschussrechnung', g: 'Anlage G\\b|Einkünfte aus Gewerbebetrieb', n: 'Anlage N\\b|Einkünfte aus nichtselbständiger', nw: 'Anlage N\\b.*(Ehefrau|Person B)|(Ehefrau|Person B).*Anlage N\\b', vorsorge: 'Vorsorgeaufwand', kind: 'Anlage Kind' };
  const kidIn = (y) => { const g = String(man(y).kind_geb || '').match(/(\d{4})\s*$/); return g ? Number(g[1]) <= Number(y) : bizYear(y); };
  const estForms = (y) => bizYear(y) ? [haupt, euer, anlageG, anlageN, ...(yes(man(y).zus) ? [anlageNW] : []), vorsorge, kind] : [haupt, anlageN, ...(yes(man(y).zus) ? [anlageNW] : []), vorsorge, ...(kidIn(y) ? [kind] : [])];
  function estAll(y) {
    const fs = estForms(y).map((f) => f(y));
    return { app: 'accountable', v: 2, form: 'est', year: y, period: 'Jahr', berichtigbar: false, title: 'Einkommensteuererklärung ' + y + ' (toate părțile)',
      parts: fs.map((d) => ({ key: d.form, title: d.title, page: PAGES[d.form] || '', items: d.items, todo: d.todo })) };
  }
  // ---------- copiere ----------
  async function copy(pkg) {
    const text = 'ACCOUNTABLE-ELSTER ' + JSON.stringify(pkg);
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } ta.remove(); return ok;
    }
  }

  // ---------- UI ----------
  const el = (t, css, txt) => { const e = document.createElement(t); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; return e; };
  let ov = null, year = new Date().getFullYear(), msg = '', tab = 'plan', updDiurna = () => {};
  function card(p, pkg) {
    const c = el('div', 'border:1px solid #ece8f3;border-radius:14px;padding:12px;margin:8px 0;background:#fbf9ff');
    const h = el('div', 'display:flex;justify-content:space-between;gap:8px;align-items:baseline'); h.append(el('b', '', pkg.title), el('span', 'font-size:11.5px;color:#7a7290;white-space:nowrap', (() => { const [dd, mm, yy] = String(pkg.due).split('.').map(Number); return yy && new Date(yy, mm - 1, dd, 23, 59) < new Date() ? 'termen: cel din scrisoarea Finanzamt' : 'termen ' + pkg.due; })())); c.appendChild(h);
    const w = el('details', 'margin:8px 0;font-size:13px'); w.appendChild(el('summary', 'cursor:pointer;color:#6d3fd1;font-weight:700', '📍 Unde intri în ELSTER'));
    const ol = el('ol', 'margin:6px 0 0;padding-left:20px;line-height:1.45'); pkg.where.forEach((s) => ol.appendChild(el('li', 'margin:3px 0', s))); w.appendChild(ol); c.appendChild(w);
    if (pkg.items.length) {
      c.appendChild(el('div', 'font-size:12px;color:#1b6e34;font-weight:700;margin-top:4px', '🟩 Completează scriptul:'));
      pkg.items.forEach((x) => { const r = el('div', 'display:flex;justify-content:space-between;gap:8px;font-size:13px;padding:2px 0'); r.append(el('span', 'color:#5c5270', (x.kz ? 'Kz ' + x.kz + ' · ' : '') + x.label), el('b', 'white-space:nowrap', x.value + (/^-?\d+(,\d\d)?$/.test(x.value) && !/^(Zile|Km)/.test(x.label) ? ' €' : ''))); c.appendChild(r); });
    }
    if (pkg.profit != null) c.appendChild(el('div', 'font-size:13px;margin-top:4px;font-weight:700', 'Profit estimat: ' + show(pkg.profit)));
    if (pkg.breakdown) {
      const d = el('details', 'font-size:12.5px;margin-top:6px'); d.appendChild(el('summary', 'cursor:pointer;color:#6d3fd1', 'Cheltuieli pe categorii'));
      Object.entries(pkg.breakdown).forEach(([k, v]) => { const r = el('div', 'display:flex;justify-content:space-between'); r.append(el('span', '', k), el('span', '', show(v))); d.appendChild(r); });
      c.appendChild(d);
    }
    if (pkg.todo.length) {
      c.appendChild(el('div', 'font-size:12px;color:#b3261e;font-weight:700;margin-top:8px', '🟥 Completezi tu în ELSTER (scriptul le face roșii):'));
      const ul = el('ul', 'margin:2px 0 0;padding-left:18px;font-size:12.5px;color:#5c5270'); pkg.todo.forEach((t) => ul.appendChild(el('li', '', t.hint))); c.appendChild(ul);
    }
    if (pkg.missing && pkg.missing.length) {
      const mb = el('button', 'margin-top:8px;width:100%;padding:9px;border-radius:10px;border:1px solid #f0c36d;background:#fff8e6;color:#8a5a00;font:inherit;font-size:12.5px;text-align:left', '⚠ Lipsesc din aplicație: ' + pkg.missing.join(', ') + ' → apasă să le completezi'); mb.type = 'button'; mb.onclick = () => { tab = 'm'; msg = ''; render(); }; c.appendChild(mb);
    }
    const b = el('button', 'margin-top:8px;width:100%;padding:11px;border-radius:12px;border:0;background:#6d3fd1;color:#fff;font:inherit;font-weight:700', '📋 Copiază pentru ELSTER');
    b.type = 'button'; b.onclick = async () => { msg = (await copy(pkg)) ? '✔ Copiat: ' + pkg.title + '. Deschide formularul în Mein ELSTER (vezi „📍 Unde intri”) și apasă „⬇ Completează” în scriptul Accountable.' : '⚠ Nu am putut copia. Încearcă din nou.'; render(); };
    c.appendChild(b); p.appendChild(c);
  }
  async function toImages(file) {
    const out = [];
    const jpeg = (cv) => cv.toDataURL('image/jpeg', 0.82);
    if (/pdf/i.test(file.type) || /\.pdf$/i.test(file.name)) {
      const lib = await import(new URL('./vendor/pdfjs/pdf.min.mjs', document.baseURI).href);
      lib.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs/pdf.worker.min.mjs', document.baseURI).href;
      const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
      for (let i = 1; i <= Math.min(doc.numPages, 3); i++) {
        const pg = await doc.getPage(i), vp = pg.getViewport({ scale: 1.7 }), cv = document.createElement('canvas');
        cv.width = vp.width; cv.height = vp.height; await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise; out.push(jpeg(cv));
      }
    } else {
      const url = URL.createObjectURL(file);
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const k = Math.min(1, 1800 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
      cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url); out.push(jpeg(cv));
    }
    return out;
  }
  async function readDocs(files, secId) {
    if (typeof window.accLn !== 'function') throw new Error('Asistentul AI nu e disponibil. Pune o cheie API în Setări.');
    const sec = MANUAL.find((f) => f.id === secId) || {}, who = sec.who || 'me';
    const keys = MANUAL.filter((f) => f.k && (SECKEYS[secId] || []).includes(f.k));
    const imgs = []; for (const f of files) imgs.push(...(await toImages(f)));
    if (!imgs.length) throw new Error('Nu am găsit nicio pagină de citit.');
    const schema = { type: 'object', properties: { docs: { type: 'array', items: { type: 'string' } }, fields: { type: 'object' }, notes: { type: 'string' } }, required: ['docs', 'fields'] };
    const sys = 'You read German tax documents for the tax year ' + year + ' (Lohnsteuerbescheinigung, AOK/Krankenkasse Beitragsbescheinigung, Elterngeld-Bescheid, Kindergeld, Finanzamt Bescheid or bank statements with payments to the Finanzamt, birth certificate). '
      + 'Return JSON {docs:[short names of the documents you recognised], fields:{key:value}, notes:"short note in Romanian"}. Only use these keys, and only when the value is clearly printed: '
      + keys.map((f) => f.k + ' = ' + f.t).join('; ')
      + '. Amounts as plain numbers with comma decimals (e.g. "12345,67"), without €. For the Lohnsteuerbescheinigung, "Rând N" means the numbered line N on that form. Dates as DD.MM.YYYY. Never invent values; leave out what is not on the documents.'
      + (who === 'w' ? ' These documents belong to the spouse.' : ' These documents belong to the main person (the user).') + ' Section: ' + sec.sec + '.';
    const r = await window.accLn({ json: true, schema, maxTokens: 4000, messages: [{ role: 'system', content: sys }, { role: 'user', content: [{ type: 'text', text: 'Citește documentele și completează câmpurile.' }, ...imgs.map((u) => ({ type: 'image_url', image_url: { url: u } }))] }] });
    let d; try { d = typeof r.content === 'string' ? JSON.parse(r.content.replace(/^```(?:json)?\s*|\s*```$/g, '')) : r.content; } catch (e) { throw new Error('AI-ul nu a răspuns clar. Încearcă din nou sau cu o poză mai clară.'); }
    const ok = new Set(keys.map((f) => f.k)), set = [];
    Object.entries((d && d.fields) || {}).forEach(([k, v]) => { if (ok.has(k) && v != null && String(v).trim()) { saveMan(year, k, String(v).trim()); set.push(MANUAL.find((f) => f.k === k).t + ': ' + String(v).trim()); } });
    return { docs: (d && d.docs) || [], set, notes: (d && d.notes) || '' };
  }
  function secButtons(box, f) {
    const row = el('div', 'display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 6px');
    const st = el('div', 'font-size:12.5px;white-space:pre-wrap;width:100%');
    if (!f.noai) {
      const inp = el('input'); inp.type = 'file'; inp.multiple = true; inp.accept = 'image/*,application/pdf'; inp.style.display = 'none';
      const b = el('button', 'padding:9px 12px;border-radius:10px;border:0;background:#6d3fd1;color:#fff;font:inherit;font-size:13px;font-weight:700', '📎 Încarcă poză / PDF'); b.type = 'button'; b.onclick = () => inp.click();
      inp.onchange = async () => {
        const files = [...inp.files]; inp.value = ''; if (!files.length) return;
        st.style.color = '#5c5270'; st.textContent = '⏳ AI-ul citește ' + files.length + ' fișier(e)…'; b.disabled = true;
        try { const r = await readDocs(files, f.id); msg = r.set.length ? '✔ ' + f.sec + ' · am citit: ' + (r.docs.join(', ') || 'documentul') + '\n' + r.set.join('\n') + (r.notes ? '\nℹ ' + r.notes : '') + '\nVerifică cifrele cu hârtia.' : '⚠ N-am găsit cifre pentru „' + f.sec + '”.' + (r.notes ? ' ' + r.notes : ''); render(); }
        catch (e) { st.style.color = '#b3261e'; st.textContent = '⚠ ' + (e && e.message || e); b.disabled = false; }
      };
      row.append(b, inp);
    }
    const keys = SECKEYS[f.id] || [], m = man(year), filled = keys.filter((k) => String(m[k] || '').trim()).length;
    if (filled) {
      const d = el('button', 'padding:9px 12px;border-radius:10px;border:1px solid #c62828;background:#fff;color:#c62828;font:inherit;font-size:13px;font-weight:700', '🗑 Șterge (' + filled + ')'); d.type = 'button';
      d.onclick = () => { if (!window.confirm('Ștergi datele din „' + f.sec + '” pentru ' + year + '?')) return; const a = loadAll(); a[year] = { ...(a[year] || {}) }; keys.forEach((k) => delete a[year][k]); try { localStorage.setItem(MKEY, JSON.stringify(a)); } catch (e) {} msg = '🗑 Am șters: ' + f.sec; render(); };
      row.appendChild(d);
    }
    row.appendChild(st); box.appendChild(row);
  }
  function copyAllBox(p) {
    const b = el('button', 'width:100%;margin:4px 0 8px;padding:12px;border-radius:12px;border:0;background:#1b8a4a;color:#fff;font:inherit;font-weight:800', '📋 Copiază pentru ELSTER (toată Einkommensteuer ' + year + ')'); b.type = 'button';
    b.onclick = async () => { msg = (await copy(estAll(year))) ? '✔ Copiat: toată Einkommensteuer ' + year + '. În ELSTER deschizi pe rând fiecare parte și apeși „⬇ Completează”.' : '⚠ Nu am putut copia.'; render(); };
    p.appendChild(b);
  }
  // ---------- plan: ce faci și când ----------
  const DKEY = 'accountable-elster-done';
  const doneAll = () => { try { return JSON.parse(localStorage.getItem(DKEY) || '{}') || {}; } catch (e) { return {}; } };
  const setDone = (k, v) => { const a = doneAll(); a[k] = v; try { localStorage.setItem(DKEY, JSON.stringify(a)); } catch (e) {} };
  const workday = (d) => { const x = new Date(d); while (x.getDay() === 0 || x.getDay() === 6) x.setDate(x.getDate() + 1); return x; };
  const fmt = (d) => String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear();
  function planSteps(y) {
    const all = recs(), m = man(y);
    const open = all.filter((r) => r.kind === 'revenue' && r.status !== 'paid' && String(r.date || '').slice(0, 4) === String(y));
    const openSum = open.reduce((s, r) => s + (Number(r.gross) || 0), 0);
    const q4due = workday(new Date(y + 1, 0, 10)), q1due = workday(new Date(y + 1, 3, 10)), estDue = workday(new Date(y + 1, 6, 31));
    const docs = ['n_brutto', 'kgeld_amt', 'kv'].filter((k) => String(m[k] || '').trim()).length;
    return [
      { k: y + '-close', when: 'până pe 31.12.' + y, title: 'Închizi anul în aplicație',
        body: 'Încarci toate facturile, plățile și bonurile din ' + y + ' care au venit deja. Contează data la care au intrat banii în cont: ce intră până pe 31.12 e în ' + y + ', ce intră din 1 ianuarie e în ' + (y + 1) + ' (și în T1 ' + (y + 1) + ' la TVA). Nu trebuie să aștepți banii: îi pui când vin.' + (open.length ? ' Acum ai ' + open.length + ' facturi neîncasate (' + show(openSum) + '). Dacă intră după 31.12, aplicația le pune singură în ' + (y + 1) + '.' : ' ✔ Nu ai facturi neîncasate.') },
      { k: y + '-q3fix', when: 'acum, odată cu T4', title: 'Rectificarea pentru T3 ' + y,
        body: 'Tab-ul „Trimestre” → T3 → „Copiază pentru ELSTER”, iar în script bifezi „Berichtigte Anmeldung”. Diferența o plătești la Finanzamt. Sari peste dacă ai făcut-o deja.' },
      { k: y + '-q4', when: 'până pe ' + fmt(q4due), title: 'Voranmeldung T4 ' + y + ' (ultimul trimestru)',
        body: 'Între 1 și ' + fmt(q4due) + ': tab-ul „Trimestre” → T4 → „Copiază pentru ELSTER” → în ELSTER Umsatzsteuer-Voranmeldung, ' + q4dueQ(y) + '. Intră doar banii primiți până pe 31.12. Facturile care vin în ianuarie (de ex. DKV pe decembrie) le pui în aplicație cu data facturii, iar TVA-ul lor intră în trimestrul în care ai primit factura. Plătești suma la Finanzamt până la aceeași dată.' },
      { k: y + '-docs', when: 'ianuarie – februarie ' + (y + 1), title: 'Aștepți hârtiile și le încarci',
        body: 'Vin prin poștă: Lohnsteuerbescheinigung (de la fostul angajator), adeverința AOK pentru Krankengeld (Leistungsbescheinigung), adeverința anuală AOK cu contribuțiile (Beitragsbescheinigung), plus cele ale soției, dacă depuneți împreună. Când vin: „✍ Date de mână” → 📷 le încarci, AI-ul le citește. Completezi tot acolo diurna (zilele cu curse) și TVA plătit la Finanzamt în ' + y + '.' + (docs ? ' ✔ Ai început deja (' + docs + ' din 3 sume principale).' : '') },
      { k: y + '-est', when: 'din martie până pe ' + fmt(estDue), title: 'Declarațiile anuale pe ' + y,
        body: 'De prin martie ELSTER are datele de la angajator și de la AOK (Belegabruf). Tab-ul „Final de an”: 1) Umsatzsteuererklärung; 2) „⭐ Copiază toată Einkommensteuer”. Verifici roșul, trimiți. Cu cât depui mai devreme, cu atât primești banii mai repede.' },
      { k: (y + 1) + '-q1', when: 'până pe ' + fmt(q1due), title: 'Voranmeldung T1 ' + (y + 1),
        body: 'Ianuarie – martie ' + (y + 1) + ', inclusiv banii pentru cursele din decembrie care intră în ianuarie. Schimbi anul de sus pe ' + (y + 1) + ' → „Trimestre” → T1.' },
    ];
  }
  const q4dueQ = () => 'alegi 4. Kalendervierteljahr';
  function planView(p) {
    const now = new Date(), y = now.getMonth() >= 10 ? now.getFullYear() : now.getFullYear() - 1, d = doneAll();
    p.appendChild(el('div', 'font-size:12.5px;color:#5c5270;margin:4px 0 8px', 'Azi e ' + fmt(now) + '. Le iei de sus în jos și bifezi ce ai terminat. Prima nebifată e cea de acum.'));
    let first = true;
    planSteps(y).forEach((st, i) => {
      const ok = !!d[st.k], cur = !ok && first; if (cur) first = false;
      const c = el('div', 'border:' + (cur ? '2px solid #6d3fd1' : '1px solid #ece8f3') + ';border-radius:14px;padding:12px;margin:8px 0;background:' + (ok ? '#eefaf2' : cur ? '#f6f2ff' : '#fbf9ff') + (ok ? ';opacity:.75' : ''));
      const h = el('label', 'display:flex;gap:10px;align-items:flex-start;cursor:pointer');
      const cb = el('input', 'width:22px;height:22px;margin-top:2px;flex:none'); cb.type = 'checkbox'; cb.checked = ok; cb.onchange = () => { setDone(st.k, cb.checked); render(); };
      const t = el('div'); t.append(el('div', 'font-size:11.5px;font-weight:700;color:' + (cur ? '#6d3fd1' : '#7a7290'), (cur ? '👉 ACUM · ' : '') + st.when), el('b', 'font-size:14.5px' + (ok ? ';text-decoration:line-through' : ''), (i + 1) + '. ' + st.title));
      h.append(cb, t); c.appendChild(h);
      if (!ok) c.appendChild(el('div', 'font-size:13px;line-height:1.5;color:#3c3350;margin:6px 0 0 32px', st.body));
      p.appendChild(c);
    });
  }
  function renderEst(p) {
      {
        const e = estimate(year), box = el('div', 'border:2px solid ' + (e.diff >= 0 ? '#1b8a4a' : '#c62828') + ';border-radius:14px;padding:12px;margin:10px 0;background:' + (e.diff >= 0 ? '#eefaf2' : '#fdeeee'));
        const eu = (v) => show(Math.round(v * 100));
        box.append(el('b', 'font-size:15px', '💶 Estimare: ' + (e.diff >= 0 ? 'primești înapoi cam ' + eu(e.diff) : 'ai de plătit cam ' + eu(-e.diff))),
          el('div', 'font-size:12.5px;color:#3c3350;margin-top:6px;line-height:1.5', (e.biz ? 'Profit firmă ' + eu(e.profit) + ' · ' : '') + 'venit impozabil aprox. ' + eu(e.zve) + (e.z ? ' (comun cu soția)' : '') + ' · impozit calculat ' + eu(e.tax) + ' · impozit deja reținut din salarii ' + eu(e.withheld) + '.'),
          el('div', 'font-size:11.5px;color:#7a7290;margin-top:4px', 'Estimare aproximativă (tarif ' + year + ', fără Kirchensteuer). Suma exactă ți-o arată ELSTER la „Prüfen” și apoi Finanzamt în Bescheid. Cu cât completezi mai mult la „Date de mână”, cu atât e mai exactă.'));
        p.appendChild(box);
      }
      {
        const all = el('div', 'border:2px solid #6d3fd1;border-radius:14px;padding:12px;margin:10px 0;background:#f6f2ff;font-size:12.5px;line-height:1.45');
        all.append(el('b', 'font-size:14px', '⭐ Totul dintr-o singură copiere'), el('div', 'margin:4px 0 8px', 'Einkommensteuer e O SINGURĂ declarație în ELSTER, cu mai multe părți (Anlagen). Nu trebuie să copiezi fiecare card: apeși o dată butonul de jos. Apoi în ELSTER, pe fiecare parte (Hauptvordruck, Anlage N…)' + ', apeși „⬇ Completează” în script. Scriptul recunoaște singur pe ce parte ești. Cardurile de mai jos îți arată doar ce intră în fiecare parte și unde intri.'));
        const bb = el('button', 'width:100%;padding:12px;border-radius:12px;border:0;background:#6d3fd1;color:#fff;font:inherit;font-weight:800', '📋 Copiază toată Einkommensteuer'); bb.type = 'button';
        bb.onclick = async () => { msg = (await copy(estAll(year))) ? '✔ Copiat: toată Einkommensteuer ' + year + '. În ELSTER deschizi pe rând fiecare parte și apeși „⬇ Completează”.' : '⚠ Nu am putut copia.'; render(); };
        all.appendChild(bb); p.appendChild(all);
      }
      estForms(year).forEach((f) => card(p, f(year)));
  }
  function manualForm(p) {
    p.appendChild(el('div', 'font-size:12.5px;background:#f6f2ff;border-radius:12px;padding:10px;margin:4px 0;line-height:1.45', 'Fiecare document are butonul lui: „📎 Încarcă” la Lohnsteuerbescheinigung 1, alt buton la a 2-a etc. Dacă AI-ul a citit greșit: „🗑 Șterge” și încarci din nou (sau corectezi cifra cu mâna). La final: butonul verde de jos.'));
    p.appendChild(el('div', 'font-size:12.5px;color:#5c5270;margin:4px 0 8px', 'Ce nu știe aplicația din facturi. Se salvează pe acest telefon pentru anul ' + year + ' și intră automat în declarații (tab-ul „Final de an”).'));
    const m = man(year); let box = null, skip = false; const biz = bizYear(year);
    MANUAL.forEach((f) => {
      if (f.sec) skip = !!f.biz && !biz;
      if (skip) return;
      if (f.sec) {
        box = el('div', 'border:1px solid #ece8f3;border-radius:14px;padding:12px;margin:8px 0;background:#fbf9ff'); box.append(el('b', '', f.sec), el('div', 'font-size:12px;color:#7a7290;margin:4px 0 6px', f.hint)); p.appendChild(box); secButtons(box, f);
        if (f.id === 'aok') { const yb = yearBase(year); box.appendChild(el('div', 'font-size:12.5px;border-radius:10px;padding:8px;margin:4px 0;' + (yb.aokN ? 'background:#fff8e6;color:#5a4300' : 'background:#eefaf2;color:#1b6e34'), yb.aokN ? '⚠ Am găsit ' + yb.aokN + ' plăți AOK puse la cheltuieli (total ' + show(yb.aok) + '). Asigurarea de sănătate NU e cheltuială a firmei, așa că NU le-am pus în EÜR: le folosesc aici, o singură dată. Dacă scrii mai jos suma de pe adeverința AOK, folosesc doar suma ta (nu se adună de două ori).' : '✔ Nu ai plăți AOK la cheltuieli. Bine așa: AOK se trece doar aici, nu la cheltuielile firmei.')); }
        return;
      }
      const l = el('label', 'display:block;font-size:12.5px;margin:6px 0 2px;color:#3c3350', f.t), i = el('input', 'width:100%;box-sizing:border-box;padding:9px;border:1px solid #d9d3e6;border-radius:10px;font:inherit');
      i.value = m[f.k] || ''; i.inputMode = f.text ? 'text' : f.int ? 'numeric' : 'decimal'; i.placeholder = f.text ? '' : f.int ? '0' : '0,00 €';
      i.oninput = () => { saveMan(year, f.k, i.value); updDiurna(); };
      box.append(l, i);
      if (f.k === 'd24') {
        const o = el('div', 'font-size:13px;margin-top:6px;font-weight:700;color:#1b6e34'); box.appendChild(o);
        updDiurna = () => { const mm = man(year); o.textContent = 'Diurnă de scăzut din profit: ' + show((parseInt(mm.d8, 10) || 0) * 1400 + (parseInt(mm.d24, 10) || 0) * 2800); };
        updDiurna();
      }
    });
    copyAllBox(p);
  }
  function render() {
    if (!ov) return; const p = ov.firstChild; p.textContent = ''; updDiurna = () => {};
    const h = el('div', 'display:flex;justify-content:space-between;align-items:center'); h.appendChild(el('b', 'font-size:17px', '🧾 ELSTER'));
    const x = el('button', 'border:0;background:none;font-size:18px', '✕'); x.onclick = () => { ov.remove(); ov = null; }; h.appendChild(x); p.appendChild(h);
    const cy = new Date().getFullYear();
    const years = [...new Set([String(year), String(cy), String(cy - 1), String(cy - 2), ...recs().map((r) => String(r.paymentDate || r.date || '').slice(0, 4)).filter((s) => /^\d{4}$/.test(s))])].sort().reverse();
    const top = el('div', 'display:flex;gap:6px;align-items:center;margin:8px 0;flex-wrap:wrap');
    const sel = el('select', 'padding:8px;border-radius:10px'); years.forEach((y) => { const o = el('option', '', y); o.value = y; o.selected = String(year) === y; sel.appendChild(o); }); sel.onchange = () => { year = Number(sel.value); msg = ''; render(); }; top.appendChild(sel);
    [['plan', '🗓 Ce urmează'], ['q', 'Trimestre'], ['y', 'Final de an'], ['m', '✍ Date de mână']].forEach(([k, t]) => { const b = el('button', 'padding:8px 10px;border-radius:999px;font:inherit;font-size:13px;font-weight:700;border:1px solid #6d3fd1;' + (tab === k ? 'background:#6d3fd1;color:#fff' : 'background:#fff;color:#6d3fd1'), t); b.type = 'button'; b.onclick = () => { tab = k; msg = ''; render(); }; top.appendChild(b); });
    p.appendChild(top);
    if (msg) p.appendChild(el('div', 'white-space:pre-wrap;font-size:13px;margin:6px 0;color:' + (/^✔/.test(msg) ? '#1b6e34' : '#8a5a00'), msg));
    if (!window.accYe) { p.appendChild(el('div', 'color:#b3261e', 'Calculul nu e disponibil în această versiune.')); return; }
    if (tab === 'plan') planView(p);
    else if (tab === 'q') {
      p.appendChild(el('div', 'font-size:12.5px;color:#5c5270', 'Se depun la fiecare 3 luni, până pe 10 ale lunii de după trimestru. Pentru rectificare bifezi în script „Berichtigte Anmeldung”.'));
      [1, 2, 3, 4].forEach((q) => card(p, ustva(year, q)));
    } else if (tab === 'y' && !bizYear(year)) {
      p.appendChild(el('div', 'font-size:12.5px;color:#5c5270;line-height:1.45', 'În ' + year + ' nu ai firmă în aplicație, deci depui doar Einkommensteuererklärung ca angajat: Hauptvordruck, Anlage N (salariul) și Anlage Vorsorgeaufwand' + (kidIn(year) ? ', Anlage Kind' : '') + '. Fără TVA, fără EÜR. Termenul îl găsești pe scrisoarea de la Finanzamt.'));
      p.appendChild(el('div', 'font-size:12.5px;background:#f6f2ff;border-radius:12px;padding:10px;margin:8px 0;line-height:1.45', '1) „✍ Date de mână” → 📷 faci poze la Lohnsteuerbescheinigung (toate foile). 2) Revii aici și verifici estimarea. 3) „⭐ Copiază toată Einkommensteuer”. 4) În ELSTER: „Einkommensteuererklärung ' + year + '”, cu Belegabruf, și pe fiecare parte apeși „⬇ Completează”.'));
      renderEst(p);
    } else if (tab === 'y') {
      p.appendChild(el('div', 'font-size:12.5px;color:#5c5270;line-height:1.45', 'La final de an depui DOUĂ declarații, ambele până pe 31.07.' + (year + 1) + ': 1) Umsatzsteuererklärung (TVA pe an); 2) Einkommensteuererklärung, care are mai multe părți (Hauptvordruck, Anlage EÜR, G, N, Vorsorgeaufwand, Kind). Le iei pe rând, de sus în jos. Gewerbesteuererklärung nu e necesară cât timp profitul e sub 24.500 €.'));
      {
        const b = yearBase(year), gf = 1234800, z = yes(b.m.zus), lim = z ? 2 * gf : gf;
        const box = el('div', 'border:1px solid #f0c36d;background:#fff8e6;border-radius:12px;padding:10px;margin:8px 0;font-size:12.5px;line-height:1.45;color:#5a4300');
        box.append(el('b', '', '❓ Trebuie să depun și dacă profitul e mic?'), el('div', '', 'DA. Ca persoană cu Gewerbe ești obligat să depui Einkommensteuererklärung (cu Anlage EÜR) și Umsatzsteuererklärung în fiecare an, oricât de mic e profitul. Ce se schimbă e doar dacă plătești impozit: venitul de până la aprox. ' + show(gf) + ' pe an (' + show(2 * gf) + ' dacă depuneți împreună cu soția) nu se impozitează (Grundfreibetrag). Profit firmă estimat acum: ' + show(b.profit) + (b.profit + cents(b.m.n_brutto) < lim ? ' → probabil nu plătești impozit pe venit și poți primi înapoi Lohnsteuer-ul de pe salariu. Dar tot trebuie depus.' : ' → s-ar putea să ai de plătit impozit; ELSTER îți arată suma la „Prüfen”.')));
        p.appendChild(box);
      }
      p.appendChild(el('div', 'font-weight:800;margin-top:10px', '1 · TVA pe tot anul')); card(p, ustYear(year));
      p.appendChild(el('div', 'font-weight:800;margin-top:12px', '2 · Impozit pe venit (Einkommensteuer)'));
      renderEst(p);
    } else manualForm(p);
  }
  function open() {
    if (ov) return; ov = el('div', 'position:fixed;inset:0;z-index:2147483646;background:rgba(20,12,35,.45);display:flex;align-items:flex-end;justify-content:center;font:14px system-ui,sans-serif;color:#241b33');
    ov.appendChild(el('div', 'width:min(100vw,560px);max-height:92vh;overflow:auto;background:#fff;border-radius:18px 18px 0 0;padding:16px;box-sizing:border-box'));
    ov.onclick = (e) => { if (e.target === ov) { ov.remove(); ov = null; } };
    document.body.appendChild(ov); render();
  }
  window.accElster = { bizYear, planSteps, estAll, kvOf, open, ustva, ustYear, euer, anlageG, anlageN, anlageNW, vorsorge, kind, haupt, yearBase, estimate, tarif };
  new MutationObserver(() => {
    const m = document.querySelector('.menu-list');
    if (m && !m.querySelector('.tx-elster-entry')) {
      const b = el('button', '', '🧾 ELSTER (completare automată)'); b.className = 'tx-elster-entry'; b.type = 'button'; b.onclick = open;
      const a = m.querySelector('.tx-onl-entry'); m.insertBefore(b, a ? a.nextSibling : m.firstChild);
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
