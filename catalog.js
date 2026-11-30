'use strict';
// Material-Katalog für Zimmerei und Holzbau.
// Jeder Artikel wird Schritt für Schritt über Knöpfe ausgewählt, am Ende werden Maße und Menge eingetippt.

// ---------- Symbole (Strichzeichnungen, 48 x 48) ----------
const CI = {
  // Kategorien
  holz: '<rect x="7" y="16" width="34" height="18" rx="2"/><path d="M7 22h20M13 28h28M7 16l5-6h34l-5 6M41 34l5-6V10"/>',
  schraube: '<path d="M14 9h20l-6 7h-8z"/><path d="M20 16h8v17l-4 7-4-7z"/><path d="M20 20l8 3M20 24l8 3M20 28l8 3"/>',
  nagel: '<path d="M14 9h20v4H14z"/><path d="M22 13h4v25l-2 4-2-4z"/>',
  verbinder: '<path d="M10 8v30h30"/><path d="M16 8v24h24"/><path d="M10 8h6M40 32v6"/><circle cx="13" cy="16" r="1.4"/><circle cx="13" cy="25" r="1.4"/><circle cx="24" cy="35" r="1.4"/><circle cx="33" cy="35" r="1.4"/>',
  bolzen: '<path d="M18 6h12v36H18z"/><path d="M18 10h12M18 14h12M18 18h12M18 22h12M18 26h12M18 30h12M18 34h12M18 38h12"/><path d="M13 22h22v8H13z" fill="#fff"/>',
  folie: '<path d="M10 14a6 6 0 0112 0v24a6 6 0 01-12 0z"/><path d="M16 8h22v30H16"/><path d="M22 14h12M22 20h12M22 26h12"/>',
  eigene: '<path d="M24 8l4.7 9.6 10.6 1.5-7.7 7.5 1.8 10.5L24 32.1l-9.4 5 1.8-10.5-7.7-7.5 10.6-1.5z"/>',
  // Schraubenköpfe (Seitenansicht)
  senkkopf: '<path d="M10 12h28l-10 10H20z"/><path d="M20 22h8v20h-8z"/>',
  linsenkopf: '<path d="M10 18c0-6 28-6 28 0l-10 4H20z"/><path d="M20 22h8v20h-8z"/>',
  tellerkopf: '<path d="M6 14c0-3 36-3 36 0v3H6z"/><path d="M20 17h8v25h-8z"/>',
  sechskant: '<path d="M11 10h26v10H11z"/><path d="M20 10v10M28 10v10"/><path d="M20 20h8v22h-8z"/>',
  zylinderkopf: '<path d="M15 10h18v10H15z"/><path d="M20 20h8v22h-8z"/>',
  // Gewinde
  vollgewinde: '<path d="M14 6h20l-6 6h-8z"/><path d="M20 12h8v28l-4 4-4-4z"/><path d="M20 15l8 3M20 19l8 3M20 23l8 3M20 27l8 3M20 31l8 3M20 35l8 3"/>',
  teilgewinde: '<path d="M14 6h20l-6 6h-8z"/><path d="M20 12h8v28l-4 4-4-4z"/><path d="M20 27l8 3M20 31l8 3M20 35l8 3"/>',
  distanz: '<path d="M14 6h20l-6 6h-8z"/><path d="M20 12h8v28l-4 4-4-4z"/><path d="M20 14l8 3M20 18l8 3M20 31l8 3M20 35l8 3"/><path d="M14 25h20" stroke-dasharray="2 2"/>',
  // Holz-Güten
  kvh: '<rect x="8" y="12" width="32" height="24" rx="1"/><path d="M14 18c6 2 14 2 20 0M14 24c6 2 14 2 20 0M14 30c6 2 14 2 20 0"/>',
  bsh: '<rect x="8" y="8" width="32" height="32" rx="1"/><path d="M8 14h32M8 20h32M8 26h32M8 32h32"/>',
  duo: '<rect x="8" y="10" width="32" height="28" rx="1"/><path d="M8 24h32"/>',
  trio: '<rect x="8" y="8" width="32" height="32" rx="1"/><path d="M8 18.7h32M8 29.3h32"/>',
  saegerau: '<path d="M8 13l3-1 3 1 3-1 3 1 3-1 3 1 3-1 3 1 3-1 3 1v23l-3 1-3-1-3 1-3-1-3 1-3-1-3 1-3-1-3 1-3-1z"/>',
  // Holz-Arten
  kantholz: '<path d="M8 20l10-8h24l-10 8z"/><path d="M8 20h24v16H8z"/><path d="M32 20l10-8v16l-10 8"/>',
  latte: '<path d="M4 26l6-4h38l-6 4z"/><path d="M4 26h38v6H4z"/>',
  brett: '<path d="M4 24l8-6h36l-8 6z"/><path d="M4 24h36v4H4z"/><path d="M12 21h24"/>',
  platte: '<path d="M8 14h32v24H8z"/><path d="M8 14l6-5h32l-6 5M40 38l6-5V9"/><path d="M14 20l4 3M24 26l5 2M15 31l3-2M31 19l3 2"/>',
  // Verbinder
  winkel: '<path d="M10 8v30h30"/><path d="M16 8v24h24"/><path d="M10 8h6M40 32v6"/><circle cx="13" cy="16" r="1.4"/><circle cx="13" cy="25" r="1.4"/><circle cx="24" cy="35" r="1.4"/><circle cx="33" cy="35" r="1.4"/>',
  balkenschuh: '<path d="M8 8h8v30h16V8h8"/><path d="M16 38v-6h16v6"/><circle cx="12" cy="16" r="1.4"/><circle cx="36" cy="16" r="1.4"/><circle cx="12" cy="26" r="1.4"/><circle cx="36" cy="26" r="1.4"/>',
  lochplatte: '<rect x="8" y="10" width="32" height="28" rx="1"/><circle cx="15" cy="17" r="1.6"/><circle cx="24" cy="17" r="1.6"/><circle cx="33" cy="17" r="1.6"/><circle cx="15" cy="24" r="1.6"/><circle cx="24" cy="24" r="1.6"/><circle cx="33" cy="24" r="1.6"/><circle cx="15" cy="31" r="1.6"/><circle cx="24" cy="31" r="1.6"/><circle cx="33" cy="31" r="1.6"/>',
  lochband: '<path d="M4 20h40v8H4z"/><circle cx="10" cy="24" r="1.4"/><circle cx="18" cy="24" r="1.4"/><circle cx="26" cy="24" r="1.4"/><circle cx="34" cy="24" r="1.4"/><circle cx="42" cy="24" r="1.2"/>',
  sparrenpfette: '<path d="M14 8v26c0 3 2 5 5 5h15"/><path d="M14 8h6v24h14v7"/><circle cx="17" cy="15" r="1.3"/><circle cx="17" cy="23" r="1.3"/><circle cx="26" cy="35.5" r="1.3"/>',
  stuetzenfuss: '<path d="M18 6h12v18H18z"/><path d="M24 24v10"/><path d="M12 34h24v4H12z"/><path d="M20 30h8"/>',
  // Nägel
  ankernagel: '<path d="M14 9h20v4H14z"/><path d="M22 13h4v25l-2 4-2-4z"/><path d="M22 17h4M22 21h4M22 25h4M22 29h4"/>',
  coil: '<circle cx="24" cy="24" r="14"/><circle cx="24" cy="24" r="8"/><path d="M24 10v6M24 32v6M10 24h6M32 24h6"/>',
  streifen: '<path d="M8 10h6v28H8zM18 10h6v28h-6zM28 10h6v28h-6zM38 10h4v28h-4"/><path d="M6 18h38"/>',
  drahtstift: '<path d="M18 9h12v3H18z"/><path d="M23 12h2v27l-1 3-1-3z"/>',
  // Bolzen
  gewindestange: '<path d="M18 4h12v40H18z"/><path d="M18 8h12M18 12h12M18 16h12M18 20h12M18 24h12M18 28h12M18 32h12M18 36h12M18 40h12"/>',
  mutter: '<path d="M24 8l13.9 8v16L24 40l-13.9-8V16z"/><circle cx="24" cy="24" r="7"/>',
  scheibe: '<circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="7"/>',
  stabduebel: '<path d="M10 18h28a6 6 0 010 12H10a6 6 0 010-12z"/>',
  // Folien
  rolle: '<path d="M10 14a6 6 0 0112 0v24a6 6 0 01-12 0z"/><path d="M16 8h22v30H16"/>',
  klebeband: '<circle cx="24" cy="24" r="15"/><circle cx="24" cy="24" r="7"/>',
};

const o = (v, l, ic, big) => ({ v, l, icon: ic, big });
const sizes = arr => arr.map(n => o(String(n), n + ' mm', null, String(n)));

// Breiten und Höhen nach den üblichen KVH- und BSH-Lagerquerschnitten
const HOLZ_BREITEN = [60, 80, 100, 120, 140, 160, 180, 200];
const HOLZ_HOEHEN = [60, 80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300, 320, 360, 400];

const CATALOG = [
  {
    id: 'holz', l: 'Holz', icon: 'holz', unit: 'Stück', units: ['Stück', 'lfm', 'm²', 'm³', 'Paket'],
    steps: [
      { key: 'art', q: 'Was für Holz?', opts: [o('kantholz', 'Kantholz / Balken', 'kantholz'), o('latte', 'Latten', 'latte'), o('brett', 'Bretter / Bohlen', 'brett'), o('platte', 'Platten', 'platte')] },
      // Kantholz: Breite, Höhe, Güte
      { key: 'b', q: 'Querschnitt: Breite', when: s => s.art === 'kantholz', opts: () => sizes(HOLZ_BREITEN) },
      { key: 'h', q: 'Querschnitt: Höhe', when: s => s.art === 'kantholz',
        opts: s => HOLZ_HOEHEN.filter(n => n >= Number(s.b)).map(n => ({ v: String(n), l: s.b + ' x ' + n + ' mm', rect: [Number(s.b), n] })) },
      { key: 'guete', q: 'Welche Güte?', when: s => s.art === 'kantholz', opts: [
        o('KVH NSi', 'KVH NSi (nicht sichtbar)', 'kvh'), o('KVH Si', 'KVH Si (sichtbar)', 'kvh'),
        o('BSH GL24h', 'BSH GL24h', 'bsh'), o('BSH GL24h Si', 'BSH GL24h sichtbar', 'bsh'),
        o('Duobalken', 'Duobalken', 'duo'), o('Triobalken', 'Triobalken', 'trio'),
        o('Bauholz sägerau', 'Bauholz sägerau (S10)', 'saegerau')] },
      // Latten
      { key: 'typ', q: 'Welche Latte?', when: s => s.art === 'latte', opts: [o('Dachlatte', 'Dachlatte', 'latte'), o('Konterlatte', 'Konterlatte', 'latte'), o('Traglatte', 'Traglatte', 'latte')] },
      { key: 'qs', q: 'Querschnitt', when: s => s.art === 'latte', opts: () => ['24 x 48', '30 x 50', '40 x 60', '30 x 60', '40 x 80', '50 x 80'].map(x => o(x, x + ' mm', null, x)) },
      { key: 'beh', q: 'Behandlung', when: s => s.art === 'latte', opts: [o('unbehandelt', 'unbehandelt', 'saegerau'), o('imprägniert', 'imprägniert', 'kvh')] },
      // Bretter / Bohlen
      { key: 'typ', q: 'Was genau?', when: s => s.art === 'brett', opts: [o('Schalbrett', 'Schalbrett sägerau', 'brett'), o('Rauspund', 'Rauspund', 'brett'), o('Hobeldiele', 'Hobeldiele / Nut-Feder', 'brett'), o('Bohle', 'Bohle', 'brett'), o('Rhombusleiste', 'Rhombusleiste', 'latte'), o('Stülpschalung', 'Stülpschalung', 'brett')] },
      { key: 'd', q: 'Stärke', when: s => s.art === 'brett', opts: () => sizes([19, 21, 22, 24, 27, 28, 30, 40, 45, 50, 60]) },
      { key: 'b', q: 'Breite', when: s => s.art === 'brett', opts: () => sizes([68, 96, 100, 116, 120, 140, 146, 160, 180, 200, 240]) },
      // Platten
      { key: 'typ', q: 'Welche Platte?', when: s => s.art === 'platte', opts: [o('OSB/3', 'OSB/3', 'platte'), o('Spanplatte P5', 'Spanplatte P5 (Verlegeplatte)', 'platte'), o('Sperrholz', 'Sperrholz / Multiplex', 'bsh'), o('DWD', 'DWD / MDF-Unterdeckplatte', 'platte'), o('Holzfaserplatte', 'Holzfaser-Dämmplatte', 'platte'), o('3-Schicht-Platte', '3-Schicht-Platte', 'trio'), o('Gipsfaserplatte', 'Gipsfaserplatte', 'platte')] },
      { key: 'd', q: 'Stärke', when: s => s.art === 'platte', opts: () => sizes([12, 15, 16, 18, 19, 22, 25, 27, 35, 40, 60, 80, 100]) },
    ],
    inputs: s => s.art === 'platte'
      ? [{ key: 'fmt', label: 'Format (optional, z. B. 2500 x 1250)', type: 'text' }]
      : [{ key: 'len', label: 'Länge in m', type: 'num', required: true, placeholder: 'z. B. 5,00' }],
    text: s => {
      if (s.art === 'kantholz') return { name: s.guete + ' ' + s.b + ' x ' + s.h + ' mm', spec: ['Kantholz', s.len ? 'Länge ' + s.len + ' m' : ''] };
      if (s.art === 'latte') return { name: s.typ + ' ' + s.qs + ' mm', spec: [s.beh, s.len ? 'Länge ' + s.len + ' m' : ''] };
      if (s.art === 'brett') return { name: s.typ + ' ' + s.d + ' x ' + s.b + ' mm', spec: [s.len ? 'Länge ' + s.len + ' m' : ''] };
      return { name: s.typ + ' ' + s.d + ' mm', spec: [s.fmt ? 'Format ' + s.fmt : ''] };
    },
  },
  {
    id: 'schrauben', l: 'Schrauben', icon: 'schraube', unit: 'Stück', units: ['Stück', 'Paket', 'Karton'],
    steps: [
      { key: 'mat', q: 'Welches Material?', opts: [o('verzinkt', 'verzinkt (gelb/blau)', null, 'Zn'), o('Edelstahl A2', 'Edelstahl A2', null, 'A2'), o('Edelstahl A4', 'Edelstahl A4', null, 'A4')] },
      { key: 'kopf', q: 'Welcher Kopf?', opts: [o('Senkkopf', 'Senkkopf', 'senkkopf'), o('Linsenkopf', 'Linsenkopf', 'linsenkopf'), o('Tellerkopf', 'Tellerkopf', 'tellerkopf'), o('Sechskantkopf', 'Sechskantkopf', 'sechskant'), o('Zylinderkopf', 'Zylinderkopf', 'zylinderkopf')] },
      { key: 'gew', q: 'Welches Gewinde?', opts: [o('Teilgewinde', 'Teilgewinde', 'teilgewinde'), o('Vollgewinde', 'Vollgewinde', 'vollgewinde'), o('Distanzschraube', 'Distanzschraube', 'distanz')] },
      { key: 'd', q: 'Durchmesser', opts: () => ['3,5', '4', '4,5', '5', '6', '8', '10', '12'].map(x => o(x, 'Ø ' + x + ' mm', null, x)) },
    ],
    inputs: () => [{ key: 'len', label: 'Länge in mm', type: 'num', required: true, placeholder: 'z. B. 120' }],
    text: s => ({ name: 'Schraube ' + s.d + ' x ' + s.len + ' mm', spec: [s.mat, s.kopf, s.gew] }),
  },
  {
    id: 'naegel', l: 'Nägel', icon: 'nagel', unit: 'Paket', units: ['Paket', 'Stück', 'kg', 'Karton'],
    steps: [
      { key: 'typ', q: 'Was für Nägel?', opts: [o('Kammnagel', 'Kammnagel / Ankernagel', 'ankernagel'), o('Coilnagel', 'Coilnägel', 'coil'), o('Streifennagel', 'Streifennägel', 'streifen'), o('Drahtstift', 'Drahtstifte', 'drahtstift')] },
      { key: 'mat', q: 'Welches Material?', opts: [o('blank', 'blank', null, 'blank'), o('verzinkt', 'verzinkt', null, 'Zn'), o('Edelstahl', 'Edelstahl', null, 'A2')] },
      { key: 'm', q: 'Größe', opts: s => (s.typ === 'Kammnagel' ? ['4,0 x 35', '4,0 x 40', '4,0 x 50', '4,0 x 60', '4,0 x 75', '4,0 x 100', '6,0 x 60', '6,0 x 80', '6,0 x 100']
        : s.typ === 'Drahtstift' ? ['2,2 x 45', '2,5 x 55', '3,1 x 70', '3,4 x 90', '4,2 x 120', '5,5 x 160']
          : ['2,5 x 50', '2,8 x 50', '2,8 x 65', '2,8 x 75', '3,1 x 80', '3,1 x 90', '3,4 x 100']).map(x => o(x, x + ' mm', null, x)) },
    ],
    inputs: () => [],
    text: s => ({ name: s.typ + ' ' + s.m + ' mm', spec: [s.mat] }),
  },
  {
    id: 'verbinder', l: 'Verbinder', icon: 'verbinder', unit: 'Stück', units: ['Stück', 'Paket'],
    steps: [
      { key: 'typ', q: 'Welcher Verbinder?', opts: [o('Winkelverbinder', 'Winkelverbinder', 'winkel'), o('Balkenschuh', 'Balkenschuh', 'balkenschuh'), o('Lochplatte', 'Lochplatte', 'lochplatte'), o('Lochband', 'Lochband', 'lochband'), o('Sparrenpfettenanker', 'Sparrenpfettenanker', 'sparrenpfette'), o('Stützenfuß', 'Stützenfuß', 'stuetzenfuss')] },
      { key: 'mat', q: 'Ausführung', opts: [o('verzinkt', 'feuerverzinkt', null, 'Zn'), o('Edelstahl', 'Edelstahl', null, 'A2')] },
    ],
    inputs: s => [{ key: 'gr', label: s.typ === 'Lochband' ? 'Breite x Stärke, Rollenlänge (z. B. 40 x 2,0, 25 m)' : 'Größe (z. B. 90 x 90 x 65)', type: 'text' }],
    text: s => ({ name: s.typ + (s.gr ? ' ' + s.gr : ''), spec: [s.mat] }),
  },
  {
    id: 'bolzen', l: 'Bolzen & Gewinde', icon: 'bolzen', unit: 'Stück', units: ['Stück', 'Paket'],
    steps: [
      { key: 'typ', q: 'Was genau?', opts: [o('Gewindestange', 'Gewindestange', 'gewindestange'), o('Sechskantschraube', 'Sechskantschraube', 'sechskant'), o('Mutter', 'Mutter', 'mutter'), o('Unterlegscheibe', 'U-Scheibe', 'scheibe'), o('Stabdübel', 'Stabdübel', 'stabduebel')] },
      { key: 'mat', q: 'Material', opts: [o('verzinkt', 'verzinkt', null, 'Zn'), o('Edelstahl A2', 'Edelstahl A2', null, 'A2'), o('Edelstahl A4', 'Edelstahl A4', null, 'A4'), o('blank', 'blank', null, 'blank')] },
      { key: 'm', q: 'Größe', opts: s => (s.typ === 'Stabdübel' ? ['8', '10', '12', '16', '20', '24'].map(x => o('Ø ' + x, 'Ø ' + x + ' mm', null, x)) : ['M8', 'M10', 'M12', 'M16', 'M20', 'M24'].map(x => o(x, x, null, x))) },
    ],
    inputs: s => (s.typ === 'Mutter' || s.typ === 'Unterlegscheibe') ? [] : [{ key: 'len', label: 'Länge in mm', type: 'num', required: true, placeholder: s.typ === 'Gewindestange' ? 'z. B. 1000' : 'z. B. 160' }],
    text: s => ({ name: s.typ + ' ' + s.m + (s.len ? ' x ' + s.len + ' mm' : ''), spec: [s.mat] }),
  },
  {
    id: 'folien', l: 'Folien & Bänder', icon: 'folie', unit: 'Rolle', units: ['Rolle', 'Stück', 'm²'],
    steps: [
      { key: 'typ', q: 'Was genau?', opts: [o('Dampfbremse', 'Dampfbremse', 'rolle'), o('Unterdeckbahn', 'Unterdeckbahn', 'rolle'), o('Fassadenbahn', 'Fassadenbahn', 'rolle'), o('Klebeband', 'Klebeband innen', 'klebeband'), o('Klebeband außen', 'Klebeband außen', 'klebeband'), o('Kompriband', 'Kompriband', 'klebeband')] },
    ],
    inputs: () => [{ key: 'gr', label: 'Größe / Typ (optional, z. B. 1,5 x 50 m)', type: 'text' }],
    text: s => ({ name: s.typ + (s.gr ? ' ' + s.gr : ''), spec: [] }),
  },
];
