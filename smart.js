// OR Ready smart suggestions: works out what kind of surgery a card is,
// which built-in items fit it, and which items look out of place.
// Pure functions only, so they can be tested without a browser.

import * as C from './catalog.js';

export function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }
export function lines(text) { return String(text || '').split(/\n+/).map(s => s.replace(/^[\s•\-–*]+/, '').trim()).filter(Boolean); }

/* ---------- What kind of surgery is this? ---------- */
export function textDomains(text) {
  const n = norm(text);
  if (!n) return [];
  const out = new Set();
  for (const [re, tags] of C.KEYWORDS) if (re.test(n)) tags.split(' ').forEach(t => out.add(t));
  return [...out];
}
export function specialtyDomains(specialty) {
  const n = norm(specialty);
  if (!n) return [];
  const hit = C.SPECIALTY_DOMAINS.find(([re]) => re.test(n));
  return hit ? hit[1].slice() : [];
}
const BONE_AND_NERVE = new Set(['ortho', 'joint', 'scope', 'trauma', 'hand', 'foot', 'spine', 'neuro']);

// The procedure name decides first, then the standard card it started from,
// then the surgeon's specialty. The approach adds to it.
export function contextFor(card, surgeon) {
  const ctx = new Set(textDomains(card && card.name));
  if (!ctx.size && card && card.templateId) {
    const t = C.STANDARD_CARDS.find(x => x.id === card.templateId);
    if (t && t.domains) t.domains.forEach(d => ctx.add(d));
  }
  if (!ctx.size) specialtyDomains(surgeon && surgeon.specialty).forEach(d => ctx.add(d));
  // "Knee" alone means orthopedics; with "arthroplasty" it means joint replacement only.
  for (const [umbrella, kids] of Object.entries(C.FAMILY)) {
    if (ctx.has(umbrella) && kids.some(k => ctx.has(k))) ctx.delete(umbrella);
  }
  const approach = card && card.approach;
  if (approach === 'lap') ctx.add('lap');
  if (approach === 'arthroscopic') ctx.add('scope');
  if (approach === 'thoracoscopic') ctx.add('thoracic');
  if (approach === 'robotic' && ![...ctx].some(d => BONE_AND_NERVE.has(d))) ctx.add('lap');
  return ctx;
}
export function expand(ctx) {
  const out = new Set(ctx);
  for (const d of ctx) {
    (C.FAMILY[d] || []).forEach(x => out.add(x));
    if (C.PARENT[d]) out.add(C.PARENT[d]);
  }
  return out;
}
export function fits(tags, ex) {
  if (!ex || !ex.size || !tags || !tags.length) return true;
  return tags.some(t => t === 'any' || ex.has(t));
}
export function contextLabel(ctx) {
  const shown = [...ctx].filter(d => !(C.FAMILY[d] && C.FAMILY[d].some(c => ctx.has(c))));
  return shown.map(d => C.DOMAIN_LABELS[d] || d).join(' · ');
}

/* ---------- Suggestions that fit ---------- */
// Items made for exactly this kind of surgery first, then close relatives,
// then items that fit any case. Items for other kinds of surgery are left out.
export function filterOptions(list, ctx) {
  if (!ctx || !ctx.size) return list;
  const ex = expand(ctx);
  const rank = o => {
    const tags = o.tags || ['any'];
    if (tags.some(t => ctx.has(t))) return 0;
    if (tags.some(t => t !== 'any' && ex.has(t))) return 1;
    return tags.includes('any') ? 2 : 3;
  };
  return list.map((o, i) => [rank(o), i, o]).filter(x => x[0] < 3).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
}

/* ---------- Items that look out of place ---------- */
const SYSTEMS = C.VENDORS.flatMap(v => v.systems);
const BY_KIND = {
  trays: C.TRAYS, instruments: C.INSTRUMENTS, hold: C.HOLD, sutures: C.SUTURES, meds: C.MEDS, machines: C.MACHINES,
  positioning: C.POSITIONS, dressings: C.DRESSINGS, robot: C.ROBOTS, power: C.POWER, vendor: C.VENDORS, system: SYSTEMS,
};
const LINE_KINDS = new Set(['trays', 'instruments', 'hold', 'sutures', 'meds', 'machines', 'loaners']);
const LINE_ITEMS = new Map();
for (const list of [C.TRAYS, C.INSTRUMENTS, C.HOLD, C.SUTURES, C.MEDS, C.MACHINES]) {
  for (const o of list) if (!LINE_ITEMS.has(norm(o.label))) LINE_ITEMS.set(norm(o.label), o.tags);
}

// [field, how it's written, label]
export const FIELDS = [
  ['trays', 'lines', 'Trays'], ['instruments', 'lines', 'Must-have instruments'], ['hold', 'lines', 'Have in the room'],
  ['sutures', 'lines', 'Sutures'], ['meds', 'lines', 'Medications'], ['machines', 'lines', 'Machines & extras'],
  ['loaners', 'lines', 'Loaner trays'], ['positioning', 'list', 'Positioning'], ['dressings', 'list', 'Dressings'],
  ['vendor', 'one', 'Company'], ['system', 'one', 'Implant system'], ['robot', 'one', 'Robot'], ['power', 'one', 'Power'],
  ['cement', 'field', 'Cement'],
];

export function itemTags(kind, text) {
  const n = norm(text);
  if (!n) return null;
  const list = BY_KIND[kind];
  if (list) {
    const hit = list.find(o => norm(o.label) === n);
    if (hit) return hit.tags;
  }
  if (LINE_KINDS.has(kind) && LINE_ITEMS.has(n)) return LINE_ITEMS.get(n);
  if (kind === 'positioning' || kind === 'dressings' || kind === 'vendor') return null;
  const d = textDomains(text);
  return d.length ? d : null;
}
function itemsOf(mode, value) {
  if (mode === 'lines') return lines(value);
  if (mode === 'list') return String(value || '').split(/[,;]/).map(s => s.trim()).filter(Boolean);
  const v = String(value || '').trim();
  return v ? [v] : [];
}
export function fieldMismatches(kind, value, ex) {
  if (!ex || !ex.size) return [];
  const f = FIELDS.find(x => x[0] === kind);
  if (!f) return [];
  if (f[1] === 'field') {
    const v = String(value || '').trim();
    return v && !fits(C.FIELD_TAGS[kind], ex) ? [v] : [];
  }
  return itemsOf(f[1], value).filter(item => {
    const tags = itemTags(kind, item);
    return tags && !fits(tags, ex);
  });
}
export function tourniquetMismatch(value, ex) {
  return !!(value && ex && ex.size && !fits(C.FIELD_TAGS.tourniquet, ex));
}
export function cardMismatches(card, ex) {
  const out = [];
  if (!card || !ex || !ex.size) return out;
  for (const [kind] of FIELDS) for (const item of fieldMismatches(kind, card[kind], ex)) out.push({ kind, item });
  if (tourniquetMismatch(card.tourniquet, ex)) out.push({ kind: 'tourniquet', item: 'Tourniquet' });
  return out;
}
