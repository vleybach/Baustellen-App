'use strict';
// ====================== Meine Rechnungen (Ausgangsrechnungen) ======================
// Rechnung an den Kunden nach Veits Vorlage: Kunde, Stundenlohn, Baustelle, Datum,
// Tabelle Arbeitszeit, Tabelle Material, Zusammenstellung mit Endbetrag. PDF entsteht auf dem Handy.

let jsPdfLoaded = null;
function loadJsPdf() {
  if (!jsPdfLoaded) jsPdfLoaded = loadScript('vendor/jspdf/jspdf.umd.min.js').then(() => window.jspdf.jsPDF);
  return jsPdfLoaded;
}
const BILL_SET = 'rechnung:einstellungen';
function billSettings() {
  try { return { surMode: 'percent', surValue: '3', vat: 'none', due: 14, ...(JSON.parse(localStorage.getItem(BILL_SET)) || {}) }; }
  catch (e) { return { surMode: 'percent', surValue: '3', vat: 'none', due: 14 }; }
}
const SUR_MODES = [['none', 'Kein Aufschlag'], ['percent', 'Prozent vom Arbeitslohn'], ['hour', 'Betrag pro Arbeitsstunde'], ['fixed', 'Fester Betrag']];
const VAT_MODES = [['none', 'Keine Angabe'], ['klein', 'Kleinunternehmer (§ 19 UStG, ohne MwSt)'], ['mwst', 'zzgl. 19 % MwSt']];
const shortDate = iso => { if (!iso) return ''; const [y, m, d] = iso.split('-'); return d + '.' + m + '.' + y; };
const money = n => fmtMoney(n || 0).replace(/ /g, ' ');
const round2 = n => Math.round((n || 0) * 100) / 100;
const hoursStr = min => { const h = (min || 0) / 60; return (Math.round(h * 100) / 100).toLocaleString('de-DE') + ' h'; };

function nextBillNumber(dateIso) {
  const y = (dateIso || todayISO()).slice(0, 4);
  const nums = data.bills.map(b => (b.number || '').match(new RegExp('^RE-' + y + '-(\\d+)$'))).filter(Boolean).map(m => Number(m[1]));
  return 'RE-' + y + '-' + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, '0');
}
function billedTimeIds(exceptId) {
  const set = new Set();
  for (const b of data.bills) if (b.id !== exceptId) (b.timeIds || []).forEach(id => set.add(id));
  return set;
}
function surchargeAmount(mode, value, laborSum, laborMin) {
  const v = parseNum(value) || 0;
  if (mode === 'percent') return round2(laborSum * v / 100);
  if (mode === 'hour') return round2(laborMin / 60 * v);
  if (mode === 'fixed') return round2(v);
  return 0;
}
function surchargeLabel(mode, value) {
  const v = parseNum(value) || 0;
  if (mode === 'percent') return 'Werkzeug- und Verschleißpauschale (' + v.toLocaleString('de-DE') + ' % vom Arbeitslohn)';
  if (mode === 'hour') return 'Werkzeug- und Verschleißpauschale (' + money(v) + ' je Arbeitsstunde)';
  return 'Werkzeug- und Verschleißpauschale';
}
// Werte einer Rechnung zusammenrechnen
function billTotals(b) {
  const laborMin = b.rows.reduce((x, r) => x + (r.min || 0), 0);
  const labor = round2(b.rows.reduce((x, r) => x + (r.price || 0), 0));
  const material = round2(b.mats.reduce((x, m) => x + (parseNum(m.price) || 0), 0));
  const surcharge = surchargeAmount(b.surMode, b.surValue, labor, laborMin);
  const net = round2(labor + material + surcharge);
  const vat = b.vat === 'mwst' ? round2(net * 0.19) : 0;
  return { laborMin, labor, material, surcharge, net, vat, total: round2(net + vat) };
}
function timeRow(e) {
  const min = workMinutes(e) || 0;
  const rate = entryRate(e);
  return { id: e.id, date: e.date, start: e.start, end: e.end, pause: e.pause ? Number(e.pauseMin) || 0 : 0, min, rate,
    work: (e.work || e.note || '').trim(), price: round2(rate != null ? min / 60 * rate : 0) };
}

// ---------- Liste auf der Baustelle ----------
function tabBills(s, main) {
  const list = forSite('bills', s.id).sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.created - a.created);
  if (!list.length) main.append(h('div', { class: 'empty' }, 'Noch keine eigene Rechnung.', h('br'), 'Tippe unten auf „Neue Rechnung“. Arbeitszeiten und Stundenlohn werden übernommen.'));
  else main.append(h('div', { class: 'box' }, list.map(b => h('div', { class: 'entry', onclick: () => go('site/' + s.id + '/bill/' + b.id) },
    h('span', { class: 'inv-ico ' + (b.paidDate ? 'ok' : '') }, icon('doc')),
    h('div', { class: 'txt' },
      h('div', { class: 'date-row' }, h('span', { class: 'date' }, b.number || 'Rechnung'), h('span', { class: 'hrs' }, money(b.totals.total))),
      h('div', { class: 'det' }, [shortDate(b.date), b.rows.length + ' Arbeitstag(e)', b.sentDate ? 'verschickt ' + shortDate(b.sentDate) : null].filter(Boolean).join(' · ')),
      h('div', { class: 'inv-st ' + (b.paidDate ? 'ok' : 'open') }, b.paidDate ? 'Bezahlt am ' + shortDate(b.paidDate) : 'Offen'))))));
  app.append(h('button', { class: 'fab', onclick: () => go('site/' + s.id + '/bill/new') }, icon('plus'), 'Neue Rechnung'));
}

// ---------- Neue Rechnung ----------
function viewBillForm(siteId) {
  const s = byId('sites', siteId);
  const set = billSettings();
  const main = subPage('Neue Rechnung', s.name);
  const date = h('input', { type: 'date', value: todayISO() });
  const number = h('input', { value: nextBillNumber(todayISO()) });
  const customer = h('textarea', { rows: 4, value: [s.contact || s.name, s.street, [s.zip, s.city].filter(Boolean).join(' ')].filter(Boolean).join('\n') });
  const lastBill = forSite('bills', siteId).sort((x, y) => y.created - x.created)[0];
  const work = h('input', { placeholder: 'z. B. Dachsanierung', value: lastBill ? lastBill.work || '' : '' });
  const rateInfo = s.rate != null ? money(s.rate) + ' pro Stunde' : 'kein Stundenlohn hinterlegt (unter „Bearbeiten“ eintragen)';

  // Arbeitszeiten: noch nicht abgerechnete sind vorgewählt
  const billed = billedTimeIds();
  const times = forSite('times', siteId).slice().sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.start || '').localeCompare(b.start || ''));
  const picked = new Set(times.filter(t => !billed.has(t.id)).map(t => t.id));
  const timeBox = h('div', { class: 'box' });
  const drawTimes = () => {
    timeBox.textContent = '';
    if (!times.length) { timeBox.append(h('div', { class: 'item' }, h('div', { class: 'txt small' }, 'Noch keine Arbeitszeiten auf dieser Baustelle.'))); return; }
    for (const t of times) {
      const r = timeRow(t), on = picked.has(t.id);
      timeBox.append(h('div', { class: 'item tap bill-pick' + (on ? ' on' : ''), onclick: () => { on ? picked.delete(t.id) : picked.add(t.id); drawTimes(); upd(); } },
        h('span', { class: 'chk' }, on ? icon('check') : ''),
        h('div', { class: 'txt' }, h('div', { class: 'val' }, shortDate(t.date) + ' · ' + (t.start || '') + '–' + (t.end || '') + ' · ' + hoursStr(r.min)),
          h('div', { class: 'lbl' }, (r.work || 'ohne Beschreibung') + (billed.has(t.id) ? ' · schon abgerechnet' : ''))),
        h('div', { class: 'lbl' }, money(r.price))));
    }
  };

  // Material-Zeilen
  const mats = [];
  const matBox = h('div');
  const drawMats = () => {
    matBox.textContent = '';
    mats.forEach((m, i) => {
      const name = h('input', { value: m.name, placeholder: 'Artikel', oninput: e => { m.name = e.target.value; } });
      const qty = h('input', { value: m.qty, placeholder: 'Stückzahl', oninput: e => { m.qty = e.target.value; } });
      const price = h('input', { value: m.price, inputmode: 'decimal', placeholder: 'Preis €', oninput: e => { m.price = e.target.value; upd(); } });
      matBox.append(h('div', { class: 'mat-line' }, h('div', { class: 'ml-name' }, name),
        h('div', { class: 'ml-row' }, qty, price, h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Zeile löschen', onclick: () => { mats.splice(i, 1); drawMats(); upd(); } }, icon('trash')))));
    });
    if (!mats.length) matBox.append(h('p', { class: 'small' }, 'Noch kein Material auf der Rechnung.'));
  };
  const addFromList = () => {
    const list = forSite('materials', siteId);
    if (!list.length) return toast('Die Materialliste ist leer');
    for (const m of list) if (!mats.some(x => x.src === m.id)) mats.push({ src: m.id, name: m.name + (m.spec ? ' (' + m.spec + ')' : ''), qty: [m.qty, m.unit].filter(Boolean).join(' '), price: '' });
    drawMats(); upd(); toast('Bitte noch die Preise eintragen');
  };
  // Einkaufs-Rechnungen: einzelne Posten übernehmen, sonst den Gesamtbetrag
  const invLines = i => (i.items || []).length
    ? i.items.map(it => ({ src: i.id, name: it.name, qty: it.qty, price: it.price }))
    : [{ src: i.id, name: 'Material lt. Rechnung ' + (i.supplier || '') + (i.number ? ' Nr. ' + i.number : ''), qty: '1', price: String(i.amount ?? '').replace('.', ',') }];
  const billedInv = new Set(data.bills.flatMap(b => b.invoiceIds || []));
  const addFromInvoices = () => {
    const list = forSite('invoices', siteId).filter(i => i.amount != null || (i.items || []).length);
    if (!list.length) return toast('Keine Einkaufs-Rechnungen mit Betrag');
    for (const i of list) if (!mats.some(x => x.src === i.id)) mats.push(...invLines(i));
    drawMats(); upd();
  };
  // Zum Umlegen markierte, noch nicht abgerechnete Einkäufe gleich übernehmen
  for (const i of forSite('invoices', siteId).filter(i => i.toCustomer === true && !billedInv.has(i.id)).sort((a, b) => (a.date || '').localeCompare(b.date || ''))) mats.push(...invLines(i));

  // Aufschlag und Steuer
  const surMode = h('select', { onchange: () => { if (surMode.value !== 'percent') surVal.value = ''; syncMode(); upd(); } }, SUR_MODES.map(([v, l]) => h('option', { value: v }, l)));
  surMode.value = set.surMode;
  // Prozent: Regler von 0 bis 10 % (halbe Schritte). Sonst: Betrag eintippen.
  const surVal = h('input', { inputmode: 'decimal', value: set.surValue, placeholder: 'z. B. 1,00', oninput: () => upd() });
  const pct = h('input', { type: 'range', min: '0', max: '10', step: '0.5', class: 'slider', value: String(parseNum(set.surValue) ?? 3) });
  const pctOut = h('div', { class: 'slider-val' });
  const syncPct = () => { const v = Number(pct.value); pctOut.textContent = v.toLocaleString('de-DE') + ' %'; surVal.value = String(v).replace('.', ','); };
  pct.addEventListener('input', () => { syncPct(); upd(); });
  const pctBox = h('div', { class: 'field' }, h('span', {}, 'Aufschlag auf den Arbeitslohn'), h('div', { class: 'slider-row' }, pct, pctOut),
    h('div', { class: 'slider-scale' }, h('span', {}, '0 %'), h('span', {}, '5 %'), h('span', {}, '10 %')));
  const numBox = field('Betrag in €', surVal);
  const surValBox = h('div', {}, pctBox, numBox);
  const syncMode = () => {
    surValBox.hidden = surMode.value === 'none';
    pctBox.hidden = surMode.value !== 'percent';
    numBox.hidden = surMode.value === 'percent';
    if (surMode.value === 'percent') syncPct();
  };
  syncMode();
  const vat = h('select', { onchange: () => upd() }, VAT_MODES.map(([v, l]) => h('option', { value: v }, l)));
  vat.value = set.vat;
  const dueDays = h('input', { inputmode: 'numeric', value: String(set.due) });
  const sum = h('div', { class: 'result' });

  const collect = () => {
    const rows = times.filter(t => picked.has(t.id)).map(timeRow);
    const used = mats.filter(m => (m.name || '').trim() || parseNum(m.price));
    const b = { rows, invoiceIds: [...new Set(used.map(m => m.src).filter(id => id && byId('invoices', id)))],
      mats: used.map(({ name, qty, price }) => ({ name: (name || '').trim(), qty: String(qty || '').trim(), price: String(price || '').trim() })),
      surMode: surMode.value, surValue: surVal.value.trim(), vat: vat.value };
    b.totals = billTotals(b);
    return b;
  };
  function upd() {
    const t = collect().totals;
    sum.textContent = '';
    sum.append(h('div', { class: 'l' }, 'Arbeitszeit ' + hoursStr(t.laborMin) + ': ' + money(t.labor)),
      h('div', { class: 'l' }, 'Material: ' + money(t.material)),
      t.surcharge ? h('div', { class: 'l' }, 'Werkzeugaufschlag: ' + money(t.surcharge)) : '',
      t.vat ? h('div', { class: 'l' }, '19 % MwSt: ' + money(t.vat)) : '',
      h('div', { class: 'pname' }, 'Zu zahlen: ' + money(t.total)));
  }

  const form = h('form', { class: 'form' },
    formCard('Rechnung', 'doc', h('div', { class: 'row2' }, field('Rechnungsdatum', date), field('Rechnungsnummer', number)),
      field('Kunde (Name und Adresse)', customer), field('Was wird gemacht?', work),
      h('p', { class: 'small' }, 'Stundenlohn: ' + rateInfo)),
    formCard('Arbeitszeit', 'clock', h('p', { class: 'small' }, 'Antippen zum Aus- oder Abwählen.'), timeBox),
    formCard('Material', 'box', matBox,
      h('div', { class: 'chips mt' },
        h('button', { type: 'button', class: 'chip', onclick: addFromList }, '+ Aus der Materialliste'),
        h('button', { type: 'button', class: 'chip', onclick: addFromInvoices }, '+ Aus Einkaufs-Rechnungen'),
        h('button', { type: 'button', class: 'chip', onclick: () => { mats.push({ name: '', qty: '', price: '' }); drawMats(); } }, '+ Zeile'))),
    formCard('Werkzeugaufschlag', 'tool', field('Berechnung', surMode), surValBox),
    formCard('Steuer und Zahlung', 'euro', field('Umsatzsteuer', vat), field('Zahlbar innerhalb von … Tagen', dueDays)),
    sum,
    h('button', { class: 'btn', type: 'submit' }, icon('doc'), 'PDF erstellen'));
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const b = collect();
    if (!b.rows.length && !b.mats.length) { toast('Bitte Arbeitszeit oder Material auswählen'); return; }
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Erstelle PDF …';
    try {
      Object.assign(b, { id: newId(), siteId, date: date.value || todayISO(), number: number.value.trim() || nextBillNumber(date.value),
        customer: customer.value.trim(), work: work.value.trim(), rate: s.rate, siteName: s.name,
        dueDays: Math.max(0, parseInt(dueDays.value, 10) || 0), timeIds: b.rows.map(r => r.id), from: getLetterhead() || {} });
      localStorage.setItem(BILL_SET, JSON.stringify({ surMode: b.surMode, surValue: b.surValue, vat: b.vat, due: b.dueDays }));
      const blob = await makeBillPdf(b);
      const f = await save('files', { id: newId(), mime: 'application/pdf', name: billFileName(b), blob });
      b.fileId = f.id;
      await save('bills', b);
      await saveBlob(billFileName(b), blob);
      if (!NATIVE) toast('PDF gespeichert (Downloads)');
      go('site/' + siteId + '/bill/' + b.id, true);
    } catch (e) {
      console.error(e); toast('PDF konnte nicht erstellt werden');
      btn.disabled = false; btn.textContent = 'PDF erstellen';
    }
  });
  main.append(form);
  drawTimes(); drawMats(); upd();
}
function billFileName(b) { return 'Rechnung_' + safeName(b.number || 'Rechnung') + '_' + safeName(b.siteName || '') + '.pdf'; }

// ---------- PDF ----------
async function makeBillPdf(b) {
  const JsPDF = await loadJsPdf();
  const doc = new JsPDF({ unit: 'mm', format: 'a4' });
  const L = 20, R = 190, W = R - L, BOTTOM = 275;
  let y = 25;
  doc.setFont('helvetica', 'normal');
  const text = (t, x, yy, o = {}) => { doc.setFont('helvetica', o.bold ? 'bold' : 'normal'); doc.setFontSize(o.size || 10); doc.text(String(t), x, yy, o.align ? { align: o.align } : undefined); };
  const line = (yy, w = 0.2) => { doc.setLineWidth(w); doc.line(L, yy, R, yy); };
  const page = need => { if (y + need > BOTTOM) { doc.addPage(); y = 20; return true; } return false; };

  // Absender oben rechts: nur Name und Kontakt
  const me = b.from || {};
  const meLines = [me.name, me.company, me.phone && 'Tel. ' + me.phone, me.email].filter(Boolean);
  meLines.forEach((t, i) => text(t, R, y + i * 5, { align: 'right', bold: i === 0 }));
  // Kunde oben links
  const cust = (b.customer || '').split('\n').filter(Boolean);
  cust.forEach((t, i) => text(t, L, y + 18 + i * 5, { size: 11 }));
  y = Math.max(y + 18 + cust.length * 5, y + meLines.length * 5) + 12;

  text('Rechnung', L, y, { size: 18, bold: true });
  text('Nr. ' + b.number, R, y - 5, { align: 'right' });
  text('Datum: ' + shortDate(b.date), R, y, { align: 'right' });
  y += 9;
  const dates = b.rows.map(r => r.date).filter(Boolean).sort();
  const period = dates.length ? (dates[0] === dates[dates.length - 1] ? shortDate(dates[0]) : shortDate(dates[0]) + ' bis ' + shortDate(dates[dates.length - 1])) : '';
  const head = ['Baustelle ' + b.siteName, b.work, period && 'Leistungszeitraum ' + period].filter(Boolean).join(' / ');
  doc.setFontSize(10);
  doc.splitTextToSize(head, W).forEach(t => { text(t, L, y); y += 5; });
  if (b.rate != null) { text('Vereinbarter Stundenlohn: ' + money(b.rate), L, y); y += 5; }
  y += 5;

  // Tabelle zeichnen: cols = [{t, w, align}]
  const table = (title, cols, rows, sumCells) => {
    page(30);
    text(title, L, y, { size: 12, bold: true }); y += 6;
    const xs = []; let x = L; for (const c of cols) { xs.push(x); x += c.w; }
    const header = () => {
      doc.setFillColor(242, 242, 242); doc.rect(L, y - 4, W, 6.5, 'F');
      cols.forEach((c, i) => text(c.t, c.align === 'right' ? xs[i] + c.w - 1.5 : xs[i] + 1.5, y, { bold: true, size: 9, align: c.align }));
      y += 4.5; line(y);
    };
    header();
    for (const r of rows) {
      const wrapped = r.map((v, i) => doc.setFontSize(9) && doc.splitTextToSize(String(v ?? ''), cols[i].w - 3));
      const hgt = Math.max(...wrapped.map(w => w.length)) * 4.2 + 2.5;
      if (page(hgt + 2)) header();
      wrapped.forEach((ls, i) => ls.forEach((t, k) => text(t, cols[i].align === 'right' ? xs[i] + cols[i].w - 1.5 : xs[i] + 1.5, y + 4.2 + k * 4.2, { size: 9, align: cols[i].align })));
      y += hgt; line(y, 0.1);
    }
    page(8);
    line(y, 0.4); y += 5;
    sumCells.forEach(([v, i, bold]) => text(v, cols[i].align === 'right' ? xs[i] + cols[i].w - 1.5 : xs[i] + 1.5, y, { size: 10, bold, align: cols[i].align }));
    y += 10;
  };

  const t = b.totals;
  if (b.rows.length) table('Arbeitszeit', [
    { t: 'Pos', w: 10 }, { t: 'Datum', w: 22 }, { t: 'von', w: 15 }, { t: 'bis', w: 15 }, { t: 'Pause', w: 16 },
    { t: 'Stunden', w: 18, align: 'right' }, { t: 'Arbeit', w: 52 }, { t: 'Preis', w: 22, align: 'right' }],
  b.rows.map((r, i) => [i + 1, shortDate(r.date), r.start || '', r.end || '', r.pause ? r.pause + ' min' : '–', hoursStr(r.min), r.work || '', money(r.price)]),
  [['Gesamt', 0, true], [hoursStr(t.laborMin), 5, true], [money(t.labor), 7, true]]);

  if (b.mats.length) table('Material', [{ t: 'Pos', w: 10 }, { t: 'Artikel', w: 105 }, { t: 'Stückzahl', w: 30 }, { t: 'Preis', w: 25, align: 'right' }],
    b.mats.map((m, i) => [i + 1, m.name, m.qty, parseNum(m.price) != null ? money(parseNum(m.price)) : '']),
    [['Gesamt', 0, true], [money(t.material), 3, true]]);

  // Zusammenstellung
  const pos = [['Arbeitszeit', t.labor]];
  if (b.mats.length) pos.push(['Material', t.material]);
  if (t.surcharge) pos.push([surchargeLabel(b.surMode, b.surValue), t.surcharge]);
  page(40 + pos.length * 7);
  text('Zu zahlen', L, y, { size: 12, bold: true }); y += 6;
  doc.setFillColor(242, 242, 242); doc.rect(L, y - 4, W, 6.5, 'F');
  text('Pos', L + 1.5, y, { bold: true, size: 9 }); text('Kostenbeschreibung', L + 11.5, y, { bold: true, size: 9 }); text('Preis', R - 1.5, y, { bold: true, size: 9, align: 'right' });
  y += 4.5; line(y);
  pos.forEach(([l, v], i) => { y += 5.5; text(i + 1, L + 1.5, y); text(l, L + 11.5, y); text(money(v), R - 1.5, y, { align: 'right' }); y += 2; line(y, 0.1); });
  y += 6;
  if (b.vat === 'mwst') {
    text('Nettobetrag', R - 40, y, { align: 'right' }); text(money(t.net), R - 1.5, y, { align: 'right' }); y += 5.5;
    text('zzgl. 19 % MwSt', R - 40, y, { align: 'right' }); text(money(t.vat), R - 1.5, y, { align: 'right' }); y += 7;
  }
  text('Gesamtbetrag', R - 40, y, { align: 'right', bold: true, size: 12 }); text(money(t.total), R - 1.5, y, { align: 'right', bold: true, size: 12 });
  doc.setLineWidth(0.3); doc.line(R - 35, y + 2, R, y + 2); doc.line(R - 35, y + 3, R, y + 3);
  y += 14;
  const notes = [];
  if (b.vat === 'klein') notes.push('Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.');
  if (b.dueDays) { const d = new Date(b.date + 'T12:00'); d.setDate(d.getDate() + b.dueDays); notes.push('Bitte überweisen Sie den Betrag bis zum ' + shortDate(isoOf(d)) + ' ohne Abzug.'); }
  notes.push('Vielen Dank für Ihren Auftrag.');
  page(notes.length * 5 + 4);
  notes.forEach(n => { text(n, L, y); y += 5; });
  return doc.output('blob');
}

// ---------- Ansicht einer Rechnung ----------
function viewBill(siteId, id) {
  if (id === 'new') return viewBillForm(siteId);
  const s = byId('sites', siteId), b = byId('bills', id);
  if (!b) return go('site/' + siteId + '/meinerechnungen', true);
  const main = subPage(b.number || 'Rechnung', s.name);
  const f = b.fileId && byId('files', b.fileId);
  const file = () => f && new File([f.blob], billFileName(b), { type: 'application/pdf' });
  const subject = 'Rechnung ' + (b.number || '') + ' – ' + (b.siteName || s.name);
  const body = () => letterheadText() + 'Guten Tag,\n\nanbei erhalten Sie meine Rechnung ' + (b.number || '') + ' über ' + money(b.totals.total) + ' für ' + (b.work ? b.work + ', ' : '') + 'Baustelle ' + (b.siteName || s.name) + '.\n\nMit freundlichen Grüßen\n' + ((getLetterhead() || {}).name || '');
  const markSent = async () => { await save('bills', { ...b, sentDate: todayISO() }); };
  main.append(h('div', { class: 'stats' },
    h('div', { class: 'stat' }, h('div', { class: 'n' }, money(b.totals.total)), h('div', { class: 'l' }, 'Rechnungsbetrag')),
    h('div', { class: 'stat' + (b.paidDate ? '' : ' warnbox') }, h('div', { class: 'n' }, b.paidDate ? 'Bezahlt' : 'Offen'), h('div', { class: 'l' }, b.paidDate ? 'am ' + shortDate(b.paidDate) : 'vom ' + shortDate(b.date)))));
  if (s.email) main.append(h('button', { class: 'btn mt', onclick: async () => {
    await ensureLetterhead();
    const files = f ? [file()] : [];
    if (NATIVE && NATIVE.email(s.email, subject, body(), await filesToJson(files)) !== false) { await markSent(); return; }
    if (files.length && navigator.canShare && navigator.canShare({ files })) {
      try { await navigator.clipboard.writeText(s.email); } catch (e) { /* egal */ }
      toast('Adresse kopiert: ' + s.email);
      try { await navigator.share({ files, title: subject, text: body() }); await markSent(); } catch (e) { /* abgebrochen */ }
    } else location.href = 'mailto:' + encodeURIComponent(s.email).replace('%40', '@') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body());
  } }, icon('mail'), 'Per Mail an ' + s.email));
  else main.append(h('p', { class: 'small mt' }, 'Tipp: Trag bei der Baustelle eine E-Mail-Adresse ein, dann kannst du die Rechnung mit einem Tipp verschicken.'));
  main.append(
    waBtn(async () => { await ensureLetterhead(); await shareWhatsApp(f ? [file()] : [], body()); await markSent(); }, 'mt'),
    h('button', { class: 'btn ghost mt', onclick: async () => {
      await ensureLetterhead();
      if (!f) return toast('Kein PDF vorhanden');
      if (NATIVE) { NATIVE.share(await filesToJson([file()]), body(), subject); return; }
      try { await navigator.share({ files: [file()], title: subject, text: body() }); } catch (e) { if (e && e.name !== 'AbortError') { await saveBlob(billFileName(b), f.blob); toast('PDF gespeichert (Downloads)'); } }
    } }, icon('share'), 'Teilen'),
    h('button', { class: 'btn ghost mt', onclick: () => f && saveBlob(billFileName(b), f.blob) }, icon('doc'), 'PDF speichern'),
    h('button', { class: 'btn ghost mt', onclick: async () => {
      if (b.paidDate) { if (!confirm('Wieder auf „offen“ setzen?')) return; await save('bills', { ...b, paidDate: '' }); }
      else { if (!confirm('Rechnung ' + b.number + ' über ' + money(b.totals.total) + ' als bezahlt markieren?')) return; await save('bills', { ...b, paidDate: todayISO() }); }
      render();
    } }, icon('check'), b.paidDate ? 'Doch nicht bezahlt' : 'Als bezahlt markieren'));
  if (f) main.append(h('div', { class: 'section-title' }, 'PDF'), docPreview(f.blob, 'application/pdf'));
  main.append(h('button', { class: 'btn danger mt', onclick: async () => {
    if (!confirm('Rechnung ' + b.number + ' löschen? Die Arbeitszeiten werden dann wieder als „nicht abgerechnet“ angezeigt.')) return;
    if (b.fileId) await remove('files', b.fileId);
    await remove('bills', b.id); toast('Gelöscht'); back();
  } }, icon('trash'), 'Rechnung löschen'));
}
