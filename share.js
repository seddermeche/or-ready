// OR Ready card sharing: a procedure card and its surgeon's clinical preferences packed into a link,
// shown as a QR code or sent as a text. There's no server: the whole card rides inside the link.
// Private things never go in: temper face, private tips, small talk, case check-ins, the time-out
// rating, change history and photos.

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
// [2, from, [surgeon values…], [card values…]], with empty values at the end left off.
function toRow(card) {
  const vals = (obj, keys) => { const out = keys.map(k => (obj[k] == null ? '' : obj[k])); while (out.length && (out[out.length - 1] === '' || (Array.isArray(out[out.length - 1]) && !out[out.length - 1].length))) out.pop(); return out; };
  return [2, card.from, vals(card.s, SURGEON_KEYS), vals(card.p, PROC_KEYS)];
}
function fromRow(row) {
  if (!Array.isArray(row) || row[0] !== 2 || !Array.isArray(row[2]) || !Array.isArray(row[3])) return null;
  const obj = (vals, keys) => { const out = {}; keys.forEach((k, i) => { if (vals[i] !== undefined && vals[i] !== '') out[k] = vals[i]; }); return out; };
  return { v: 1, from: row[1], s: obj(row[2], SURGEON_KEYS), p: obj(row[3], PROC_KEYS) };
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

// "Z…" is the card compressed and written in base32 (the shortest QR code); "J…" is uncompressed,
// for phones that can't compress. Lower-case "z…"/"j…" (base64) links still open.
export async function encode(card) {
  const bytes = new TextEncoder().encode(JSON.stringify(toRow(card)));
  if (typeof CompressionStream === 'function') {
    try { return 'Z' + toB32(await squeeze(bytes, CompressionStream)); } catch (e) { /* plain instead */ }
  }
  return 'J' + toB32(bytes);
}
export async function decode(code) {
  const c = String(code || '').trim();
  if (!(/^[zj][A-Za-z0-9_-]+$/.test(c) || /^[ZJ][A-Z2-7]+$/.test(c)) || c.length > 12000) throw new Error('bad-code');
  let bytes = /^[ZJ]/.test(c) ? fromB32(c.slice(1)) : fromB64(c.slice(1));
  if (c[0] === 'z' || c[0] === 'Z') {
    if (typeof DecompressionStream !== 'function') throw new Error('old-browser');
    bytes = await squeeze(bytes, DecompressionStream);
  }
  let card = JSON.parse(new TextDecoder().decode(bytes));
  if (Array.isArray(card)) card = fromRow(card);
  if (!card || card.v !== 1 || !card.p || !card.s || typeof card.p.name !== 'string' || !card.p.name.trim()) throw new Error('bad-card');
  return { v: 1, from: typeof card.from === 'string' ? card.from.slice(0, 60) : '', s: tidy(card.s, SURGEON_KEYS), p: tidy(card.p, PROC_KEYS) };
}

// The card code from a whole link, a pasted message with a link in it, or the bare code.
export function codeFrom(text) {
  const t = String(text || '').trim();
  const m = t.match(/#c\/([ZJ][A-Z2-7]+|[zj][A-Za-z0-9_-]+)/) || t.match(/^([ZJ][A-Z2-7]{16,}|[zj][A-Za-z0-9_-]{16,})$/);
  return m ? m[1] : null;
}
