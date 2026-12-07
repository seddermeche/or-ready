// Mise OR voice updates: turns what a nurse says after a case into changes on the card.
// "Gloves seven and a half, 3-0 Vicryl on an SH, room cold, uses LigaSure instead of Harmonic"
// becomes: glove size 7½, add 3-0 Vicryl SH to the sutures, room "Likes it cold", add LigaSure,
// remove Harmonic. Nothing is saved until the nurse checks the list and taps Save.

import * as C from './catalog.js';
import { lines, norm } from './smart.js';
import { FIELDS } from './history.js';

const UNITS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Spoken words to the way cards are written: "seven and a half" → 7.5, "three oh" → 3-0, "sixty four degrees" → 64°.
export function clean(text) {
  let t = ' ' + String(text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + ' ';
  t = t.replace(/[’‘`]/g, "'").replace(/½/g, ' and a half').replace(/[“”]/g, '"').replace(/\s+/g, ' ');
  t = t.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[\s-]+(one|two|three|four|five|six|seven|eight|nine)\b/g, (m, a, b) => String(TENS[a] + UNITS[b]));
  t = t.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b/g, (m, a) => String(TENS[a]));
  t = t.replace(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten)\b/g, (m, w) => String(UNITS[w]));
  t = t.replace(/\b(\d)\s*(?:and a half|and 1\/2|1\/2| point 5)(?![\d])/g, '$1.5');
  t = t.replace(/\b(\d{1,2})\s*(?:-|\/|\s)\s*(?:0|oh|o)\b/g, '$1-0');          // sutures: 3 oh, 3 0, 3/0 → 3-0
  t = t.replace(/\bnumber\s+(\d+)\b/g, '#$1');
  t = t.replace(/\b(\d+)\s*(?:degrees?|deg|°)(?![a-z])/g, '$1°');
  t = t.replace(/\b(\d)\s*(?:by|x)\s*(\d)\s*s\b/g, '$1x$2s');                  // 4 by 4s → 4x4s
  t = t.replace(/\bsmith (?:and|&|\+) nephew\b/g, 'smith+nephew');
  return t.replace(/\s+/g, ' ').trim();
}

// Whole-word position of `word` in `text` (both already lower case), or -1. A size or code joined
// by "-", "/" or "." is one word: "0 vicryl" isn't in "2-0 vicryl", nor "ct" in "ct-1".
function findWord(text, word) {
  const t = String(text || '').toLowerCase(), w = String(word || '').toLowerCase();
  if (!w) return -1;
  const an = c => !!c && /[a-z0-9]/.test(c);
  for (let i = t.indexOf(w); i >= 0; i = t.indexOf(w, i + 1)) {
    const before = i ? t[i - 1] : '', after = t[i + w.length] || '';
    const joined = (/[-/.]/.test(before) && an(t[i - 2]) && an(w[0])) || (/[-/.]/.test(after) && an(t[i + w.length + 1]) && an(w[w.length - 1]));
    if (!/[a-z0-9#]/.test(before) && !/[a-z0-9]/.test(after) && !joined) return i;
  }
  return -1;
}
const cap = s => s.replace(/(^|[\s(/-])([a-z])/g, (m, a, b) => a + b.toUpperCase());

/* ---------- Built-in items the nurse might name ---------- */
// Each item: { label, field, re } where re finds it in cleaned text (plural or not, "#" optional).
const LIST_SOURCES = [['trays', C.TRAYS], ['instruments', C.INSTRUMENTS], ['sutures', C.SUTURES], ['meds', C.MEDS], ['machines', C.MACHINES], ['hold', C.HOLD]];
const TEXT_SOURCES = [['dressings', C.DRESSINGS], ['prep', C.PREPS], ['positioning', C.POSITIONS]];
function aliasesOf(label) {
  const out = [];
  const main = label.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  if (main) out.push(main);
  const paren = (label.match(/\(([^)]*)\)/) || [])[1];
  if (paren && !/vendor|for example|^\w+ or /i.test(paren)) paren.split(/,\s*/).forEach(p => p.length > 3 && out.push(p));
  return out;
}
function aliasRe(alias) {
  const a = norm(alias).replace(/,/g, '').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  let pat = esc(a).replace(/\\?#/g, '#?').replace(/ /g, '[\\s-]*');
  if (/s$/.test(a) && a.length > 4) pat = pat.replace(/s$/, 's?'); else pat += '(?:s|es)?';
  return new RegExp('(?:^|[^a-z0-9#])(' + pat + ')(?=$|[^a-z0-9])', 'g');
}
let ITEMS = null;
function items() {
  if (ITEMS) return ITEMS;
  ITEMS = [];
  const seen = new Set();
  for (const [field, list] of LIST_SOURCES.concat(TEXT_SOURCES)) {
    for (const it of list) {
      const key = field + '|' + it.label;
      if (seen.has(key)) continue;
      seen.add(key);
      for (const alias of aliasesOf(it.label)) ITEMS.push({ label: it.label, field, re: aliasRe(alias), len: alias.length });
    }
  }
  // Longer names first, so "Reverse Trendelenburg" wins over "Trendelenburg".
  ITEMS.sort((a, b) => b.len - a.len);
  return ITEMS;
}
// Fields that hold one choice, matched the same way.
const SET_SOURCES = [['cement', C.CEMENTS], ['robot', C.ROBOTS], ['power', C.POWER]];
const SET_CACHE = new Map();
function setItems(list) {
  if (!SET_CACHE.has(list)) {
    const out = [];
    for (const it of list) for (const alias of aliasesOf(it.label)) out.push({ label: it.label, re: aliasRe(alias), len: alias.length });
    SET_CACHE.set(list, out.sort((a, b) => b.len - a.len));
  }
  return SET_CACHE.get(list);
}

/* ---------- Sutures said any which way ---------- */
const BRANDS = ['vicryl plus', 'vicryl', 'monocryl', 'pds', 'prolene', 'nylon', 'ethilon', 'silk', 'chromic gut', 'chromic', 'fast gut', 'plain gut', 'ethibond', 'fiberwire', 'nurolon', 'maxon', 'biosyn', 'polysorb', 'caprosyn', 'stratafix', 'v-loc', 'quill', 'mersilene'];
const BRAND_LABEL = { pds: 'PDS', 'v-loc': 'V-Loc', fiberwire: 'FiberWire', 'vicryl plus': 'Vicryl Plus', stratafix: 'Stratafix' };
const NEEDLE_RE = /^\s*(?:on (?:an? |the )?|with (?:an? |the )?)?(sh-?1|sh|ct-?1|ct-?2|ct-?x|ct|ur-?6|ps-?2|ps-?1|fs-?2|rb-?1|x-?1|cp-?1|p-?3|tf|bv-?1)\b/;
const SIZE = '(\\d{1,2}-0|0|#?[1-5])';
const BRAND = '(' + BRANDS.map(esc).join('|') + ')';
const SUT_A = new RegExp('(?:^|[^a-z0-9#-])' + SIZE + '\\s+' + BRAND + '(?=$|[^a-z0-9])', 'g');
const SUT_B = new RegExp('(?:^|[^a-z0-9])' + BRAND + '\\s+' + SIZE + '(?=$|[^a-z0-9.-])', 'g');
function sutureLabel(size, brand, rest) {
  const s = /^#?([1-5])$/.test(size) ? '#' + size.replace('#', '') : size;
  const b = BRAND_LABEL[brand] || cap(brand);
  const loop = /^\s*loops?\b/.test(rest) ? ' loop' : '';
  const nd = (rest.replace(/^\s*loops?\b/, '').match(NEEDLE_RE) || [])[1];
  const needle = nd ? ' ' + nd.toUpperCase().replace(/^([A-Z]+)(\d)$/, '$1-$2') : '';
  const label = (s === '#1' && brand === 'pds' && loop ? '1' : s) + ' ' + b + loop + needle;
  const known = C.SUTURES.find(x => norm(x.label) === norm(label));
  return known ? known.label : label;
}
function suturesIn(text) {
  const out = [];
  for (const re of [SUT_A, SUT_B]) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text))) {
      const [size, brand] = re === SUT_A ? [m[1], m[2]] : [m[2], m[1]];
      const end = m.index + m[0].length;
      out.push({ label: sutureLabel(size, brand, text.slice(end, end + 24)), at: m.index, end });
    }
  }
  return out;
}

/* ---------- Reading one sentence ---------- */
const NEG = /\b(?:no more|no longer|doesn'?t (?:use|want|like|need)|does not (?:use|want|like|need)|don'?t (?:use|need|open|want)|stopped using|stop using|remove|take off|take out|get rid of|not using|without|skip(?:s)?)\b/;
// Implant systems only: energy devices, staplers, towers and robots are instruments, not implants.
const IMPLANT_TAGS = ['joint', 'trauma', 'spine', 'scope', 'eye', 'plastics', 'cardio', 'vasc', 'foot', 'hand'];
const DEVICES = /ligasure|harmonic|enseal|thunderbeat|stapler|endo gia|surgicel|tower|camera|da vinci|hugo|\bion\b|mako|rosa|velys|cori|mazor|excelsiusgps|stealthstation|phaco|midas rex/i;
const GLOVE_BRANDS = /\b(biogel(?: pi| ortho| indicator| skinsense| eclipse)?|gammex(?: non-latex)?|protexis(?: pi)?|encore|sensicare|triumph)\b/;
const VENDOR_NAMES = C.VENDORS.map(v => ({ name: v.name, keys: [norm(v.name)].concat({ 'Zimmer Biomet': ['zimmer'], 'DePuy Synthes': ['depuy', 'synthes'], 'Karl Storz': ['storz'], 'BD (Bard)': ['bard'], 'W. L. Gore': ['gore'], 'Globus Medical': ['globus'], 'Edwards Lifesciences': ['edwards'], 'Johnson & Johnson Vision': ['j&j vision'], 'Bausch + Lomb': ['bausch'] }[v.name] || []) }));

// Splits into short pieces ("gloves 7.5", "uses ligasure instead of harmonic") so each rule reads one idea.
function pieces(t) {
  return t.split(/[;!?\n]+|\.(?=\s|$)|,\s*(?!\s*\d{3})|\b(?:and then|also|plus)\b/).map(s => s.trim()).filter(Boolean);
}

// ctx = { surgeon, procedure, gloves: ['5.5', …] }. Returns proposed changes, each with what it does.
export function parse(text, ctx) {
  const t = clean(text);
  const out = [];
  const say = (doc, field, op, value) => { if (value != null && String(value).trim()) out.push({ doc, field, op, value: String(value).trim() }); };
  const withProc = !!(ctx && ctx.procedure);
  const gloves = (ctx && ctx.gloves) || [];

  for (const p of pieces(t)) {
    // Gloves: size, double gloving, brand.
    if (/\bglov/.test(p)) {
      const sizes = (p.match(/\b\d(?:\.5)?\b/g) || []).filter(x => gloves.includes(x));
      if (sizes.length) say('surgeons', 'gloveSize', 'set', sizes[0]);
      if (/\bdouble[\s-]?glov|\bdouble\b/.test(p)) say('surgeons', 'gloveNotes', 'add', 'Double gloves');
      const gb = p.match(GLOVE_BRANDS);
      if (gb) say('surgeons', 'gloveNotes', 'add', gb[1].replace(/\bpi\b/, 'PI').replace(/^\w/, c => c.toUpperCase()));
    }
    // Gown.
    if (/\bgown\b/.test(p)) {
      const g = p.match(/\b(2xl|xxl|double (?:x|extra) large|xl|x-?large|extra[\s-]large|large|medium|small)\b/);
      const size = g ? ({ '2xl': 'XXL', xxl: 'XXL', xl: 'XL', 'x-large': 'XL', xlarge: 'XL', 'extra large': 'XL', 'extra-large': 'XL', large: 'Large', medium: 'Medium', small: 'Small' }[g[1]] || (/double/.test(g[1]) ? 'XXL' : cap(g[1]))) : '';
      const reinf = /\breinforced\b/.test(p);
      if (size) say('surgeons', 'gown', 'set', size + (reinf ? ', reinforced' : ''));
      else if (reinf) say('surgeons', 'gown', 'add', 'Reinforced');
    }
    // Hand, side, pace, how they talk.
    const hand = p.match(/\b(left|right)[\s-]?handed\b/);
    if (hand) say('surgeons', 'hand', 'set', hand[1]);
    const side = p.match(/\bstands?\b.*?\b(left|right)\b/);
    if (side) say('surgeons', 'side', 'set', side[1]);
    if (/\b(pace|works|operates|moves|operator)\b/.test(p)) {
      const pace = p.match(/\b(fast|quick|slow|careful|steady)\b/);
      if (pace) say('surgeons', 'pace', 'set', { fast: 'fast', quick: 'fast', slow: 'slow', careful: 'slow', steady: 'steady' }[pace[1]]);
    }
    const signals = /\bhand signals?\b/.test(p), verbal = /\bverbal(?:ly)?\b/.test(p);
    if (signals || verbal) say('surgeons', 'comms', 'set', signals && verbal ? 'both' : signals ? 'signals' : 'verbal');
    // Room temperature.
    const deg = p.match(/\b([5-8]\d)°/);
    const feel = /\b(room|temp|temperature|likes it|degrees?|°)\b/.test(p) || deg ? p.match(/\b(freezing|cold|chilly|cool|warm|hot)\b/) : null;
    if (deg || feel) {
      const word = feel ? ({ freezing: 'cold', chilly: 'cold', hot: 'warm' }[feel[1]] || feel[1]) : '';
      say('surgeons', 'roomTemp', 'set', [deg ? deg[1] + '°F' : '', word ? 'likes it ' + word : ''].filter(Boolean).join(', ').replace(/^l/, 'L'));
    }
    // Music.
    if (/\bno music\b/.test(p)) say('surgeons', 'music', 'set', 'No music');
    else {
      const m = p.match(/\bmusic\b\s*(?:is|:|-|on)?\s*(.+)$/) || p.match(/\blistens? to\s+(.+)$/) || p.match(/\blikes?\s+(.+?)\s+music\b/);
      if (m && m[1].trim().length > 1) say('surgeons', 'music', 'set', m[1].replace(/^(?:likes?|plays?|loves?)\s+/, '').trim().replace(/^./, c => c.toUpperCase()));
    }
    // Lighting.
    if (/\b(lights?|lighting)\b/.test(p)) {
      const l = p.match(/\b(dim(?:med)?|low|off|bright|full|up)\b/);
      if (l) say('surgeons', 'lighting', 'set', { dim: 'Lights dimmed', dimmed: 'Lights dimmed', low: 'Lights dimmed', off: 'Lights off', bright: 'Full lights', full: 'Full lights', up: 'Full lights' }[l[1]]);
    }
    if (!withProc) continue;

    // What gets added and what gets taken off: "uses X instead of Y", "switched from Y to X", "no more Z".
    let adds = p, removes = '';
    const inst = p.split(/\binstead of\b/);
    const sw = p.match(/\bswitched from (.+?) to (.+)$/);
    if (inst.length > 1) { adds = inst[0]; removes = inst.slice(1).join(' '); }
    else if (sw) { adds = sw[2]; removes = sw[1]; }
    else {
      const neg = p.match(NEG);
      if (neg) { adds = p.slice(0, neg.index); removes = p.slice(neg.index + neg[0].length); }
    }
    const hold = /\b(hold|on hold|in the room|have (?:it )?ready|backup|back up)\b/.test(p);
    const found = (part, op) => {
      const hits = [];
      const taken = [];
      const overlaps = (a, b) => taken.some(([x, y]) => a < y && b > x);
      for (const s of suturesIn(part)) {
        if (overlaps(s.at, s.end)) continue;
        taken.push([s.at, s.end]);
        hits.push('sutures');
        say('procedures', 'sutures', op, s.label);
      }
      for (const it of items()) {
        it.re.lastIndex = 0;
        let m;
        while ((m = it.re.exec(part))) {
          const a = m.index + m[0].indexOf(m[1]), b = a + m[1].length;
          if (overlaps(a, b)) continue;
          taken.push([a, b]);
          let field = it.field;
          if (hold && field === 'instruments') field = 'hold';
          hits.push(field);
          say('procedures', field, op, it.label);
        }
      }
      return hits;
    };
    const added = found(adds, 'add');
    const removed = removes ? found(removes, 'remove') : [];
    // "Switched from the clip applier to Hem-o-lok": something new that isn't on the built-in lists
    // goes in the same list as what it replaces.
    if (removed.length && !added.length) {
      const raw = adds.replace(/^(?:\s*(?:he|she|they|now|uses?|using|wants?|likes?|the|an?|to|with|switched)\b)+/g, '').replace(/\b(?:now|instead)\b/g, '').trim();
      if (raw.length > 1 && raw.length <= 40) say('procedures', removed[0], 'add', raw.replace(/^./, c => c.toUpperCase()));
    }

    // One-of-a-kind picks: cement, robot or navigation, power equipment.
    for (const [field, list] of SET_SOURCES) {
      const hit = setItems(list).find(x => { x.re.lastIndex = 0; return x.re.test(p); });
      if (hit) say('procedures', field, 'set', hit.label);
    }
    // Bovie settings, tourniquet pressure.
    if (/\b(bovie|cautery|cut|coag)\b/.test(p)) {
      const cut = p.match(/\bcut\s*(?:at|on|of|is)?\s*(\d{1,3})\b/), coag = p.match(/\bcoag\w*\s*(?:at|on|of|is)?\s*(\d{1,3})\b/);
      if (cut || coag) say('procedures', 'esu', 'set', [cut ? 'Cut ' + cut[1] : '', coag ? 'Coag ' + coag[1] : ''].filter(Boolean).join(', '));
    }
    if (/\btourniquet\b/.test(p)) {
      const tq = p.match(/\b([1-3]\d{2})\b/);
      if (tq) say('procedures', 'tourniquetPressure', 'set', tq[1] + ' mmHg');
    }
    // Implant company and system, rep.
    for (const v of C.VENDORS) {
      const sys = v.systems.find(x => IMPLANT_TAGS.some(tg => x.tags.includes(tg)) && !DEVICES.test(x.label) && findWord(p, norm(x.label)) >= 0);
      if (sys) { say('procedures', 'system', 'set', sys.label); say('procedures', 'vendor', 'set', v.name); }
    }
    if (/\b(implants?|vendor|company|rep|system)\b/.test(p)) {
      const v = VENDOR_NAMES.find(x => x.keys.some(k => findWord(p, k) >= 0));
      if (v) say('procedures', 'vendor', 'set', v.name);
    }
    if (/\brep\b/.test(p)) {
      const ph = p.match(/(\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4})/);
      if (ph) { const d = ph[1].replace(/\D/g, ''); say('procedures', 'repPhone', 'set', '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6)); }
      const nm = p.match(/\brep(?:'s name is| is named| named| is called| called)\s+([a-z]+(?:\s+[a-z]+)?)/);
      if (nm) say('procedures', 'repName', 'set', cap(nm[1]));
      if (/\b(must|has to|needs to|required)\b/.test(p)) say('procedures', 'repInRoom', 'set', 'required');
    }
    // Approach.
    const ap = p.match(/\b(?:approach|does it|doing it|does them|switched to)\b.*?\b(open|laparoscopic|lap|robotic|robot)\b(?!\s+(?:conversion|tray|set|instruments?|tower))/);
    if (ap) say('procedures', 'approach', 'set', { open: 'open', laparoscopic: 'lap', lap: 'lap', robotic: 'robotic', robot: 'robotic' }[ap[1]]);
  }
  return settle(out, ctx || {});
}

/* ---------- Only what would really change ---------- */
const LINE_FIELDS = new Set(['trays', 'instruments', 'hold', 'sutures', 'meds', 'machines', 'loaners']);
// Also used for notes read from a photo (reader.js), which come in the same shape.
export function settle(list, ctx) {
  const docs = { surgeons: ctx.surgeon || {}, procedures: ctx.procedure || {} };
  const seen = new Set();
  const out = [];
  // A later "set" of the same field wins; an item both added and removed is left alone.
  const lastSet = new Map();
  list.forEach((c, i) => { if (c.op === 'set') lastSet.set(c.doc + '.' + c.field, i); });
  list.forEach((c, i) => {
    if (c.op === 'set' && lastSet.get(c.doc + '.' + c.field) !== i) return;
    const key = c.doc + '.' + c.field + '.' + c.op + '.' + norm(c.value);
    if (seen.has(key)) return;
    const opposite = c.doc + '.' + c.field + '.' + (c.op === 'add' ? 'remove' : 'add') + '.' + norm(c.value);
    if (c.op !== 'set' && list.some(o => o.doc + '.' + o.field + '.' + o.op + '.' + norm(o.value) === opposite)) return;
    seen.add(key);
    const cur = docs[c.doc][c.field];
    if (c.op === 'set') {
      if (norm(cur) === norm(c.value)) return;
      out.push(Object.assign({}, c, { from: cur || '' }));
    } else if (LINE_FIELDS.has(c.field)) {
      const has = lines(cur).some(l => norm(l) === norm(c.value) || findWord(norm(l), norm(c.value)) >= 0);
      if (c.op === 'add' ? has : !has) return;
      out.push(c);
    } else {
      const has = findWord(norm(cur), norm(c.value)) >= 0;
      if (c.op === 'add' ? has : !has) return;
      out.push(c);
    }
  });
  return out.map((c, i) => Object.assign(c, { id: 'v' + i, label: labelOf(c.doc, c.field) }));
}
export function labelOf(doc, field) {
  const f = (FIELDS[doc] || []).find(x => x[0] === field);
  return f ? f[1] : field;
}

/* ---------- Putting it on the card ---------- */
// Returns new copies of the surgeon and procedure with the picked changes, or null if untouched.
export function apply(changes, surgeon, procedure) {
  const next = { surgeons: surgeon ? Object.assign({}, surgeon) : null, procedures: procedure ? Object.assign({}, procedure) : null };
  const touched = { surgeons: false, procedures: false };
  for (const c of changes) {
    const d = next[c.doc];
    if (!d) continue;
    touched[c.doc] = true;
    const cur = String(d[c.field] || '');
    if (c.op === 'set') d[c.field] = c.value;
    else if (LINE_FIELDS.has(c.field)) {
      const ls = lines(cur);
      d[c.field] = c.op === 'add'
        ? ls.concat([c.value]).join('\n')
        : ls.filter(l => !(norm(l) === norm(c.value) || findWord(norm(l), norm(c.value)) >= 0)).join('\n');
    } else if (c.op === 'add') {
      d[c.field] = cur.trim() ? cur.trim().replace(/[,;]\s*$/, '') + ', ' + c.value : c.value;
    } else {
      const parts = cur.split(/\s*,\s*/).filter(x => !(norm(x) === norm(c.value) || findWord(norm(x), norm(c.value)) >= 0));
      d[c.field] = parts.join(', ');
    }
  }
  return { surgeon: touched.surgeons ? next.surgeons : null, procedure: touched.procedures ? next.procedures : null };
}
