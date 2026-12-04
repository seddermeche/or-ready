// OR Ready change history: what changed on a card, when, and who changed it.
// Every saved edit adds an entry to the card's own `history` list, so backups carry it.
// Private things (temper face, private tips) are never recorded.

import { lines, norm } from './smart.js';

export const HISTORY_MAX = 40;      // entries kept per card
export const RECENT_DAYS = 14;      // a change this new is flagged at the top of the card

// [field, label, type]. type: text, glove, opt:<group>, lines, multi:<group>, photos, hidden.
// Hidden fields are recorded so Undo can put them back, but never shown.
export const FIELDS = {
  surgeons: [
    ['name', 'Name', 'text'],
    ['specialty', 'Specialty', 'text'],
    ['hospital', 'Hospital', 'text'],
    ['hand', 'Dominant hand', 'opt:hand'],
    ['side', 'Stands on the patient’s', 'opt:side'],
    ['pace', 'Pace', 'opt:pace'],
    ['comms', 'Talks with', 'opt:comms'],
    ['gloveSize', 'Glove size', 'glove'],
    ['gloveNotes', 'Glove brand & notes', 'text'],
    ['gown', 'Gown', 'text'],
    ['roomTemp', 'Room temperature', 'text'],
    ['lighting', 'Lighting', 'text'],
    ['music', 'Music', 'text'],
    ['quizzes', 'Asks the team questions', 'opt:quizzes'],
    ['learners', 'PAs & residents', 'opt:learners'],
    ['anticipate', 'Next step before asking', 'opt:anticipate'],
    ['timeout', 'Time-out', 'opt:timeout'],
    ['hospitalId', '', 'hidden'],
    ['npi', '', 'hidden'],
  ],
  procedures: [
    ['name', 'Procedure name', 'text'],
    ['approach', 'Approach', 'opt:approach'],
    ['robot', 'Robot or navigation', 'text'],
    ['positioning', 'Positioning', 'text'],
    ['prep', 'Skin prep', 'text'],
    ['dressings', 'Dressings', 'text'],
    ['trays', 'Trays', 'lines'],
    ['instruments', 'Must-have instruments', 'lines'],
    ['hold', 'Have in the room (hold)', 'lines'],
    ['vendor', 'Implant company', 'text'],
    ['system', 'Implant system', 'text'],
    ['sizes', 'Usual sizes', 'text'],
    ['repName', 'Rep name', 'text'],
    ['repPhone', 'Rep phone', 'text'],
    ['repInRoom', 'Rep in the room', 'opt:repInRoom'],
    ['loaners', 'Loaner trays', 'lines'],
    ['loanerNote', 'Loaner note', 'text'],
    ['cement', 'Cement', 'text'],
    ['power', 'Power equipment', 'text'],
    ['cArm', 'C-arm', 'opt:cArm'],
    ['cArmSide', 'C-arm comes in from', 'opt:cArmSide'],
    ['cArmMonitor', 'C-arm monitor', 'text'],
    ['tourniquet', 'Tourniquet', 'opt:tourniquet'],
    ['tourniquetPressure', 'Tourniquet pressure', 'text'],
    ['esu', 'Bovie settings', 'text'],
    ['machines', 'Machines & extras', 'lines'],
    ['sutures', 'Sutures', 'lines'],
    ['meds', 'Medications on the field', 'lines'],
    ['specimen', 'Expected specimen', 'text'],
    ['specimenHandling', 'Send specimen', 'multi:handling'],
    ['specimenNotes', 'Specimen notes', 'text'],
    ['countNote', 'Count note', 'text'],
    ['notes', 'Notes', 'text'],
    ['photos', 'Setup photos', 'photos'],
  ],
};

function fieldOf(kind, f) { return (FIELDS[kind] || []).find(x => x[0] === f) || [f, f, 'text']; }
const clean = v => String(v == null ? '' : v).trim();
const lineKey = v => lines(v).map(norm).join('\n');

/* ---------- Comparing two versions of a card ---------- */
export function diffDoc(kind, before, after) {
  const out = [];
  const b = before || {}, a = after || {};
  for (const [f, , type] of FIELDS[kind] || []) {
    if (type === 'photos') {
      const was = new Set(b.photos || []), now = new Set(a.photos || []);
      const added = [...now].filter(x => !was.has(x)).length;
      const removed = [...was].filter(x => !now.has(x)).length;
      const lb = b.photoLabels || {}, la = a.photoLabels || {};
      const relabeled = [...now].filter(x => was.has(x) && (la[x] || '') !== (lb[x] || '')).length;
      if (added || removed || relabeled) out.push({ f, added, removed, relabeled });
      continue;
    }
    if (type.startsWith('multi')) {
      const x = (Array.isArray(b[f]) ? b[f] : []).slice().sort().join('|');
      const y = (Array.isArray(a[f]) ? a[f] : []).slice().sort().join('|');
      if (x !== y) out.push({ f, from: Array.isArray(b[f]) ? b[f].slice() : [], to: Array.isArray(a[f]) ? a[f].slice() : [] });
      continue;
    }
    const same = type === 'lines' ? lineKey(b[f]) === lineKey(a[f]) : clean(b[f]) === clean(a[f]);
    if (!same) out.push({ f, from: b[f] == null ? '' : b[f], to: a[f] == null ? '' : a[f] });
  }
  return out;
}

export function visibleChanges(kind, changes) {
  return (changes || []).filter(c => fieldOf(kind, c.f)[2] !== 'hidden');
}

// Adds an entry for this save to `after.history`. Returns the visible changes (empty if nothing changed).
export function record(kind, before, after, by, at) {
  const hist = Array.isArray(before && before.history) ? before.history.slice() : [];
  let changes = [];
  if (!before) hist.push({ at, by: by || '', created: true });
  else {
    changes = diffDoc(kind, before, after);
    if (visibleChanges(kind, changes).length) hist.push({ at, by: by || '', changes });
    else changes = [];
  }
  after.history = hist.slice(-HISTORY_MAX);
  return visibleChanges(kind, changes);
}

/* ---------- Undo ---------- */
// The newest entry can be undone if it changed something other than photos
// (removed photos are deleted from the phone, so they can't come back).
export function canUndo(doc) {
  const hist = doc && doc.history;
  const last = Array.isArray(hist) && hist[hist.length - 1];
  return !!(last && last.changes && last.changes.some(c => c.f !== 'photos'));
}
// The card as it was before its newest change, with an entry saying it was undone.
export function undone(kind, doc, by, at) {
  const hist = doc.history || [];
  const last = hist[hist.length - 1];
  const next = Object.assign({}, doc);
  for (const c of last.changes || []) {
    if (c.f === 'photos') continue;
    next[c.f] = Array.isArray(c.from) ? c.from.slice() : c.from;
  }
  const changes = diffDoc(kind, doc, next).filter(c => c.f !== 'photos');
  next.history = hist.concat([{ at, by: by || '', undo: last.at, changes }]).slice(-HISTORY_MAX);
  return next;
}

/* ---------- Words for the screen ---------- */
// fmt = { lab(group, value), glove(value) } from the app, so wording matches the card.
const short = (t, n) => { const s = clean(t).replace(/\s+/g, ' '); return s.length > (n || 90) ? s.slice(0, (n || 90) - 1).trimEnd() + '…' : s; };

// One change as { label, from, to } or { label, added: [], removed: [] } or { label, note }.
export function describe(kind, c, fmt) {
  const [, label, type] = fieldOf(kind, c.f);
  if (type === 'photos') {
    const bits = [];
    if (c.added) bits.push(c.added + ' added');
    if (c.removed) bits.push(c.removed + ' removed');
    if (c.relabeled) bits.push(c.relabeled + ' relabeled');
    return { label, note: bits.join(', ') };
  }
  if (type === 'lines' || type.startsWith('multi')) {
    const group = type.split(':')[1];
    const asList = v => (type === 'lines' ? lines(v) : (Array.isArray(v) ? v : []).map(x => fmt.lab(group, x) || x));
    const was = asList(c.from), now = asList(c.to);
    const wasK = new Set(was.map(norm)), nowK = new Set(now.map(norm));
    const added = now.filter(x => !wasK.has(norm(x))), removed = was.filter(x => !nowK.has(norm(x)));
    if (!added.length && !removed.length) return { label, note: 'reordered' };
    return { label, added, removed };
  }
  const show = v => {
    if (type === 'glove') return fmt.glove(v);
    if (type.startsWith('opt:')) return fmt.lab(type.slice(4), v) || clean(v);
    return short(v);
  };
  return { label, from: show(c.from), to: show(c.to) };
}

// A one-line summary, e.g. "Glove size 7 → 7½" or "Sutures: +2-0 Vicryl, −0 Vicryl".
export function summary(kind, c, fmt) {
  const d = describe(kind, c, fmt);
  if (d.note) return d.label + ': ' + d.note;
  if (d.added || d.removed) {
    const bits = d.added.map(x => '+' + x).concat(d.removed.map(x => '−' + x));
    return d.label + ': ' + short(bits.join(', '), 80);
  }
  if (!d.from) return d.label + ': ' + d.to;
  if (!d.to) return d.label + ' removed (was ' + d.from + ')';
  return d.label + ' ' + d.from + ' → ' + d.to;
}

// All entries from several cards, newest first. sources = [{ kind, id, doc, title, sub }].
export function timeline(sources) {
  const out = [];
  for (const src of sources) {
    const hist = (src.doc && src.doc.history) || [];
    hist.forEach((entry, i) => out.push(Object.assign({}, src, { entry, newest: i === hist.length - 1 })));
  }
  return out.sort((x, y) => String(y.entry.at).localeCompare(String(x.entry.at)));
}

// The newest real change (not just "added") on a card, if it's recent.
export function recentChange(doc, now) {
  const hist = (doc && doc.history) || [];
  for (let i = hist.length - 1; i >= 0; i--) {
    const e = hist[i];
    if (e.created) return null;
    const age = (now || Date.now()) - Date.parse(e.at);
    if (!(age >= 0 && age < RECENT_DAYS * 86400000)) return null;
    if (e.changes && e.changes.length) return e;
  }
  return null;
}
