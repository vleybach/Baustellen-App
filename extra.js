'use strict';
// Werkstatt (Werkzeuge) und Kalender (mit Wetter).

// ====================== Leiste unten ======================
function navBar(active) {
  document.body.classList.add('has-nav');
  app.append(h('nav', { class: 'bottom-nav' },
    [['', 'Baustellen', 'site'], ['werkstatt', 'Werkstatt', 'tool'], ['kalender', 'Kalender', 'cal']].map(([path, label, ic]) =>
      h('button', { class: active === path ? 'on' : '', onclick: () => { if (active !== path) go(path, true); } }, icon(ic), h('span', {}, label)))));
}

// ====================== Werkstatt ======================
let toolSearch = '';
function toolPlace(t) {
  if (t.loan) return { cls: 'p-lent', text: 'Verliehen an ' + t.loan.name };
  const s = t.siteId && byId('sites', t.siteId);
  if (s) return { cls: 'p-site', text: 'Auf Baustelle ' + s.name };
  return { cls: 'p-home', text: 'In der Werkstatt' };
}
// Von anderen geliehenes Werkzeug (gehört nicht mir): rot markiert
function borrowInfo(t) {
  const b = t.borrowed;
  if (!b) return null;
  const late = !!(b.due && b.due < todayISO());
  return { late, text: 'Geliehen von ' + b.owner + (b.due ? (late ? ' · Rückgabe überfällig (' + fmtDate(b.due) + ')' : ' · zurück bis ' + fmtDate(b.due)) : '') };
}
function toolRow(t, onclick) {
  const pl = toolPlace(t), bi = borrowInfo(t);
  return h('div', { class: 'mat tap' + (bi ? ' borrowed' : ''), onclick: onclick || (() => go('tool/' + t.id)) },
    h('span', { class: 'tool-pic ' + (bi ? 'p-borrowed' : pl.cls) }, toolVisual(t)),
    h('div', { class: 'txt' }, h('div', { class: 'name' }, t.name), h('div', { class: 'qty place ' + pl.cls }, pl.text),
      bi ? h('div', { class: 'qty borrow-line' + (bi.late ? ' late' : '') }, bi.text) : null),
    h('span', { class: 'chev' }, icon('chev')));
}

function viewWerkstatt(tab) {
  if (tab === 'geliehen') return viewBorrowed();
  if (tab === 'leihkatalog') return viewBorrowCat();
  const lentOnly = tab === 'verliehen';
  const list = h('div', { class: 'box' });
  const empty = h('div', { class: 'empty' });
  const fill = () => {
    const q = toolSearch.trim().toLowerCase();
    const tools = data.tools
      .filter(t => !lentOnly || t.loan)
      .filter(t => !q || [t.name, t.note, t.loan && t.loan.name, t.borrowed && t.borrowed.owner].some(v => (v || '').toLowerCase().includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name, 'de'));
    list.textContent = '';
    tools.forEach(t => list.append(toolRow(t)));
    list.hidden = !tools.length;
    empty.hidden = !!tools.length;
    empty.textContent = q ? 'Nichts gefunden.' : lentOnly ? 'Gerade ist nichts verliehen.' : 'Noch keine Werkzeuge.\nTippe unten auf „Werkzeug“.';
  };
  const lentCount = data.tools.filter(t => t.loan).length;
  app.append(topbar('Werkstatt', { big: true }),
    h('main', {},
      leihkatalogButton(),
      werkstattTabs(lentOnly ? 'verliehen' : 'alle'),
      h('div', { class: 'search' }, icon('search'), h('input', { type: 'search', placeholder: 'Werkzeug suchen', value: toolSearch,
        oninput: e => { toolSearch = e.target.value; fill(); } })),
      list, empty),
    h('button', { class: 'fab', onclick: () => go('tool/new') }, icon('plus'), 'Werkzeug'));
  navBar('werkstatt');
  fill();
}

function werkstattTabs(on) {
  const n = { alle: data.tools.length, verliehen: data.tools.filter(t => t.loan).length, geliehen: data.tools.filter(t => t.borrowed).length };
  return h('div', { class: 'seg seg3' }, [['alle', 'Alle', 'werkstatt'], ['verliehen', 'Verliehen', 'werkstatt/verliehen'], ['geliehen', 'Geliehen', 'werkstatt/geliehen']].map(([k, l, path]) =>
    h('button', { class: (on === k ? 'on' : '') + (k === 'geliehen' && n.geliehen ? ' red' : ''), onclick: () => { if (on !== k) go(path, true); } }, l + ' (' + n[k] + ')')));
}

// Reiter „Geliehen“: was ich gerade von anderen habe, darunter der Leihkatalog (wer hat was)
let borrowSearch = '';
function leihkatalogButton() {
  const n = data.borrowcat.length;
  return h('button', { class: 'func wide', onclick: () => go('werkstatt/leihkatalog') },
    h('span', { class: 'fico' }, icon('book')),
    h('span', { class: 'ftxt' }, h('span', { class: 'flbl' }, 'Leihkatalog'), h('span', { class: 'fsub' }, n ? n + (n === 1 ? ' Werkzeug' : ' Werkzeuge') + ': wer hat was' : 'Wer hat was zum Leihen')),
    h('span', { class: 'chev' }, icon('chev')));
}
function viewBorrowed() {
  const cur = data.tools.filter(t => t.borrowed).sort((a, b) => (a.borrowed.due || '9').localeCompare(b.borrowed.due || '9') || a.name.localeCompare(b.name, 'de'));
  app.append(topbar('Werkstatt', { big: true }),
    h('main', {},
      leihkatalogButton(),
      werkstattTabs('geliehen'),
      cur.length ? h('div', { class: 'box' }, cur.map(t => toolRow(t))) : h('div', { class: 'empty' }, 'Du hast gerade nichts geliehen.')),
    h('button', { class: 'fab', onclick: () => go('tool/borrow') }, icon('plus'), 'Geliehen'));
  navBar('werkstatt');
}
// Leihkatalog: eigene Seite mit Suche
function viewBorrowCat() {
  const catBox = h('div');
  const fillCat = () => {
    catBox.textContent = '';
    const q = borrowSearch.trim().toLowerCase();
    const list = data.borrowcat.filter(c => !q || [c.name, c.owner, c.note].some(v => (v || '').toLowerCase().includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name, 'de') || a.owner.localeCompare(b.owner, 'de'));
    if (!list.length) { catBox.append(h('div', { class: 'empty' }, q ? 'Nichts gefunden.' : 'Noch leer. Sobald du dir etwas leihst, steht es hier, auch nach der Rückgabe.')); return; }
    catBox.append(h('div', { class: 'box' }, list.map(c => {
      const last = (c.times || []).slice(-1)[0];
      const now = data.tools.some(t => t.borrowed && t.borrowed.catId === c.id);
      return h('div', { class: 'mat tap', onclick: () => openBorrowCat(c) },
        h('span', { class: 'tool-pic' }, toolVisual(c)),
        h('div', { class: 'txt' }, h('div', { class: 'name' }, c.name), h('div', { class: 'qty' }, 'Hat: ' + c.owner + (c.phone ? ' · ' + c.phone : '')),
          h('div', { class: 'qty' }, now ? 'Gerade bei dir' : last ? (c.times.length === 1 ? 'Einmal geliehen' : c.times.length + '× geliehen') + ', zuletzt ' + fmtDate(last.since) : '')),
        h('span', { class: 'chev' }, icon('chev')));
    })));
  };
  app.append(topbar('Leihkatalog', { back: true }),
    h('main', {},
      h('p', { class: 'small' }, 'Alles, was du dir schon mal geliehen hast, und wer es hat.'),
      h('div', { class: 'search' }, icon('search'), h('input', { type: 'search', placeholder: 'Werkzeug oder Name suchen', value: borrowSearch,
        oninput: e => { borrowSearch = e.target.value; fillCat(); } })),
      catBox),
    h('button', { class: 'fab', onclick: () => go('tool/borrow') }, icon('plus'), 'Geliehen'));
  fillCat();
}
function openBorrowCat(c) {
  const now = data.tools.find(t => t.borrowed && t.borrowed.catId === c.id);
  const sheet = h('div', { class: 'sheet', onclick: e => { if (e.target === sheet) sheet.remove(); } },
    h('div', { class: 'sheet-inner' },
      h('h3', {}, c.name),
      h('p', { class: 'small' }, 'Besitzer: ' + c.owner + (c.phone ? ', Tel. ' + c.phone : '') + (c.note ? '. ' + c.note : '')),
      (c.times || []).length ? h('p', { class: 'small' }, 'Geliehen: ' + c.times.slice().reverse().map(x => fmtDate(x.since) + (x.returned ? ' bis ' + fmtDate(x.returned) : ' (noch bei dir)')).join(', ')) : null,
      now ? h('button', { class: 'btn', onclick: () => { sheet.remove(); go('tool/' + now.id); } }, 'Ist gerade bei dir: öffnen')
        : h('button', { class: 'btn', onclick: () => { sheet.remove(); go('tool/borrow/' + c.id); } }, icon('plus'), 'Wieder leihen'),
      c.phone ? h('a', { class: 'btn ghost', href: 'tel:' + c.phone.replace(/[^\d+]/g, ''), onclick: () => sheet.remove() }, icon('phone'), c.owner + ' anrufen') : null,
      now ? null : h('button', { class: 'btn ghost danger-text', onclick: async () => {
        if (!confirm('„' + c.name + '“ von ' + c.owner + ' aus dem Leihkatalog löschen?')) return;
        await remove('borrowcat', c.id); sheet.remove(); render();
      } }, 'Aus dem Katalog löschen'),
      h('button', { class: 'btn ghost', onclick: () => sheet.remove() }, 'Schließen')));
  document.body.append(sheet);
}
// Leihkatalog-Eintrag anlegen oder auffrischen (gleiches Werkzeug vom gleichen Besitzer = ein Eintrag)
async function upsertBorrowCat(tool, b, isNewBorrow) {
  const key = x => (x || '').trim().toLowerCase();
  let c = (b.catId && byId('borrowcat', b.catId)) || data.borrowcat.find(x => key(x.name) === key(tool.name) && key(x.owner) === key(b.owner));
  c = c ? { ...c } : { id: newId(), times: [] };
  Object.assign(c, { name: tool.name, owner: b.owner, phone: b.phone || c.phone || '', note: tool.note || '', icon: tool.icon || null });
  const times = (c.times || []).slice();
  if (isNewBorrow) times.push({ since: b.since, due: b.due || '', returned: '' });
  else if (times.length && !times[times.length - 1].returned) times[times.length - 1] = { ...times[times.length - 1], since: b.since, due: b.due || '' };
  c.times = times;
  await save('borrowcat', c);
  return c.id;
}

function viewToolForm(id, borrowFrom) {
  const t = id ? byId('tools', id) : null;
  const name = h('input', { required: true, value: t ? t.name : '', placeholder: 'z. B. Kettensäge Stihl MS 400' });
  const note = h('textarea', { rows: 3, value: t ? t.note || '' : '', placeholder: 'z. B. Seriennummer, Zubehör, Akku-Anzahl' });
  const cat = typeof borrowFrom === 'string' ? byId('borrowcat', borrowFrom) : null;
  if (cat) { name.value = cat.name; note.value = cat.note || ''; }
  const B = (t && t.borrowed) || (cat ? { owner: cat.owner, phone: cat.phone } : {});
  let borrowed = !!(t ? t.borrowed : borrowFrom);
  const bOwner = h('input', { value: B.owner || '', placeholder: 'Wem gehört es? z. B. Firma Schmitt' });
  const bPhone = h('input', { type: 'tel', inputmode: 'tel', value: B.phone || '', placeholder: 'optional' });
  const bSince = h('input', { type: 'date', value: (t && t.borrowed && B.since) || todayISO() });
  const bDue = h('input', { type: 'date', value: (t && t.borrowed && B.due) || '' });
  const bBox = h('div', {}, field('Besitzer *', bOwner), field('Telefon', bPhone), h('div', { class: 'row2' }, field('Geliehen am', bSince), field('Zurückgeben bis', bDue)));
  const bSw = h('button', { type: 'button', class: 'switch', 'aria-label': 'Geliehen' });
  const syncB = () => { bSw.classList.toggle('on', borrowed); bBox.hidden = !borrowed; };
  bSw.addEventListener('click', () => { borrowed = !borrowed; syncB(); if (borrowed && !bOwner.value) bOwner.focus(); });
  syncB();
  if (cat) chosenFromCat = cat.icon || null;
  // Bild: Foto wird nur kurz auf dem Handy verarbeitet und dann verworfen, gespeichert wird nur die Zeichnung
  let chosen = t ? t.icon || null : null;
  if (chosenFromCat !== undefined) { chosen = chosenFromCat; chosenFromCat = undefined; }
  let sketches = [];
  const preview = h('div', { class: 'pic-preview' });
  const choices = h('div', { class: 'pic-choices' });
  const status = h('p', { class: 'small' });
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const draw = () => {
    preview.textContent = '';
    preview.append(h('span', { class: 'tool-pic huge' }, toolVisual({ icon: chosen })));
    choices.textContent = '';
    if (sketches.length) {
      choices.append(h('div', { class: 'section-title' }, 'Aus deinem Foto gezeichnet'));
      choices.append(h('div', { class: 'pic-row' }, sketches.map((d, i) => {
        const ic = { type: 'sketch', data: d };
        return h('button', { type: 'button', class: 'pic-opt' + (same(ic, chosen) ? ' on' : ''), onclick: () => { chosen = ic; draw(); } },
          h('span', { class: 'tool-pic' }, toolVisual({ icon: ic })), h('span', {}, ['fein', 'mittel', 'kräftig'][i]));
      })));
    }
    choices.append(h('div', { class: 'section-title' }, 'Oder ein Symbol wählen'));
    choices.append(h('div', { class: 'pic-row wrap' }, Object.entries(TOOL_ICONS).map(([k, v]) => {
      const ic = { type: 'preset', key: k };
      return h('button', { type: 'button', class: 'pic-opt' + (same(ic, chosen) ? ' on' : ''), onclick: () => { chosen = ic; draw(); } },
        h('span', { class: 'tool-pic' }, toolVisual({ icon: ic })), h('span', {}, v[0]));
    })));
  };
  const file = h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true });
  file.addEventListener('change', async () => {
    const f = file.files[0]; file.value = '';
    if (!f) return;
    status.textContent = 'Zeichne …';
    try {
      sketches = await sketchFromPhoto(f);
      chosen = { type: 'sketch', data: sketches[1] };
      status.textContent = 'Fertig. Such dir die schönste Variante aus. Das Foto selbst wird nicht gespeichert.';
    } catch (e) { status.textContent = 'Das Foto konnte nicht gelesen werden.'; }
    draw();
  });
  draw();
  const form = h('form', { class: 'form' },
    formCard('Werkzeug', 'tool', field('Name *', name), field('Notiz', note)),
    t && t.loan ? null : h('div', { class: 'form-card' + (borrowed ? ' borrow-card' : '') },
      h('div', { class: 'toggle' }, h('span', { class: 'big-toggle' }, 'Geliehen (gehört jemand anderem)'), bSw), bBox),
    formCard('Bild', 'edit', preview,
      h('button', { type: 'button', class: 'btn ghost', onclick: () => file.click() }, icon('cam'), 'Foto aufnehmen oder auswählen'),
      status, file, choices,
      chosen || t ? h('button', { type: 'button', class: 'text-btn', onclick: () => { chosen = null; sketches = []; status.textContent = ''; draw(); } }, 'Kein Bild') : null),
    h('button', { class: 'btn', type: 'submit' }, icon('save'), 'Speichern'));
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    if (!name.value.trim()) return name.focus();
    if (borrowed && !bOwner.value.trim()) { toast('Bitte eintragen, wem es gehört'); return bOwner.focus(); }
    const obj = t ? { ...t } : { id: newId(), siteId: null, loan: null, history: [] };
    Object.assign(obj, { name: name.value.trim(), note: note.value.trim(), icon: chosen });
    if (borrowed) {
      const b = { owner: bOwner.value.trim(), phone: bPhone.value.trim(), since: bSince.value || todayISO(), due: bDue.value, catId: t && t.borrowed ? t.borrowed.catId : (cat ? cat.id : null) };
      const isNew = !(t && t.borrowed);
      b.catId = await upsertBorrowCat(obj, b, isNew);
      obj.borrowed = b; obj.loan = null;
      if (isNew) obj.history = [...(obj.history || []), { date: b.since, text: 'Geliehen von ' + b.owner }];
    } else {
      if (t && t.borrowed) obj.history = [...(obj.history || []), { date: todayISO(), text: 'Gehört jetzt mir' }];
      obj.borrowed = null;
    }
    if (!t && !borrowed) obj.history = [{ date: todayISO(), text: 'Angelegt, in der Werkstatt' }];
    await save('tools', obj);
    toast('Gespeichert');
    if (t) back(); else go('tool/' + obj.id, true);
  });
  formPage(t ? 'Werkzeug bearbeiten' : borrowFrom ? 'Geliehenes Werkzeug' : 'Neues Werkzeug', form, t ? async () => {
    if (!confirm('„' + t.name + '“ wirklich löschen?')) return;
    await remove('tools', t.id); toast('Gelöscht'); history.go(-2);
  } : null);
  if (!t && !cat) name.focus();
}
let chosenFromCat;

async function moveTool(t, siteId, text) {
  const c = { ...t, siteId, loan: null, history: [...(t.history || []), { date: todayISO(), text }] };
  await save('tools', c);
  return c;
}

function viewTool(id) {
  const t = byId('tools', id);
  if (!t) return go('werkstatt', true);
  const pl = toolPlace(t);
  const main = h('main');
  app.append(topbar(t.name, { back: true, right: h('button', { class: 'text-btn', onclick: () => go('tool/' + id + '/edit') }, 'Bearbeiten') }), main);
  const bi = borrowInfo(t);
  main.append(h('div', { class: 'big-place ' + pl.cls }, h('span', { class: 'tool-pic big ' + (bi ? 'p-borrowed' : pl.cls) }, toolVisual(t)), h('div', {}, h('div', { class: 'l' }, 'Wo ist es?'), h('div', { class: 'n' }, pl.text))));
  if (t.note) main.append(h('p', { class: 'small mt' }, t.note));
  if (t.borrowed) {
    const b = t.borrowed;
    const rows = [h('div', { class: 'item' }, h('span', { class: 'ico' }, icon('user')),
        h('div', { class: 'txt' }, h('div', { class: 'lbl' }, 'Gehört'), h('div', { class: 'val' }, b.owner)),
        b.phone ? h('a', { class: 'pill', href: 'tel:' + b.phone.replace(/[^\d+]/g, '') }, icon('phone'), 'Anrufen') : null),
      h('div', { class: 'item' }, h('span', { class: 'ico' }, icon('cal')),
        h('div', { class: 'txt' }, h('div', { class: 'lbl' }, 'Geliehen am'), h('div', { class: 'val' }, fmtDate(b.since)))),
      h('div', { class: 'item' + (bi.late ? ' late' : '') }, h('span', { class: 'ico' }, icon('clock')),
        h('div', { class: 'txt' }, h('div', { class: 'lbl' }, 'Zurückgeben bis'), h('div', { class: 'val' }, b.due ? fmtDate(b.due) + (bi.late ? ' (überfällig)' : '') : 'nicht festgelegt')))];
    main.append(h('div', { class: 'section-title borrow-title' }, 'Geliehen, gehört nicht mir'), h('div', { class: 'box borrow-box' }, rows),
      h('button', { class: 'btn mt', onclick: async () => {
        if (!confirm('„' + t.name + '“ an ' + b.owner + ' zurückgegeben? Es bleibt im Leihkatalog, falls du es wieder brauchst.')) return;
        const c = b.catId && byId('borrowcat', b.catId);
        if (c) {
          const times = (c.times || []).slice();
          if (times.length && !times[times.length - 1].returned) times[times.length - 1] = { ...times[times.length - 1], returned: todayISO() };
          await save('borrowcat', { ...c, times });
        }
        await remove('tools', t.id);
        toast('Zurückgegeben, steht im Leihkatalog'); go('werkstatt/geliehen', true);
      } }, icon('check'), 'Zurückgegeben'));
  }

  if (t.loan) {
    const L = t.loan;
    const rows = [h('div', { class: 'item' }, h('span', { class: 'ico' }, icon('user')),
      h('div', { class: 'txt' }, h('div', { class: 'lbl' }, 'Verliehen an'), h('div', { class: 'val' }, L.name)),
      h('div', { class: 'lbl' }, 'seit ' + fmtDate(L.since)))];
    if (L.phone) rows.push(h('div', { class: 'item' }, h('span', { class: 'ico' }, icon('phone')),
      h('div', { class: 'txt' }, h('div', { class: 'lbl' }, 'Telefon'), h('div', { class: 'val' }, L.phone)),
      h('a', { class: 'pill', href: 'tel:' + L.phone.replace(/[^\d+]/g, '') }, icon('phone'), 'Anrufen')));
    if (L.address) rows.push(h('div', { class: 'item' }, h('span', { class: 'ico' }, icon('pin')),
      h('div', { class: 'txt' }, h('div', { class: 'lbl' }, 'Adresse'), h('div', { class: 'val' }, L.address)),
      h('a', { class: 'pill', href: 'geo:0,0?q=' + encodeURIComponent(L.address), target: '_blank', rel: 'noopener noreferrer' }, 'Karte')));
    main.append(h('div', { class: 'section-title' }, 'Verleih'), h('div', { class: 'box' }, rows),
      h('button', { class: 'btn mt', onclick: async () => {
        if (!confirm('Hast du „' + t.name + '“ von ' + L.name + ' zurückbekommen?')) return;
        const c = { ...t, loan: null, siteId: null, history: [...(t.history || []), { date: todayISO(), text: 'Zurück von ' + L.name + ', in der Werkstatt' }] };
        await save('tools', c); toast('Zurück in der Werkstatt'); render();
      } }, icon('check'), 'Zurückbekommen'));
  } else {
    if (!t.borrowed) main.append(h('button', { class: 'btn mt', onclick: () => go('tool/' + id + '/lend') }, icon('user'), 'Verleihen'));
    main.append(h('div', { class: 'section-title' }, 'Wohin bringen?'));
    const opts = [[null, 'Werkstatt'], ...data.sites.filter(s => !s.archived).sort((a, b) => a.name.localeCompare(b.name, 'de')).map(s => [s.id, s.name])];
    main.append(h('div', { class: 'chips' }, opts.map(([sid, label]) =>
      h('button', { class: 'chip' + ((t.siteId || null) === sid ? ' on' : ''), onclick: async () => {
        if ((t.siteId || null) === sid) return;
        await moveTool(t, sid, sid ? 'Auf Baustelle ' + label + ' gebracht' : 'Zurück in die Werkstatt');
        toast(sid ? 'Auf Baustelle ' + label : 'In der Werkstatt'); render();
      } }, label))));
  }
  if ((t.history || []).length) {
    main.append(h('div', { class: 'section-title' }, 'Verlauf'),
      h('div', { class: 'box' }, t.history.slice().reverse().map(x => h('div', { class: 'entry' },
        h('div', { class: 'txt' }, h('div', { class: 'det' }, fmtDate(x.date)), h('div', {}, x.text))))));
  }
}

function viewLend(id) {
  const t = byId('tools', id);
  if (!t) return go('werkstatt', true);
  const name = h('input', { required: true, placeholder: 'z. B. Max Müller' });
  const phone = h('input', { type: 'tel', inputmode: 'tel', placeholder: 'optional' });
  const addr = h('input', { placeholder: 'optional' });
  const date = h('input', { type: 'date', value: todayISO() });
  const form = h('form', { class: 'form' },
    formCard('An wen?', 'user', field('Name *', name), field('Telefon', phone), field('Adresse', addr), field('Verliehen am', date)),
    h('button', { class: 'btn', type: 'submit' }, icon('check'), 'Verleihen'));
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    if (!name.value.trim()) return name.focus();
    const loan = { name: name.value.trim(), phone: phone.value.trim(), address: addr.value.trim(), since: date.value || todayISO() };
    await save('tools', { ...t, loan, siteId: null, history: [...(t.history || []), { date: loan.since, text: 'Verliehen an ' + loan.name }] });
    toast('Verliehen an ' + loan.name);
    back();
  });
  formPage('„' + t.name + '“ verleihen', form);
  name.focus();
}

// Werkzeug auf einer Baustelle (Funktions-Knopf)
function tabTools(s, main) {
  const here = data.tools.filter(t => t.siteId === s.id && !t.loan).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  main.append(h('div', { class: 'section-title' }, 'Auf dieser Baustelle (' + here.length + ')'));
  main.append(here.length ? h('div', { class: 'box' }, here.map(t => toolRow(t))) : h('p', { class: 'small' }, 'Noch kein Werkzeug hier.'));
  if (here.length) main.append(h('button', { class: 'btn ghost mt', onclick: async () => {
    if (!confirm('Alle ' + here.length + ' Werkzeuge zurück in die Werkstatt?')) return;
    for (const t of here) await moveTool(t, null, 'Zurück in die Werkstatt');
    render();
  } }, 'Alles zurück in die Werkstatt'));
  app.append(h('button', { class: 'fab', onclick: () => go('site/' + s.id + '/toolpick') }, icon('plus'), 'Werkzeug'));
}
function viewToolPick(siteId) {
  const s = byId('sites', siteId);
  const main = subPage('Werkzeug mitnehmen', s.name);
  const avail = data.tools.filter(t => t.siteId !== siteId && !t.loan).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  if (!avail.length) {
    main.append(h('div', { class: 'empty' }, data.tools.length ? 'Alles Werkzeug ist schon hier oder verliehen.' : 'Noch keine Werkzeuge angelegt.'),
      h('button', { class: 'btn', onclick: () => go('tool/new') }, icon('plus'), 'Neues Werkzeug anlegen'));
    return;
  }
  main.append(h('p', { class: 'small' }, 'Tippe an, was du auf „' + s.name + '“ mitnimmst.'));
  main.append(h('div', { class: 'box' }, avail.map(t => toolRow(t, async () => {
    await moveTool(t, siteId, 'Auf Baustelle ' + s.name + ' gebracht');
    toast(t.name + ' ist jetzt auf ' + s.name);
    render();
  }))));
}

// ====================== Werkzeug-Bilder ======================
// Gezeichnete Symbole (48 x 48)
const TOOL_ICONS = {
  hammer: ['Hammer', '<path d="M14 8h16l4 4v6H14z"/><path d="M30 12h8l4-4"/><path d="M21 18h6v24h-6z"/>'],
  bohrer: ['Bohrmaschine', '<path d="M10 12h22a4 4 0 014 4v2a4 4 0 01-4 4H10z"/><path d="M36 17h8"/><path d="M14 22l-2 18h10l2-18"/><path d="M14 30h8"/><path d="M6 14v6"/>'],
  akkuschrauber: ['Akkuschrauber', '<path d="M8 12h22a4 4 0 014 4v2a4 4 0 01-4 4H8z"/><path d="M34 17h10"/><path d="M14 22l-1 12h9l1-12"/><rect x="10" y="34" width="16" height="7" rx="1.5"/>'],
  handsaege: ['Handsäge', '<path d="M6 30L34 10l6 6-20 20z"/><path d="M34 10l6-4 4 4-4 6"/><path d="M10 33l2 2M14 36l2 2M17 39l2 2"/>'],
  kreissaege: ['Kreissäge', '<circle cx="24" cy="26" r="11"/><circle cx="24" cy="26" r="2"/><path d="M14 16h20l4 6"/><path d="M28 10h10v6"/>'],
  kettensaege: ['Kettensäge', '<rect x="6" y="18" width="16" height="14" rx="3"/><path d="M22 21h18a4 4 0 010 8H22z"/><path d="M10 18v-5h10v5"/><path d="M26 25h12" stroke-dasharray="2 2"/>'],
  flex: ['Winkelschleifer', '<path d="M6 20h24a4 4 0 010 8H6z"/><path d="M30 18v12"/><circle cx="36" cy="24" r="8"/><path d="M14 28v6"/>'],
  wasserwaage: ['Wasserwaage', '<rect x="4" y="18" width="40" height="12" rx="2"/><rect x="20" y="21" width="8" height="6" rx="3"/><path d="M24 22v4"/>'],
  zollstock: ['Zollstock', '<path d="M6 34l24-24 6 6-24 24z"/><path d="M12 28l3 3M17 23l2 2M21 19l3 3M26 14l2 2"/>'],
  leiter: ['Leiter', '<path d="M14 6l-4 36M34 6l4 36"/><path d="M13 14h22M12 22h24M11 30h26M10.5 38h27"/>'],
  schraubzwinge: ['Zwinge', '<path d="M12 6h6v36h-6z"/><path d="M18 10h16v6H18M18 34h12"/><path d="M30 16v18"/><path d="M26 22h8"/>'],
  nagler: ['Nagler', '<path d="M10 10h20l6 6v6H10z"/><path d="M14 22v18h8V22"/><path d="M36 16h6"/><path d="M18 40v4"/>'],
  kompressor: ['Kompressor', '<rect x="8" y="16" width="32" height="18" rx="9"/><circle cx="14" cy="38" r="3"/><circle cx="34" cy="38" r="3"/><path d="M20 16v-6h10v6"/><circle cx="31" cy="25" r="3"/>'],
  schubkarre: ['Schubkarre', '<path d="M6 16h28l-4 12H12z"/><circle cx="14" cy="36" r="4"/><path d="M30 28l10 8M34 16l8-4"/>'],
  schluessel: ['Schlüssel', '<path d="M30 6a8 8 0 00-7 11L8 32a4 4 0 006 6l15-15a8 8 0 0011-7l-5 5-5-1-1-5z"/>'],
  koffer: ['Koffer', '<rect x="6" y="16" width="36" height="24" rx="3"/><path d="M18 16v-5h12v5"/><path d="M6 26h36"/>'],
};
function toolVisual(t) {
  const ic = t && t.icon;
  if (ic && ic.type === 'sketch' && /^data:image\/png;base64,/.test(ic.data)) return h('img', { src: ic.data, alt: '' });
  const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  sv.setAttribute('viewBox', '0 0 48 48');
  sv.setAttribute('class', 'kind');
  sv.innerHTML = (ic && ic.type === 'preset' && TOOL_ICONS[ic.key] ? TOOL_ICONS[ic.key] : TOOL_ICONS.schluessel)[1];
  return sv;
}
// Aus einem Foto eine Strichzeichnung machen (alles auf dem Handy, nichts wird verschickt)
function sketchFromPhoto(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const N = 160;
      const cv = document.createElement('canvas'); cv.width = cv.height = N;
      const cx = cv.getContext('2d', { willReadFrequently: true });
      const side = Math.min(img.width, img.height);
      cx.fillStyle = '#fff'; cx.fillRect(0, 0, N, N);
      cx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, N, N);
      const px = cx.getImageData(0, 0, N, N).data;
      let g = new Float32Array(N * N);
      for (let i = 0; i < N * N; i++) g[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
      const blur = a => { const b = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0, c = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < N && yy < N) { s += a[yy * N + xx]; c++; } } b[y * N + x] = s / c; } return b; };
      g = blur(blur(g));
      const mag = new Float32Array(N * N);
      for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
        const at = (dx, dy) => g[(y + dy) * N + x + dx];
        const gx = -at(-1, -1) - 2 * at(-1, 0) - at(-1, 1) + at(1, -1) + 2 * at(1, 0) + at(1, 1);
        const gy = -at(-1, -1) - 2 * at(0, -1) - at(1, -1) + at(-1, 1) + 2 * at(0, 1) + at(1, 1);
        mag[y * N + x] = Math.hypot(gx, gy);
      }
      const sorted = Array.from(mag).sort((a, b) => a - b);
      const make = (pct, thick) => {
        const thr = Math.max(25, sorted[Math.floor(sorted.length * pct)]);
        let on = new Uint8Array(N * N);
        for (let i = 0; i < N * N; i++) on[i] = mag[i] > thr ? 1 : 0;
        // Einzelne Punkte entfernen
        const clean = new Uint8Array(N * N);
        for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { if (!on[y * N + x]) continue; let n = 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) n += on[(y + dy) * N + x + dx]; if (n >= 3) clean[y * N + x] = 1; }
        on = clean;
        if (thick) { const d = new Uint8Array(N * N); for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) if (on[y * N + x]) { d[y * N + x] = d[y * N + x + 1] = d[(y + 1) * N + x] = 1; } on = d; }
        const out = cx.createImageData(N, N);
        for (let i = 0; i < N * N; i++) { const v = on[i] ? 22 : 255; out.data[i * 4] = out.data[i * 4 + 1] = out.data[i * 4 + 2] = v; out.data[i * 4 + 3] = 255; }
        cx.putImageData(out, 0, 0);
        return cv.toDataURL('image/png');
      };
      resolve([make(0.90, false), make(0.85, true), make(0.78, true)]);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Bild')); };
    img.src = url;
  });
}

// Ein Werkzeug ist immer an genau einem Ort: Werkstatt, eine Baustelle oder verliehen.
async function fixToolPlaces() {
  for (const t of data.tools) if (t.loan && t.siteId) await save('tools', { ...t, siteId: null });
}

// ====================== Kalender ======================
const EV_TYPES = [['termin', 'Termin'], ['deadline', 'Deadline'], ['lieferung', 'Lieferung']];
let calMonth = todayISO().slice(0, 7);
let calDay = todayISO();
const isoOf = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

function viewKalender() {
  const [y, m] = calMonth.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
  const weather = weatherData();
  const grid = h('div', { class: 'cal-grid' }, ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(d => h('div', { class: 'cal-head' }, d)));
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const iso = isoOf(d);
    if (i >= 35 && d.getMonth() !== m - 1) break;
    const evs = data.events.filter(e => e.date === iso);
    const w = weather && weather[iso];
    grid.append(h('button', { class: 'cal-day' + (d.getMonth() !== m - 1 ? ' other' : '') + (iso === todayISO() ? ' today' : '') + (iso === calDay ? ' sel' : ''),
      onclick: () => { calDay = iso; render(); } },
      h('span', { class: 'dn' }, String(d.getDate())),
      w ? h('span', { class: 'wx' }, wxIcon(w.code), h('span', { class: 't' }, Math.round(w.max) + '°')) : h('span', { class: 'wx' }),
      h('span', { class: 'dots' }, evs.slice(0, 3).map(e => h('i', { class: 'dot ' + e.type })))));
  }
  const monthName = first.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
  const shift = n => { const d = new Date(y, m - 1 + n, 1); calMonth = isoOf(d).slice(0, 7); render(); };

  const dayEvents = data.events.filter(e => e.date === calDay).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const upcoming = data.events.filter(e => e.date >= todayISO()).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))).slice(0, 10);
  const w = weather && weather[calDay];

  const main = h('main', {},
    h('div', { class: 'cal-top' },
      h('button', { class: 'icon-btn', 'aria-label': 'Voriger Monat', onclick: () => shift(-1) }, icon('back')),
      h('div', { class: 'cal-month' }, monthName),
      h('button', { class: 'icon-btn flip', 'aria-label': 'Nächster Monat', onclick: () => shift(1) }, icon('back'))),
    grid,
    weatherNote(),
    h('div', { class: 'section-title' }, fmtDate(calDay, true)),
    w ? h('div', { class: 'wx-day' }, wxIcon(w.code), h('span', {}, wxText(w.code) + ' · ' + Math.round(w.min) + '° bis ' + Math.round(w.max) + '°' + (w.rain ? ' · ' + w.rain + ' % Regen' : ''))) : null,
    dayEvents.length ? h('div', { class: 'box' }, dayEvents.map(eventRow)) : h('p', { class: 'small' }, 'Keine Termine an diesem Tag.'),
    h('div', { class: 'section-title' }, 'Als Nächstes'),
    upcoming.length ? h('div', { class: 'box' }, upcoming.map(e => eventRow(e, true))) : h('p', { class: 'small' }, 'Keine anstehenden Termine.'),
    data.events.length ? h('button', { class: 'btn ghost mt', onclick: exportIcs }, icon('cal'), 'Alle Termine für Google Kalender exportieren') : null);
  app.append(topbar('Kalender', { big: true, right: h('button', { class: 'icon-btn', 'aria-label': 'Wetter-Einstellungen', onclick: openWeatherSettings }, wxIcon(1)) }), main,
    h('button', { class: 'fab', onclick: () => go('event/new/' + calDay) }, icon('plus'), 'Termin'));
  navBar('kalender');
  loadWeather().then(changed => { if (changed && location.hash.startsWith('#kalender')) render(); });
}

function eventRow(e, withDate) {
  const s = e.siteId && byId('sites', e.siteId);
  const type = (EV_TYPES.find(t => t[0] === e.type) || EV_TYPES[0])[1];
  return h('div', { class: 'entry', onclick: () => go('event/' + e.id) },
    h('span', { class: 'ev-bar ' + e.type }),
    h('div', { class: 'txt' },
      h('div', { class: 'date' }, e.title),
      h('div', { class: 'det' }, [withDate ? fmtDate(e.date) : null, e.time ? e.time + ' Uhr' : null, type, s ? s.name : null].filter(Boolean).join(' · ')),
      e.note ? h('div', { class: 'det' }, e.note) : null));
}

function viewEventForm(id, presetDate) {
  const e = id ? byId('events', id) : null;
  if (id && !e) return go('kalender', true);
  let type = e ? e.type : 'termin';
  const title = h('input', { required: true, value: e ? e.title : '', placeholder: 'z. B. Lieferung KVH, Abnahme, Angebot abgeben' });
  const date = h('input', { type: 'date', required: true, value: e ? e.date : (presetDate || todayISO()) });
  const time = h('input', { type: 'time', value: e ? e.time || '' : '' });
  const site = h('select', {}, h('option', { value: '' }, '– keine –'), data.sites.filter(s => !s.archived || (e && e.siteId === s.id)).map(s => h('option', { value: s.id }, s.name)));
  site.value = e ? e.siteId || '' : '';
  const note = h('textarea', { rows: 3, value: e ? e.note || '' : '', placeholder: 'optional' });
  const chips = h('div', { class: 'chips' });
  const drawChips = () => { chips.textContent = ''; EV_TYPES.forEach(([k, l]) => chips.append(h('button', { type: 'button', class: 'chip ev ' + k + (type === k ? ' on' : ''), onclick: () => { type = k; drawChips(); } }, l))); };
  drawChips();
  const form = h('form', { class: 'form' },
    formCard('Termin', 'cal', h('div', { class: 'field' }, h('span', {}, 'Art'), chips), field('Was? *', title),
      h('div', { class: 'row2' }, field('Datum', date), field('Uhrzeit (optional)', time)),
      field('Baustelle', site), field('Notiz', note)),
    h('button', { class: 'btn', type: 'submit' }, icon('save'), 'Speichern'),
    e ? h('a', { class: 'btn ghost mt', href: googleLink(e), target: '_blank', rel: 'noopener noreferrer' }, icon('cal'), 'In Google Kalender eintragen') : null);
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    if (!title.value.trim() || !date.value) { toast('Bitte Titel und Datum eintragen'); return; }
    const obj = e ? { ...e } : { id: newId() };
    Object.assign(obj, { type, title: title.value.trim(), date: date.value, time: time.value, siteId: site.value || null, note: note.value.trim() });
    await save('events', obj);
    calDay = obj.date; calMonth = obj.date.slice(0, 7);
    toast('Termin gespeichert');
    back();
  });
  formPage(e ? 'Termin ändern' : 'Neuer Termin', form, e ? async () => {
    if (!confirm('Termin „' + e.title + '“ löschen?')) return;
    await remove('events', e.id); toast('Gelöscht'); back();
  } : null);
  if (!e) title.focus();
}

// ---------- Google Kalender ----------
// Kein Konto-Zugriff: Ein Link öffnet Google Kalender mit dem fertig ausgefüllten Termin,
// oder alle Termine werden als .ics-Datei gespeichert, die Google Kalender einlesen kann.
function evTimes(e) {
  const d = e.date.replace(/-/g, '');
  if (!e.time) { const n = new Date(e.date + 'T12:00'); n.setDate(n.getDate() + 1); return [d, isoOf(n).replace(/-/g, ''), true]; }
  const [hh, mm] = e.time.split(':').map(Number);
  const endH = Math.min(23, hh + 1);
  return [d + 'T' + pad(hh) + pad(mm) + '00', d + 'T' + pad(endH) + pad(mm) + '00', false];
}
function evDesc(e) {
  const s = e.siteId && byId('sites', e.siteId);
  return [s ? 'Baustelle: ' + s.name + (addressLine(s) ? ', ' + addressLine(s) : '') : '', e.note || ''].filter(Boolean).join('\n');
}
function googleLink(e) {
  const [a, b] = evTimes(e);
  const s = e.siteId && byId('sites', e.siteId);
  const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: a + '/' + b, details: evDesc(e), ctz: 'Europe/Berlin' });
  if (s && addressLine(s)) q.set('location', addressLine(s));
  return 'https://calendar.google.com/calendar/render?' + q.toString();
}
function exportIcs() {
  const esc = t => String(t || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, m => '\\' + m);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Baustelle//DE', 'CALSCALE:GREGORIAN'];
  for (const e of data.events) {
    const [a, b, allDay] = evTimes(e);
    const s = e.siteId && byId('sites', e.siteId);
    lines.push('BEGIN:VEVENT', 'UID:' + e.id + '@baustelle', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
      allDay ? 'DTSTART;VALUE=DATE:' + a : 'DTSTART;TZID=Europe/Berlin:' + a,
      allDay ? 'DTEND;VALUE=DATE:' + b : 'DTEND;TZID=Europe/Berlin:' + b,
      'SUMMARY:' + esc(e.title), 'DESCRIPTION:' + esc(evDesc(e)));
    if (s && addressLine(s)) lines.push('LOCATION:' + esc(addressLine(s)));
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar' });
  saveBlob('baustelle-termine.ics', blob).then(() => toast('Datei gespeichert. Öffne sie, um sie in Google Kalender zu übernehmen.'));
}

// ---------- Wetter (Open-Meteo, ohne Konto) ----------
// Gesendet wird nur der Ortsname bzw. dessen Koordinaten, sonst nichts.
const WX_KEY = 'wetter';
function wxSettings() {
  try { return JSON.parse(localStorage.getItem(WX_KEY + ':ort')) || null; } catch (e) { return null; }
}
function weatherData() {
  try { const c = JSON.parse(localStorage.getItem(WX_KEY + ':daten')); return c ? c.days : null; } catch (e) { return null; }
}
async function loadWeather(force) {
  const st = wxSettings();
  if (!st || st.off || !st.lat) return false;
  let c = null;
  try { c = JSON.parse(localStorage.getItem(WX_KEY + ':daten')); } catch (e) { /* leer */ }
  if (!force && c && c.place === st.name && Date.now() - c.time < 3 * 3600e3) return false;
  try {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + st.lat.toFixed(2) + '&longitude=' + st.lon.toFixed(2) +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Europe%2FBerlin&forecast_days=16';
    const r = await fetch(url, { referrerPolicy: 'no-referrer', credentials: 'omit' });
    const j = await r.json();
    const days = {};
    j.daily.time.forEach((d, i) => { days[d] = { code: j.daily.weather_code[i], max: j.daily.temperature_2m_max[i], min: j.daily.temperature_2m_min[i], rain: j.daily.precipitation_probability_max ? j.daily.precipitation_probability_max[i] : null }; });
    localStorage.setItem(WX_KEY + ':daten', JSON.stringify({ place: st.name, time: Date.now(), days }));
    return true;
  } catch (e) { return false; }
}
function weatherNote() {
  const st = wxSettings();
  if (!st) return h('button', { class: 'wx-setup', onclick: openWeatherSettings }, wxIcon(2), h('span', {}, 'Wetter im Kalender anzeigen? Ort festlegen'));
  if (st.off) return null;
  return h('p', { class: 'small wx-src' }, 'Wetter für ' + st.name + ' (Open-Meteo)');
}
function openWeatherSettings() {
  const st = wxSettings() || {};
  const firstCity = (data.sites.find(s => s.city) || {}).city || '';
  const place = h('input', { value: st.name || firstCity, placeholder: 'z. B. Kitzingen' });
  const msg = h('p', { class: 'small' });
  const sheet = h('div', { class: 'sheet', onclick: e => { if (e.target === sheet) sheet.remove(); } },
    h('div', { class: 'sheet-inner' },
      h('h3', {}, 'Wetter im Kalender'),
      h('p', { class: 'small' }, 'Für das Wetter fragt die App beim kostenlosen Wetterdienst Open-Meteo nach. Dabei wird nur der Ort übermittelt, keine Baustellen, Namen oder andere Daten.'),
      field('Ort', place), msg,
      h('button', { class: 'btn', onclick: async () => {
        const q = place.value.trim();
        if (!q) return place.focus();
        msg.textContent = 'Suche Ort …';
        try {
          const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=de&countryCode=DE&name=' + encodeURIComponent(q), { referrerPolicy: 'no-referrer', credentials: 'omit' });
          const j = await r.json();
          const g = j.results && j.results[0];
          if (!g) { msg.textContent = 'Ort nicht gefunden.'; return; }
          localStorage.setItem(WX_KEY + ':ort', JSON.stringify({ name: g.name, lat: g.latitude, lon: g.longitude }));
          await loadWeather(true);
          sheet.remove(); toast('Wetter für ' + g.name); render();
        } catch (e) { msg.textContent = 'Keine Verbindung. Bitte später nochmal versuchen.'; }
      } }, 'Speichern'),
      h('button', { class: 'btn ghost', onclick: () => {
        localStorage.setItem(WX_KEY + ':ort', JSON.stringify({ off: true }));
        localStorage.removeItem(WX_KEY + ':daten');
        sheet.remove(); render();
      } }, 'Kein Wetter anzeigen'),
      h('button', { class: 'btn ghost', onclick: () => sheet.remove() }, 'Schließen')));
  document.body.append(sheet);
}
// Wettercodes (WMO) in Symbol und Text
function wxKind(code) {
  if (code <= 1) return 'sun';
  if (code === 2) return 'part';
  if (code === 3) return 'cloud';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  return 'rain';
}
function wxText(code) {
  return { sun: 'Sonnig', part: 'Teils bewölkt', cloud: 'Bewölkt', fog: 'Nebel', snow: 'Schnee', storm: 'Gewitter', rain: 'Regen' }[wxKind(code)];
}
const WX_SVG = {
  sun: '<circle cx="12" cy="12" r="4.5" fill="#f2b01e" stroke="#e09a00"/><path stroke="#e09a00" d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  part: '<circle cx="9" cy="9" r="3.5" fill="#f2b01e" stroke="#e09a00"/><path stroke="#e09a00" d="M9 2.5v1.5M2.5 9H4M4.4 4.4l1 1M13.6 4.4l-1 1"/><path d="M8 20h9a4 4 0 000-8 5 5 0 00-9.6 1.5A3.3 3.3 0 008 20z" fill="#fff" stroke="#6e6e6e"/>',
  cloud: '<path d="M7 19h10a4.5 4.5 0 000-9 6 6 0 00-11.4 2A3.5 3.5 0 007 19z" fill="#e6e6e6" stroke="#6e6e6e"/>',
  fog: '<path d="M7 14h10a4 4 0 000-8 5.5 5.5 0 00-10.5 1.8A3 3 0 007 14z" fill="#e6e6e6" stroke="#6e6e6e"/><path stroke="#6e6e6e" d="M4 17h16M6 20h12"/>',
  rain: '<path d="M7 15h10a4 4 0 000-8 5.5 5.5 0 00-10.5 1.8A3 3 0 007 15z" fill="#e6e6e6" stroke="#6e6e6e"/><path stroke="#2f6fde" d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/>',
  snow: '<path d="M7 15h10a4 4 0 000-8 5.5 5.5 0 00-10.5 1.8A3 3 0 007 15z" fill="#e6e6e6" stroke="#6e6e6e"/><path stroke="#6aa4e8" d="M8 18v3M6.5 19.5h3M15 18v3M13.5 19.5h3"/>',
  storm: '<path d="M7 14h10a4 4 0 000-8 5.5 5.5 0 00-10.5 1.8A3 3 0 007 14z" fill="#bdbdbd" stroke="#555"/><path d="M12 14l-2 4h3l-2 4" stroke="#e09a00" fill="none"/>',
};
function wxIcon(code) {
  const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  sv.setAttribute('viewBox', '0 0 24 24');
  sv.setAttribute('class', 'wxi');
  sv.innerHTML = WX_SVG[wxKind(code)];
  return sv;
}
