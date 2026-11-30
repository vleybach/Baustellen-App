'use strict';
// Baustellen-App. Alle Daten bleiben in der IndexedDB auf diesem Gerät.
// Kein Server, keine Statistik, keine Verbindung nach außen.

// ====================== Datenbank ======================
const DB_NAME = 'baustellen';
const STORES = ['sites', 'times', 'reports', 'materials', 'payments'];
let db;
const data = { sites: [], times: [], reports: [], materials: [], payments: [] };

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 3);
    req.onupgradeneeded = () => {
      for (const s of STORES) if (!req.result.objectStoreNames.contains(s)) req.result.createObjectStore(s, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function run(store, mode, fn) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const r = fn(t.objectStore(store));
    t.oncomplete = () => resolve(r && r.result);
    t.onerror = () => reject(t.error);
  });
}
async function loadAll() {
  for (const s of STORES) data[s] = await run(s, 'readonly', st => st.getAll());
}
async function save(store, obj) {
  const now = Date.now();
  obj.updated = now;
  if (!obj.created) obj.created = now;
  await run(store, 'readwrite', st => st.put(obj));
  const i = data[store].findIndex(x => x.id === obj.id);
  if (i >= 0) data[store][i] = obj; else data[store].push(obj);
  return obj;
}
async function remove(store, id) {
  await run(store, 'readwrite', st => st.delete(id));
  data[store] = data[store].filter(x => x.id !== id);
}
const newId = () => crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);

// ====================== Hilfen ======================
const app = document.getElementById('app');

// Kleines Werkzeug zum Bauen von Elementen. Texte werden immer als Text gesetzt, nie als HTML.
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

// Symbole (fest im Code, keine Nutzerdaten)
const ICONS = {
  back: '<path d="M15 18l-6-6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  more: '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  chev: '<path d="M9 18l6-6-6-6"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  phone: '<path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1.9.4 1.8.7 2.7a2 2 0 01-.5 2.1L8 9.8a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.7.7a2 2 0 011.7 2z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  note: '<path d="M4 4h16v16H4z"/><path d="M8 9h8M8 13h8M8 17h5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  book: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5M8 7h7M8 11h7"/>',
  box: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8M12 13v8"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  site: '<path d="M3 21h18M5 21V10l7-5 7 5v11"/><path d="M9 21v-6h6v6"/>',
  save: '<path d="M5 12l5 5 9-10"/>',
  euro: '<path d="M17 6.5A7 7 0 007 12a7 7 0 0010 5.5"/><path d="M4 10h9M4 14h9"/>',
  refresh: '<path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 4v7h-7"/>',
};
function icon(name) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', 'i');
  s.innerHTML = ICONS[name];
  return s;
}
function helmet() {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 64 64');
  s.setAttribute('class', 'big-icon');
  s.innerHTML = '<path d="M12 40a20 20 0 0140 0z" fill="#f2b01e"/><rect x="6" y="40" width="52" height="7" rx="3.5" fill="#f2b01e"/><rect x="29" y="18" width="6" height="22" rx="2" fill="#d99a12"/>';
  return s;
}

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { t.hidden = true; }, 2200);
}
const pad = n => String(n).padStart(2, '0');
function todayISO() { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function fmtDate(iso, long) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('de-DE', long
    ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
    : { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
}
function monthLabel(iso) {
  const [y, m] = iso.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
}
const toMin = t => { if (!t) return null; const [a, b] = t.split(':').map(Number); return a * 60 + b; };
function workMinutes(e) {
  const s = toMin(e.start), en = toMin(e.end);
  if (s == null || en == null) return null;
  return en - s - (e.pause ? Number(e.pauseMin) || 0 : 0);
}
function fmtHours(min) {
  if (min == null) return '–';
  const hh = Math.floor(min / 60), mm = min % 60;
  return hh + ':' + pad(mm) + ' Std.';
}
const decHours = min => (min / 60).toLocaleString('de-DE', { maximumFractionDigits: 2 });
function addressLine(s) {
  const city = [s.zip, s.city].filter(Boolean).join(' ');
  return [s.street, city].filter(Boolean).join(', ');
}
const fmtMoney = n => (Math.round(n * 100) / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
const parseNum = v => { const n = parseFloat(String(v || '').replace(/\./g, '').replace(',', '.')); return isFinite(n) ? n : null; };
// Stundensatz eines Eintrags: der beim Speichern gültige, sonst der aktuelle der Baustelle
function entryRate(e) { if (e.rate != null) return e.rate; const s = byId('sites', e.siteId); return s && s.rate != null ? s.rate : null; }
function entryCost(e) { const r = entryRate(e), m = workMinutes(e); return r != null && m ? m / 60 * r : 0; }
function siteMoney(siteId) {
  const times = forSite('times', siteId);
  const mins = times.reduce((sum, e) => sum + (workMinutes(e) || 0), 0);
  const earned = times.reduce((sum, e) => sum + entryCost(e), 0);
  const paid = forSite('payments', siteId).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const noRate = times.some(e => entryRate(e) == null);
  return { mins, earned, paid, open: Math.round((earned - paid) * 100) / 100, noRate };
}
const byId = (store, id) => data[store].find(x => x.id === id);
const forSite = (store, siteId) => data[store].filter(x => x.siteId === siteId);

// ====================== Navigation ======================
// Adressen in der App (#/...). So funktioniert auch die Zurück-Taste von Android.
function go(path, replace) {
  if (replace) { history.replaceState(null, '', '#' + path); render(); }
  else location.hash = path;
}
const back = () => history.back();
window.addEventListener('hashchange', render);

function topbar(title, opts = {}) {
  return h('header', { class: 'topbar' + (opts.big ? ' big' : '') },
    opts.back ? h('button', { class: 'icon-btn', 'aria-label': 'Zurück', onclick: back }, icon('back')) : null,
    h('h1', {}, title),
    opts.right || null);
}

function render() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  window.scrollTo(0, 0);
  app.textContent = '';
  const [a, b, c, d] = parts;
  if (!a) return viewList();
  if (a === 'new') return viewSiteForm(null);
  if (a === 'site' && byId('sites', b)) {
    if (c === 'edit') return viewSiteForm(b);
    if (c === 'time' && d) return viewTimeForm(b, d === 'new' ? null : d);
    if (c === 'report' && d) return viewReportForm(b, d === 'new' ? null : d);
    if (c === 'pay' && d) return viewPayForm(b, d === 'new' ? null : d);
    if (c === 'material' && d) return viewMaterialForm(b, d === 'new' ? null : d);
    return viewSite(b, c);
  }
  go('', true);
}

// ====================== Liste der Baustellen ======================
// Bauarten mit Symbolbild (Strichzeichnungen, fest im Code)
const KINDS = [
  ['haus', 'Einfamilien­haus', '<path d="M8 30L24 16l16 14"/><path d="M12 27v14h24V27"/><path d="M21 41v-8h6v8"/><path d="M31 19v-4h4v8"/>'],
  ['mfh', 'Mehrfamilien­haus', '<path d="M12 41V10h24v31"/><path d="M8 41h32"/><path d="M17 15h4M27 15h4M17 22h4M27 22h4M17 29h4M27 29h4"/><path d="M21 41v-6h6v6"/>'],
  ['garage', 'Garage / Carport', '<path d="M8 22l16-9 16 9"/><path d="M11 20v21M37 20v21"/><path d="M15 41V27h18v14"/><path d="M15 32h18M15 37h18"/>'],
  ['halle', 'Halle / Gewerbe', '<path d="M7 41V22l9-6v6l9-6v6l9-6v25"/><path d="M34 41V12h5v29"/><path d="M5 41h36"/><path d="M14 33h4M22 33h4"/>'],
  ['umbau', 'Umbau / Sanierung', '<path d="M27 13a7 7 0 009 9l-14 14a3.5 3.5 0 01-5-5z"/><path d="M27 13l3 3 3-3-3-3"/><path d="M10 12l8 8"/><path d="M8 14l4-4"/>'],
  ['dach', 'Dach', '<path d="M5 30L24 13l19 17"/><path d="M10 26l14-12.5L38 26"/><path d="M12 32v8h24v-8"/><path d="M31 17v-5h4v9"/>'],
  ['aussen', 'Außenanlage', '<path d="M24 41V27"/><path d="M24 29c-7 0-11-5-11-10a11 11 0 0122 0c0 5-4 10-11 10z"/><path d="M8 41h32"/>'],
  ['sonst', 'Sonstiges', '<path d="M12 31a12 12 0 0124 0"/><path d="M8 31h32v4H8z"/><path d="M24 19v-4"/>'],
];
function kindIcon(kind) {
  const k = KINDS.find(x => x[0] === kind) || KINDS[0];
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 48 48');
  s.setAttribute('class', 'kind');
  s.innerHTML = k[2];
  return s;
}

// ====================== Startseite: Kacheln ======================
let searchText = '';
function viewList() {
  const grid = h('div', { class: 'tiles' });
  const empty = h('div', { class: 'empty' });
  const fill = () => {
    grid.textContent = '';
    const q = searchText.trim().toLowerCase();
    const items = data.sites
      .filter(s => !q || [s.name, s.street, s.zip, s.city, s.contact, s.phone, s.notes].some(v => (v || '').toLowerCase().includes(q)))
      .sort((x, y) => x.name.localeCompare(y.name, 'de'));
    for (const s of items) {
      grid.append(h('button', { class: 'tile', onclick: () => go('site/' + s.id) },
        h('span', { class: 'circle' }, kindIcon(s.kind)),
        h('span', { class: 'tname' }, s.name),
        s.city ? h('span', { class: 'tsub' }, s.city) : null));
    }
    empty.textContent = '';
    empty.hidden = items.length > 0;
    if (!data.sites.length) empty.append(helmet(), 'Noch keine Baustellen.', h('br'), 'Tippe unten auf „Neue Baustelle“.');
    else empty.append('Nichts gefunden.');
  };
  const search = h('input', { type: 'search', placeholder: 'Baustelle suchen', value: searchText, oninput: e => { searchText = e.target.value; fill(); } });
  app.append(
    topbar('Baustellen', { big: true, right: h('div', { class: 'top-actions' },
      h('button', { class: 'icon-btn', 'aria-label': 'App aktualisieren', onclick: updateApp }, icon('refresh')),
      h('button', { class: 'icon-btn', 'aria-label': 'Menü', onclick: openMenu }, icon('more'))) }),
    h('main', {},
      data.sites.length > 6 ? h('div', { class: 'search' }, icon('search'), search) : null,
      grid, empty),
    h('button', { class: 'fab', onclick: () => go('new') }, icon('plus'), 'Neue Baustelle'));
  fill();
}

// ====================== Eine Baustelle: Infokasten + Funktionen ======================
const FUNCS = [
  ['zeiten', 'Arbeitszeit', 'clock'],
  ['kosten', 'Kosten', 'euro'],
  ['material', 'Materialliste', 'box'],
];
function viewSite(id, sub) {
  const s = byId('sites', id);
  if (sub === 'berichte') sub = 'zeiten';
  const f = FUNCS.find(x => x[0] === sub);
  const main = h('main');
  if (!f) {
    app.append(topbar(s.name, { back: true, right: h('button', { class: 'text-btn', onclick: () => go('site/' + id + '/edit') }, 'Bearbeiten') }), main);
    return siteHome(s, main);
  }
  app.append(h('header', { class: 'topbar' },
    h('button', { class: 'icon-btn', 'aria-label': 'Zurück', onclick: back }, icon('back')),
    h('div', { class: 'ttl' }, h('h1', {}, f[1]), h('div', { class: 'tsite' }, s.name))), main);
  ({ zeiten: tabTimes, kosten: tabCosts, material: tabMaterial })[sub](s, main);
}

function siteHome(s, main) {
  const rows = [];
  const addr = addressLine(s);
  if (addr) rows.push(h('div', { class: 'item' }, h('span', { class: 'ico' }, icon('pin')),
    h('div', { class: 'txt' }, h('div', { class: 'lbl' }, 'Adresse'), h('div', { class: 'val' }, addr)),
    h('a', { class: 'pill', href: 'geo:0,0?q=' + encodeURIComponent(addr), target: '_blank', rel: 'noopener noreferrer' }, 'Karte')));
  if (s.contact) rows.push(h('div', { class: 'item' }, h('span', { class: 'ico' }, icon('user')),
    h('div', { class: 'txt' }, h('div', { class: 'lbl' }, 'Ansprechpartner'), h('div', { class: 'val' }, s.contact))));
  if (s.phone) rows.push(h('div', { class: 'item' }, h('span', { class: 'ico' }, icon('phone')),
    h('div', { class: 'txt' }, h('div', { class: 'lbl' }, 'Telefon'), h('div', { class: 'val' }, s.phone)),
    h('a', { class: 'pill', href: 'tel:' + s.phone.replace(/[^\d+]/g, '') }, icon('phone'), 'Anrufen')));
  if (s.notes) rows.push(h('div', { class: 'item' }, h('span', { class: 'ico' }, icon('note')),
    h('div', { class: 'txt' }, h('div', { class: 'lbl' }, 'Notizen'), h('div', { class: 'val' }, s.notes))));

  const mins = forSite('times', s.id).reduce((sum, e) => sum + (workMinutes(e) || 0), 0);
  const openMat = forSite('materials', s.id).filter(m => !m.done).length;
  const money = siteMoney(s.id);
  const subText = { zeiten: (mins ? fmtHours(mins) : '0:00 Std.') + ' gesamt', kosten: s.rate != null ? fmtMoney(money.open) + ' offen' : 'Stundensatz fehlt', material: openMat + ' offen' };

  main.append(
    h('div', { class: 'site-head' }, h('span', { class: 'circle' }, kindIcon(s.kind)),
      h('div', {}, h('div', { class: 'kname' }, (KINDS.find(k => k[0] === s.kind) || KINDS[0])[1]))),
    rows.length ? h('div', { class: 'box' }, rows)
      : h('div', { class: 'box' }, h('div', { class: 'item tap', onclick: () => go('site/' + s.id + '/edit') },
          h('span', { class: 'ico' }, icon('edit')), h('div', { class: 'txt' }, 'Adresse und Telefon eintragen'))),
    h('div', { class: 'stats mt' },
      h('div', { class: 'stat' }, h('div', { class: 'n' }, fmtHours(mins).replace(' Std.', '')), h('div', { class: 'l' }, 'Stunden gesamt')),
      h('div', { class: 'stat' }, h('div', { class: 'n' }, fmtMoney(money.open)), h('div', { class: 'l' }, 'Noch offen'))),
    h('div', { class: 'section-title' }, 'Funktionen'),
    h('div', { class: 'funcs' }, FUNCS.map(([key, label, ic]) =>
      h('button', { class: 'func', onclick: () => go('site/' + s.id + '/' + key) },
        h('span', { class: 'fico' }, icon(ic)), h('span', { class: 'flbl' }, label), h('span', { class: 'fsub' }, subText[key])))),
    h('button', { class: 'btn danger mt', onclick: async () => {
      if (!confirm('Baustelle „' + s.name + '“ mit allen Arbeitszeiten, Zahlungen und Materialien wirklich löschen?')) return;
      for (const st of ['times', 'reports', 'materials', 'payments']) for (const x of forSite(st, s.id)) await remove(st, x.id);
      await remove('sites', s.id);
      toast('Baustelle gelöscht');
      go('', true);
    } }, icon('trash'), 'Baustelle löschen'));
}

function groupByMonth(entries, extra) {
  const out = [];
  let cur = null;
  for (const e of entries) {
    const m = e.date.slice(0, 7);
    if (m !== cur) {
      cur = m;
      const inMonth = entries.filter(x => x.date.startsWith(m));
      out.push(h('div', { class: 'month' }, h('span', {}, monthLabel(e.date)), extra ? h('span', {}, extra(inMonth)) : null));
      out.push(h('div', { class: 'box' }));
    }
    out[out.length - 1].append(e._el);
  }
  return out;
}

// Verlauf: Arbeitstage, Zahlungen und alte Tagesberichte, neueste zuerst
function timeline(siteId) {
  const items = [
    ...forSite('times', siteId).map(e => ({ type: 'time', date: e.date, key: '1' + (e.start || ''), e })),
    ...forSite('payments', siteId).map(e => ({ type: 'pay', date: e.date, key: '2' + e.created, e })),
    ...forSite('reports', siteId).map(e => ({ type: 'report', date: e.date, key: '0' + e.created, e })),
  ];
  return items.sort((x, y) => y.date.localeCompare(x.date) || y.key.localeCompare(x.key));
}
function timeItem(s, it) {
  const e = it.e;
  if (it.type === 'pay') return h('div', { class: 'entry pay', onclick: () => go('site/' + s.id + '/pay/' + e.id) },
    h('span', { class: 'pay-ico' }, icon('euro')),
    h('div', { class: 'txt' }, h('div', { class: 'date' }, 'Zahlung erhalten'),
      h('div', { class: 'det' }, fmtDate(e.date) + (e.note ? ' · ' + e.note : ''))),
    h('div', { class: 'hrs' }, '+ ' + fmtMoney(e.amount)));
  if (it.type === 'report') return h('div', { class: 'entry', onclick: () => go('site/' + s.id + '/report/' + e.id) },
    h('div', { class: 'txt' }, h('div', { class: 'date' }, fmtDate(e.date)), h('div', { class: 'det' }, 'Tagesbericht ohne Arbeitszeit'),
      h('div', { class: 'note' }, e.text)));
  const min = workMinutes(e);
  const cost = entryCost(e);
  return h('div', { class: 'entry', onclick: () => go('site/' + s.id + '/time/' + e.id) },
    h('div', { class: 'txt' },
      h('div', { class: 'date-row' }, h('span', { class: 'date' }, fmtDate(e.date)), h('span', { class: 'hrs' }, fmtHours(min))),
      h('div', { class: 'det' }, e.start + ' – ' + e.end + ' Uhr' + (e.pause && e.pauseMin ? ' · Pause ' + e.pauseMin + ' Min.' : ' · ohne Pause') +
        (cost ? ' · ' + fmtMoney(cost) : '')),
      e.work ? h('div', { class: 'note' }, e.work) : h('div', { class: 'note missing' }, 'Noch nicht eingetragen, was gemacht wurde'),
      e.note ? h('div', { class: 'det' }, e.note) : null));
}

function tabTimes(s, main) {
  const items = timeline(s.id);
  const money = siteMoney(s.id);
  const thisMonth = todayISO().slice(0, 7);
  const monthMin = forSite('times', s.id).filter(e => e.date.startsWith(thisMonth)).reduce((sum, e) => sum + (workMinutes(e) || 0), 0);
  main.append(h('div', { class: 'stats' },
    h('div', { class: 'stat' }, h('div', { class: 'n' }, fmtHours(monthMin).replace(' Std.', '')), h('div', { class: 'l' }, 'Stunden diesen Monat')),
    h('div', { class: 'stat' }, h('div', { class: 'n' }, fmtHours(money.mins).replace(' Std.', '')), h('div', { class: 'l' }, 'Stunden gesamt'))));
  if (!items.length) main.append(h('div', { class: 'empty' }, 'Noch keine Arbeitszeiten.', h('br'), 'Tippe unten auf „Arbeitszeit“.'));
  let cur = null, box = null;
  for (const it of items) {
    const m = it.date.slice(0, 7);
    if (m !== cur) {
      cur = m;
      const mm = forSite('times', s.id).filter(e => e.date.startsWith(m)).reduce((sum, e) => sum + (workMinutes(e) || 0), 0);
      main.append(h('div', { class: 'month' }, h('span', {}, monthLabel(it.date)), h('span', {}, mm ? fmtHours(mm) : '')));
      box = h('div', { class: 'box' });
      main.append(box);
    }
    box.append(timeItem(s, it));
  }
  app.append(h('button', { class: 'fab', onclick: () => go('site/' + s.id + '/time/new') }, icon('plus'), 'Arbeitszeit'));
}

function tabCosts(s, main) {
  const money = siteMoney(s.id);
  const rateRow = h('div', { class: 'box' }, h('div', { class: 'item tap', onclick: () => go('site/' + s.id + '/edit') },
    h('span', { class: 'ico' }, icon('euro')),
    h('div', { class: 'txt' }, h('div', { class: 'lbl' }, 'Stundensatz'), h('div', { class: 'val' }, s.rate != null ? fmtMoney(s.rate) + ' pro Stunde' : 'Noch nicht eingetragen')),
    h('span', { class: 'pill' }, 'Ändern')));
  main.append(
    h('div', { class: 'big-open' + (money.open <= 0 ? ' zero' : '') },
      h('div', { class: 'l' }, money.open < 0 ? 'Zu viel bezahlt' : 'Noch offen'),
      h('div', { class: 'n' }, fmtMoney(Math.abs(money.open)))),
    h('div', { class: 'calc box' },
      h('div', { class: 'crow' }, h('span', {}, 'Gearbeitet'), h('span', {}, fmtHours(money.mins) + ' (' + decHours(money.mins) + ' Std.)')),
      h('div', { class: 'crow' }, h('span', {}, 'Verdient'), h('span', {}, fmtMoney(money.earned))),
      h('div', { class: 'crow' }, h('span', {}, 'Schon bezahlt'), h('span', {}, '− ' + fmtMoney(money.paid))),
      h('div', { class: 'crow total' }, h('span', {}, 'Offen'), h('span', {}, fmtMoney(money.open)))),
    money.noRate ? h('p', { class: 'small warn' }, 'Es fehlt ein Stundensatz. Stunden ohne Stundensatz werden mit 0 € gerechnet.') : '',
    h('button', { class: 'btn mt', onclick: () => go('site/' + s.id + '/pay/new') }, icon('check'), 'Bezahlt'),
    h('div', { class: 'section-title' }, 'Abrechnung'),
    rateRow);

  // Abrechnungsverlauf: Zahlungen mit den Stunden davor
  const items = timeline(s.id).filter(it => it.type !== 'report').reverse();
  const periods = [];
  let curP = { mins: 0, cost: 0, from: null, to: null, pay: null };
  for (const it of items) {
    if (it.type === 'time') {
      curP.mins += workMinutes(it.e) || 0; curP.cost += entryCost(it.e);
      curP.from = curP.from || it.date; curP.to = it.date;
    } else { curP.pay = it.e; periods.push(curP); curP = { mins: 0, cost: 0, from: null, to: null, pay: null }; }
  }
  if (curP.mins) periods.push(curP);
  main.append(h('div', { class: 'section-title' }, 'Verlauf'));
  if (!periods.length) main.append(h('p', { class: 'small' }, 'Noch keine Arbeitszeiten oder Zahlungen.'));
  const box = h('div', { class: 'box' });
  for (const p of periods.reverse()) {
    const range = p.from ? (p.from === p.to ? fmtDate(p.from) : fmtDate(p.from) + ' bis ' + fmtDate(p.to)) : 'ohne neue Stunden';
    if (p.pay) box.append(h('div', { class: 'entry pay', onclick: () => go('site/' + s.id + '/pay/' + p.pay.id) },
      h('span', { class: 'pay-ico' }, icon('euro')),
      h('div', { class: 'txt' }, h('div', { class: 'date' }, 'Bezahlt am ' + fmtDate(p.pay.date)),
        h('div', { class: 'det' }, 'Für ' + range + (p.mins ? ' · ' + fmtHours(p.mins) + ' · ' + fmtMoney(p.cost) : '')),
        p.pay.note ? h('div', { class: 'det' }, p.pay.note) : null),
      h('div', { class: 'hrs' }, fmtMoney(p.pay.amount))));
    else box.append(h('div', { class: 'entry' },
      h('div', { class: 'txt' }, h('div', { class: 'date' }, 'Noch nicht bezahlt'),
        h('div', { class: 'det' }, range + ' · ' + fmtHours(p.mins))),
      h('div', { class: 'hrs' }, fmtMoney(p.cost))));
  }
  if (periods.length) main.append(box);
}

function viewPayForm(siteId, id) {
  const p = id ? byId('payments', id) : null;
  if (id && !p) return go('site/' + siteId + '/kosten', true);
  const money = siteMoney(siteId);
  const amount = h('input', { inputmode: 'decimal', required: true, value: p ? String(p.amount).replace('.', ',') : (money.open > 0 ? money.open.toFixed(2).replace('.', ',') : '') });
  const date = h('input', { type: 'date', required: true, value: p ? p.date : todayISO() });
  const note = h('input', { value: p ? p.note : '', placeholder: 'z. B. Überweisung, bar, Rechnung Nr. 12' });
  const form = h('form', { class: 'form' },
    p ? null : h('div', { class: 'result' }, h('div', { class: 'n' }, fmtMoney(money.open)), h('div', { class: 'l' }, 'sind gerade offen')),
    formCard('Zahlung', 'euro',
      field('Betrag in € (bei Teilzahlung ändern)', amount),
      field('Bezahlt am', date),
      field('Bemerkung', note)),
    h('button', { class: 'btn', type: 'submit' }, icon('check'), p ? 'Speichern' : 'Als bezahlt verbuchen'));
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const n = parseNum(amount.value);
    if (n == null || n <= 0 || !date.value) { toast('Bitte Betrag und Datum prüfen'); return; }
    if (!p && !confirm('Wirklich ' + fmtMoney(n) + ' als bezahlt verbuchen (' + fmtDate(date.value) + ')?')) return;
    const obj = p ? { ...p } : { id: newId(), siteId };
    Object.assign(obj, { amount: Math.round(n * 100) / 100, date: date.value, note: note.value.trim() });
    await save('payments', obj);
    toast('Zahlung verbucht');
    back();
  });
  formPage(p ? 'Zahlung ändern' : 'Bezahlt', form, p ? async () => {
    if (!confirm('Diese Zahlung löschen? Der Betrag gilt dann wieder als offen.')) return;
    await remove('payments', p.id); toast('Gelöscht'); back();
  } : null);
}

function tabMaterial(s, main) {
  const items = forSite('materials', s.id);
  const open = items.filter(m => !m.done).sort((a, b) => a.created - b.created);
  const done = items.filter(m => m.done).sort((a, b) => b.updated - a.updated);

  const input = h('input', { placeholder: 'Schnell hinzufügen, z. B. Zement', enterkeyhint: 'done' });
  const add = async () => {
    const name = input.value.trim();
    if (!name) return go('site/' + s.id + '/material/new');
    await save('materials', { id: newId(), siteId: s.id, name, qty: '', unit: '', note: '', done: false });
    render();
    const again = app.querySelector('.quick-add input');
    if (again) again.focus();
  };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
  main.append(h('div', { class: 'quick-add' }, input, h('button', { class: 'icon-btn', 'aria-label': 'Hinzufügen', onclick: add }, icon('plus'))));

  const row = m => h('div', { class: 'mat' + (m.done ? ' done' : '') },
    h('button', { class: 'check' + (m.done ? ' on' : ''), 'aria-label': m.done ? 'Wieder offen' : 'Erledigt', onclick: async () => {
      m.done = !m.done; await save('materials', m); render();
    } }, m.done ? icon('check') : null),
    h('div', { class: 'txt', onclick: () => go('site/' + s.id + '/material/' + m.id) },
      h('div', { class: 'name' }, m.name),
      (m.qty || m.unit || m.note) ? h('div', { class: 'qty' }, [[m.qty, m.unit].filter(Boolean).join(' '), m.note].filter(Boolean).join(' · ')) : null),
    h('span', { class: 'chev', onclick: () => go('site/' + s.id + '/material/' + m.id) }, icon('chev')));

  main.append(h('div', { class: 'section-title' }, 'Noch besorgen (' + open.length + ')'));
  main.append(open.length ? h('div', { class: 'box' }, open.map(row)) : h('p', { class: 'small' }, 'Alles da.'));
  if (done.length) {
    main.append(h('div', { class: 'section-title' }, 'Erledigt (' + done.length + ')'), h('div', { class: 'box' }, done.map(row)));
    main.append(h('button', { class: 'btn ghost mt', onclick: async () => {
      if (!confirm(done.length + ' erledigte Einträge aus der Liste entfernen?')) return;
      for (const m of done) await remove('materials', m.id);
      render();
    } }, 'Erledigte entfernen'));
  }
  app.append(h('button', { class: 'fab', onclick: () => go('site/' + s.id + '/material/new') }, icon('plus'), 'Material'));
}

// ====================== Formulare ======================
function field(label, input) { return h('label', { class: 'field' }, h('span', {}, label), input); }
function formCard(title, ic, ...kids) { return h('div', { class: 'form-card' }, h('h3', {}, icon(ic), title), kids); }
function formPage(title, form, onDelete) {
  app.append(topbar(title, { back: true, right: h('button', { class: 'text-btn', onclick: () => form.requestSubmit() }, 'Speichern') }),
    h('main', {}, form, onDelete ? h('button', { class: 'btn danger mt', type: 'button', onclick: onDelete }, icon('trash'), 'Löschen') : null));
}

function viewSiteForm(id) {
  const s = id ? byId('sites', id) : {};
  const inp = (name, attrs = {}) => h('input', { name, value: s[name] || '', ...attrs });
  let kind = s.kind || 'haus';
  const kinds = h('div', { class: 'kinds' });
  const drawKinds = () => {
    kinds.textContent = '';
    for (const [key, label] of KINDS) kinds.append(h('button', { type: 'button', class: 'kopt' + (key === kind ? ' on' : ''),
      onclick: () => { kind = key; drawKinds(); } }, h('span', { class: 'circle' }, kindIcon(key)), h('span', {}, label)));
  };
  drawKinds();
  const form = h('form', { class: 'form', autocomplete: 'off' },
    formCard('Baustelle', 'site',
      field('Name der Baustelle *', inp('name', { required: true, placeholder: 'z. B. Obernbreit, Neubau Müller' })),
      h('div', { class: 'field' }, h('span', {}, 'Was wird gebaut? (Symbolbild)'), kinds)),
    formCard('Adresse', 'pin',
      field('Straße und Hausnummer', inp('street', { placeholder: 'Hauptstraße 12' })),
      h('div', { class: 'row-zip' },
        field('PLZ', inp('zip', { inputmode: 'numeric', placeholder: '97342', maxlength: 5 })),
        field('Ort', inp('city', { placeholder: 'Obernbreit' })))),
    formCard('Kontakt', 'user',
      field('Ansprechpartner', inp('contact', { placeholder: 'z. B. Herr Müller (Bauherr)' })),
      field('Telefonnummer', inp('phone', { type: 'tel', inputmode: 'tel', placeholder: '0171 1234567' }))),
    formCard('Abrechnung', 'euro',
      field('Stundensatz in € pro Stunde', h('input', { name: 'rate', inputmode: 'decimal', placeholder: 'z. B. 45', value: s.rate != null ? String(s.rate).replace('.', ',') : '' }))),
    formCard('Notizen', 'note',
      field('Zufahrt, Schlüssel, Besonderheiten …', h('textarea', { name: 'notes', rows: 4, value: s.notes || '' }))),
    h('button', { class: 'btn', type: 'submit' }, icon('save'), 'Speichern'));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const obj = id ? { ...s } : { id: newId() };
    for (const k of ['name', 'street', 'zip', 'city', 'contact', 'phone', 'notes']) obj[k] = form.elements[k].value.trim();
    obj.kind = kind;
    obj.rate = parseNum(form.elements.rate.value);
    if (!obj.name) return form.elements.name.focus();
    // Stundensatz geändert: fragen, ob er auch für bisherige Stunden gelten soll
    if (id && obj.rate !== (s.rate ?? null) && forSite('times', id).some(t => t.rate != null && t.rate !== obj.rate)) {
      if (confirm('Soll der neue Stundensatz auch für alle bisherigen Stunden gelten?\n\nOK = ja, alle Stunden neu berechnen\nAbbrechen = nein, nur für neue Stunden')) {
        for (const t of forSite('times', id)) { const c = { ...t, rate: obj.rate }; await save('times', c); }
      }
    }
    // Stunden ohne festen Satz bekommen den Satz, mit dem sie bisher gerechnet wurden
    for (const t of forSite('times', obj.id)) if (t.rate == null) { const c = { ...t, rate: s.rate ?? obj.rate }; await save('times', c); }
    await save('sites', obj);
    toast('Gespeichert');
    if (id) back(); else go('site/' + obj.id, true);
  });
  formPage(id ? 'Baustelle bearbeiten' : 'Neue Baustelle', form);
  if (!id) form.elements.name.focus();
}

function viewTimeForm(siteId, id) {
  const e = id ? byId('times', id) : null;
  if (id && !e) return go('site/' + siteId + '/zeiten', true);
  // Vorschlag: Zeiten vom letzten Eintrag dieser Baustelle übernehmen
  const last = forSite('times', siteId).sort((a, b) => b.created - a.created)[0];
  const v = e || { date: todayISO(), start: last ? last.start : '07:00', end: last ? last.end : '16:00',
    pause: last ? last.pause : true, pauseMin: last ? last.pauseMin : 30, note: '', work: '' };
  let pause = !!v.pause;
  let pauseMin = Number(v.pauseMin) || 30;

  const date = h('input', { type: 'date', name: 'date', value: v.date, required: true });
  const start = h('input', { type: 'time', name: 'start', value: v.start, required: true });
  const end = h('input', { type: 'time', name: 'end', value: v.end, required: true });
  const sw = h('button', { type: 'button', class: 'switch', 'aria-label': 'Pause gemacht' });
  const pauseInput = h('input', { type: 'number', inputmode: 'numeric', min: 0, max: 600, step: 5, value: pauseMin });
  const chips = h('div', { class: 'chips' });
  const pauseBox = h('div', {}, chips, field('Pause in Minuten', pauseInput));
  const result = h('div', { class: 'result' });
  const work = h('textarea', { name: 'work', rows: 5, required: true, value: v.work || '', placeholder: 'z. B. Schalung gestellt, Bodenplatte betoniert, Lieferung Ziegel angenommen …' });

  const update = () => {
    sw.classList.toggle('on', pause);
    pauseBox.hidden = !pause;
    chips.textContent = '';
    for (const m of [15, 30, 45, 60]) chips.append(h('button', { type: 'button', class: 'chip' + (pauseMin === m ? ' on' : ''),
      onclick: () => { pauseMin = m; pauseInput.value = m; update(); } }, m + ' Min.'));
    const min = workMinutes({ start: start.value, end: end.value, pause, pauseMin });
    result.textContent = '';
    result.classList.toggle('err', min != null && min <= 0);
    if (min == null) result.append(h('div', { class: 'l' }, 'Beginn und Ende eintragen'));
    else if (min <= 0) result.append(h('div', { class: 'l' }, 'Das Ende muss nach dem Beginn liegen.'));
    else result.append(h('div', { class: 'n' }, fmtHours(min)), h('div', { class: 'l' }, 'Arbeitszeit (' + decHours(min) + ' Stunden)'));
  };
  sw.addEventListener('click', () => { pause = !pause; update(); });
  pauseInput.addEventListener('input', () => { pauseMin = Math.max(0, Number(pauseInput.value) || 0); update(); });
  start.addEventListener('input', update);
  end.addEventListener('input', update);

  const form = h('form', { class: 'form' },
    formCard('Tag', 'clock', field('Datum', date)),
    formCard('Arbeitszeit', 'clock',
      h('div', { class: 'row2' }, field('Beginn', start), field('Ende', end)),
      h('div', { class: 'toggle' }, h('span', {}, 'Pause gemacht?'), sw),
      pauseBox),
    result,
    formCard('Was wurde gemacht? *', 'book', field('Tagesbericht (Pflichtfeld)', work)),
    h('button', { class: 'btn', type: 'submit' }, icon('save'), 'Speichern'));
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const min = workMinutes({ start: start.value, end: end.value, pause, pauseMin });
    if (!date.value || min == null || min <= 0) { toast('Bitte Datum, Beginn und Ende prüfen'); return; }
    if (!work.value.trim()) { toast('Bitte eintragen, was gemacht wurde'); work.focus(); return; }
    const site = byId('sites', siteId);
    const obj = e ? { ...e } : { id: newId(), siteId, rate: site.rate ?? null };
    if (obj.rate == null) obj.rate = site.rate ?? null;
    Object.assign(obj, { date: date.value, start: start.value, end: end.value, pause, pauseMin: pause ? pauseMin : 0, work: work.value.trim() });
    delete obj._el;
    await save('times', obj);
    toast('Arbeitszeit gespeichert');
    back();
  });
  formPage(e ? 'Arbeitszeit ändern' : 'Arbeitszeit eintragen', form, e ? async () => {
    if (!confirm('Diesen Eintrag löschen?')) return;
    await remove('times', e.id); toast('Gelöscht'); back();
  } : null);
  update();
}

function viewReportForm(siteId, id) {
  const e = id ? byId('reports', id) : null;
  if (id && !e) return go('site/' + siteId + '/berichte', true);
  const date = h('input', { type: 'date', value: e ? e.date : todayISO(), required: true });
  const text = h('textarea', { rows: 8, value: e ? e.text : '', placeholder: 'z. B. Schalung gestellt, Bodenplatte betoniert, Lieferung Ziegel angenommen …' });
  const form = h('form', { class: 'form' },
    formCard('Tag', 'clock', field('Datum', date)),
    formCard('Was wurde gemacht?', 'book', field('Tätigkeiten', text)),
    h('button', { class: 'btn', type: 'submit' }, icon('save'), 'Speichern'));
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    if (!date.value || !text.value.trim()) { toast('Bitte Datum und Text eintragen'); return; }
    const obj = e ? { ...e } : { id: newId(), siteId };
    Object.assign(obj, { date: date.value, text: text.value.trim() });
    delete obj._el;
    await save('reports', obj);
    toast('Tagesbericht gespeichert');
    back();
  });
  formPage(e ? 'Tagesbericht ändern' : 'Tagesbericht', form, e ? async () => {
    if (!confirm('Diesen Tagesbericht löschen?')) return;
    await remove('reports', e.id); toast('Gelöscht'); back();
  } : null);
  if (!e) text.focus();
}

const UNITS = ['', 'Stück', 'm', 'm²', 'm³', 'kg', 't', 'l', 'Sack', 'Palette', 'Rolle', 'Paket', 'Eimer'];
function viewMaterialForm(siteId, id) {
  const m = id ? byId('materials', id) : null;
  if (id && !m) return go('site/' + siteId + '/material', true);
  const name = h('input', { value: m ? m.name : '', required: true, placeholder: 'z. B. Zement, Schrauben 5x60' });
  const qty = h('input', { inputmode: 'decimal', value: m ? m.qty : '', placeholder: 'z. B. 10' });
  const unit = h('select', {}, UNITS.map(u => h('option', { value: u }, u || '–')));
  unit.value = m ? m.unit : '';
  const note = h('input', { value: m ? m.note : '', placeholder: 'z. B. bei Baustoffhandel bestellen' });
  const form = h('form', { class: 'form' },
    formCard('Material', 'box',
      field('Was? *', name),
      h('div', { class: 'row-qty' }, field('Menge', qty), field('Einheit', unit)),
      field('Bemerkung', note)),
    h('button', { class: 'btn', type: 'submit' }, icon('save'), 'Speichern'));
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    if (!name.value.trim()) return name.focus();
    const obj = m ? { ...m } : { id: newId(), siteId, done: false };
    Object.assign(obj, { name: name.value.trim(), qty: qty.value.trim(), unit: unit.value, note: note.value.trim() });
    await save('materials', obj);
    toast('Gespeichert');
    back();
  });
  formPage(m ? 'Material ändern' : 'Material hinzufügen', form, m ? async () => {
    await remove('materials', m.id); toast('Gelöscht'); back();
  } : null);
  if (!m) name.focus();
}

// ====================== Menü: Datensicherung ======================
async function openMenu() {
  const fileInput = h('input', { type: 'file', accept: 'application/json,.json', hidden: true });
  let info = data.sites.length + ' Baustelle(n), ' + data.times.length + ' Arbeitszeit(en), ' + data.payments.length + ' Zahlung(en) auf diesem Handy.';
  const sheet = h('div', { class: 'sheet', onclick: e => { if (e.target === sheet) sheet.remove(); } },
    h('div', { class: 'sheet-inner' },
      h('h3', {}, 'Datensicherung'),
      h('p', { class: 'small' }, 'App-Version ' + APP_VERSION),
      h('p', { class: 'small' }, 'Alle Daten liegen nur auf diesem Handy. Mach ab und zu eine Sicherung, damit nichts verloren geht, wenn das Handy kaputt geht. ' + info),
      h('button', { class: 'btn', onclick: exportData }, 'Sicherung speichern'),
      h('button', { class: 'btn ghost', onclick: () => fileInput.click() }, 'Sicherung einlesen'),
      h('button', { class: 'btn ghost', onclick: () => sheet.remove() }, 'Schließen'),
      fileInput));
  fileInput.addEventListener('change', async () => {
    const f = fileInput.files[0];
    if (f) { await importData(f); sheet.remove(); render(); }
  });
  document.body.append(sheet);
}
function exportData() {
  const clean = {};
  for (const s of STORES) clean[s] = data[s].map(({ _el, ...rest }) => rest);
  const blob = new Blob([JSON.stringify({ app: 'baustellen', version: 2, exported: new Date().toISOString(), ...clean }, null, 2)], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: 'baustellen-sicherung-' + todayISO() + '.json' });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Sicherung gespeichert (Downloads)');
}
const FIELDS = {
  sites: { kind: 's', rate: 'nn', name: 's', street: 's', zip: 's', city: 's', contact: 's', phone: 's', notes: 's' },
  times: { siteId: 's', date: 's', start: 's', end: 's', pause: 'b', pauseMin: 'n', note: 's', work: 's', rate: 'nn' },
  payments: { siteId: 's', date: 's', amount: 'n', note: 's' },
  reports: { siteId: 's', date: 's', text: 's' },
  materials: { siteId: 's', name: 's', qty: 's', unit: 's', note: 's', done: 'b' },
};
async function importData(file) {
  try {
    const json = JSON.parse(await file.text());
    if (json.app !== 'baustellen' || !Array.isArray(json.sites)) throw new Error('falsches Format');
    const count = json.sites.length;
    if (!confirm('Sicherung mit ' + count + ' Baustelle(n) einlesen? Gleiche Einträge werden überschrieben, andere bleiben erhalten.')) return;
    for (const st of STORES) {
      for (const x of (Array.isArray(json[st]) ? json[st] : [])) {
        if (!x || typeof x.id !== 'string') continue;
        const o = { id: x.id, created: Number(x.created) || Date.now() };
        for (const [k, t] of Object.entries(FIELDS[st])) o[k] = t === 'b' ? !!x[k] : t === 'n' ? Number(x[k]) || 0 : t === 'nn' ? (x[k] == null || x[k] === '' ? null : Number(x[k])) : String(x[k] ?? '');
        await run(st, 'readwrite', s => s.put({ ...o, updated: Number(x.updated) || Date.now() }));
      }
    }
    await loadAll();
    toast('Sicherung eingelesen');
  } catch (err) {
    alert('Die Datei konnte nicht gelesen werden: ' + err.message);
  }
}

// ====================== App aktualisieren (Entwicklungsphase) ======================
// Lädt nur die Programmdateien neu. Deine Baustellen-Daten bleiben unberührt.
const APP_VERSION = '6';
const APP_FILES = ['./', 'index.html', 'style.css', 'app.js', 'sw.js', 'manifest.webmanifest',
  'icons/icon-192-v3.png', 'icons/icon-512-v3.png', 'icons/icon-maskable-512-v3.png'];
async function updateApp() {
  toast('Wird aktualisiert …');
  try {
    const fresh = await Promise.all(APP_FILES.map(async f => {
      const r = await fetch(f, { cache: 'reload' });
      if (!r.ok) throw new Error(f);
      return [f, r];
    }));
    if ('caches' in window) {
      for (const name of await caches.keys()) {
        const c = await caches.open(name);
        for (const [f, r] of fresh) await c.put(f, r.clone());
      }
    }
    const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
    if (reg) await reg.update().catch(() => {});
    sessionStorage.setItem('updated', '1');
    location.reload();
  } catch (e) {
    toast('Kein Internet, Aktualisieren nicht möglich');
  }
}

// Alte, getrennte Tagesberichte an die Arbeitszeit vom selben Tag hängen (nichts geht verloren)
async function mergeReports() {
  for (const r of [...data.reports]) {
    const t = data.times.find(x => x.siteId === r.siteId && x.date === r.date);
    if (!t) continue;
    const c = { ...t, work: [t.work, r.text].filter(Boolean).join('\n') };
    await save('times', c);
    await remove('reports', r.id);
  }
}

// ====================== Start ======================
(async function init() {
  db = await openDB();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  await loadAll();
  await mergeReports();
  render();
  if (sessionStorage.getItem('updated')) { sessionStorage.removeItem('updated'); toast('Aktualisiert (Version ' + APP_VERSION + ')'); }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
