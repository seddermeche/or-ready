// OR Mate "Read my notes": a photo of a nurse's own notes goes to Claude (an AI from Anthropic),
// which reads the handwriting and says which surgeon and which card each detail belongs on.
// The app checks every answer, the nurse unticks anything wrong, and nothing is saved until she
// taps Save. The photo is shrunk on the phone, sent once to be read, and never kept.

import { APPROACHES } from './catalog.js';

export const MODEL = 'claude-sonnet-5-5';
const BACKUP_MODEL = 'claude-opus-5-5';   // used only if the account doesn't find MODEL
const API = 'https://api.anthropic.com/v1/messages';
export const MAX_PHOTOS = 6;
const MAX_EDGE = 2576, MAX_TILES = 4784;   // the most Sonnet 5.5 reads at full detail   // several cards for one surgery fit in one reading
const GLOVES = ['5.5', '6', '6.5', '7', '7.5', '8', '8.5', '9'];

// Where a detail can go. doc: the surgeon, or one procedure card.
// kind: glove = a glove size, one = one of a few choices, text = short text,
// list = one item per line, note = a line of notes.
export const SPOTS = {
  gloveSize: { doc: 'surgeons', kind: 'glove', say: 'glove size: one of 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9' },
  gloveNotes: { doc: 'surgeons', kind: 'text', say: 'glove brand, or double gloving' },
  gown: { doc: 'surgeons', kind: 'text', say: 'gown size or type' },
  roomTemp: { doc: 'surgeons', kind: 'text', say: 'room temperature, e.g. Likes it cold, 64°F' },
  lighting: { doc: 'surgeons', kind: 'text', say: 'room lights, e.g. Lights dimmed' },
  music: { doc: 'surgeons', kind: 'text', say: 'music they like, or No music' },
  hand: { doc: 'surgeons', kind: 'one', opts: ['right', 'left'], say: 'dominant hand: right or left' },
  side: { doc: 'surgeons', kind: 'one', opts: ['left', 'right'], say: 'side of the patient they stand on: left or right' },
  pace: { doc: 'surgeons', kind: 'one', opts: ['slow', 'steady', 'fast'], say: 'how fast they work: slow, steady or fast' },
  comms: { doc: 'surgeons', kind: 'one', opts: ['signals', 'verbal', 'both'], say: 'how they ask for things: signals (hand signals), verbal or both' },
  tips: { doc: 'surgeons', kind: 'note', say: 'private tips for working well with them, e.g. Have the clip applier loaded before she asks' },
  approach: { doc: 'procedures', kind: 'one', opts: APPROACHES.map(a => a[0]), say: 'approach: ' + APPROACHES.map(a => a[0]).join(', ') },
  robot: { doc: 'procedures', kind: 'text', say: 'robot or navigation, e.g. da Vinci Xi' },
  positioning: { doc: 'procedures', kind: 'text', say: 'patient positioning and positioning aids, e.g. Supine, arms out on boards' },
  prep: { doc: 'procedures', kind: 'text', say: 'skin prep, e.g. ChloraPrep' },
  dressings: { doc: 'procedures', kind: 'text', say: 'dressings' },
  trays: { doc: 'procedures', kind: 'list', say: 'instrument trays or sets, one per item' },
  instruments: { doc: 'procedures', kind: 'list', say: 'must-have instruments and devices for the field, one per item' },
  hold: { doc: 'procedures', kind: 'list', say: 'items to have in the room but not opened (on hold), one per item' },
  machines: { doc: 'procedures', kind: 'list', say: 'machines and extras in the room, e.g. Bair Hugger, SCDs, one per item' },
  sutures: { doc: 'procedures', kind: 'list', say: 'one suture per item, e.g. 3-0 Vicryl SH, 4-0 Monocryl PS-2' },
  meds: { doc: 'procedures', kind: 'list', say: 'medications on the field, e.g. 0.25% Marcaine with epi, one per item' },
  loaners: { doc: 'procedures', kind: 'list', say: 'loaner trays, one per item' },
  vendor: { doc: 'procedures', kind: 'text', say: 'implant company' },
  system: { doc: 'procedures', kind: 'text', say: 'implant system' },
  sizes: { doc: 'procedures', kind: 'text', say: 'usual implant sizes' },
  repName: { doc: 'procedures', kind: 'text', say: 'implant rep name' },
  repPhone: { doc: 'procedures', kind: 'text', say: 'implant rep phone' },
  cement: { doc: 'procedures', kind: 'text', say: 'bone cement' },
  power: { doc: 'procedures', kind: 'text', say: 'power equipment, e.g. drill or saw' },
  esu: { doc: 'procedures', kind: 'text', say: 'Bovie settings, e.g. Cut 30, Coag 30' },
  tourniquetPressure: { doc: 'procedures', kind: 'text', say: 'tourniquet pressure, e.g. 250 mmHg' },
  specimen: { doc: 'procedures', kind: 'text', say: 'expected specimen' },
  specimenNotes: { doc: 'procedures', kind: 'note', say: 'how to handle the specimen' },
  countNote: { doc: 'procedures', kind: 'note', say: 'count notes' },
  notes: { doc: 'procedures', kind: 'note', say: 'anything else for this card' },
};

const SYSTEM = `You read photos of an OR nurse's own notes (handwritten or typed) about the surgeons she works with, and file each detail onto her surgeon preference cards. Always answer by calling the file_notes tool exactly once, never in plain text, even when there is nothing to file (then send empty groups).

Patient privacy comes first
- Never copy anything about a patient: no names, initials, record numbers, dates of birth, ages, room-and-time details tied to a person, or anyone's diagnosis.
- If the photo shows any patient identifier at all (a patient's name, an MRN, a date of birth, a patient sticker or label, a schedule or paperwork with patient names), set patient_info to true and return no groups and nothing in unsure.
- If the photo isn't notes about surgeons or cases, set readable to false.

What to file
- Only surgeon preferences and case setup: gloves, gown, room, music, how they work, trays, instruments, sutures, positioning, prep, dressings, implants, medications on the field, Bovie settings and the like.
- Surgeon-wide details (gloves, gown, room temperature, lights, music, dominant hand, side, pace, how they ask for things, tips) go with the surgeon even when they're written under a procedure. Everything else goes on the card for the procedure it's about.
- Write each value the way a preference card is written: short and clear, like "3-0 Vicryl SH", "Biogel PI Indicator", "Likes it cold", "Cut 30, Coag 30". One item per list entry. Fix the spelling of well-known brand names, but never add anything that isn't written.
- op "set" replaces a single value, "add" adds an item to a list or a line to a note, and "remove" is only for something the notes say the surgeon stopped using.
- Tips are private and stay professional: how to work well with the surgeon. Never file gossip or insults.
- If part of the notes can't be read or doesn't fit any field, put a short version in unsure instead of guessing.

Several pages or cards at once
- The photos can be pages of one set of notes, or several preference cards for the same surgeon and procedure (from coworkers, other hospitals or other dates). Merge them into one group per surgeon and procedure, with each item once, even when the cards word it differently ("Vicryl 3-0 on SH" and "3-0 Vicryl SH" are the same suture).
- Keep what the nurse and scrub need to set up and run the room: gloves and gown, positioning, prep, trays and instruments, sutures, medications on the field, machines and settings, implants, dressings, specimen and count notes. Leave out draping steps, step-by-step surgical technique, and supplies every case uses anyway, unless the surgeon wants something different from usual.
- When the cards disagree on a single value (like glove size, prep or positioning), file what most of them say, or the newest one if dates are shown, and put the other version in unsure, like "One card says Betadine prep, the others ChloraPrep".

Reading handwriting
- These are quick notes written between cases, often messy. Read every word carefully, including margins, arrows and notes squeezed between lines.
- OR shorthand: c̄ or w/ means with, s̄ or w/o means without, x2 means two, # means a size or number (#7 gloves, #10 blade), "pref" means prefers, ↑ more, ↓ less.
- Crossed-out text was replaced or dropped: don't file it, unless the notes say the surgeon stopped using it (then "remove"). Circled, starred or underlined items matter most.
- When a word is hard to read, prefer the real OR item it most likely is (suture, instrument, brand, prep) if you're confident. If you're not sure, still file your best reading but set check to true, so the nurse looks at it. Never invent a size, number or setting that you can't read; put that part in unsure.

Matching
- The nurse's surgeons and cards are listed with refs like S3 and P12. When a note is about one of them, give its ref, even when the notes abbreviate or misspell it (for example "lap chole" for Laparoscopic cholecystectomy). Use a ref only when you're sure; otherwise leave it empty.
- Always give the surgeon and procedure names the way the notes write them, cleaned up ("Dr. Patel", "Lap chole"). Leave card_name empty for notes about the surgeon only.`;

const TOOL = {
  name: 'file_notes',
  description: 'File what the notes say onto the nurse\'s surgeon preference cards.',
  input_schema: {
    type: 'object',
    properties: {
      patient_info: { type: 'boolean', description: 'True if the photo shows any patient identifier. Then groups and unsure must be empty.' },
      readable: { type: 'boolean', description: 'False if the photo isn\'t notes about surgeons or cases, or can\'t be read.' },
      groups: {
        type: 'array',
        description: 'One group per surgeon and procedure the notes talk about.',
        items: {
          type: 'object',
          properties: {
            surgeon_ref: { type: 'string', description: 'Ref like S3 from the list, or empty.' },
            surgeon_name: { type: 'string', description: 'The surgeon as the notes write it, e.g. Dr. Patel. Empty if the notes don\'t say.' },
            card_ref: { type: 'string', description: 'Ref like P12 from the list, or empty.' },
            card_name: { type: 'string', description: 'The procedure as the notes write it, e.g. Lap chole. Empty for notes about the surgeon only.' },
            changes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: { type: 'string', enum: Object.keys(SPOTS) },
                  op: { type: 'string', enum: ['set', 'add', 'remove'] },
                  value: { type: 'string' },
                  check: { type: 'boolean', description: 'True if the handwriting here was hard to read or you chose between two readings.' },
                },
                required: ['field', 'op', 'value'],
              },
            },
          },
          required: ['surgeon_name', 'card_name', 'changes'],
        },
      },
      unsure: { type: 'array', items: { type: 'string' }, description: 'Short bits that couldn\'t be read or placed. Never anything about a patient.' },
    },
    required: ['patient_info', 'readable', 'groups'],
  },
};

const clip = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

/* ---------- The photo ---------- */
const SEND_AS_IS = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
function base64(blob) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).replace(/^data:[^,]*,/, ''));
    r.onerror = () => rej(Object.assign(new Error('photo'), { code: 'photo', detail: 'read' }));
    r.readAsDataURL(blob);
  });
}
// Shrinks a photo to the most the model reads in full (2576 px on the long side and 4784 tiles of
// 28 x 28 px, about 3.7 megapixels, on Sonnet 5.5 and Opus 5.5) as a JPEG: small handwriting stays
// sharp, and nothing bigger is sent than it would read. Opens it the same way setup photos are opened, which works on
// iPhones; if the phone still can't shrink it, the photo goes as it is when Claude can read that
// kind. Returns { data: base64, type }.
export async function shrink(file) {
  let src = null, url = null, why = '';
  try {
    if (window.createImageBitmap) {
      try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { src = null; }
    }
    if (!src) {
      url = URL.createObjectURL(file);
      src = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('open')); im.src = url; });
    }
    const w0 = src.naturalWidth || src.width, h0 = src.naturalHeight || src.height;
    if (!w0 || !h0) throw new Error('size');
    let k = Math.min(1, MAX_EDGE / Math.max(w0, h0), Math.sqrt(MAX_TILES * 784 / (w0 * h0)));
    const tiles = f => Math.ceil(Math.round(w0 * f) / 28) * Math.ceil(Math.round(h0 * f) / 28);
    while (k > 0.05 && tiles(k) > MAX_TILES) k *= 0.99;
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w0 * k));
    c.height = Math.max(1, Math.round(h0 * k));
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(src, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82));
    if (!blob || !blob.size) throw new Error('jpeg');
    return { data: await base64(blob), type: 'image/jpeg' };
  } catch (e) {
    why = (e && e.message) || 'shrink';
  } finally {
    if (src && typeof src.close === 'function') src.close();
    if (url) setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  if (SEND_AS_IS.has(file.type) && file.size <= 3700000) return { data: await base64(file), type: file.type };
  throw Object.assign(new Error('photo'), { code: 'photo', detail: why + ', ' + (file.type || 'no type') + ', ' + Math.round(file.size / 1024) + ' KB' });
}

/* ---------- The nurse's cards, so notes land on the right one ---------- */
// surgeons: [[id, s]], procs: [[id, p]]. Short refs keep the request small and the answer checkable.
export function cardList(surgeons, procs) {
  const S = new Map(), P = new Map();
  const out = [];
  let i = 0, j = 0;
  for (const [sid, s] of surgeons.slice(0, 250)) {
    const sref = 'S' + (++i);
    S.set(sref, sid);
    const mine = procs.filter(([, p]) => p.surgeonId === sid).slice(0, 40).map(([pid, p]) => {
      const pref = 'P' + (++j);
      P.set(pref, pid);
      return pref + ' ' + clip(p.name, 60);
    });
    out.push(sref + ' ' + clip(s.name, 60) + (s.specialty ? ' (' + clip(s.specialty, 40) + ')' : '') + (mine.length ? ': ' + mine.join('; ') : ''));
  }
  return { text: out.join('\n'), S, P };
}

/* ---------- Asking Claude ---------- */
function fail(code, detail) { return Object.assign(new Error(code), { code, detail: detail || '' }); }
function whyFailed(status, data) {
  const type = data && data.error && data.error.type;
  const msg = String((data && data.error && data.error.message) || '');
  if (status === 401 || status === 403 || type === 'authentication_error' || type === 'permission_error') return 'key';
  if (/credit balance|billing|purchase credits/i.test(msg)) return 'credit';
  if (status === 413 || type === 'request_too_large') return 'too-big';
  if (status === 429 || status === 529 || status >= 500 || type === 'overloaded_error' || type === 'rate_limit_error') return 'busy';
  if (status === 400 && /image/i.test(msg)) return 'photo';
  return 'other';
}
// images: [{ data: base64, type }] from shrink. cards: the text from cardList. Resolves with what Claude filed.
export async function read({ key, images, cards, signal }) {
  const fields = Object.entries(SPOTS).map(([f, s]) => '- ' + f + ' (' + (s.doc === 'surgeons' ? 'surgeon' : 'card') + '): ' + s.say).join('\n');
  const text = 'Fields you can file to:\n' + fields + '\n\nThe nurse\'s surgeons and cards:\n' + (cards || 'None yet.') + '\n\nRead the photo' + (images.length > 1 ? 's (' + images.length + ' pages or cards; merge what they say about the same surgeon and procedure)' : '') + ' and call file_notes.';
  const content = images.map(im => ({ type: 'image', source: { type: 'base64', media_type: im.type, data: im.data } })).concat([{ type: 'text', text }]);
  for (const model of [MODEL, BACKUP_MODEL]) {
    let res;
    try {
      res = await fetch(API, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2026-10-21',   // the current API version; this request uses nothing it changed
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        // Room for a long answer: a full card's worth of notes over several pages.
        // No tool_choice: Sonnet 5.5 and Opus 5.5 turn down a forced tool (400). The instructions ask
        // for file_notes, and an answer written as plain JSON is read too (below).
        body: JSON.stringify({ model, max_tokens: 16000, system: SYSTEM, tools: [TOOL], messages: [{ role: 'user', content }] }),
        signal,
      });
    } catch (e) {
      if (signal && signal.aborted) throw fail('stopped');
      throw fail(navigator.onLine === false ? 'offline' : 'network', clip((e && (e.name + ': ' + e.message)) || 'fetch', 80));
    }
    let data = null;
    try { data = await res.json(); } catch (e) { /* no body */ }
    const err = (data && data.error) || {};
    if (!res.ok) {
      if (res.status === 404 && model !== BACKUP_MODEL) continue;   // this account doesn't have that model: try the other one
      throw fail(whyFailed(res.status, data), res.status + ' ' + clip(err.type, 40) + (err.message ? ': ' + clip(err.message, 140) : ''));
    }
    const stop = data && data.stop_reason;
    const blocks = data && Array.isArray(data.content) ? data.content : [];
    const use = blocks.find(b => b && b.type === 'tool_use' && b.name === TOOL.name);
    let filed = use && use.input && typeof use.input === 'object' ? use.input : null;
    if (!filed) filed = jsonIn(blocks.filter(b => b && b.type === 'text').map(b => b.text || '').join('\n'));
    if (filed) return stop === 'max_tokens' ? Object.assign({}, filed, { cut: true }) : filed;
    if (stop === 'max_tokens') throw fail('too-big', 'the answer was cut off');
    throw fail('other', 'no answer' + (stop ? ', ' + clip(stop, 30) : ''));
  }
  throw fail('other', 'no model');
}

// The answer written out as JSON instead of through the tool: the outermost {...} that parses.
function jsonIn(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { const v = JSON.parse(text.slice(a, b + 1)); return v && typeof v === 'object' && ('groups' in v || 'patient_info' in v) ? v : null; } catch (e) { return null; }
}

/* ---------- Checking the answer ---------- */
// A second guard after the model's own: record numbers, birthdays and full dates never go on a card.
const PATIENT_RE = /\b(?:mrn|dob|d\.o\.b|medical record|acct\s*#|account number|date of birth|pt name|patient name)\b|\b\d{1,2}\/\d{1,2}\/(?:19|20)\d{2}\b/i;
const SAY_AS = {
  hand: { r: 'right', right: 'right', 'right handed': 'right', l: 'left', left: 'left', 'left handed': 'left' },
  side: { r: 'right', right: 'right', l: 'left', left: 'left' },
  pace: { slow: 'slow', careful: 'slow', methodical: 'slow', steady: 'steady', moderate: 'steady', medium: 'steady', average: 'steady', fast: 'fast', quick: 'fast', rapid: 'fast' },
  comms: { signals: 'signals', signal: 'signals', 'hand signals': 'signals', verbal: 'verbal', verbally: 'verbal', talks: 'verbal', both: 'both' },
  approach: { open: 'open', lap: 'lap', laparoscopic: 'lap', laparoscopy: 'lap', robotic: 'robotic', robot: 'robotic', 'robotic assisted': 'robotic', arthroscopic: 'arthroscopic', scope: 'arthroscopic', endoscopic: 'endoscopic', thoracoscopic: 'thoracoscopic', vats: 'thoracoscopic', percutaneous: 'percutaneous', perc: 'percutaneous' },
};
const PATIENT = {};
// One filed detail, made safe and in the card's own words, or null if it doesn't fit.
function fit(c) {
  if (!c || typeof c !== 'object') return null;
  const spot = SPOTS[c.field];
  if (!spot) return null;
  let op = ['set', 'add', 'remove'].includes(c.op) ? c.op : 'add';
  let value = clip(c.value, spot.kind === 'note' ? 400 : 160);
  if (!value) return null;
  if (PATIENT_RE.test(value)) return PATIENT;
  if (spot.kind === 'glove') {
    const m = value.replace(/½/g, '.5').replace(/\s+1\/2\b/g, '.5').match(/\b([5-9](?:\.5)?)\b/);
    if (!m || !GLOVES.includes(m[1])) return null;
    return { doc: spot.doc, field: c.field, op: 'set', value: m[1], check: c.check === true };
  }
  if (spot.kind === 'one') {
    const k = norm(value).replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
    const words = SAY_AS[c.field] || {};
    const v = words[k] || (spot.opts.includes(k) ? k : '') || Object.keys(words).filter(w => w.length > 1).map(w => (new RegExp('\\b' + w + '\\b').test(k) ? words[w] : '')).find(Boolean) || '';
    if (!v || !spot.opts.includes(v)) return null;
    return { doc: spot.doc, field: c.field, op: 'set', value: v, check: c.check === true };
  }
  if (spot.kind === 'list' && op === 'set') op = 'add';
  if (spot.kind === 'note' && op === 'set') op = 'add';
  return { doc: spot.doc, field: c.field, op, value, check: c.check === true };
}
// A line the nurse typed or fixed herself, checked the same way as the ones read from a photo.
// Returns { change } when it fits, { patient: true } for patient details, { bad: true } otherwise.
export function fitTyped(field, op, value) {
  const n = fit({ field, op, value });
  if (n === PATIENT) return { patient: true };
  if (!n) return { bad: true };
  n.check = false;
  return { change: n };
}
// What Claude filed, checked against the refs it was given. Groups about the same surgeon and card
// are put together. Returns { patient, unreadable, groups: [{ sid, sname, pid, pname, changes }], unsure }.
export function parseReply(input, refs, docs) {
  const out = { patient: false, unreadable: false, cut: !!(input && input.cut), groups: [], unsure: [] };
  if (!input || typeof input !== 'object') { out.unreadable = true; return out; }
  if (input.patient_info === true) { out.patient = true; return out; }
  const unsure = (Array.isArray(input.unsure) ? input.unsure : []).filter(x => typeof x === 'string').map(x => clip(x, 120)).filter(Boolean).slice(0, 12);
  if (unsure.some(x => PATIENT_RE.test(x))) { out.patient = true; return out; }
  const byKey = new Map();
  for (const g of (Array.isArray(input.groups) ? input.groups : []).slice(0, 30)) {
    if (!g || typeof g !== 'object') continue;
    let sid = refs.S.get(clip(g.surgeon_ref, 10).toUpperCase()) || '';
    const pid = refs.P.get(clip(g.card_ref, 10).toUpperCase()) || '';
    const p = pid ? docs.procedures.get(pid) : null;
    if (p && p.surgeonId && docs.surgeons.has(p.surgeonId)) sid = p.surgeonId;   // the card decides whose it is
    const sname = clip(g.surgeon_name, 80), pname = clip(g.card_name, 80);
    const changes = [];
    for (const c of (Array.isArray(g.changes) ? g.changes : []).slice(0, 80)) {
      const n = fit(c);
      if (n === PATIENT) return { patient: true, unreadable: false, groups: [], unsure: [] };
      if (n) changes.push(n);
    }
    if (!changes.length) continue;
    const key = (sid || 'n:' + norm(sname)) + '|' + (pid || (changes.some(c => c.doc === 'procedures') ? 'n:' + norm(pname) : ''));
    const have = byKey.get(key);
    if (have) have.changes.push(...changes);
    else byKey.set(key, { sid, sname, pid: p ? pid : '', pname, changes });
  }
  out.groups = [...byKey.values()];
  out.unsure = unsure;
  out.unreadable = input.readable === false && !out.groups.length;
  return out;
}

/* ---------- Finding the card without a ref ---------- */
const TITLES = /\b(?:dr|doctor|md|dpm|facs|phd)\b\.?/g;
function nameWords(n) { return norm(n).replace(/[.,]/g, ' ').replace(TITLES, ' ').split(/\s+/).filter(w => w.length > 1); }
// surgeons: [[id, s]]. The one surgeon with that last name (and first initial, if two share it).
export function matchSurgeon(name, surgeons) {
  const w = nameWords(name);
  if (!w.length) return '';
  const last = w[w.length - 1];
  let hits = surgeons.filter(([, s]) => nameWords(s.name).includes(last));
  if (hits.length > 1 && w.length > 1) hits = hits.filter(([, s]) => (nameWords(s.name)[0] || '')[0] === w[0][0]);
  return hits.length === 1 ? hits[0][0] : '';
}
const SHORT = { lap: 'laparoscopic', chole: 'cholecystectomy', appy: 'appendectomy', ex: 'exploratory', tka: 'total knee arthroplasty', tha: 'total hip arthroplasty', tkr: 'total knee arthroplasty', thr: 'total hip arthroplasty', acl: 'anterior cruciate ligament', orif: 'open reduction internal fixation', tah: 'total abdominal hysterectomy', tlh: 'total laparoscopic hysterectomy', bso: 'bilateral salpingo oophorectomy', 'c-section': 'cesarean section', csection: 'cesarean section', lumpy: 'lumpectomy', ih: 'inguinal hernia', vh: 'ventral hernia', robotic: 'robotic', rob: 'robotic', bil: 'bilateral', rt: 'right', lt: 'left' };
function cardWords(n) {
  return norm(n).replace(/[^a-z0-9 -]+/g, ' ').split(/\s+/).filter(Boolean)
    .flatMap(w => (SHORT[w] || w).split(' ')).filter(w => w.length > 2 && !['and', 'the', 'with', 'repair'].includes(w));
}
// procs: [[id, p]] for one surgeon. The card whose name shares the most words, if it's clear.
export function matchCard(name, procs) {
  const a = cardWords(name);
  if (!a.length) return '';
  let best = '', score = 0, tie = false;
  for (const [id, p] of procs) {
    const b = cardWords(p.name);
    if (!b.length) continue;
    const shared = a.filter(w => b.includes(w)).length;
    const s = shared / Math.max(a.length, b.length);
    if (s > score) { best = id; score = s; tie = false; }
    else if (s === score && s > 0) tie = true;
  }
  return score >= 0.5 && !tie ? best : '';
}
