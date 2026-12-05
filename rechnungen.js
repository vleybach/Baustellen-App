'use strict';
// Rechnungen pro Baustelle. Dokumente werden nur auf dem Handy gespeichert und ausgewertet.
// PDF-Text liest pdf.js, Fotos liest die Texterkennung Tesseract. Beides läuft im Handy, ohne Internet.

const INV_CATS = ['Material', 'Subunternehmer', 'Maschinen / Miete', 'Sonstiges'];
let pendingDoc = null; // gerade hochgeladenes Dokument, bis die Rechnung gespeichert ist

// ---------- Bibliotheken bei Bedarf laden ----------
let pdfjsLib = null;
async function loadPdfJs() {
  if (!pdfjsLib) {
    pdfjsLib = await import('./vendor/pdfjs/pdf.min.mjs');
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs/pdf.worker.min.mjs';
  }
  return pdfjsLib;
}
function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.append(s); });
}
let ocrWorker = null;
async function getOcr(onProgress) {
  if (!window.Tesseract) await loadScript('vendor/tesseract/tesseract.min.js');
  if (!ocrWorker) {
    ocrWorker = await Tesseract.createWorker('deu', 1, {
      workerPath: 'vendor/tesseract/worker.min.js', corePath: 'vendor/tesseract/core', langPath: 'vendor/tesseract/lang',
      workerBlobURL: false, gzip: true,
      logger: m => { if (onProgress && m.status === 'recognizing text') onProgress(m.progress); },
    });
  }
  return ocrWorker;
}

// ---------- Dokument einlesen ----------
function canvasFromImage(img, max) {
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const cv = document.createElement('canvas');
  cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
  const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
  cx.drawImage(img, 0, 0, cv.width, cv.height);
  return cv;
}
function loadImage(blob) {
  return new Promise((res, rej) => { const u = URL.createObjectURL(blob); const i = new Image(); i.onload = () => { URL.revokeObjectURL(u); res(i); }; i.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Bild')); }; i.src = u; });
}
const toBlob = (cv, type, q) => new Promise(r => cv.toBlob(r, type, q));

async function pdfText(pdf) {
  let out = '';
  for (let p = 1; p <= Math.min(pdf.numPages, 3); p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    // Textstücke nach Zeilen sortieren
    const rows = [];
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue;
      const y = Math.round(it.transform[5]), x = it.transform[4];
      let row = rows.find(r => Math.abs(r.y - y) < 3);
      if (!row) { row = { y, parts: [] }; rows.push(row); }
      row.parts.push({ x, s: it.str });
    }
    rows.sort((a, b) => b.y - a.y);
    out += rows.map(r => r.parts.sort((a, b) => a.x - b.x).map(p => p.s).join(' ')).join('\n') + '\n';
  }
  return out;
}
async function renderPdfPage(pdf, n, width) {
  const page = await pdf.getPage(n);
  const vp0 = page.getViewport({ scale: 1 });
  const vp = page.getViewport({ scale: width / vp0.width });
  const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
  await page.render({ canvasContext: cv.getContext('2d'), viewport: vp, canvas: cv }).promise;
  return cv;
}

// Liest ein Dokument ein: gibt { blob, mime, name, text } zurück
async function readDocument(file, onStatus) {
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  if (isPdf) {
    onStatus('Lese PDF …');
    const lib = await loadPdfJs();
    const buf = await file.arrayBuffer();
    const pdf = await lib.getDocument({ data: buf.slice(0), isEvalSupported: false }).promise;
    let text = await pdfText(pdf);
    if (text.replace(/\s/g, '').length < 40) {
      // Eingescanntes PDF ohne Text: erste Seite als Bild erkennen
      onStatus('Gescanntes PDF, erkenne Text …');
      const cv = await renderPdfPage(pdf, 1, 1800);
      const w = await getOcr(p => onStatus('Erkenne Text … ' + Math.round(p * 100) + ' %'));
      text = (await w.recognize(cv)).data.text;
    }
    return { blob: new Blob([buf], { type: 'application/pdf' }), mime: 'application/pdf', name: file.name, text };
  }
  onStatus('Bereite Foto vor …');
  const img = await loadImage(file);
  const store = await toBlob(canvasFromImage(img, 1800), 'image/jpeg', 0.82);
  const ocrCv = canvasFromImage(img, 2200);
  const w = await getOcr(p => onStatus('Erkenne Text … ' + Math.round(p * 100) + ' %'));
  onStatus('Erkenne Text …');
  const text = (await w.recognize(ocrCv)).data.text;
  return { blob: store, mime: 'image/jpeg', name: file.name || 'Foto.jpg', text };
}

// ---------- Werte aus dem Text herauslesen ----------
const AMOUNT = /(\d{1,3}(?:[.\s]\d{3})*,\d{2}|\d+,\d{2})(?!\d)/g;
const DATE = /\b(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4}|\d{2})\b/g;
const num = s => parseFloat(s.replace(/[.\s]/g, '').replace(',', '.'));
function toIso(d, m, y) {
  y = Number(y); if (y < 100) y += 2000;
  d = Number(d); m = Number(m);
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 2000 || y > 2100) return null;
  return y + '-' + pad(m) + '-' + pad(d);
}
const datesIn = line => [...line.matchAll(DATE)].map(x => toIso(x[1], x[2], x[3])).filter(Boolean);
function addDays(iso, n) { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + n); return isoOf(d); }

function parseInvoice(text) {
  const lines = text.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const low = lines.map(l => l.toLowerCase());
  const r = { supplier: '', number: '', date: '', amount: null, due: '', paidDate: '' };

  // Betrag: Zeilen mit typischen Wörtern, nach Wichtigkeit
  const keys = [/zahlbetrag|zu zahlen|rechnungsbetrag|endbetrag|gesamtbetrag|betrag brutto|bruttobetrag/, /gesamt.*brutto|summe brutto|brutto/, /gesamtsumme|gesamt|summe|total/];
  for (const k of keys) {
    for (let i = low.length - 1; i >= 0 && r.amount == null; i--) {
      if (!k.test(low[i])) continue;
      if (/netto|mwst|ust\b|steuer/.test(low[i]) && !/brutto|zahl/.test(low[i])) continue;
      let am = [...lines[i].matchAll(AMOUNT)];
      if (!am.length && lines[i + 1]) am = [...lines[i + 1].matchAll(AMOUNT)];
      if (am.length) r.amount = num(am[am.length - 1][1]);
    }
    if (r.amount != null) break;
  }
  if (r.amount == null) { const all = [...text.matchAll(AMOUNT)].map(x => num(x[1])).filter(n => n < 1e7); if (all.length) r.amount = Math.max(...all); }

  // Rechnungsdatum
  for (let i = 0; i < low.length && !r.date; i++) if (/rechnungsdatum|rechnungs-datum|belegdatum|datum/.test(low[i])) { const d = datesIn(lines[i] + ' ' + (lines[i + 1] || '')); if (d.length) r.date = d[0]; }
  if (!r.date) { const d = datesIn(text); if (d.length) r.date = d[0]; }

  // Fälligkeit
  for (let i = 0; i < low.length && !r.due; i++) {
    if (/fällig|faellig|zahlbar bis|zahlungsziel|zahlbar spätestens|bis zum/.test(low[i])) {
      const d = datesIn(lines[i]); if (d.length) { r.due = d[d.length - 1]; break; }
      const t = low[i].match(/(\d{1,3})\s*tage/); if (t && r.date) r.due = addDays(r.date, Number(t[1]));
    }
  }
  if (!r.due && r.date) { const t = text.toLowerCase().match(/innerhalb (?:von )?(\d{1,3})\s*tagen/); if (t) r.due = addDays(r.date, Number(t[1])); }

  // Schon bezahlt?
  for (let i = 0; i < low.length && !r.paidDate; i++) {
    if (/bezahlt am|zahlung erhalten|betrag erhalten|dankend erhalten|beglichen am|bezahlt:|zahlungseingang/.test(low[i])) {
      const d = datesIn(lines[i] + ' ' + (lines[i + 1] || '')); r.paidDate = d.length ? d[d.length - 1] : r.date || todayISO();
    } else if (/bar bezahlt|barzahlung|bereits bezahlt|ec-karte|girocard|kartenzahlung|betrag dankend/.test(low[i])) {
      r.paidDate = r.date || todayISO();
    }
  }

  // Rechnungsnummer
  for (const l of lines) {
    const m = l.match(/rechnungs?\s*-?\s*(?:nr|nummer|no)\.?\s*[:#]?\s*([A-Z0-9][A-Z0-9\-\/\.]{2,})/i) || l.match(/\brechnung\s+(?:nr\.?\s*)?([A-Z]{0,4}[-\/]?\d{3,}[A-Z0-9\-\/]*)/i);
    if (m) { r.number = m[1].replace(/[.:]$/, ''); break; }
  }

  // Lieferant: Zeile mit Firmenform, sonst erste sinnvolle Zeile
  const firm = lines.slice(0, 25).find(l => /\b(gmbh|ag|kg|ohg|e\.\s?k\.|ug|gbr|mbh|holz|baustoff|bauzentrum|baumarkt|handel)\b/i.test(l) && l.length < 70);
  r.supplier = (firm || lines.find(l => /[a-zäöü]{3,}/i.test(l) && !/rechnung|seite|datum|kunde/i.test(l) && l.length < 60) || '').replace(/[|·•]/g, '').trim();
  return r;
}

// ---------- Ansichten ----------
function invStatus(inv) {
  if (inv.paidDate) return { cls: 'paid', text: 'Bezahlt am ' + fmtDate(inv.paidDate) };
  if (inv.due && inv.due < todayISO()) return { cls: 'late', text: 'Überfällig seit ' + fmtDate(inv.due) };
  if (inv.due) return { cls: 'open', text: 'Offen, fällig ' + fmtDate(inv.due) };
  return { cls: 'open', text: 'Offen' };
}
let invFilter = 'alle';
function tabInvoices(s, main) {
  const all = forSite('invoices', s.id);
  const sum = list => list.reduce((x, i) => x + (Number(i.amount) || 0), 0);
  const open = all.filter(i => !i.paidDate), paid = all.filter(i => i.paidDate), late = open.filter(i => i.due && i.due < todayISO());
  main.append(h('div', { class: 'stats' },
    h('div', { class: 'stat' + (late.length ? ' warnbox' : '') }, h('div', { class: 'n' }, fmtMoney(sum(open))), h('div', { class: 'l' }, 'Noch zu zahlen (' + open.length + ')' + (late.length ? ', ' + late.length + ' überfällig' : ''))),
    h('div', { class: 'stat' }, h('div', { class: 'n' }, fmtMoney(sum(paid))), h('div', { class: 'l' }, 'Bezahlt (' + paid.length + ')'))));
  main.append(h('div', { class: 'seg seg3 mt' }, [['alle', 'Alle'], ['offen', 'Offen'], ['bezahlt', 'Bezahlt']].map(([k, l]) =>
    h('button', { class: invFilter === k ? 'on' : '', onclick: () => { invFilter = k; render(); } }, l))));
  const list = all.filter(i => invFilter === 'alle' || (invFilter === 'offen' ? !i.paidDate : !!i.paidDate))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.created - a.created);
  if (!list.length) main.append(h('div', { class: 'empty' }, all.length ? 'Keine Rechnungen in dieser Ansicht.' : 'Noch keine Rechnungen.', h('br'), 'Tippe unten auf „Rechnung“, um ein PDF oder Foto hinzuzufügen.'));
  let cur = null, box = null;
  for (const inv of list) {
    const m = (inv.date || '').slice(0, 7) || 'ohne';
    if (m !== cur) {
      cur = m;
      const inM = list.filter(i => ((i.date || '').slice(0, 7) || 'ohne') === m);
      main.append(h('div', { class: 'month' }, h('span', {}, m === 'ohne' ? 'Ohne Datum' : monthLabel(inv.date)), h('span', {}, fmtMoney(sum(inM)))));
      box = h('div', { class: 'box' }); main.append(box);
    }
    const st = invStatus(inv);
    box.append(h('div', { class: 'entry', onclick: () => go('site/' + s.id + '/invoice/' + inv.id) },
      h('span', { class: 'inv-ico ' + st.cls }, icon(inv.fileId && (byId('files', inv.fileId) || {}).mime === 'application/pdf' ? 'doc' : 'cam')),
      h('div', { class: 'txt' },
        h('div', { class: 'date-row' }, h('span', { class: 'date' }, inv.supplier || 'Rechnung'), h('span', { class: 'hrs' }, inv.amount != null ? fmtMoney(inv.amount) : '–')),
        h('div', { class: 'det' }, [inv.date ? fmtDate(inv.date) : null, inv.number ? 'Nr. ' + inv.number : null, inv.category,
          (inv.deliveryIds || []).length ? (inv.deliveryIds.length === 1 ? '1 Lieferschein' : inv.deliveryIds.length + ' Lieferscheine') : null,
          inv.toCustomer ? (data.bills.some(b => (b.invoiceIds || []).includes(inv.id)) ? 'an Kunden berechnet' : 'wird an Kunden berechnet') : null].filter(Boolean).join(' · ')),
        h('div', { class: 'inv-st ' + st.cls }, st.text))));
  }
  const file = h('input', { type: 'file', accept: 'application/pdf,image/*', hidden: true });
  file.addEventListener('change', () => { const f = file.files[0]; file.value = ''; if (f) { pendingDoc = { file: f }; go('site/' + s.id + '/invoice/new'); } });
  const choose = () => {
    const sheet = h('div', { class: 'sheet', onclick: e => { if (e.target === sheet) sheet.remove(); } },
      h('div', { class: 'sheet-inner' },
        h('h3', {}, 'Rechnung erfassen'),
        h('button', { class: 'btn', onclick: () => { sheet.remove(); pendingDoc = null; go('site/' + s.id + '/invoice/new'); } }, icon('edit'), 'Selbst eingeben'),
        h('p', { class: 'small' }, 'Du trägst ein, was du gekauft hast und was es gekostet hat. Foto oder PDF der Rechnung hängst du nur als Nachweis an. Die Posten kommen später automatisch auf die Rechnung für den Kunden.'),
        h('button', { class: 'btn ghost', onclick: () => { sheet.remove(); file.click(); } }, icon('cam'), 'Aus Foto oder PDF auslesen'),
        h('button', { class: 'btn ghost', onclick: () => sheet.remove() }, 'Abbrechen')));
    document.body.append(sheet);
  };
  app.append(file, h('button', { class: 'fab', onclick: choose }, icon('plus'), 'Rechnung'));
}

function docPreview(blob, mime) {
  const box = h('div', { class: 'doc-prev' });
  if (!blob) return box;
  if (mime === 'application/pdf') {
    box.append(h('p', { class: 'small' }, 'Lade Vorschau …'));
    loadPdfJs().then(async lib => {
      const pdf = await lib.getDocument({ data: await blob.arrayBuffer(), isEvalSupported: false }).promise;
      box.textContent = '';
      for (let p = 1; p <= Math.min(pdf.numPages, 5); p++) box.append(await renderPdfPage(pdf, p, 1000));
      if (pdf.numPages > 5) box.append(h('p', { class: 'small' }, '… und ' + (pdf.numPages - 5) + ' weitere Seiten'));
    }).catch(() => { box.textContent = 'Vorschau nicht möglich.'; });
  } else {
    const u = URL.createObjectURL(blob);
    box.append(h('img', { src: u, alt: 'Rechnung' }));
  }
  return box;
}

function viewInvoice(siteId, id) {
  const s = byId('sites', siteId);
  const inv = id === 'new' ? null : byId('invoices', id);
  if (id !== 'new' && !inv) return go('site/' + siteId + '/rechnungen', true);
  const manual = !inv && !pendingDoc; // selbst eingeben, Beleg nur als Nachweis

  const main = subPage(inv ? (inv.supplier || 'Rechnung') : 'Neue Rechnung', s.name);
  const status = h('div', { class: 'result' });
  const form = h('form', { class: 'form' });
  const docBox = h('div');
  main.append(status, form, docBox);

  const supplier = h('input', { placeholder: 'z. B. Holz Müller GmbH' });
  const number = h('input', { placeholder: 'optional' });
  const date = h('input', { type: 'date' });
  const amount = h('input', { inputmode: 'decimal', placeholder: 'z. B. 1.234,56' });
  const due = h('input', { type: 'date' });
  const cat = h('select', {}, INV_CATS.map(c => h('option', { value: c }, c)));
  const note = h('input', { placeholder: 'optional' });
  let paid = false;
  const paidDate = h('input', { type: 'date' });
  const sw = h('button', { type: 'button', class: 'switch', 'aria-label': 'Bezahlt' });
  const paidBox = h('div', {}, field('Bezahlt am', paidDate));
  const syncPaid = () => { sw.classList.toggle('on', paid); paidBox.hidden = !paid; if (paid && !paidDate.value) paidDate.value = todayISO(); };
  sw.addEventListener('click', () => { paid = !paid; syncPaid(); });
  // Was wurde gekauft? Positionen mit Menge und Preis, Summe ergibt den Betrag
  let items = [];
  const itemBox = h('div');
  const itemsSum = () => Math.round(items.reduce((x, it) => x + (parseNum(it.price) || 0), 0) * 100) / 100;
  const syncAmount = () => { if (items.some(it => parseNum(it.price) != null)) amount.value = itemsSum().toFixed(2).replace('.', ','); };
  const drawItems = () => {
    itemBox.textContent = '';
    items.forEach((it, i) => itemBox.append(h('div', { class: 'mat-line' },
      h('div', { class: 'ml-name' }, h('input', { value: it.name, placeholder: 'Was? z. B. KVH 60 x 120, 5 m', oninput: e => { it.name = e.target.value; } })),
      h('div', { class: 'ml-row' },
        h('input', { value: it.qty, placeholder: 'Menge', oninput: e => { it.qty = e.target.value; } }),
        h('input', { value: it.price, inputmode: 'decimal', placeholder: 'Preis € gesamt', oninput: e => { it.price = e.target.value; syncAmount(); } }),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Position löschen', onclick: () => { items.splice(i, 1); drawItems(); syncAmount(); } }, icon('trash'))))));
    if (!items.length) itemBox.append(h('p', { class: 'small' }, 'Noch keine Position. Ohne Positionen zählt nur der Gesamtbetrag.'));
  };
  let toCustomer = true;
  const custSw = h('button', { type: 'button', class: 'switch on', 'aria-label': 'Auf Kunden umlegen', onclick: () => { toCustomer = !toCustomer; custSw.classList.toggle('on', toCustomer); } });
  const fill = v => {
    items = (v.items || []).map(x => ({ ...x }));
    toCustomer = v.toCustomer == null ? !inv : !!v.toCustomer; custSw.classList.toggle('on', toCustomer);
    drawItems();
    supplier.value = v.supplier || ''; number.value = v.number || ''; date.value = v.date || ''; due.value = v.due || '';
    amount.value = v.amount != null ? Number(v.amount).toFixed(2).replace('.', ',') : ''; cat.value = v.category || 'Material';
    note.value = v.note || ''; paid = !!v.paidDate; paidDate.value = v.paidDate || ''; syncPaid();
  };
  form.append(
    formCard('Rechnung', 'doc', field('Von (Lieferant / Firma)', supplier), field('Rechnungsnummer', number),
      h('div', { class: 'row2' }, field('Rechnungsdatum', date), field('Betrag in € (brutto)', amount)),
      field('Fällig am', due), field('Art', cat), field('Notiz', note)),
    formCard('Was hast du gekauft?', 'box', itemBox,
      h('button', { type: 'button', class: 'chip mt', onclick: () => { items.push({ name: '', qty: '', price: '' }); drawItems(); itemBox.querySelector('.mat-line:last-child input').focus(); } }, '+ Position'),
      h('div', { class: 'toggle mt' }, h('span', { class: 'big-toggle' }, 'Auf den Kunden umlegen'), custSw),
      h('p', { class: 'small' }, 'Dann landen die Posten automatisch auf deiner nächsten Rechnung an den Kunden.')),
    h('div', { class: 'form-card' }, h('div', { class: 'toggle' }, h('span', { class: 'big-toggle' }, 'Bezahlt'), sw), paidBox),
    h('button', { class: 'btn', type: 'submit' }, icon('save'), 'Speichern'));

  let doc = null; // { blob, mime, name }
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const a = parseNum(amount.value);
    const obj = inv ? { ...inv } : { id: newId(), siteId };
    if (doc && !obj.fileId) {
      const f = await save('files', { id: newId(), mime: doc.mime, name: doc.name, blob: doc.blob });
      obj.fileId = f.id;
    }
    if (paid && !(inv && inv.paidDate) && !confirm('Rechnung' + (supplier.value.trim() ? ' von ' + supplier.value.trim() : '') + (a != null ? ' über ' + fmtMoney(a) : '') + ' als bezahlt am ' + fmtDate(paidDate.value || todayISO()) + ' speichern?')) return;
    Object.assign(obj, { supplier: supplier.value.trim(), number: number.value.trim(), date: date.value, amount: a, due: due.value,
      category: cat.value, note: note.value.trim(), paidDate: paid ? (paidDate.value || todayISO()) : '',
      items: items.filter(it => it.name.trim() || parseNum(it.price) != null).map(it => ({ name: it.name.trim(), qty: String(it.qty || '').trim(), price: String(it.price || '').trim() })),
      toCustomer });
    await save('invoices', obj);
    pendingDoc = null;
    toast('Rechnung gespeichert');
    back();
  });

  if (inv) {
    fill(inv);
    status.hidden = true;
    if (s.email) main.insertBefore(h('button', { class: 'btn', type: 'button', onclick: () => mailInvoice(inv, s.email) }, icon('mail'), 'Per Mail an ' + s.email), form);
    main.insertBefore(waBtn(async () => { await ensureLetterhead(); shareWhatsApp(invoiceFiles(inv, true), letterheadText() + invoiceText(inv)); }, s.email ? 'mt' : ''), form);
    main.insertBefore(h('button', { class: 'btn ghost mt', type: 'button', onclick: () => shareInvoice(inv) }, icon('share'), 'Rechnung teilen'), form);
    if (s.email) main.insertBefore(h('div', { class: 'mt' }), form);
    docBox.append(deliverySection(inv));
    const f = inv.fileId && byId('files', inv.fileId);
    if (f) docBox.append(h('div', { class: 'section-title' }, 'Beleg'), docPreview(f.blob, f.mime),
      h('button', { class: 'btn ghost mt', type: 'button', onclick: () => saveBlob(f.name || ('rechnung' + extOf(f.mime)), f.blob) }, icon('doc'), 'Beleg speichern'));
    else docBox.append(h('div', { class: 'section-title' }, 'Beleg'), receiptPicker(async d => {
      const rec = await save('files', { id: newId(), ...d });
      await save('invoices', { ...byId('invoices', inv.id), fileId: rec.id }); toast('Beleg angehängt'); render();
    }));
    docBox.append(h('button', { class: 'btn danger mt', type: 'button', onclick: async () => {
      if (!confirm('Rechnung' + ((inv.deliveryIds || []).length ? ' mit Lieferscheinen' : '') + ' mit Dokument löschen?')) return;
      for (const fid of [inv.fileId, ...(inv.deliveryIds || [])]) if (fid) await remove('files', fid);
      await remove('invoices', inv.id); toast('Gelöscht'); back();
    } }, icon('trash'), 'Rechnung löschen'));
    return;
  }

  if (manual) {
    fill({ date: todayISO(), category: 'Material', items: [{ name: '', qty: '', price: '' }] });
    status.hidden = true;
    const prev = h('div');
    docBox.append(h('div', { class: 'section-title' }, 'Beleg (Nachweis)'), prev, receiptPicker(d => {
      doc = d; prev.textContent = ''; prev.append(docPreview(d.blob, d.mime), h('p', { class: 'small' }, 'Wird beim Speichern angehängt.'));
    }));
    form.insertBefore(docBox, form.lastElementChild); // Beleg vor dem Speichern-Knopf
    supplier.focus();
    return;
  }
  // Neue Rechnung: Dokument einlesen und Werte vorschlagen
  fill({ date: todayISO(), category: 'Material' });
  form.hidden = true;
  const setStatus = t => { status.textContent = ''; status.append(h('div', { class: 'l' }, t), h('div', { class: 'small' }, 'Das passiert nur auf deinem Handy, nichts wird verschickt.')); };
  setStatus('Lese Dokument …');
  readDocument(pendingDoc.file, setStatus).then(d => {
    doc = d;
    const v = parseInvoice(d.text || '');
    fill({ ...v, date: v.date || todayISO(), category: 'Material' });
    const found = [v.supplier && 'Firma', v.date && 'Datum', v.amount != null && 'Betrag', v.number && 'Nummer', v.due && 'Fälligkeit', v.paidDate && 'Zahlung'].filter(Boolean);
    status.textContent = '';
    status.append(h('div', { class: 'l' }, found.length ? 'Erkannt: ' + found.join(', ') + '.' : 'Ich konnte nichts sicher erkennen.'),
      h('div', { class: 'small' }, 'Bitte kurz prüfen und bei Bedarf korrigieren.'));
    form.hidden = false;
    docBox.append(h('div', { class: 'section-title' }, 'Dokument'), docPreview(d.blob, d.mime));
  }).catch(err => {
    console.error(err);
    doc = { blob: pendingDoc.file, mime: pendingDoc.file.type || 'application/octet-stream', name: pendingDoc.file.name };
    status.textContent = '';
    status.append(h('div', { class: 'l' }, 'Das Dokument konnte nicht gelesen werden. Bitte die Werte von Hand eintragen.'));
    form.hidden = false;
  });
}

// Foto oder PDF als Beleg auswählen (wird nur gespeichert, nicht ausgelesen)
function receiptPicker(onDoc) {
  const file = h('input', { type: 'file', accept: 'application/pdf,image/*', hidden: true });
  file.addEventListener('change', async () => {
    const fl = file.files[0]; file.value = '';
    if (!fl) return;
    try { onDoc(await storeDocument(fl)); } catch (e) { toast('Datei konnte nicht gelesen werden'); }
  });
  return h('div', {}, file, h('button', { class: 'btn ghost', type: 'button', onclick: () => file.click() }, icon('cam'), 'Foto oder PDF anhängen'));
}

// ---------- Lieferscheine zu einer Rechnung ----------
async function storeDocument(file) {
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  if (isPdf) return { mime: 'application/pdf', name: file.name, blob: file.slice(0, file.size, 'application/pdf') };
  const img = await loadImage(file);
  return { mime: 'image/jpeg', name: file.name || 'Lieferschein.jpg', blob: await toBlob(canvasFromImage(img, 1800), 'image/jpeg', 0.82) };
}
function deliverySection(inv) {
  const ids = (inv.deliveryIds || []).filter(id => byId('files', id));
  const box = h('div');
  box.append(h('div', { class: 'section-title' }, 'Lieferscheine (' + ids.length + ')'));
  if (ids.length) box.append(h('div', { class: 'box' }, ids.map((fid, i) => {
    const f = byId('files', fid);
    const prev = h('div', { class: 'deliv-prev', hidden: true });
    let shown = false;
    return h('div', { class: 'deliv' },
      h('div', { class: 'mat tap', onclick: () => {
        shown = !shown; prev.hidden = !shown;
        if (shown && !prev.childNodes.length) prev.append(docPreview(f.blob, f.mime));
      } },
        h('span', { class: 'inv-ico' }, icon(f.mime === 'application/pdf' ? 'doc' : 'cam')),
        h('div', { class: 'txt' }, h('div', { class: 'name' }, 'Lieferschein ' + (i + 1)), h('div', { class: 'qty' }, 'hinzugefügt ' + fmtDate(isoOf(new Date(f.created))) + ' · antippen zum Ansehen')),
        h('button', { class: 'icon-btn', 'aria-label': 'Lieferschein löschen', onclick: async ev => {
          ev.stopPropagation();
          if (!confirm('Lieferschein ' + (i + 1) + ' löschen?')) return;
          await remove('files', fid);
          await save('invoices', { ...inv, deliveryIds: (inv.deliveryIds || []).filter(x => x !== fid) });
          toast('Lieferschein gelöscht'); render();
        } }, icon('trash'))),
      prev);
  })));
  const file = h('input', { type: 'file', accept: 'application/pdf,image/*', hidden: true });
  file.addEventListener('change', async () => {
    const fl = file.files[0]; file.value = '';
    if (!fl) return;
    toast('Speichere Lieferschein …');
    try {
      const d = await storeDocument(fl);
      const rec = await save('files', { id: newId(), ...d });
      await save('invoices', { ...byId('invoices', inv.id), deliveryIds: [...(inv.deliveryIds || []), rec.id] });
      toast('Lieferschein hinzugefügt'); render();
    } catch (e) { toast('Datei konnte nicht gelesen werden'); }
  });
  box.append(file, h('button', { class: 'btn ghost mt', type: 'button', onclick: () => file.click() }, icon('plus'), 'Lieferschein hinzufügen (PDF oder Foto)'));
  return box;
}

// ---------- Rechnung teilen (WhatsApp, E-Mail …) ----------
function safeName(t) { return (t || '').replace(/[^\wäöüÄÖÜß\-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40); }
function extOf(mime) { return mime === 'application/pdf' ? '.pdf' : '.jpg'; }
function invoiceText(inv) {
  const s = byId('sites', inv.siteId);
  return ['Rechnung' + (inv.supplier ? ' von ' + inv.supplier : ''),
    inv.number ? 'Nr. ' + inv.number : '',
    inv.date ? 'vom ' + fmtDate(inv.date) : '',
    inv.amount != null ? 'Betrag: ' + fmtMoney(inv.amount) : '',
    s ? 'Baustelle: ' + s.name : '',
    invStatus(inv).text].filter(Boolean).join('\n');
}
function invoiceFiles(inv, withDelivery) {
  const base = safeName(inv.supplier) + (inv.number ? '_' + safeName(inv.number) : '');
  const out = [];
  const f = inv.fileId && byId('files', inv.fileId);
  if (f) out.push(new File([f.blob], 'Rechnung' + (base ? '_' + base : '') + extOf(f.mime), { type: f.mime }));
  if (withDelivery) (inv.deliveryIds || []).map(id => byId('files', id)).filter(Boolean).forEach((d, i) =>
    out.push(new File([d.blob], 'Lieferschein_' + (i + 1) + (base ? '_' + base : '') + extOf(d.mime), { type: d.mime })));
  return out;
}
async function doShare(inv, withDelivery) {
  await ensureLetterhead();
  const files = invoiceFiles(inv, withDelivery);
  const text = letterheadText() + invoiceText(inv);
  if (NATIVE) { NATIVE.share(await filesToJson(files), text, 'Rechnung'); return; }
  try {
    if (files.length && navigator.canShare && navigator.canShare({ files })) {
      await navigator.share({ files, text, title: 'Rechnung' });
    } else if (navigator.share) {
      // Handy kann hier keine Dateien teilen: Dateien speichern und Text teilen
      files.forEach(f => { const a = h('a', { href: URL.createObjectURL(f), download: f.name }); document.body.append(a); a.click(); a.remove(); });
      await navigator.share({ text, title: 'Rechnung' });
    } else {
      files.forEach(f => { const a = h('a', { href: URL.createObjectURL(f), download: f.name }); document.body.append(a); a.click(); a.remove(); });
      toast(files.length ? 'Dateien gespeichert (Downloads)' : 'Kein Dokument vorhanden');
    }
  } catch (e) { if (e && e.name !== 'AbortError') toast('Teilen nicht möglich'); }
}
function shareInvoice(inv) {
  const n = (inv.deliveryIds || []).filter(id => byId('files', id)).length;
  if (!n) return doShare(inv, false);
  const sheet = h('div', { class: 'sheet', onclick: e => { if (e.target === sheet) sheet.remove(); } },
    h('div', { class: 'sheet-inner' },
      h('h3', {}, 'Rechnung teilen'),
      h('p', { class: 'small' }, 'Danach wählst du aus, wohin: WhatsApp, E-Mail und so weiter.'),
      h('button', { class: 'btn', onclick: () => { sheet.remove(); doShare(inv, true); } }, 'Mit ' + (n === 1 ? 'Lieferschein' : n + ' Lieferscheinen')),
      h('button', { class: 'btn ghost', onclick: () => { sheet.remove(); doShare(inv, false); } }, 'Nur die Rechnung'),
      h('button', { class: 'btn ghost', onclick: () => sheet.remove() }, 'Abbrechen')));
  document.body.append(sheet);
}

// ---------- Schnellknopf: Rechnung an die Mail-Adresse der Baustelle ----------
// Ein Browser darf beim Teilen von Dateien keinen Empfänger vorgeben. Deshalb: Adresse wird kopiert,
// Betreff und Text sind fertig, Anhang ist dabei. Ohne Dokument öffnet sich die Mail-App direkt mit Empfänger.
async function mailInvoice(inv, email) {
  const subject = 'Rechnung' + (inv.supplier ? ' ' + inv.supplier : '') + (inv.number ? ' Nr. ' + inv.number : '');
  await ensureLetterhead();
  const body = letterheadText() + invoiceText(inv);
  const files = invoiceFiles(inv, true);
  const mailto = 'mailto:' + encodeURIComponent(email).replace('%40', '@') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  // Android-App: Mail-App öffnet sich mit Empfänger, Betreff, Text und Anhang. Nur noch „Senden“.
  if (NATIVE) { if (NATIVE.email(email, subject, body, await filesToJson(files)) !== false) return; }
  if (!files.length || !(navigator.canShare && navigator.canShare({ files }))) { location.href = mailto; return; }
  try { await navigator.clipboard.writeText(email); } catch (e) { /* egal */ }
  const sheet = h('div', { class: 'sheet', onclick: e => { if (e.target === sheet) sheet.remove(); } },
    h('div', { class: 'sheet-inner' },
      h('h3', {}, 'Per Mail an ' + email),
      h('p', { class: 'small' }, 'Die Adresse ist kopiert. Wähle gleich deine Mail-App (z. B. Gmail), tippe ins Feld „An“ und füge die Adresse ein. Betreff, Text und Anhang sind schon drin.'),
      h('button', { class: 'btn', onclick: async () => {
        sheet.remove();
        try { await navigator.share({ files, title: subject, text: body }); } catch (e) { if (e && e.name !== 'AbortError') toast('Teilen nicht möglich'); }
      } }, icon('mail'), 'Mail-App öffnen'),
      h('a', { class: 'btn ghost', href: mailto, onclick: () => sheet.remove() }, 'Nur Text-Mail ohne Anhang'),
      h('button', { class: 'btn ghost', onclick: () => sheet.remove() }, 'Abbrechen')));
  document.body.append(sheet);
}
