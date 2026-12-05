'use strict';
// ====================== Pläne pro Baustelle ======================
// Pläne (PDF oder Foto) mit eigenem Namen und Datum. Liste nach Datum, neueste oben, mit Suche.
let planSearch = '';
let pendingPlan = null; // gerade gewählte Datei, bis der Plan gespeichert ist

function tabPlans(s, main) {
  const all = forSite('plans', s.id).sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.created - a.created);
  const listBox = h('div');
  const fill = () => {
    listBox.textContent = '';
    const q = planSearch.trim().toLowerCase();
    const list = q ? all.filter(p => ((p.name || '') + ' ' + (p.note || '')).toLowerCase().includes(q)) : all;
    if (!list.length) {
      listBox.append(h('div', { class: 'empty' }, all.length ? 'Kein Plan gefunden.' : 'Noch keine Pläne.', h('br'), all.length ? '' : 'Tippe unten auf „Plan“, um ein PDF oder Foto zu speichern.'));
      return;
    }
    let cur = null, box = null;
    for (const p of list) {
      const m = (p.date || '').slice(0, 7) || 'ohne';
      if (m !== cur) {
        cur = m;
        listBox.append(h('div', { class: 'month' }, h('span', {}, m === 'ohne' ? 'Ohne Datum' : monthLabel(p.date)), h('span', {})));
        box = h('div', { class: 'box' }); listBox.append(box);
      }
      const f = p.fileId && byId('files', p.fileId);
      box.append(h('div', { class: 'entry', onclick: () => go('site/' + s.id + '/plan/' + p.id) },
        h('span', { class: 'inv-ico' }, icon(f && f.mime === 'application/pdf' ? 'doc' : 'cam')),
        h('div', { class: 'txt' },
          h('div', { class: 'date-row' }, h('span', { class: 'date' }, p.name || 'Plan')),
          h('div', { class: 'det' }, [p.date ? fmtDate(p.date) : null, p.note || null].filter(Boolean).join(' · '))),
        h('button', { class: 'icon-btn', 'aria-label': 'Plan teilen', onclick: e => { e.stopPropagation(); sharePlan(p); } }, icon('share'))));
    }
  };
  if (all.length) {
    const search = h('input', { type: 'search', placeholder: 'Plan suchen', value: planSearch, oninput: e => { planSearch = e.target.value; fill(); } });
    main.append(h('div', { class: 'search' }, icon('search'), search));
  }
  main.append(listBox);
  fill();
  const file = h('input', { type: 'file', accept: 'application/pdf,image/*', hidden: true });
  file.addEventListener('change', () => { const f = file.files[0]; file.value = ''; if (f) { pendingPlan = f; go('site/' + s.id + '/plan/new'); } });
  app.append(file, h('button', { class: 'fab', onclick: () => file.click() }, icon('plus'), 'Plan'));
}

// Fotos von Plänen in hoher Auflösung behalten, damit man Maße noch lesen kann
async function storePlanFile(file) {
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  if (isPdf) return { mime: 'application/pdf', name: file.name, blob: file.slice(0, file.size, 'application/pdf') };
  const img = await loadImage(file);
  return { mime: 'image/jpeg', name: file.name || 'Plan.jpg', blob: await toBlob(canvasFromImage(img, 3000), 'image/jpeg', 0.88) };
}
function planFile(p) {
  const f = p.fileId && byId('files', p.fileId);
  if (!f) return null;
  return new File([f.blob], (safeName(p.name) || 'Plan') + (p.date ? '_' + p.date : '') + extOf(f.mime), { type: f.mime });
}
async function sharePlan(p) {
  const s = byId('sites', p.siteId);
  const f = planFile(p);
  const text = letterheadText() + 'Plan: ' + (p.name || 'Plan') + (p.date ? ' (' + fmtDate(p.date) + ')' : '') + (s ? '\nBaustelle: ' + s.name : '');
  if (!f) return toast('Kein Dokument vorhanden');
  if (NATIVE) { NATIVE.share(await filesToJson([f]), text, 'Plan ' + (p.name || '')); return; }
  try {
    if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], text, title: p.name || 'Plan' });
    else { await saveBlob(f.name, f); toast('Plan gespeichert (Downloads)'); }
  } catch (e) { if (e && e.name !== 'AbortError') toast('Teilen nicht möglich'); }
}

function viewPlan(siteId, id) {
  const s = byId('sites', siteId);
  const p = id === 'new' ? null : byId('plans', id);
  if (id !== 'new' && !p) return go('site/' + siteId + '/plaene', true);
  if (!p && !pendingPlan) return go('site/' + siteId + '/plaene', true);
  const main = subPage(p ? (p.name || 'Plan') : 'Neuer Plan', s.name);
  const form = h('form', { class: 'form' });
  const name = h('input', { placeholder: 'z. B. Grundriss EG, Statik Dach', required: true });
  const date = h('input', { type: 'date' });
  const note = h('input', { placeholder: 'optional, z. B. Index B, Architekt' });
  const base = pendingPlan && !p ? pendingPlan.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_]+/g, ' ').trim() : '';
  name.value = p ? p.name || '' : (/^(IMG|PXL|DSC|Screenshot|image|scan)/i.test(base) ? '' : base);
  date.value = p ? p.date || '' : todayISO();
  note.value = p ? p.note || '' : '';
  form.append(formCard('Plan', 'doc', field('Name des Plans', name), field('Datum', date), field('Notiz', note)),
    h('button', { class: 'btn', type: 'submit' }, icon('save'), 'Speichern'));
  const docBox = h('div');
  let file = null;
  if (p) {
    main.append(waBtn(async () => { const pf = planFile(p); const st = byId('sites', p.siteId); shareWhatsApp(pf ? [pf] : [], letterheadText() + 'Plan: ' + (p.name || 'Plan') + (p.date ? ' (' + fmtDate(p.date) + ')' : '') + (st ? '\nBaustelle: ' + st.name : '')); }),
      h('button', { class: 'btn ghost mt', type: 'button', onclick: () => sharePlan(p) }, icon('share'), 'Plan teilen'), h('div', { class: 'mt' }));
  }
  main.append(form, docBox);
  if (p) {
    const f = p.fileId && byId('files', p.fileId);
    if (f) docBox.append(h('div', { class: 'section-title' }, 'Plan'), docPreview(f.blob, f.mime),
      h('button', { class: 'btn ghost mt', type: 'button', onclick: () => { const pf = planFile(p); saveBlob(pf.name, pf); } }, icon('doc'), 'Plan speichern'));
    docBox.append(h('button', { class: 'btn danger mt', type: 'button', onclick: async () => {
      if (!confirm('Plan „' + (p.name || 'Plan') + '“ löschen?')) return;
      if (p.fileId) await remove('files', p.fileId);
      await remove('plans', p.id); toast('Gelöscht'); back();
    } }, icon('trash'), 'Plan löschen'));
  } else {
    docBox.append(h('p', { class: 'small' }, 'Lade Vorschau …'));
    storePlanFile(pendingPlan).then(d => { file = d; docBox.textContent = ''; docBox.append(h('div', { class: 'section-title' }, 'Plan'), docPreview(d.blob, d.mime)); })
      .catch(() => { file = { mime: pendingPlan.type || 'application/octet-stream', name: pendingPlan.name, blob: pendingPlan }; docBox.textContent = ''; });
    if (!name.value) name.focus();
  }
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    if (!name.value.trim()) { name.focus(); return; }
    if (!p && !file) { toast('Einen Moment, der Plan wird noch geladen'); return; }
    const obj = p ? { ...p } : { id: newId(), siteId };
    if (!p) obj.fileId = (await save('files', { id: newId(), mime: file.mime, name: file.name, blob: file.blob })).id;
    Object.assign(obj, { name: name.value.trim(), date: date.value, note: note.value.trim() });
    await save('plans', obj);
    pendingPlan = null;
    toast('Plan gespeichert');
    back();
  });
}
