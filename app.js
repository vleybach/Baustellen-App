'use strict';
// Baustellen-App: alle Daten bleiben in der IndexedDB auf diesem Gerät.
// Es gibt keinen Server, keine Analyse, keine Verbindung nach außen.

const DB_NAME = 'baustellen';
const STORE = 'sites';
let db;
let sites = [];
let currentId = null;
let editingId = null;

// ---------- Datenbank ----------
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function tx(mode, fn) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const store = t.objectStore(STORE);
    const result = fn(store);
    t.oncomplete = () => resolve(result && result.result !== undefined ? result.result : undefined);
    t.onerror = () => reject(t.error);
  });
}
const getAll = () => tx('readonly', s => s.getAll());
const putSite = site => tx('readwrite', s => s.put(site));
const deleteSite = id => tx('readwrite', s => s.delete(id));

function newId() {
  return (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
}

// ---------- Hilfen ----------
const $ = id => document.getElementById(id);
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.hidden = true; }, 2200);
}
function addressLine(s) {
  const cityLine = [s.zip, s.city].filter(Boolean).join(' ');
  return [s.street, cityLine].filter(Boolean).join(', ');
}
function fmtDate(ts) {
  return new Date(ts).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
}

// ---------- Ansichten ----------
function show(view) {
  for (const v of ['viewList', 'viewDetail', 'viewForm']) $(v).hidden = v !== view;
  $('addBtn').hidden = view !== 'viewList';
  $('backBtn').hidden = view === 'viewList';
  $('menuBtn').hidden = view !== 'viewList';
  window.scrollTo(0, 0);
}

function renderList() {
  const q = $('search').value.trim().toLowerCase();
  const list = $('list');
  list.textContent = '';
  const filtered = sites
    .filter(s => !q || [s.name, s.street, s.zip, s.city, s.contact, s.phone, s.notes]
      .some(v => (v || '').toLowerCase().includes(q)))
    .sort((a, b) => a.name.localeCompare(b.name, 'de'));
  for (const s of filtered) {
    const li = document.createElement('li');
    const n = document.createElement('div');
    n.className = 'name';
    n.textContent = s.name;
    const sub = document.createElement('div');
    sub.className = 'sub';
    sub.textContent = addressLine(s) || 'Keine Adresse';
    li.append(n, sub);
    li.addEventListener('click', () => openDetail(s.id));
    list.append(li);
  }
  $('empty').hidden = sites.length > 0;
  $('empty').innerHTML = sites.length === 0
    ? 'Noch keine Baustellen.<br>Tippe unten rechts auf <b>+</b>, um eine anzulegen.'
    : '';
  if (sites.length > 0 && filtered.length === 0) {
    $('empty').hidden = false;
    $('empty').textContent = 'Nichts gefunden.';
  }
}

function openDetail(id) {
  const s = sites.find(x => x.id === id);
  if (!s) return goList();
  currentId = id;
  $('title').textContent = s.name;
  $('dName').textContent = s.name;

  const addr = addressLine(s);
  $('dAddrRow').hidden = !addr;
  $('dAddr').textContent = addr;
  // Die Karte wird nur geöffnet, wenn du selbst darauf tippst.
  $('dMap').href = 'geo:0,0?q=' + encodeURIComponent(addr);

  $('dContactRow').hidden = !s.contact;
  $('dContact').textContent = s.contact || '';

  $('dPhoneRow').hidden = !s.phone;
  $('dPhone').textContent = s.phone || '';
  $('dCall').href = 'tel:' + (s.phone || '').replace(/[^\d+]/g, '');

  $('dNotesRow').hidden = !s.notes;
  $('dNotes').textContent = s.notes || '';

  $('dMeta').textContent = 'Angelegt: ' + fmtDate(s.created) +
    (s.updated !== s.created ? ' · Geändert: ' + fmtDate(s.updated) : '');
  show('viewDetail');
  if (location.hash !== '#detail') history.pushState(null, '', '#detail');
}

function openForm(id) {
  editingId = id || null;
  const f = $('form');
  f.reset();
  const s = id ? sites.find(x => x.id === id) : null;
  if (s) for (const k of ['name', 'street', 'zip', 'city', 'contact', 'phone', 'notes']) f.elements[k].value = s[k] || '';
  $('title').textContent = s ? 'Bearbeiten' : 'Neue Baustelle';
  show('viewForm');
  if (location.hash !== '#form') history.pushState(null, '', '#form');
  if (!s) f.elements.name.focus();
}

function goList() {
  currentId = null;
  editingId = null;
  $('title').textContent = 'Baustellen';
  renderList();
  show('viewList');
}

async function reload() {
  sites = await getAll();
}

// ---------- Aktionen ----------
$('addBtn').addEventListener('click', () => openForm(null));
$('backBtn').addEventListener('click', () => history.back());
$('cancelBtn').addEventListener('click', () => history.back());
$('editBtn').addEventListener('click', () => openForm(currentId));
$('search').addEventListener('input', renderList);

$('form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target;
  const data = {};
  for (const k of ['name', 'street', 'zip', 'city', 'contact', 'phone', 'notes']) data[k] = f.elements[k].value.trim();
  if (!data.name) { f.elements.name.focus(); return; }
  const now = Date.now();
  const old = editingId ? sites.find(x => x.id === editingId) : null;
  const site = old ? { ...old, ...data, updated: now } : { id: newId(), ...data, created: now, updated: now };
  await putSite(site);
  await reload();
  toast('Gespeichert');
  // Formular aus dem Verlauf nehmen und Detail zeigen
  history.replaceState(null, '', '#detail');
  openDetail(site.id);
});

$('deleteBtn').addEventListener('click', async () => {
  const s = sites.find(x => x.id === currentId);
  if (!s) return;
  if (!confirm('Baustelle „' + s.name + '“ wirklich löschen?')) return;
  await deleteSite(s.id);
  await reload();
  toast('Gelöscht');
  history.back();
});

window.addEventListener('popstate', () => {
  if (location.hash === '#detail' && currentId) openDetail(currentId);
  else if (location.hash === '#form') goList();
  else goList();
});

// ---------- Menü: Sicherung ----------
$('menuBtn').addEventListener('click', async () => {
  $('menu').hidden = false;
  let info = sites.length + ' Baustelle(n) auf diesem Handy gespeichert.';
  if (navigator.storage && navigator.storage.persisted) {
    const p = await navigator.storage.persisted();
    info += p ? ' Speicher ist dauerhaft geschützt.' : '';
  }
  $('storageInfo').textContent = info;
});
$('closeMenu').addEventListener('click', () => { $('menu').hidden = true; });
$('menu').addEventListener('click', e => { if (e.target.id === 'menu') $('menu').hidden = true; });

$('exportBtn').addEventListener('click', () => {
  const data = JSON.stringify({ app: 'baustellen', version: 1, exported: new Date().toISOString(), sites }, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'baustellen-sicherung-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Sicherung gespeichert (Downloads)');
});

$('importBtn').addEventListener('click', () => $('importFile').click());
$('importFile').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const json = JSON.parse(await file.text());
    if (json.app !== 'baustellen' || !Array.isArray(json.sites)) throw new Error('falsches Format');
    const valid = json.sites.filter(s => s && typeof s.id === 'string' && typeof s.name === 'string');
    if (!confirm(valid.length + ' Baustelle(n) einlesen? Gleiche Einträge werden überschrieben, andere bleiben erhalten.')) return;
    for (const s of valid) {
      const clean = { id: s.id, created: Number(s.created) || Date.now(), updated: Number(s.updated) || Date.now() };
      for (const k of ['name', 'street', 'zip', 'city', 'contact', 'phone', 'notes']) clean[k] = String(s[k] || '');
      await putSite(clean);
    }
    await reload();
    renderList();
    $('menu').hidden = true;
    toast(valid.length + ' eingelesen');
  } catch (err) {
    alert('Die Datei konnte nicht gelesen werden: ' + err.message);
  }
});

// ---------- Start ----------
(async function init() {
  db = await openDB();
  // Browser bitten, die Daten nicht automatisch zu löschen
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  await reload();
  history.replaceState(null, '', location.pathname);
  goList();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
