// OR Ready sharing: a procedure card and its surgeon's clinical preferences packed into a link,
// shown as a QR code or sent as a text. A day's cases ("Send to my team") go the same way: each case's
// time, room and card. So do a hospital's notes for per diem nurses. There's no server: everything
// rides inside the link.
// Private things never go in: temper face, private tips, small talk, case check-ins, the time-out
// rating, change history, what went unused, and photos. There is no place for a patient's name.

// The order matters: a shared card lists values in this order, without the names, to keep the QR code small.
// Only ever add new names at the end.
const SURGEON_KEYS = ['name', 'specialty', 'hospital', 'npi', 'hand', 'side', 'pace', 'comms', 'gloveSize', 'gloveNotes', 'gown',
  'roomTemp', 'lighting', 'music', 'quizzes', 'learners', 'anticipate'];
const PROC_KEYS = ['name', 'templateId', 'approach', 'robot', 'positioning', 'prep', 'dressings', 'trays', 'instruments', 'hold', 'vendor', 'system',
  'sizes', 'repName', 'repPhone', 'repInRoom', 'loaners', 'loanerNote', 'cement', 'power', 'cArm', 'cArmSide', 'cArmMonitor', 'tourniquet',
  'tourniquetPressure', 'esu', 'machines', 'sutures', 'meds', 'specimen', 'specimenHandling', 'specimenNotes', 'countNote', 'notes'];

function pick(doc, keys) {
  const out = {};
  for (const k of keys) {
    const v = doc && doc[k];
    if (Array.isArray(v) ? v.length : (v != null && String(v).trim() !== '')) out[k] = v;
  }
  return out;
}
// Only known fields, as plain text, with sane lengths: a link can come from anyone.
function tidy(obj, keys) {
  const out = {};
  for (const k of keys) {
    const v = obj && obj[k];
    if (typeof v === 'string') out[k] = v.slice(0, 4000);
    else if (Array.isArray(v)) out[k] = v.filter(x => typeof x === 'string').map(x => x.slice(0, 100)).slice(0, 20);
  }
  return out;
}

export function packCard(p, s, from) {
  return { v: 1, from: String(from || '').slice(0, 60), s: pick(s, SURGEON_KEYS), p: pick(p, PROC_KEYS) };
}
// Values in key order, with empty values at the end left off, and back.
function vals(obj, keys) {
  const out = keys.map(k => (obj[k] == null ? '' : obj[k]));
  while (out.length && (out[out.length - 1] === '' || (Array.isArray(out[out.length - 1]) && !out[out.length - 1].length))) out.pop();
  return out;
}
function unvals(values, keys) {
  const out = {};
  if (Array.isArray(values)) keys.forEach((k, i) => { if (values[i] !== undefined && values[i] !== '') out[k] = values[i]; });
  return out;
}
// [2, from, [surgeon values…], [card values…]]
function toRow(card) { return [2, card.from, vals(card.s, SURGEON_KEYS), vals(card.p, PROC_KEYS)]; }
function fromRow(row) {
  if (!Array.isArray(row) || row[0] !== 2 || !Array.isArray(row[2]) || !Array.isArray(row[3])) return null;
  return { v: 1, from: row[1], s: unvals(row[2], SURGEON_KEYS), p: unvals(row[3], PROC_KEYS) };
}

/* ---------- A day's cases ---------- */
export const LINEUP_MAX = 60;   // cases in one link
// [3, from, day, [surgeon values…], [[surgeon number, card values…]], [[time, room, card number]…]].
// A surgeon or card that comes up twice goes in once. items = [{ time, room, p, s }] in case order.
export function packLineup(day, items, from) {
  const surgeons = [], cards = [], cases = [];
  const sAt = new Map(), cAt = new Map();
  for (const it of items.slice(0, LINEUP_MAX)) {
    const sv = vals(pick(it.s, SURGEON_KEYS), SURGEON_KEYS);
    const sk = JSON.stringify(sv);
    if (!sAt.has(sk)) { sAt.set(sk, surgeons.length); surgeons.push(sv); }
    const pv = vals(pick(it.p, PROC_KEYS), PROC_KEYS);
    const ck = sAt.get(sk) + '|' + JSON.stringify(pv);
    if (!cAt.has(ck)) { cAt.set(ck, cards.length); cards.push([sAt.get(sk), pv]); }
    cases.push([/^\d{2}:\d{2}$/.test(it.time || '') ? it.time : '', String(it.room || '').slice(0, 20), cAt.get(ck)]);
  }
  return [3, String(from || '').slice(0, 60), day, surgeons, cards, cases];
}
/* ---------- A hospital's notes ---------- */
// [4, from, hospital id, hospital name, phone numbers, where things are, good to know, updated]
export function packNotes(n, from) {
  return [4, String(from || '').slice(0, 60), n.hid, String(n.name || '').slice(0, 120), n.phones || '', n.places || '', n.more || '', n.updatedAt || ''];
}
function notesFromRow(row) {
  const [, from, hid, name, phones, places, more, at] = row;
  const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
  if (typeof hid !== 'string' || !/^[a-z0-9-]{2,90}$/.test(hid)) throw new Error('bad-notes');
  const notes = { hid, name: str(name, 120), phones: str(phones, 2000), places: str(places, 2000), more: str(more, 2000), updatedAt: typeof at === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(at) ? at.slice(0, 30) : '' };
  if (!notes.phones.trim() && !notes.places.trim() && !notes.more.trim()) throw new Error('bad-notes');
  return { from: str(from, 60), notes };
}
function lineupFromRow(row) {
  const [, from, day, surgeons, cards, cases] = row;
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !Array.isArray(surgeons) || !Array.isArray(cards) || !Array.isArray(cases)) throw new Error('bad-lineup');
  const who = typeof from === 'string' ? from.slice(0, 60) : '';
  const S = surgeons.slice(0, LINEUP_MAX).map(v => tidy(unvals(v, SURGEON_KEYS), SURGEON_KEYS));
  const out = [];
  for (const x of cases.slice(0, LINEUP_MAX)) {
    if (!Array.isArray(x) || !Number.isInteger(x[2]) || x[2] < 0 || x[2] >= cards.length) continue;
    const c = cards[x[2]];
    if (!Array.isArray(c) || !Number.isInteger(c[0]) || c[0] < 0 || c[0] >= S.length) continue;
    const p = tidy(unvals(c[1], PROC_KEYS), PROC_KEYS);
    if (typeof p.name !== 'string' || !p.name.trim()) continue;
    out.push({
      time: typeof x[0] === 'string' && /^\d{2}:\d{2}$/.test(x[0]) ? x[0] : '',
      room: typeof x[1] === 'string' ? x[1].replace(/\s+/g, ' ').trim().slice(0, 20) : '',
      card: { v: 1, from: who, s: Object.assign({}, S[c[0]]), p },
    });
  }
  if (!out.length) throw new Error('bad-lineup');
  return { v: 1, from: who, day, cases: out };
}

/* ---------- Text that survives a link ---------- */
function toB64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64(text) {
  const t = text.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(t + '==='.slice((t.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
// Base32 (A–Z, 2–7): QR codes store these letters more tightly than mixed-case text.
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function toB32(bytes) {
  let out = '', bits = 0, value = 0;
  for (const b of bytes) {
    value = (value << 8) | b; bits += 8;
    while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}
function fromB32(text) {
  const out = [];
  let bits = 0, value = 0;
  for (const ch of text) {
    const i = B32.indexOf(ch);
    if (i < 0) throw new Error('bad-code');
    value = ((value << 5) | i) & 0xffff; bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return new Uint8Array(out);
}
async function squeeze(bytes, Stream) {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(new Stream('deflate-raw')));
  return new Uint8Array(await res.arrayBuffer());
}
// Unpacking stops early if a link would grow into something far bigger than any real day of cases.
const MAX_CODE = 150000, MAX_BYTES = 2000000;
async function inflate(bytes) {
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const parts = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.length;
    if (n > MAX_BYTES) { try { reader.cancel(); } catch (e) { /* stopping anyway */ } throw new Error('bad-code'); }
    parts.push(value);
  }
  const out = new Uint8Array(n);
  let at = 0;
  for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
}

// "Z…" is compressed and written in base32 (the shortest QR code); "J…" is uncompressed,
// for phones that can't compress. Lower-case "z…"/"j…" (base64) links still open.
async function encodeRow(row) {
  const bytes = new TextEncoder().encode(JSON.stringify(row));
  if (typeof CompressionStream === 'function') {
    try { return 'Z' + toB32(await squeeze(bytes, CompressionStream)); } catch (e) { /* plain instead */ }
  }
  return 'J' + toB32(bytes);
}
export async function encode(card) { return encodeRow(toRow(card)); }
export async function encodeLineup(day, items, from) { return encodeRow(packLineup(day, items, from)); }
export async function encodeNotes(n, from) { return encodeRow(packNotes(n, from)); }

async function unpack(code) {
  const c = String(code || '').trim();
  if (!(/^[zj][A-Za-z0-9_-]+$/.test(c) || /^[ZJ][A-Z2-7]+$/.test(c)) || c.length > MAX_CODE) throw new Error('bad-code');
  let bytes = /^[ZJ]/.test(c) ? fromB32(c.slice(1)) : fromB64(c.slice(1));
  if (c[0] === 'z' || c[0] === 'Z') {
    if (typeof DecompressionStream !== 'function') throw new Error('old-browser');
    bytes = await inflate(bytes);
  } else if (bytes.length > MAX_BYTES) throw new Error('bad-code');
  return JSON.parse(new TextDecoder().decode(bytes));
}
function cardFrom(data) {
  const card = Array.isArray(data) ? fromRow(data) : data;
  if (!card || card.v !== 1 || !card.p || !card.s || typeof card.p.name !== 'string' || !card.p.name.trim()) throw new Error('bad-card');
  return { v: 1, from: typeof card.from === 'string' ? card.from.slice(0, 60) : '', s: tidy(card.s, SURGEON_KEYS), p: tidy(card.p, PROC_KEYS) };
}
// A card link or a day's cases: { kind: 'card', card } or { kind: 'lineup', lineup }.
export async function decodeAny(code) {
  const data = await unpack(code);
  if (Array.isArray(data) && data[0] === 3) return { kind: 'lineup', lineup: lineupFromRow(data) };
  if (Array.isArray(data) && data[0] === 4) return Object.assign({ kind: 'notes' }, notesFromRow(data));
  return { kind: 'card', card: cardFrom(data) };
}
export async function decode(code) {
  const got = await decodeAny(code);
  if (got.kind !== 'card') throw new Error('bad-card');
  return got.card;
}

// The code from a whole link (a card "#c/…", a day's cases "#l/…" or hospital notes "#n/…"),
// a pasted message with a link in it, or the bare code.
export function codeFrom(text) {
  const t = String(text || '').trim();
  const m = t.match(/#[cln]\/([ZJ][A-Z2-7]+|[zj][A-Za-z0-9_-]+)/) || t.match(/^([ZJ][A-Z2-7]{16,}|[zj][A-Za-z0-9_-]{16,})$/);
  return m ? m[1] : null;
}
