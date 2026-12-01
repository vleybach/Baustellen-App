'use strict';
// Material-Katalog: Zimmerei/Holzbau und andere Gewerke.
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
  metrisch: '<path d="M14 6h20v8H14z"/><path d="M20 6v8M28 6v8"/><path d="M20 14h8v28h-8z"/><path d="M20 18h8M20 22h8M20 26h8M20 30h8M20 34h8M20 38h8"/>',
  schloss: '<path d="M8 16c0-8 32-8 32 0z"/><path d="M20 16h8v4h-8z"/><path d="M20 20h8v22h-8z"/><path d="M20 30h8M20 34h8M20 38h8"/>',
  gewindestift: '<path d="M18 8h12v32H18z"/><path d="M18 12h12M18 16h12M18 20h12M18 24h12M18 28h12M18 32h12M18 36h12"/><path d="M21 8l3 3 3-3"/>',
  hutmutter: '<path d="M12 26h24v10H12z"/><path d="M20 26v10M28 26v10"/><path d="M14 26c0-12 20-12 20 0"/>',
  stabduebel: '<path d="M10 18h28a6 6 0 010 12H10a6 6 0 010-12z"/>',
  // Folien
  rolle: '<path d="M10 14a6 6 0 0112 0v24a6 6 0 01-12 0z"/><path d="M16 8h22v30H16"/>',
  klebeband: '<circle cx="24" cy="24" r="15"/><circle cx="24" cy="24" r="7"/>',
  // Andere Gewerke
  elektro: '<path d="M27 4L11 27h11l-3 17 18-25H25z"/>',
  sanitaer: '<path d="M8 14h18v8H8z"/><path d="M26 16h8a6 6 0 016 6v4h-8v-2a2 2 0 00-2-2h-4"/><path d="M14 14V8h6v6"/><path d="M36 32c-2 3-3 5-3 6a3 3 0 006 0c0-1-1-3-3-6z"/>',
  heizung: '<rect x="8" y="12" width="32" height="24" rx="3"/><path d="M16 12v24M24 12v24M32 12v24M12 36v5M36 36v5M40 18h4"/>',
  trockenbau: '<path d="M8 8h22v32H8z"/><path d="M34 8h6v32h-6"/><circle cx="13" cy="14" r="1.3"/><circle cx="13" cy="24" r="1.3"/><circle cx="13" cy="34" r="1.3"/><circle cx="25" cy="14" r="1.3"/><circle cx="25" cy="24" r="1.3"/><circle cx="25" cy="34" r="1.3"/>',
  maler: '<rect x="8" y="8" width="28" height="10" rx="3"/><path d="M36 13h4v9H24v6"/><path d="M21 28h6v14h-6z"/>',
  fliesen: '<rect x="8" y="8" width="32" height="32" rx="1"/><path d="M8 19h32M8 29h32M19 8v32M29 8v32"/>',
  maurer: '<path d="M6 10h36v28H6z"/><path d="M6 19h36M6 28h36M18 10v9M30 10v9M12 19v9M24 19v9M36 19v9M18 28v10M30 28v10"/>',
  dach: '<path d="M4 26L24 8l20 18"/><path d="M10 22v18h28V22"/><path d="M20 40V30h8v10"/>',
  daemmung: '<path d="M8 10h32M8 38h32"/><path d="M8 24c3-10 6-10 8 0s5 10 8 0 5-10 8 0 5 10 8 0"/>',
  duebel: '<path d="M14 20h20l4 4-4 4H14z"/><path d="M19 20v8M24 20v8M29 20v8"/><path d="M5 24h9"/>',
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
    id: 'bolzen', l: 'Metrische Schrauben', icon: 'metrisch', unit: 'Stück', units: ['Stück', 'Paket', 'Karton', 'kg'],
    steps: [
      { key: 'typ', q: 'Was genau?', opts: [
        o('Sechskantschraube', 'Sechskant­schraube', 'sechskant'), o('Zylinderschraube', 'Zylinder­schraube Innensechskant', 'zylinderkopf'),
        o('Senkschraube', 'Senk­schraube Innensechskant', 'senkkopf'), o('Linsenkopfschraube', 'Linsenkopf Innensechskant', 'linsenkopf'),
        o('Schlossschraube', 'Schloss­schraube (Flachrund­kopf)', 'schloss'), o('Gewindestift', 'Gewinde­stift (Madenschraube)', 'gewindestift'),
        o('Gewindestange', 'Gewinde­stange', 'gewindestange'), o('Sechskantmutter', 'Sechskant­mutter', 'mutter'),
        o('Stoppmutter', 'Stopp­mutter (selbst­sichernd)', 'mutter'), o('Hutmutter', 'Hut­mutter', 'hutmutter'),
        o('Unterlegscheibe', 'U-Scheibe', 'scheibe'), o('Karosseriescheibe', 'Karosserie­scheibe (groß)', 'scheibe'),
        o('Holzbauscheibe', 'Scheibe für Holzbau', 'scheibe'), o('Stabdübel', 'Stab­dübel', 'stabduebel')] },
      { key: 'gew', q: 'Welches Gewinde?', when: s => s.typ === 'Sechskantschraube', opts: [o('Vollgewinde', 'Vollgewinde', 'vollgewinde'), o('Teilgewinde', 'Teilgewinde', 'teilgewinde')] },
      { key: 'mat', q: 'Material / Festigkeit', when: s => s.typ !== 'Stabdübel', opts: s => (/mutter|scheibe/i.test(s.typ)
        ? [o('verzinkt', 'galv. verzinkt', null, 'Zn'), o('feuerverzinkt', 'feuer­verzinkt', null, 'tZn'), o('Edelstahl A2', 'Edelstahl A2', null, 'A2'), o('Edelstahl A4', 'Edelstahl A4', null, 'A4')]
        : [o('8.8 verzinkt', '8.8 galv. verzinkt', null, '8.8'), o('8.8 feuerverzinkt', '8.8 feuer­verzinkt', null, '8.8 tZn'), o('4.6 verzinkt', '4.6 verzinkt', null, '4.6'),
          o('10.9 schwarz', '10.9 blank / schwarz', null, '10.9'), o('Edelstahl A2-70', 'Edelstahl A2', null, 'A2'), o('Edelstahl A4-70', 'Edelstahl A4', null, 'A4')]) },
      { key: 'smat', q: 'Material', when: s => s.typ === 'Stabdübel', opts: [o('blank', 'blank (S235)', null, 'blank'), o('verzinkt', 'verzinkt', null, 'Zn'), o('Edelstahl A4', 'Edelstahl A4', null, 'A4')] },
      { key: 'm', q: 'Gewinde-Größe', opts: s => (s.typ === 'Stabdübel' ? ['6', '8', '10', '12', '16', '20', '24'].map(x => o('Ø ' + x, 'Ø ' + x + ' mm', null, x))
        : (s.typ === 'Gewindestift' ? ['M3', 'M4', 'M5', 'M6', 'M8', 'M10', 'M12'] : s.typ === 'Linsenkopfschraube' ? ['M3', 'M4', 'M5', 'M6', 'M8', 'M10', 'M12']
          : ['M3', 'M4', 'M5', 'M6', 'M8', 'M10', 'M12', 'M14', 'M16', 'M20', 'M24', 'M27', 'M30']).map(x => o(x, x, null, x))) },
    ],
    inputs: s => /mutter|scheibe/i.test(s.typ) ? [] : [{ key: 'len', label: 'Länge in mm', type: 'num', required: true, placeholder: s.typ === 'Gewindestange' ? 'z. B. 1000' : 'z. B. 60' }],
    text: s => {
      const DIN = { Sechskantschraube: s.gew === 'Teilgewinde' ? 'ISO 4014 (DIN 931)' : 'ISO 4017 (DIN 933)', Zylinderschraube: 'ISO 4762 (DIN 912)', Senkschraube: 'ISO 10642 (DIN 7991)',
        Linsenkopfschraube: 'ISO 7380', Schlossschraube: 'DIN 603', Gewindestift: 'ISO 4026 (DIN 913)', Gewindestange: 'DIN 976', Sechskantmutter: 'ISO 4032 (DIN 934)',
        Stoppmutter: 'ISO 10511 (DIN 985)', Hutmutter: 'DIN 1587', Unterlegscheibe: 'ISO 7089 (DIN 125)', Karosseriescheibe: 'DIN 9021', Holzbauscheibe: 'DIN 440 / DIN 436', Stabdübel: '' };
      return { name: s.typ + ' ' + s.m + (s.len ? ' x ' + s.len + ' mm' : ''), spec: [DIN[s.typ], s.gew, s.mat || s.smat] };
    },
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

// ---------- Andere Gewerke ----------
// Aufbau: Bereich -> Artikel -> (wenn üblich) Größe -> optionaler Zusatz -> Menge.
// Artikel: [Name, Einheit, Größen]
const T = (name, unit, sz) => [name, unit || 'Stück', sz || null];
const ALL_UNITS = ['Stück', 'm', 'm²', 'm³', 'lfm', 'Rolle', 'Paket', 'Karton', 'Sack', 'Eimer', 'Kartusche', 'Dose', 'kg', 't', 'l', 'Satz'];
function tradeCat(id, l, ic, groups) {
  const item = s => (groups[s.g] || { items: [] }).items.find(x => x[0] === s.it) || T('');
  return {
    id, l, icon: ic, trade: true, unit: 'Stück', units: ALL_UNITS,
    unitOf: s => item(s)[1],
    steps: [
      { key: 'g', q: 'Welcher Bereich?', opts: groups.map((g, i) => o(String(i), g.l, g.icon || ic)) },
      { key: 'it', q: 'Was genau?', list: true, opts: s => groups[s.g].items.map(x => o(x[0], x[0])) },
      { key: 'sz', q: 'Welche Größe?', when: s => !!item(s)[2], opts: s => item(s)[2].map(x => o(x, x, null, x)) },
    ],
    inputs: () => [{ key: 'gr', label: 'Zusatz (optional, z. B. Farbe, Hersteller, Maße)', type: 'text' }],
    text: s => ({ name: s.it + (s.sz ? ' ' + s.sz : '') + (s.gr ? ' ' + s.gr : ''), spec: [l, groups[s.g].l] }),
  };
}
const mm = arr => arr.map(x => x + ' mm');
const DN = arr => arr.map(x => 'DN ' + x);

const TRADES = [
  tradeCat('elektro', 'Elektro', 'elektro', [
    { l: 'Kabel & Leitungen', items: [
      T('Mantelleitung NYM-J', 'm', ['3x1,5', '5x1,5', '3x2,5', '5x2,5', '5x4', '5x6', '5x10', '5x16']),
      T('Erdkabel NYY-J', 'm', ['3x1,5', '3x2,5', '5x2,5', '5x4', '5x6', '5x10', '5x16']),
      T('Gummileitung H07RN-F', 'm', ['3x1,5', '3x2,5', '5x1,5', '5x2,5', '5x4']),
      T('Stegleitung NYIF', 'm', ['3x1,5', '3x2,5']),
      T('Aderleitung H07V-K', 'm', ['1,5 mm²', '2,5 mm²', '4 mm²', '6 mm²', '10 mm²', '16 mm²']),
      T('Fernmeldekabel J-Y(St)Y', 'm', ['2x2x0,6', '4x2x0,6', '10x2x0,6']),
      T('Netzwerkkabel Cat.7', 'm'), T('Koaxialkabel', 'm'), T('Klingeldraht', 'm') ] },
    { l: 'Dosen, Rohre & Kanäle', items: [
      T('Gerätedose Unterputz', 'Stück', ['Ø 60 mm', 'Ø 68 mm', 'tief']),
      T('Hohlwanddose', 'Stück', ['Ø 68 mm', 'tief', '2-fach', '3-fach']),
      T('Abzweigdose Unterputz'), T('Abzweigdose Aufputz (Feuchtraum)'),
      T('Installationsrohr flexibel', 'm', ['M16', 'M20', 'M25', 'M32']),
      T('Installationsrohr starr', 'm', ['M16', 'M20', 'M25', 'M32']),
      T('Kabelkanal', 'm', ['15x15', '20x20', '40x40', '40x60', '60x110']),
      T('Kabelschutzrohr Erde', 'm', DN([50, 63, 110])) ] },
    { l: 'Schalter & Steckdosen', items: [
      T('Steckdose Schuko'), T('Steckdose mit Klappdeckel'), T('Aufputz-Steckdose Feuchtraum'),
      T('Ausschalter'), T('Wechselschalter'), T('Kreuzschalter'), T('Serienschalter'), T('Taster'),
      T('Rahmen', 'Stück', ['1-fach', '2-fach', '3-fach', '4-fach', '5-fach']),
      T('CEE-Steckdose', 'Stück', ['16 A', '32 A']), T('Netzwerkdose'), T('Antennendose'), T('Blindabdeckung') ] },
    { l: 'Verteiler & Schutz', items: [
      T('Kleinverteiler', 'Stück', ['1-reihig', '2-reihig', '3-reihig', '4-reihig']), T('Zählerschrank'),
      T('Leitungsschutzschalter', 'Stück', ['B10', 'B13', 'B16', 'C16', 'B20', 'B25', 'B32']),
      T('FI-Schutzschalter', 'Stück', ['25 A 2-polig', '40 A 4-polig', '63 A 4-polig']),
      T('FI/LS-Schalter', 'Stück', ['B16', 'C16']), T('Überspannungsschutz'), T('Hauptschalter'),
      T('Hutschiene'), T('Phasenschiene'), T('N/PE-Klemme'), T('Potentialausgleichsschiene') ] },
    { l: 'Klemmen & Befestigung', items: [
      T('Verbindungsklemme (Wago)', 'Paket', ['2-fach', '3-fach', '5-fach']), T('Lüsterklemme', 'Stück'),
      T('Aderendhülsen', 'Paket'), T('Kabelbinder', 'Paket'), T('Nagelschellen', 'Paket'),
      T('Rohrschellen', 'Paket', ['M16', 'M20', 'M25']), T('Isolierband', 'Rolle'), T('Schrumpfschlauch', 'm'), T('Kabelschuhe', 'Paket') ] },
    { l: 'Licht & Melder', items: [
      T('LED-Panel'), T('Deckenleuchte'), T('Einbaustrahler'), T('Feuchtraumleuchte'), T('Außenleuchte'),
      T('Bewegungsmelder'), T('Leuchtmittel LED', 'Stück', ['E27', 'E14', 'GU10']), T('Rauchmelder'), T('Baustrahler') ] },
  ]),
  tradeCat('sanitaer', 'Sanitär', 'sanitaer', [
    { l: 'Rohre', items: [
      T('Mehrschichtverbundrohr', 'm', mm([16, 20, 26, 32])), T('Kupferrohr', 'm', mm([12, 15, 18, 22, 28])),
      T('Edelstahl-Pressrohr', 'm', mm([15, 18, 22, 28])), T('PE-Rohr Wasser', 'm', mm([25, 32, 40])),
      T('HT-Rohr (Abwasser innen)', 'Stück', DN([40, 50, 75, 110])), T('KG-Rohr (Abwasser Erde)', 'Stück', DN([110, 125, 160, 200])) ] },
    { l: 'Formteile', items: [
      T('Bogen 90°'), T('Bogen 45°'), T('T-Stück'), T('Muffe / Kupplung'), T('Reduzierung'),
      T('Übergang Innengewinde'), T('Übergang Außengewinde'), T('Wandscheibe'),
      T('HT-Bogen', 'Stück', DN([40, 50, 75, 110])), T('HT-Abzweig', 'Stück', DN([40, 50, 75, 110])),
      T('KG-Bogen', 'Stück', DN([110, 125, 160])), T('KG-Abzweig', 'Stück', DN([110, 125, 160])), T('Stopfen / Endkappe') ] },
    { l: 'Armaturen & Ventile', items: [
      T('Kugelhahn'), T('Eckventil'), T('Waschtischarmatur'), T('Küchenarmatur'), T('Brausethermostat'),
      T('Unterputz-Thermostat'), T('Druckminderer'), T('Rückflussverhinderer'), T('Siphon'), T('Außenwandventil frostsicher') ] },
    { l: 'Bad & WC', items: [
      T('Vorwandelement WC'), T('Vorwandelement Waschtisch'), T('Wand-WC'), T('WC-Sitz'), T('Betätigungsplatte'),
      T('Waschtisch'), T('Duschwanne'), T('Duschrinne'), T('Duschabtrennung'), T('Badewanne'), T('Wannenträger') ] },
    { l: 'Dichten & Befestigen', items: [
      T('Hanf', 'Stück'), T('Dichtpaste', 'Dose'), T('Gewindedichtband', 'Rolle'),
      T('Rohrschelle', 'Stück', mm([15, 18, 22, 28, 50, 75, 110])), T('Montageschiene', 'm'),
      T('Rohrisolierung', 'm', mm([15, 18, 22, 28])), T('Sanitär-Silikon', 'Kartusche'), T('Gleitmittel', 'Dose') ] },
  ]),
  tradeCat('heizung', 'Heizung', 'heizung', [
    { l: 'Heizkörper', items: [
      T('Plattenheizkörper', 'Stück', ['Typ 11', 'Typ 21', 'Typ 22', 'Typ 33']), T('Badheizkörper'),
      T('Thermostatkopf'), T('Heizkörperventil'), T('Anschlussgarnitur (H-Block)'), T('Rücklaufverschraubung'), T('Heizkörperkonsole', 'Satz') ] },
    { l: 'Fußbodenheizung', items: [
      T('Noppenplatte / Systemplatte', 'm²'), T('Heizrohr PE-RT', 'm', ['14x2', '16x2', '17x2']), T('Randdämmstreifen', 'm'),
      T('Heizkreisverteiler', 'Stück', ['2 Kreise', '3 Kreise', '4 Kreise', '5 Kreise', '6 Kreise', '8 Kreise', '10 Kreise', '12 Kreise']),
      T('Verteilerschrank'), T('Stellantrieb'), T('Raumthermostat'), T('Tackernadeln', 'Paket') ] },
    { l: 'Technik & Zubehör', items: [
      T('Umwälzpumpe'), T('Ausdehnungsgefäß'), T('Schnellentlüfter'), T('Kappenventil'), T('KFE-Hahn'),
      T('Manometer'), T('Thermometer'), T('Rohrisolierung', 'm', mm([15, 18, 22, 28, 35])) ] },
  ]),
  tradeCat('trockenbau', 'Trockenbau', 'trockenbau', [
    { l: 'Platten', items: [
      T('Gipskartonplatte GKB', 'Stück', ['9,5 mm', '12,5 mm', '15 mm']), T('Feuchtraumplatte GKBI (grün)', 'Stück', ['12,5 mm']),
      T('Feuerschutzplatte GKF (rot)', 'Stück', ['12,5 mm', '15 mm', '18 mm']), T('Gipsfaserplatte', 'Stück', ['10 mm', '12,5 mm', '15 mm']),
      T('Zementbauplatte', 'Stück', ['12,5 mm']), T('Lochplatte / Akustikplatte') ] },
    { l: 'Profile', items: [
      T('CW-Profil', 'Stück', ['50', '75', '100']), T('UW-Profil', 'Stück', ['50', '75', '100']),
      T('CD-Profil 60x27', 'Stück'), T('UD-Profil 28x27', 'Stück'), T('UA-Profil (Türpfosten)', 'Stück', ['50', '75', '100']),
      T('Direktabhänger', 'Stück'), T('Noniusabhänger', 'Stück'), T('Kreuzverbinder', 'Stück'), T('Längsverbinder', 'Stück'), T('Kantenschutz', 'Stück') ] },
    { l: 'Schrauben & Befestigung', items: [
      T('Schnellbauschrauben', 'Paket', ['3,5x25', '3,5x35', '3,9x45', '3,9x55']), T('Blechschrauben / Profilschrauben', 'Paket'),
      T('Deckennagel', 'Paket'), T('Anschlussdichtung', 'Rolle', ['50 mm', '70 mm', '95 mm']) ] },
    { l: 'Spachtel & Dämmung', items: [
      T('Fugenspachtel', 'Sack'), T('Fertigspachtel', 'Eimer'), T('Fugendeckstreifen', 'Rolle'), T('Glasfaser-Bewehrungsband', 'Rolle'),
      T('Trennwandplatte Mineralwolle', 'm²', ['40 mm', '60 mm', '80 mm', '100 mm']), T('Revisionsklappe') ] },
  ]),
  tradeCat('maler', 'Maler', 'maler', [
    { l: 'Farben & Grundierung', items: [
      T('Dispersionsfarbe innen', 'Eimer'), T('Fassadenfarbe', 'Eimer'), T('Silikatfarbe', 'Eimer'), T('Tiefgrund', 'Eimer'),
      T('Haftgrund', 'Eimer'), T('Abtönfarbe', 'Stück'), T('Lack', 'Dose'), T('Lasur', 'Dose'), T('Holzschutz', 'Dose') ] },
    { l: 'Spachtel, Putz & Tapete', items: [
      T('Spachtelmasse', 'Sack'), T('Feinspachtel', 'Eimer'), T('Rollputz', 'Eimer'), T('Reibeputz', 'Eimer'), T('Acryl', 'Kartusche'),
      T('Malervlies', 'Rolle'), T('Raufaser', 'Rolle'), T('Tapete', 'Rolle'), T('Tapetenkleister', 'Paket') ] },
    { l: 'Abdecken & Zubehör', items: [
      T('Abdeckfolie', 'Rolle'), T('Abdeckvlies', 'Rolle'), T('Malerkrepp', 'Rolle', ['19 mm', '30 mm', '38 mm', '50 mm']),
      T('Farbrolle', 'Stück'), T('Pinsel', 'Stück'), T('Farbwanne / Abstreifgitter', 'Stück'),
      T('Schleifpapier', 'Paket', ['K 80', 'K 120', 'K 180', 'K 240']) ] },
  ]),
  tradeCat('fliesen', 'Fliesen', 'fliesen', [
    { l: 'Fliesen', items: [T('Bodenfliese', 'm²'), T('Wandfliese', 'm²'), T('Feinsteinzeug', 'm²'), T('Mosaik', 'm²'), T('Sockelfliese', 'lfm')] },
    { l: 'Kleber & Fugen', items: [
      T('Flexkleber', 'Sack'), T('Schnellkleber', 'Sack'), T('Fugenmörtel', 'Sack'), T('Silikon', 'Kartusche'),
      T('Grundierung', 'Eimer'), T('Ausgleichsmasse', 'Sack') ] },
    { l: 'Abdichtung', items: [
      T('Flüssigabdichtung', 'Eimer'), T('Dichtband', 'Rolle'), T('Dichtecke innen'), T('Dichtecke außen'),
      T('Dichtmanschette'), T('Entkopplungsmatte', 'm²') ] },
    { l: 'Schienen & Zubehör', items: [
      T('Fliesenkreuze', 'Paket', ['2 mm', '3 mm', '5 mm']), T('Nivelliersystem', 'Paket'),
      T('Abschlussschiene', 'Stück', ['8 mm', '10 mm', '12,5 mm']), T('Eckschiene', 'Stück'), T('Bewegungsfugenprofil', 'Stück') ] },
  ]),
  tradeCat('maurer', 'Maurer & Beton', 'maurer', [
    { l: 'Steine', items: [
      T('Kalksandstein', 'Stück'), T('Porenbetonstein', 'Stück'), T('Hochlochziegel', 'Stück'), T('Planstein', 'Stück'),
      T('Schalungsstein', 'Stück', mm([175, 240, 300])), T('Fertigsturz', 'Stück') ] },
    { l: 'Mörtel, Beton & Putz', items: [
      T('Mauermörtel', 'Sack'), T('Dünnbettmörtel', 'Sack'), T('Fertigbeton', 'Sack'), T('Transportbeton', 'm³', ['C20/25', 'C25/30', 'C30/37']),
      T('Zement', 'Sack'), T('Estrich', 'Sack'), T('Kalkzementputz', 'Sack'), T('Sand', 't'), T('Kies', 't') ] },
    { l: 'Bewehrung', items: [
      T('Baustahlmatte', 'Stück', ['Q188', 'Q257', 'Q335', 'R188', 'R257']), T('Betonstahl', 'Stück', mm([8, 10, 12, 14, 16, 20])),
      T('Abstandhalter', 'Paket'), T('Bindedraht', 'Rolle'), T('Bügel', 'Stück') ] },
    { l: 'Abdichtung & Zubehör', items: [
      T('Mauersperrbahn', 'Rolle'), T('Dichtschlämme', 'Sack'), T('Bitumenanstrich', 'Eimer'), T('Bitumen-Dickbeschichtung', 'Eimer'),
      T('Noppenbahn', 'Rolle'), T('Maueranker', 'Paket'), T('Schaltafel', 'Stück') ] },
  ]),
  tradeCat('dach', 'Dach & Spengler', 'dach', [
    { l: 'Eindeckung', items: [
      T('Dachziegel', 'Stück'), T('Betondachstein', 'Stück'), T('Firstziegel', 'Stück'), T('Ortgangziegel', 'Stück'),
      T('Lüfterziegel', 'Stück'), T('Trapezblech', 'm²'), T('Bitumenschindel', 'Paket'), T('EPDM-Folie', 'm²') ] },
    { l: 'Dachzubehör', items: [
      T('Firstrolle', 'Rolle'), T('Firstlattenhalter', 'Stück'), T('Lüftungsgitter / Traufkamm', 'm'), T('Vogelschutzgitter', 'm'),
      T('Sturmklammern', 'Paket'), T('Schneefanggitter', 'Stück'), T('Sicherheitsdachhaken', 'Stück'), T('Dachfenster', 'Stück') ] },
    { l: 'Dachentwässerung', items: [
      T('Dachrinne', 'Stück', ['Zuschnitt 250', 'Zuschnitt 333', 'Zuschnitt 400']), T('Rinnenhaken', 'Stück'),
      T('Rinnenstutzen', 'Stück'), T('Rinnenendstück', 'Stück'), T('Rinnenwinkel', 'Stück'),
      T('Fallrohr', 'Stück', DN([60, 80, 100, 120])), T('Fallrohrbogen', 'Stück', DN([60, 80, 100, 120])),
      T('Rohrschelle Fallrohr', 'Stück', DN([60, 80, 100, 120])), T('Standrohr', 'Stück') ] },
    { l: 'Bleche', items: [T('Ortgangblech', 'Stück'), T('Kehlblech', 'Stück'), T('Traufblech', 'Stück'), T('Wandanschlussblech', 'Stück'), T('Kaminverwahrung', 'Satz')] },
  ]),
  tradeCat('daemmung', 'Dämmung', 'daemmung', [
    { l: 'Dämmstoffe', items: [
      T('Zwischensparrendämmung Mineralwolle', 'm²', mm([100, 120, 140, 160, 180, 200, 220, 240])),
      T('Holzfaser flexibel', 'm²', mm([60, 80, 100, 120, 140, 160, 180, 200])),
      T('Holzfaser-Aufsparrendämmung', 'm²', mm([60, 80, 100, 120, 160, 200])),
      T('PIR-Aufsparrendämmung', 'm²', mm([100, 120, 140, 160, 180, 200])),
      T('EPS Fassadendämmung', 'm²', mm([80, 100, 120, 140, 160])), T('XPS Perimeterdämmung', 'm²', mm([60, 80, 100, 120])),
      T('Trittschalldämmung', 'm²', mm([20, 30, 40])), T('Einblasdämmung Zellulose', 'Sack') ] },
  ]),
  tradeCat('duebel', 'Dübel & Montage', 'duebel', [
    { l: 'Dübel & Anker', items: [
      T('Universaldübel', 'Paket', ['5', '6', '8', '10', '12']), T('Hohlraumdübel', 'Paket'), T('Rahmendübel', 'Paket', ['8', '10']),
      T('Nageldübel', 'Paket', ['6', '8']), T('Schwerlastanker', 'Stück', ['M8', 'M10', 'M12', 'M16']),
      T('Injektionsmörtel (Verbundanker)', 'Kartusche'), T('Siebhülse', 'Paket') ] },
    { l: 'Kleben & Schäumen', items: [
      T('PU-Montageschaum', 'Dose'), T('Pistolenschaum', 'Dose'), T('Montagekleber', 'Kartusche'), T('Silikon', 'Kartusche'),
      T('Acryl', 'Kartusche'), T('Baukleber', 'Kartusche') ] },
  ]),
];
CATALOG.push(...TRADES);
