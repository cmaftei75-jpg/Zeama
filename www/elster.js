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
    { sec: '💼 Salariul de dinainte de firmă (de pe Lohnsteuerbescheinigung)', hint: 'Foaia de la fostul angajator (vine până la sfârșitul lui februarie, sau o vezi în ELSTER la Belegabruf). Numărul rândului e scris pe foaie.' },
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
    { sec: '🏥 AOK ca independent (cât ai plătit tu în anul ăsta)', hint: 'Din extrasul de cont sau din adeverința anuală AOK (Beitragsbescheinigung).' },
    { k: 'kv', t: 'Krankenversicherung plătită' },
    { k: 'pv', t: 'Pflegeversicherung plătită' },
    { k: 'kgeld', t: 'Ai drept la Krankengeld? (da/nu)', text: true },
    { sec: '🍽️ Diurnă (Verpflegungsmehraufwand)', hint: 'Zile cu curse departe de casă. Peste 8 ore: 14 €/zi. Zi de plecare sau sosire cu noapte afară: 14 €. Zi întreagă de 24 h afară: 28 €. Păstrează o listă cu datele (ți-o poate cere Finanzamt).' },
    { k: 'd8', t: 'Zile peste 8 h, plus zile de plecare/sosire', int: true },
    { k: 'd24', t: 'Zile întregi de 24 h', int: true },
    { sec: '🏛️ TVA la Finanzamt (din extrasul de cont)', hint: 'Tot ce ai plătit la Finanzamt pentru TVA în anul ăsta. Plata pentru T4 făcută până pe 10 ianuarie intră tot în anul ăsta (regula celor 10 zile).' },
    { k: 'ust_paid', t: 'TVA plătit la Finanzamt (Kz 186)' },
    { k: 'ust_back', t: 'TVA primit înapoi de la Finanzamt (Kz 141)' },
    { k: 'vz_soll', t: 'Suma totală din cele 4 Voranmeldungen (Vorauszahlungssoll)' },
    { sec: '👶 Copil și familie', hint: 'Pentru Anlage Kind și Hauptvordruck.' },
    { k: 'kind_name', t: 'Prenumele copilului', text: true },
    { k: 'kind_geb', t: 'Data nașterii copilului (ZZ.LL.AAAA)', text: true },
    { k: 'kgeld_rec', t: 'Kindergeld primit în anul ăsta' },
    { k: 'zus', t: 'Declarație comună cu soția? (da/nu)', text: true },
  ];

  // ---------- calcule ----------
  function yearBase(y) {
    const all = recs();
    const rev = all.filter((r) => r.kind === 'revenue' && r.status === 'paid' && inYear(r.paymentDate, y));
    const exp = all.filter((r) => r.kind === 'expense' && r.status === 'paid' && inYear(r.paymentDate, y));
    const net = rev.reduce((s, r) => s + ke(r).net, 0), out = rev.reduce((s, r) => s + ke(r).vat, 0);
    const byCat = {}; let vst = 0;
    exp.forEach((r) => { const a = ke(r), c = r.category || 'Other business costs'; byCat[c] = (byCat[c] || 0) + a.deductible; vst += a.credit; });
    const isSub = (k) => /^subcontract/i.test(k);
    const sub = Object.entries(byCat).filter(([k]) => isSub(k)).reduce((s, [, v]) => s + v, 0);
    const rest = Object.entries(byCat).filter(([k]) => !isSub(k)).reduce((s, [, v]) => s + v, 0);
    const m = man(y), verpf = (parseInt(m.d8, 10) || 0) * 1400 + (parseInt(m.d24, 10) || 0) * 2800;
    const paid = cents(m.ust_paid), back = cents(m.ust_back);
    const profit = net + out + back - sub - rest - vst - paid - verpf;
    return { net, out, sub, rest, vst, byCat, verpf, paid, back, profit, m };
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
        'Pagina cu „Lieferungen und sonstige Leistungen” și apoi cea cu „Abziehbare Vorsteuerbeträge”: ' + STEPS.script, 'Kz 83 îl calculează ELSTER singur: trebuie să-ți dea ' + ct(kz83) + ' €.', STEPS.send],
      items: [it(81, 'Steuersatz von 19', euro(v.paidNet19), 'Umsätze 19 % (bază, euro întregi)'), it(86, 'Steuersatz von 7', euro(v.paidNet7), 'Umsätze 7 % (bază, euro întregi)'), it(66, 'Vorsteuerbeträge aus Rechnungen', ct(v.input), 'Vorsteuer (TVA plătit)')],
      todo: [todo('Steuernummer', 'alegi Steuernummer-ul tău'), todo('Voranmeldungszeitraum|Kalendervierteljahr', 'alegi ' + q + '. Kalendervierteljahr')],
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
      app: 'accountable', v: 2, form: 'n', year: y, period: 'Jahr', title: 'Anlage N ' + y + ' (salariul de dinainte de firmă)', due: '31.07.' + (y + 1),
      where: ['În Einkommensteuererklärung ' + y + ' bifezi „Anlage N”.', 'Sfat: la început alege „Belegabruf” (datele trimise de angajator și AOK). ELSTER poate încărca singur Lohnsteuerbescheinigung. Atunci verifici doar cifrele.', 'Pagina „Angaben zum Arbeitslohn”: ' + STEPS.script, 'Pagina „Werbungskosten”: drumul la fostul loc de muncă (Entfernungspauschale), dacă e cazul.'],
      items: [it('', 'Bruttoarbeitslohn', p('n_brutto'), 'Rând 3 Brutto'), it('', 'Einbehaltene Lohnsteuer|Lohnsteuer', p('n_lst'), 'Rând 4 Lohnsteuer'), it('', 'Solidaritätszuschlag', p('n_soli'), 'Rând 5 Soli'), it('', 'Kirchensteuer', p('n_kist'), 'Rând 6 Kirchensteuer')].filter((x) => x.value),
      todo: [todo('Arbeitgeber|Zeitraum|Dauer', 'angajator ' + (m.n_ag || '…') + ', perioada ' + (m.n_zeit || '…')), todo('eTIN|Identifikationsnummer', 'de pe Lohnsteuerbescheinigung'), todo('Entfernung|Arbeitstage', 'km până la fostul loc de muncă și zile lucrate (dacă vrei să deduci)')],
      missing: needs(m, ['n_brutto', 'n_lst']) ? ['Salariul (Lohnsteuerbescheinigung)'] : [],
    };
  }
  function vorsorge(y) {
    const m = man(y), p = (k) => (m[k] ? ct(cents(m[k])) : '');
    return {
      app: 'accountable', v: 2, form: 'vorsorge', year: y, period: 'Jahr', title: 'Anlage Vorsorgeaufwand ' + y + ' (AOK, pensie)', due: '31.07.' + (y + 1),
      where: ['În Einkommensteuererklärung ' + y + ' bifezi „Anlage Vorsorgeaufwand”.', 'Partea de salariu (rândurile 23a–27) vine de obicei singură prin Belegabruf.', 'Pagina „Beiträge zur inländischen gesetzlichen Kranken- und Pflegeversicherung” (fără angajator): ' + STEPS.script, 'Dacă ai Krankengeld, bifezi că ai drept la Krankengeld: ELSTER scade singur 4 %.'],
      items: [it('', 'Arbeitnehmeranteil.*Rentenversicherung|Rentenversicherung.*Arbeitnehmer', p('n_rv'), 'RV din salariu'), it('', 'Beiträge zur (inländischen )?gesetzlichen Krankenversicherung', p('kv'), 'Krankenversicherung AOK'), it('', 'Beiträge zur (inländischen )?sozialen Pflegeversicherung|gesetzlichen Pflegeversicherung', p('pv'), 'Pflegeversicherung AOK'), it('', 'Arbeitslosenversicherung', p('n_av'), 'AV din salariu')].filter((x) => x.value),
      todo: [todo('Krankengeld', yes(m.kgeld) ? 'ai drept la Krankengeld: bifezi DA' : 'răspunzi dacă ai drept la Krankengeld'), todo('Wahlleistungen|Zusatzversicherung', 'dacă nu ai asigurare privată suplimentară, lași gol')],
      missing: needs(m, ['kv', 'pv']) ? ['Contribuții AOK'] : [],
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
      where: [STEPS.start, STEPS.forms, 'Alegi „Einkommensteuer” → „Einkommensteuererklärung ' + y + '”. Recomandat: „Belegabruf” / „mit Datenübernahme” (ELSTER încarcă singur salariul, AOK, datele personale).', 'Bifezi Anlagen: G, EÜR, N, Vorsorgeaufwand, Kind' + (z ? ' (și pentru soție, dacă a avut venituri)' : '') + '.', 'Hauptvordruck: date personale, ' + (z ? 'Zusammenveranlagung cu soția, ' : '') + 'contul bancar. ' + STEPS.script, 'Elterngeld primit se trece la „Lohn-/Entgeltersatzleistungen”.', 'Apoi treci pe rând prin Anlage EÜR, G, N, Vorsorgeaufwand, Kind (cardurile de mai jos).', STEPS.send],
      items: [],
      todo: [todo('Religion|Konfession', 'religia (sau „VD” = fără Kirchensteuer)'), todo('IBAN', 'contul unde vrei banii înapoi'), todo('Veranlagungsart|Zusammenveranlagung', z ? 'Zusammenveranlagung' : 'alegi felul declarației'), todo('Elterngeld|Entgeltersatzleistungen', 'Elterngeld / Krankengeld primit, dacă e cazul'), todo('Telefonnummer', 'telefonul (opțional)')],
    };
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
  let ov = null, year = new Date().getFullYear(), msg = '', tab = 'q', updDiurna = () => {};
  function card(p, pkg) {
    const c = el('div', 'border:1px solid #ece8f3;border-radius:14px;padding:12px;margin:8px 0;background:#fbf9ff');
    const h = el('div', 'display:flex;justify-content:space-between;gap:8px;align-items:baseline'); h.append(el('b', '', pkg.title), el('span', 'font-size:11.5px;color:#7a7290;white-space:nowrap', 'termen ' + pkg.due)); c.appendChild(h);
    const w = el('details', 'margin:8px 0;font-size:13px'); w.appendChild(el('summary', 'cursor:pointer;color:#6d3fd1;font-weight:700', '📍 Unde intri în ELSTER'));
    const ol = el('ol', 'margin:6px 0 0;padding-left:20px;line-height:1.45'); pkg.where.forEach((s) => ol.appendChild(el('li', 'margin:3px 0', s))); w.appendChild(ol); c.appendChild(w);
    if (pkg.items.length) {
      c.appendChild(el('div', 'font-size:12px;color:#1b6e34;font-weight:700;margin-top:4px', '🟩 Completează scriptul:'));
      pkg.items.forEach((x) => { const r = el('div', 'display:flex;justify-content:space-between;gap:8px;font-size:13px;padding:2px 0'); r.append(el('span', 'color:#5c5270', (x.kz ? 'Kz ' + x.kz + ' · ' : '') + x.label), el('b', 'white-space:nowrap', x.value + (/^-?\d+(,\d\d)?$/.test(x.value) ? ' €' : ''))); c.appendChild(r); });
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
  function manualForm(p) {
    p.appendChild(el('div', 'font-size:12.5px;color:#5c5270;margin:4px 0 8px', 'Ce nu știe aplicația din facturi. Se salvează pe acest telefon pentru anul ' + year + ' și intră automat în declarații (tab-ul „Final de an”).'));
    const m = man(year); let box = null;
    MANUAL.forEach((f) => {
      if (f.sec) { box = el('div', 'border:1px solid #ece8f3;border-radius:14px;padding:12px;margin:8px 0;background:#fbf9ff'); box.append(el('b', '', f.sec), el('div', 'font-size:12px;color:#7a7290;margin:4px 0 6px', f.hint)); p.appendChild(box); return; }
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
  }
  function render() {
    if (!ov) return; const p = ov.firstChild; p.textContent = ''; updDiurna = () => {};
    const h = el('div', 'display:flex;justify-content:space-between;align-items:center'); h.appendChild(el('b', 'font-size:17px', '🧾 ELSTER'));
    const x = el('button', 'border:0;background:none;font-size:18px', '✕'); x.onclick = () => { ov.remove(); ov = null; }; h.appendChild(x); p.appendChild(h);
    const years = [...new Set([String(year), ...recs().map((r) => String(r.paymentDate || r.date || '').slice(0, 4)).filter((s) => /^\d{4}$/.test(s))])].sort().reverse();
    const top = el('div', 'display:flex;gap:6px;align-items:center;margin:8px 0;flex-wrap:wrap');
    const sel = el('select', 'padding:8px;border-radius:10px'); years.forEach((y) => { const o = el('option', '', y); o.value = y; o.selected = String(year) === y; sel.appendChild(o); }); sel.onchange = () => { year = Number(sel.value); msg = ''; render(); }; top.appendChild(sel);
    [['q', 'Trimestre'], ['y', 'Final de an'], ['m', '✍ Date de mână']].forEach(([k, t]) => { const b = el('button', 'padding:8px 10px;border-radius:999px;font:inherit;font-size:13px;font-weight:700;border:1px solid #6d3fd1;' + (tab === k ? 'background:#6d3fd1;color:#fff' : 'background:#fff;color:#6d3fd1'), t); b.type = 'button'; b.onclick = () => { tab = k; msg = ''; render(); }; top.appendChild(b); });
    p.appendChild(top);
    if (msg) p.appendChild(el('div', 'font-size:13px;margin:6px 0;color:' + (/^✔/.test(msg) ? '#1b6e34' : '#8a5a00'), msg));
    if (!window.accYe) { p.appendChild(el('div', 'color:#b3261e', 'Calculul nu e disponibil în această versiune.')); return; }
    if (tab === 'q') {
      p.appendChild(el('div', 'font-size:12.5px;color:#5c5270', 'Se depun la fiecare 3 luni, până pe 10 ale lunii de după trimestru. Pentru rectificare bifezi în script „Berichtigte Anmeldung”.'));
      [1, 2, 3, 4].forEach((q) => card(p, ustva(year, q)));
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
      [haupt, euer, anlageG, anlageN, vorsorge, kind].forEach((f) => card(p, f(year)));
    } else manualForm(p);
  }
  function open() {
    if (ov) return; ov = el('div', 'position:fixed;inset:0;z-index:2147483646;background:rgba(20,12,35,.45);display:flex;align-items:flex-end;justify-content:center;font:14px system-ui,sans-serif;color:#241b33');
    ov.appendChild(el('div', 'width:min(100vw,560px);max-height:92vh;overflow:auto;background:#fff;border-radius:18px 18px 0 0;padding:16px;box-sizing:border-box'));
    ov.onclick = (e) => { if (e.target === ov) { ov.remove(); ov = null; } };
    document.body.appendChild(ov); render();
  }
  window.accElster = { open, ustva, ustYear, euer, anlageG, anlageN, vorsorge, kind, haupt, yearBase };
  new MutationObserver(() => {
    const m = document.querySelector('.menu-list');
    if (m && !m.querySelector('.tx-elster-entry')) {
      const b = el('button', '', '🧾 ELSTER (completare automată)'); b.className = 'tx-elster-entry'; b.type = 'button'; b.onclick = open;
      const a = m.querySelector('.tx-onl-entry'); m.insertBefore(b, a ? a.nextSibling : m.firstChild);
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
