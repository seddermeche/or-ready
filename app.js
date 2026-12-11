// OR Mate: surgeon preference cards for OR nurses and surgical techs.
// Plain JavaScript, no build step. Cards are saved on the phone (see db.js);
// the built-in lists and standard cards live in catalog.js.

import * as store from './db.js';
import * as C from './catalog.js';
import * as S from './smart.js';
import * as P from './print.js';
import * as HL from './hospitals.js';
import * as HX from './history.js';
import * as V from './voice.js';
import * as R from './reader.js';
import * as SH from './share.js';
import * as ART from './art.js';

const APP_VERSION = '1.30.0';

/* ---------- Card vocabulary ---------- */
const GLOVES = ['5.5', '6', '6.5', '7', '7.5', '8', '8.5', '9'];
const TEMPERS = [
  { v: 'easygoing', e: '😊', l: 'Easygoing' },
  { v: 'calm', e: '😌', l: 'Calm' },
  { v: 'business', e: '😐', l: 'All business' },
  { v: 'tense', e: '😬', l: 'Tense' },
  { v: 'fuse', e: '😤', l: 'Short fuse' },
];
const OPTS = {
  hand: [['right', 'Right'], ['left', 'Left']],
  side: [['left', 'Left'], ['right', 'Right']],
  pace: [['slow', 'Slow & careful'], ['steady', 'Steady'], ['fast', 'Fast']],
  comms: [['signals', 'Hand signals'], ['verbal', 'Verbal'], ['both', 'Both']],
  quizzes: [['often', 'Often'], ['sometimes', 'Sometimes'], ['rarely', 'Rarely']],
  learners: [['likes', 'Likes them'], ['either', 'Either way'], ['prefers-not', 'Prefers not']],
  anticipate: [['yes', 'Yes'], ['no', 'No']],
  timeout: [['always', 'Always'], ['rushes', 'Sometimes rushes'], ['skips', 'Skips it']],
  approach: C.APPROACHES,
  cArm: C.CARM,
  cArmSide: C.CARM_SIDE,
  tourniquet: C.TOURNIQUET,
  repInRoom: C.REP_IN_ROOM,
  handling: C.SPECIMEN_HANDLING,
};
const TIMEOUT_TONE = { always: 'ok', rushes: 'warn', skips: 'stop' };
// Case check-ins: a few private taps after a case. A surgeon's pattern shows only after
// PATTERN_AFTER cases, so one good or bad day doesn't decide it, and uses the last PATTERN_WINDOW.
const CHECK = {
  patience: [['patient', 'Patient'], ['okay', 'Okay'], ['impatient', 'Impatient']],
  delays: [['calm', 'Stays calm'], ['frustrated', 'Gets frustrated'], ['loses-it', 'Loses temper']],
  talk: [['chatty', 'Chatty'], ['needed', 'Talks when needed'], ['quiet', 'Quiet']],
};
const CHECK_LABELS = { mood: 'Mood', patience: 'Patience', delays: 'When something’s late or missing', talk: 'Talk' };
const PATTERN_AFTER = 3;
const PATTERN_WINDOW = 20;
const HUES = [214, 336, 262, 196, 24, 300, 232, 8];
const PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
// What a setup photo shows. The label prints under the photo.
const PHOTO_LABELS = [['back-table', 'Back table'], ['mayo', 'Mayo stand'], ['room', 'Room setup'], ['position', 'Positioning'], ['equipment', 'Equipment'], ['other', 'Other']];
function photoLabel(p, id) { const v = p && p.photoLabels && p.photoLabels[id]; const o = PHOTO_LABELS.find(x => x[0] === v); return o ? o[1] : ''; }
const LINE_FIELDS = ['trays', 'instruments', 'hold', 'sutures', 'meds', 'machines', 'loaners'];

/* ---------- State ---------- */
const state = {
  ready: false,
  storage: 'loading',   // 'device' (saved on this phone) or 'memory' (this browser can't save)
  surgeons: new Map(),
  procedures: new Map(),
  recents: [],          // procedure ids, newest first
  installDismissed: false,
  lastBackup: null,
  backupSnooze: null,   // the weekly backup reminder waits until this time after "Later"
  me: '',               // your name or initials, saved with each change you make
  role: 'all',          // procedure cards shown for everyone, the scrub or the circulator
  cases: {},            // 'YYYY-MM-DD' -> [{ id, pid, time, room }], your cases in order
  caseNav: null,        // { day, idx } when a card was opened from My cases
  casesEdit: false,
  online: navigator.onLine !== false,
  updateReady: null,    // a waiting service worker
  q: '',
  hospital: '',
  pulled: {},           // procedure id -> Set of checked pull-list items (this visit only)
  dayPulls: {},         // 'YYYY-MM-DD' -> ticked items on that day's pull list
  hospitalNotes: {},    // hospital id -> notes for a nurse's first shift there (phone numbers, places, good to know)
  readKey: '',          // the Claude key for Read my notes: on this phone only, never in backups or links
  aiConsent: null,      // when she allowed Read my notes to send photos to Anthropic (Apple rule 5.1.2(i))
  pullRoom: '',         // the room the day's pull list shows ('' = all rooms)
  view: { name: 'home' },
};
const memoryPhotos = new Map();
const photoURLs = new Map();
let sheetCtl = null;
let installPrompt = null;

/* ---------- Small helpers ---------- */
const $ = sel => document.querySelector(sel);
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : String(v));
    }
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : String(kid));
  }
  return el;
}
function put(el, ...kids) { el.replaceChildren(...kids.flat(Infinity).filter(k => k != null && k !== false)); }

const ICONS = {
  search: '<path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4.2-4.2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  chev: '<path d="M9 5l7 7-7 7"/>',
  down: '<path d="M5 9l7 7 7-7"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  alert: '<path d="M12 3 2 20h20L12 3Z"/><path d="M12 10v4M12 17.2v.1"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8v.1"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  card: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5Z"/>',
  phone: '<path d="M6.5 3.5h3l1.5 4-2 1.2a11 11 0 0 0 6.3 6.3l1.2-2 4 1.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2Z"/>',
  hospital: '<path d="M4 21V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v16M9 21v-4h6v4M12 7v5M9.5 9.5h5"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>',
  layers: '<path d="M12 3 3 8l9 5 9-5-9-5Z"/><path d="M3 13l9 5 9-5"/>',
  printer: '<path d="M7 9V3h10v6"/><path d="M7 18H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M7 14h10v7H7z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  share: '<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z"/><path d="M14 14h2v2h-2zM18 14h2M14 18h2M18 18h2v2"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  up: '<path d="M6 15l6-6 6 6"/>',
  scissors: '<circle cx="6" cy="17.5" r="2.8"/><circle cx="6" cy="6.5" r="2.8"/><path d="M8.3 8.2 20 18M8.3 15.8 20 6"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
  smile: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14a4.5 4.5 0 0 0 7 0"/><path d="M9.5 9.5h.01M14.5 9.5h.01"/>',
  home: '<path d="M4 11 12 4.5l8 6.5"/><path d="M6 9.5V20h4.5v-5.5h3V20H18V9.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  bolt: '<path d="M13 3 5 14h6l-1 7 8-11h-6l1-7z"/>',
  user: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
  surgeon: '<path d="M6.3 8C6.3 4.9 8.8 2.5 12 2.5s5.7 2.4 5.7 5.5Z" fill="currentColor"/><path d="M7.2 8v1.6a4.8 4.8 0 0 0 9.6 0V8"/><path d="M9.6 11.6h4.8"/><path d="M3.5 22c0-3.6 3.8-6.3 8.5-6.3s8.5 2.7 8.5 6.3"/><path d="M10 15.9l2 2.4 2-2.4"/><path d="M12 4.3v2.4M10.8 5.5h2.4" stroke-width="1.6" style="stroke:var(--accent-soft)"/>',
  hospitalSign: '<path d="M3 21h18"/><path d="M5 21V7h14v14"/><path d="M9 21v-4h6v4"/><path d="M12 9.5v5M9.5 12h5"/><path d="M9 7V3.5h6V7"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  pen: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  offline: '<path d="M3 3l18 18"/><path d="M8.6 15.6a5 5 0 0 1 6.8 0M5.2 12.2a10 10 0 0 1 4.3-2.4M14.6 9.9a10 10 0 0 1 4.2 2.3M2 8.8a15 15 0 0 1 4.6-2.9M10.2 5.1A15 15 0 0 1 22 8.8"/><path d="M12 19.5h.01"/>',
};
function icon(name) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', 'ic ic-' + name);
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('fill', 'none');
  s.setAttribute('stroke', 'currentColor');
  s.setAttribute('stroke-width', '2');
  s.setAttribute('stroke-linecap', 'round');
  s.setAttribute('stroke-linejoin', 'round');
  s.innerHTML = ICONS[name];
  return s;
}

function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }
function matches(hay, q) {
  const n = norm(hay);
  return norm(q).split(/\s+/).filter(Boolean).every(t => n.includes(t));
}
function gloveText(v) { return v ? String(v).replace(/\.5$/, '½') : ''; }
function lab(group, v) { const o = (OPTS[group] || []).find(x => x[0] === v); return o ? o[1] : ''; }
function temperOf(v) { return TEMPERS.find(t => t.v === v) || null; }
// The face shown for a surgeon: the one you picked, or else the one their check-ins point to.
function faceOf(s) {
  const t = temperOf(s && s.temper);
  if (t) return t;
  const m = casePattern(s).mood;
  const top = m && m.word !== 'Varies' ? temperOf(m.top) : null;
  return top ? Object.assign({}, top, { l: m.word + ' ' + top.l.toLowerCase() }) : null;
}
/* ---------- Case check-ins and the pattern they add up to ---------- */
function checkinsOf(s) { return Array.isArray(s && s.checkins) ? s.checkins : []; }
// For each question: how often each answer came up in the recent cases, and the usual one.
function casePattern(s) {
  const list = checkinsOf(s).slice(-PATTERN_WINDOW);
  const tally = (key, values) => {
    const answered = list.filter(c => c[key] && values.includes(c[key]));
    if (answered.length < PATTERN_AFTER) return null;
    const counts = values.map(v => [v, answered.filter(c => c[key] === v).length]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
    const [top, n] = counts[0];
    const share = n / answered.length;
    // Usually: most of the time. Often: the most common answer by a clear margin. Otherwise it varies.
    const word = share >= 0.6 ? 'Usually' : (share >= 0.4 && (counts.length < 2 || counts[1][1] < n)) ? 'Often' : 'Varies';
    return { top, n, of: answered.length, counts, word };
  };
  return {
    total: checkinsOf(s).length,
    recent: list.length,
    mood: tally('mood', TEMPERS.map(t => t.v)),
    patience: tally('patience', CHECK.patience.map(x => x[0])),
    delays: tally('delays', CHECK.delays.map(x => x[0])),
    talk: tally('talk', CHECK.talk.map(x => x[0])),
  };
}
function checkLabel(key, v) {
  if (key === 'mood') { const t = temperOf(v); return t ? t.e + ' ' + t.l : ''; }
  const o = (CHECK[key] || []).find(x => x[0] === v);
  return o ? o[1] : '';
}
function nameParts(name) { return String(name || '').trim().replace(/^dr\.?\s+/i, '').split(/\s+/).filter(Boolean); }
function initials(name) {
  const p = nameParts(name);
  if (!p.length) return '?';
  return ((p[0][0] || '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
}
function shortName(name) {
  const p = nameParts(name);
  if (!p.length) return 'Back';
  const last = p[p.length - 1];
  return /^\s*dr\.?\s/i.test(String(name)) ? 'Dr. ' + last : last;
}
function hue(name) {
  let x = 7;
  for (const c of String(name || '')) x = (x * 31 + c.codePointAt(0)) >>> 0;
  return HUES[x % HUES.length];
}
function lines(text) { return String(text || '').split(/\n+/).map(s => s.replace(/^[\s•\-–*]+/, '').trim()).filter(Boolean); }
function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }
function listJoin(items) { return items.length < 3 ? items.join(' and ') : items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1]; }
function newId() {
  try { return crypto.randomUUID().replace(/-/g, ''); }
  catch (e) { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
}
function lastName(name) { const p = nameParts(name); return p[p.length - 1] || ''; }
function sortKey(name) { return norm(lastName(name) + ' ' + nameParts(name).join(' ')); }
function surgeonsSorted() {
  return [...state.surgeons]
    .filter(([, s]) => !state.hospital || norm(s.hospital) === norm(state.hospital))
    .sort((a, b) => sortKey(a[1].name).localeCompare(sortKey(b[1].name)));
}
function procsFor(sid) { return [...state.procedures].filter(([, p]) => p.surgeonId === sid).sort((a, b) => norm(a[1].name).localeCompare(norm(b[1].name))); }
function liveProcs() {
  return [...state.procedures].filter(([, p]) => {
    const s = state.surgeons.get(p.surgeonId);
    return s && (!state.hospital || norm(s.hospital) === norm(state.hospital));
  });
}
function hospitals() {
  const seen = new Map();
  for (const s of state.surgeons.values()) {
    const v = String(s.hospital || '').trim();
    if (v && !seen.has(norm(v))) seen.set(norm(v), v);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}
function itemCount(p) { return LINE_FIELDS.filter(f => f !== 'loaners').reduce((n, f) => n + lines(p[f]).length, 0); }
function canEdit() { return state.ready; }
function isStandalone() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
function isIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
function nowIso() { return new Date().toISOString(); }
function shortDate(iso) {
  try { return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); }
  catch (e) { return ''; }
}

/* ---------- Data: load, save, delete ---------- */
async function boot() {
  try {
    await store.openDB();
    const [surgeons, procedures, recents, dismissed, lastBackup, me, role, cases, dayPulls, hospitalNotes, readKey, backupSnooze, aiConsent] = await Promise.all([
      store.getAll('surgeons'), store.getAll('procedures'),
      store.getMeta('recents', []), store.getMeta('installDismissed', false), store.getMeta('lastBackup', null),
      store.getMeta('me', ''), store.getMeta('role', 'all'), store.getMeta('cases', {}), store.getMeta('dayPulls', {}),
      store.getMeta('hospitalNotes', {}), store.getMeta('readKey', ''), store.getMeta('backupSnooze', null),
      store.getMeta('aiConsent', null),
    ]);
    state.surgeons = new Map(surgeons.map(s => [s.id, s]));
    state.procedures = new Map(procedures.map(p => [p.id, p]));
    state.recents = Array.isArray(recents) ? recents : [];
    state.installDismissed = !!dismissed;
    state.lastBackup = lastBackup;
    state.backupSnooze = typeof backupSnooze === 'string' ? backupSnooze : null;
    state.me = typeof me === 'string' ? me : '';
    state.role = ['all', 'scrub', 'circ'].includes(role) ? role : 'all';
    state.cases = cases && typeof cases === 'object' && !Array.isArray(cases) ? cases : {};
    state.dayPulls = dayPulls && typeof dayPulls === 'object' && !Array.isArray(dayPulls) ? dayPulls : {};
    state.hospitalNotes = hospitalNotes && typeof hospitalNotes === 'object' && !Array.isArray(hospitalNotes) ? hospitalNotes : {};
    state.readKey = typeof readKey === 'string' ? readKey : '';
    state.aiConsent = typeof aiConsent === 'string' ? aiConsent : null;
    state.storage = 'device';
  } catch (e) {
    state.storage = 'memory';
  }
  state.ready = true;
  refresh();
  if (pendingShare) { const code = pendingShare; pendingShare = null; openShared(code); }
}

let askedPersist = false;
function requestPersist() {
  if (askedPersist) return;
  askedPersist = true;
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* optional */ }
}
async function saveDoc(kind, id, body) {
  const doc = Object.assign({}, body, { id });
  const prev = state[kind].get(id);
  state[kind].set(id, doc);
  refresh();
  if (state.storage !== 'device') return;
  try { await store.put(kind, doc); requestPersist(); }
  catch (e) {
    if (prev) state[kind].set(id, prev); else state[kind].delete(id);
    refresh();
    throw e;
  }
}
async function removeDoc(kind, id) {
  const prev = state[kind].get(id);
  state[kind].delete(id);
  refresh();
  if (state.storage !== 'device') return;
  try { await store.remove(kind, id); }
  catch (e) { if (prev) state[kind].set(id, prev); refresh(); throw e; }
}
async function addPhoto(blob) {
  const id = 'ph-' + newId();
  if (state.storage === 'device') await store.savePhoto(id, blob);
  else memoryPhotos.set(id, blob);
  photoURLs.set(id, URL.createObjectURL(blob));
  return id;
}
function dropPhoto(id) {
  if (!id) return;
  const url = photoURLs.get(id);
  if (url) URL.revokeObjectURL(url);
  photoURLs.delete(id);
  if (state.storage === 'device') store.deletePhoto(id);
  else memoryPhotos.delete(id);
}
async function photoURL(id) {
  if (photoURLs.has(id)) return photoURLs.get(id);
  let blob = null;
  if (state.storage === 'device') { try { blob = await store.loadPhoto(id); } catch (e) { blob = null; } }
  else blob = memoryPhotos.get(id) || null;
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  photoURLs.set(id, url);
  return url;
}
function photoImg(id, alt) {
  const img = h('img', { alt, decoding: 'async' });
  const missing = () => { img.dataset.missing = '1'; };
  photoURL(id).then(url => { if (url) img.src = url; else missing(); }).catch(missing);
  img.addEventListener('error', missing);
  return img;
}
function rememberRecent(pid) {
  state.recents = [pid, ...state.recents.filter(x => x !== pid)].slice(0, 6);
  if (state.storage === 'device') store.setMeta('recents', state.recents);
}

function saveError() { return 'Couldn’t save on this phone. Check that your phone has free space, then try again.'; }

/* ---------- Navigation (each screen has its own address, so the back gesture works) ---------- */
function urlFor(v) {
  if (v.name === 'surgeon') return '#s/' + encodeURIComponent(v.id);
  if (v.name === 'procedure') return '#p/' + encodeURIComponent(v.id);
  if (v.name === 'changes') return '#changes';
  if (v.name === 'cases') return '#cases' + (v.day ? '/' + v.day : '');
  if (v.name === 'pull') return '#pull' + (v.day ? '/' + v.day : '');
  return location.pathname + location.search;
}
function parseRoute() {
  const raw = location.hash.replace(/^#\/?/, '');
  const i = raw.indexOf('/');
  const kind = i > 0 ? raw.slice(0, i) : raw;
  const id = i > 0 ? decodeURIComponent(raw.slice(i + 1)) : '';
  if (kind === 's' && id) return { name: 'surgeon', id };
  if (kind === 'p' && id) return { name: 'procedure', id };
  if (kind === 'changes') return { name: 'changes' };
  if (kind === 'cases') return { name: 'cases', day: /^\d{4}-\d{2}-\d{2}$/.test(id) ? id : '' };
  if (kind === 'pull') return { name: 'pull', day: /^\d{4}-\d{2}-\d{2}$/.test(id) ? id : '' };
  return { name: 'home' };
}
const scrollMemo = new Map();
function memoScroll() { scrollMemo.set(location.hash || '#', window.scrollY); }
function go(view) {
  memoScroll();
  const depth = ((history.state && history.state.depth) || 0) + 1;
  history.pushState({ depth }, '', urlFor(view));
  show(view, 0);
}
function back() {
  const depth = (history.state && history.state.depth) || 0;
  if (depth > 0) { history.back(); return; }
  const prev = state.view;
  const target = prev.name === 'procedure' && prev.sid && state.surgeons.has(prev.sid) ? { name: 'surgeon', id: prev.sid }
    : prev.name === 'pull' ? { name: 'cases', day: prev.day } : { name: 'home' };
  history.replaceState({ depth: 0 }, '', urlFor(target));
  show(target, 0);
}
function goHome() {
  history.replaceState({ depth: 0 }, '', urlFor({ name: 'home' }));
  show({ name: 'home' }, 0);
}
let lastURL = location.href;
let lastState = null;
window.addEventListener('popstate', () => {
  const menu = $('#menu-root');
  if (menu && menu.classList.contains('open')) {
    // A back swipe while the menu is open closes the menu and stays on this page.
    history.pushState(lastState, '', lastURL);
    closeMenu(true);
    return;
  }
  closeMenu(true);
  if (sheetCtl) {
    if (sheetCtl.isDirty()) { history.pushState(history.state, '', lastURL); sheetCtl.tryClose(); return; }
    sheetCtl.close(true);
  }
  closeLightbox();
  show(parseRoute(), scrollMemo.get(location.hash || '#') || 0);
});
function show(view, scroll) {
  if (view.name === 'procedure') {
    const p = state.procedures.get(view.id);
    if (p) view = Object.assign({}, view, { sid: p.surgeonId });
  }
  state.view = view;
  lastURL = location.href;
  lastState = history.state;
  mount();
  requestAnimationFrame(() => window.scrollTo(0, scroll || 0));
}
function mount() {
  closeLightbox();
  put($('#main'), h('div', { class: 'main-in enter', id: 'main-in' }));
  const v = state.view;
  if (v.name === 'surgeon') { barSurgeon(); paintSurgeon(); }
  else if (v.name === 'procedure') { barProcedure(); paintProcedure(); }
  else if (v.name === 'changes') { barNav('Recent changes'); paintChanges(); }
  else if (v.name === 'cases') { barNav('My cases'); paintCases(); }
  else if (v.name === 'pull') { barNav('Pull list'); paintPull(); }
  else { barHome(); paintHome(); }
  updateFab();
}
function refresh() {
  const v = state.view;
  if (v.name === 'surgeon') {
    if (state.ready && !state.surgeons.has(v.id)) { goHome(); return; }
    barSurgeon(); paintSurgeon();
  } else if (v.name === 'procedure') {
    if (state.ready && !state.procedures.has(v.id)) { leaveMissing(); return; }
    barProcedure(); paintProcedure();
  } else if (v.name === 'changes') {
    paintChanges();
  } else if (v.name === 'cases') {
    paintCases();
  } else if (v.name === 'pull') {
    paintPull();
  } else {
    paintHome();
  }
  updateFab();
}
function leaveMissing() {
  const v = state.view;
  if (v.sid && state.surgeons.has(v.sid)) {
    history.replaceState(history.state, '', urlFor({ name: 'surgeon', id: v.sid }));
    show({ name: 'surgeon', id: v.sid }, 0);
    return;
  }
  goHome();
}
function updateFab() {
  const show = state.view.name === 'home' && state.ready && state.surgeons.size > 0;
  $('#fab').hidden = !show;
  $('#fab-notes').hidden = !show;
}
function updateBarScrolled() {
  const bar = $('#bar');
  if (!bar) return;
  bar.classList.toggle('is-scrolled', window.scrollY > 6);
  bar.classList.toggle('show-title', window.scrollY > 72);
}
function backLabel() {
  const v = state.view;
  if (v.name === 'procedure' && v.sid) { const s = state.surgeons.get(v.sid); if (s) return shortName(s.name); }
  if (v.name === 'pull') return 'My cases';
  return 'Cards';
}

/* ---------- Shared pieces ---------- */
function avatar(s, size) {
  const t = size === 'xs' ? null : faceOf(s);
  return h('span', { class: 'av av-' + size, style: '--h:' + hue(s && s.name), 'aria-hidden': 'true' },
    initials(s && s.name),
    t ? h('span', { class: 'av-mood' }, t.e) : null);
}
function chip(text, tone, emoji) {
  return h('span', { class: 'chip' + (tone ? ' chip-' + tone : '') },
    emoji ? h('span', { class: 'chip-e', 'aria-hidden': 'true' }, emoji) : null,
    tone === 'ok' ? icon('check') : (tone === 'warn' || tone === 'stop') ? icon('alert') : null,
    text);
}
function banner(tone, title, text, actions) {
  return h('div', { class: 'banner' + (tone === 'info' ? '' : ' banner-' + tone), role: 'status' },
    icon(tone === 'info' ? 'info' : tone === 'update' ? 'refresh' : 'alert'),
    h('div', { class: 'banner-txt' }, h('b', null, title), text ? h('p', null, text) : null),
    actions || null);
}
function banners() {
  const out = [];
  if (state.updateReady) {
    out.push(banner('update', 'A new version of OR Mate is ready', null,
      h('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: applyUpdate }, 'Update')));
  }
  if (state.storage === 'memory') out.push(banner('warn', 'This browser can’t save cards', 'Open OR Mate in Safari or Chrome, not in a private window, so your cards are kept.'));
  return out;
}
function part(title, ...kids) { return h('div', { class: 'part' }, h('h2', { class: 'sec-h' }, title), ...kids); }
function dl(rows) { return h('dl', { class: 'dl' }, rows.map(([k, v]) => [h('dt', null, k), h('dd', null, v)])); }
function addLine(text, fn) {
  return canEdit() ? h('button', { class: 'add-line', type: 'button', onclick: fn }, icon('plus'), text) : h('p', { class: 'muted' }, 'Not filled in yet.');
}
function callout(tone, title, text) {
  return h('div', { class: 'callout callout-' + tone, role: 'note' }, icon(tone === 'stop' ? 'alert' : tone === 'warn' ? 'alert' : 'info'),
    h('p', null, title ? h('strong', null, title + ' ') : null, text));
}
function approachText(p) {
  const a = lab('approach', p.approach);
  if (a && p.robot) return a + ' · ' + p.robot;
  return a || p.robot || '';
}

function surgeonRow(id, s) {
  const procs = procsFor(id);
  const n = procs.length;
  const fresh = !!HX.recentChange(s) || procs.some(([, p]) => HX.recentChange(p));
  return h('button', { class: 'row', type: 'button', onclick: () => go({ name: 'surgeon', id }) },
    avatar(s, 'sm'),
    h('span', { class: 'row-main' },
      h('span', { class: 'row-title' }, h('span', { class: 't' }, s.name || 'Unnamed surgeon')),
      h('span', { class: 'row-sub' }, s.sample ? h('span', { class: 'tag' }, 'Sample') : null, fresh ? h('span', { class: 'tag tag-new' }, 'Updated') : null, [s.specialty, s.hospital && !state.hospital ? s.hospital : null, n ? plural(n, 'card') : 'No cards yet'].filter(Boolean).join(' · '))),
    s.gloveSize ? h('span', { class: 'glove-mini', title: 'Glove size' }, h('b', null, gloveText(s.gloveSize)), h('small', null, 'Gloves')) : null,
    icon('chev'));
}
function procRow(id, p, withSurgeon) {
  const s = state.surgeons.get(p.surgeonId) || {};
  const n = itemCount(p);
  const photos = (p.photos || []).length;
  const sub = withSurgeon
    ? [s.name, approachText(p) || s.specialty].filter(Boolean).join(' · ')
    : [approachText(p), n ? plural(n, 'item') : null, photos ? plural(photos, 'photo') : null].filter(Boolean).join(' · ') || 'Tap to fill in';
  const fresh = !!HX.recentChange(p);
  return h('button', { class: 'row', type: 'button', onclick: () => go({ name: 'procedure', id }) },
    h('span', { class: 'proc-ic', 'aria-hidden': 'true' }, icon('card')),
    h('span', { class: 'row-main' },
      h('span', { class: 'row-title' }, h('span', { class: 't' }, p.name || 'Untitled procedure')),
      h('span', { class: 'row-sub' }, p.sample ? h('span', { class: 'tag' }, 'Sample') : null, fresh ? h('span', { class: 'tag tag-new' }, 'Updated') : null, sub)),
    icon('chev'));
}
function skeletonList() {
  return h('div', { class: 'list', 'aria-busy': 'true', 'aria-label': 'Loading your cards' }, [0, 1, 2].map(() =>
    h('div', { class: 'row row-skel' }, h('span', { class: 'sk sk-av' }), h('span', { class: 'row-main' }, h('span', { class: 'sk sk-l1' }), h('span', { class: 'sk sk-l2' })))));
}

/* ---------- Home ---------- */
function barHome() {
  const bar = $('#bar');
  bar.className = 'bar bar-home';
  const input = h('input', { id: 'q', type: 'search', placeholder: 'Search surgeon or procedure', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'search', 'aria-label': 'Search surgeon or procedure' });
  input.value = state.q;
  input.addEventListener('input', () => { state.q = input.value; paintHome(); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter') input.blur(); });
  const clear = h('button', { class: 'icon-btn', id: 'q-clear', type: 'button', 'aria-label': 'Clear search', hidden: !state.q, onclick: () => { state.q = ''; input.value = ''; paintHome(); input.focus(); } }, icon('x'));
  const box = h('div', { class: 'search' }, icon('search'), input, clear);
  box.addEventListener('click', e => { if (e.target === box) input.focus(); });
  put(bar, h('div', { class: 'bar-in' },
    h('div', { class: 'brand-row' },
      h('div', { class: 'brand-left' },
        h('button', { class: 'icon-btn menu-btn', id: 'menu-btn', type: 'button', 'aria-label': 'Open menu', 'aria-haspopup': 'dialog', onclick: openMenu }, icon('menu')),
        h('div', { class: 'brand', role: 'heading', 'aria-level': '1' }, h('span', { class: 'brand-or' }, 'OR'), h('span', null, 'Mate'))),
      h('div', { class: 'brand-side' },
        h('span', { class: 'count', id: 'count' }),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Settings and backup', onclick: openSettings }, icon('gear')))),
    box));
  updateBarScrolled();
}
// Top right of home: how many cards, or "Offline" when there's no signal (everything still works).
function paintCount() {
  const count = $('#count');
  if (!count) return;
  count.classList.toggle('is-net', !state.online);
  if (!state.online) {
    put(count, h('span', { class: 'net', title: 'No signal. Your cards are saved on this phone and still work.' }, icon('offline'), 'Offline'));
    return;
  }
  const ns = state.surgeons.size, np = [...state.procedures.values()].filter(p => state.surgeons.has(p.surgeonId)).length;
  count.textContent = state.ready ? plural(ns, 'surgeon') + ' · ' + plural(np, 'card') : '';
}
function paintHome() {
  const inner = $('#main-in');
  if (!inner) return;
  paintCount();
  const clear = $('#q-clear');
  if (clear) clear.hidden = !state.q;

  const q = state.q.trim();
  const kids = banners();
  kids.push(backupBanner());
  kids.push(installBanner());
  if (!state.ready) kids.push(skeletonList());
  else if (!state.surgeons.size) kids.push(emptyHome());
  else {
    kids.push(hospitalFilter());
    if (q) kids.push(...searchResults(q));
    else kids.push(...homeLists());
  }
  if (state.ready && state.storage === 'device') {
    kids.push(h('p', { class: 'foot' }, icon('lock'), 'Saved on this phone only. ',
      h('button', { class: 'foot-link', type: 'button', onclick: openSettings }, state.lastBackup ? 'Last backup ' + shortDate(state.lastBackup) : 'Back up your cards')));
  }
  put(inner, kids);
}
function hospitalFilter() {
  const list = hospitals();
  if (list.length < 2) { state.hospital = ''; return null; }
  if (state.hospital && !list.some(x => norm(x) === norm(state.hospital))) state.hospital = '';
  const pick = v => { state.hospital = v; paintHome(); };
  return h('div', { class: 'filters', role: 'group', 'aria-label': 'Filter by hospital' },
    h('button', { type: 'button', class: 'filter' + (!state.hospital ? ' on' : ''), 'aria-pressed': !state.hospital ? 'true' : 'false', onclick: () => pick('') }, 'All hospitals'),
    list.map(x => h('button', { type: 'button', class: 'filter' + (norm(x) === norm(state.hospital) ? ' on' : ''), 'aria-pressed': norm(x) === norm(state.hospital) ? 'true' : 'false', onclick: () => pick(x) }, icon('hospital'), x)));
}
function homeLists() {
  const out = [];
  const cases = homeCases();
  if (cases) out.push(cases);
  const recent = state.recents.map(id => [id, state.procedures.get(id)])
    .filter(([, p]) => p && state.surgeons.has(p.surgeonId))
    .filter(([, p]) => !state.hospital || norm(state.surgeons.get(p.surgeonId).hospital) === norm(state.hospital))
    .slice(0, 3);
  if (recent.length) out.push(h('section', { class: 'stack' }, h('h2', { class: 'sec-h' }, 'Recent cards'), h('div', { class: 'list' }, recent.map(([id, p]) => procRow(id, p, true)))));
  const all = surgeonsSorted();
  const pinned = all.filter(([, s]) => s.pinned);
  if (pinned.length) out.push(h('section', { class: 'stack' }, h('h2', { class: 'sec-h' }, h('span', { class: 'lab' }, icon('star'), 'Pinned')), h('div', { class: 'list' }, pinned.map(([id, s]) => surgeonRow(id, s)))));
  if (!all.length) {
    out.push(h('div', { class: 'empty' }, h('p', { class: 'empty-s' }, 'No surgeons at this hospital yet.')));
    return out;
  }
  // Letter dividers once the list gets long.
  const rows = [];
  let letter = '';
  for (const [id, s] of all) {
    const L = (lastName(s.name)[0] || '#').toUpperCase();
    if (all.length > 8 && L !== letter) { letter = L; rows.push(h('div', { class: 'letter', 'aria-hidden': 'true' }, L)); }
    rows.push(surgeonRow(id, s));
  }
  out.push(h('section', { class: 'stack' }, h('h2', { class: 'sec-h' }, 'Surgeons · ' + all.length), h('div', { class: 'list' }, rows)));
  const dir = homeDirectory();
  if (dir && dir.count) {
    out.push(h('button', { class: 'btn btn-quiet btn-block dir-open', type: 'button', onclick: () => openSurgeonList() }, icon('layers'), 'Add from the hospital surgeon list'));
  }
  return out;
}
function emptyHome() {
  return h('div', { class: 'empty empty-home' },
    h('div', { class: 'mock', 'aria-hidden': 'true' },
      h('div', { class: 'mock-card' },
        h('div', { class: 'mock-glove' }, h('b', null, '7½'), h('small', null, 'GLOVES')),
        h('div', { class: 'mock-lines' }, h('i'), h('i'), h('i')))),
    h('h2', { class: 'empty-t' }, 'Your preference cards live here'),
    h('p', { class: 'empty-s' }, 'Add a surgeon, then a card for each procedure. Start from a standard card and change only what’s different.'),
    h('div', { class: 'empty-actions' },
      h('button', { class: 'btn btn-primary', type: 'button', onclick: () => openSurgeonSheet(null) }, icon('plus'), 'Add your first surgeon'),
      h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => openNotesSheet() }, icon('camera'), 'Read your notes'),
      (homeDirectory() || {}).count ? h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => openSurgeonList() }, icon('layers'), 'Pick from the hospital surgeon list') : null,
      h('button', { class: 'btn btn-quiet', type: 'button', onclick: addSamples }, 'See sample cards')));
}
// Names from the hospital surgeon list that match the search and aren't on your cards yet.
function directoryMatches(q) {
  const dir = homeDirectory();
  if (!dir) return null;
  const found = searchDirectory(q, '', 5, dir.pool).filter(x => !surgeonFromDirectory(x));
  if (!found.length) return null;
  return h('section', { class: 'stack' },
    h('h2', { class: 'sec-h' }, 'From the hospital surgeon list'),
    h('div', { class: 'list' }, found.map(x => {
      const hx = homeHospitalFor(x);
      return h('div', { class: 'dir-row' },
        h('span', { class: 'row-main' },
          h('span', { class: 'dir-name' }, x.name),
          h('span', { class: 'row-sub' }, [x.specialty, hx ? hx.name : ''].filter(Boolean).join(' · '))),
        h('button', { class: 'btn btn-primary btn-sm dir-btn', type: 'button', 'aria-label': 'Add ' + x.name, onclick: async e => {
          e.currentTarget.disabled = true;
          try { const sid = await addFromDirectory(x, hx ? hx.id : ''); state.q = ''; const qi = $('#q'); if (qi) qi.value = ''; go({ name: 'surgeon', id: sid }); toast(x.name + ' added'); }
          catch (err) { toast(saveError(), true); paintHome(); }
        } }, icon('plus'), 'Add'));
    })));
}
function searchResults(q) {
  const ss = surgeonsSorted().filter(([, s]) => matches([s.name, s.specialty, s.hospital].join(' '), q));
  const ps = liveProcs()
    .filter(([, p]) => matches([p.name, state.surgeons.get(p.surgeonId).name, p.vendor, p.system, p.robot].join(' '), q))
    .sort((a, b) => norm(a[1].name).localeCompare(norm(b[1].name)));
  const fromList = directoryMatches(q);
  if (!ss.length && !ps.length) {
    return [fromList, h('div', { class: 'empty' },
      h('p', { class: 'empty-t' }, fromList ? 'Not on your cards yet' : 'No matches for “' + q + '”'),
      h('p', { class: 'empty-s' }, fromList ? 'Add them from the hospital list above, or add someone new.' : 'Try a last name, a procedure like “chole” or “knee”, or a company like “Stryker”.'),
      h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => openSurgeonSheet(null, q) }, icon('plus'), 'Add “' + q + '” as a surgeon'))];
  }
  const out = [];
  if (ss.length) out.push(h('section', { class: 'stack' }, h('h2', { class: 'sec-h' }, 'Surgeons · ' + ss.length), h('div', { class: 'list' }, ss.map(([id, s]) => surgeonRow(id, s)))));
  if (ps.length) out.push(h('section', { class: 'stack' }, h('h2', { class: 'sec-h' }, 'Procedure cards · ' + ps.length), h('div', { class: 'list' }, ps.map(([id, p]) => procRow(id, p, true)))));
  if (fromList) out.push(fromList);
  return out;
}
/* ---------- Weekly backup reminder ---------- */
// Cards live only on this phone. Once a week, if anything changed since the last backup, home asks
// for a one-tap backup: a file she keeps in iCloud Drive, Google Drive or her email. The first one
// is asked for a day after her first card. Sample cards don't count. "Later" waits 3 days.
const DAY_MS = 86400000;
function backupDue() {
  if (!state.ready || state.storage !== 'device') return null;
  const now = Date.now();
  if (state.backupSnooze && now < Date.parse(state.backupSnooze)) return null;
  const real = [...state.surgeons.values(), ...state.procedures.values()].filter(d => d && !d.sample);
  if (!real.length) return null;
  const since = state.lastBackup ? Date.parse(state.lastBackup) || 0 : 0;
  const after = iso => (Date.parse(iso || '') || 0) > since;
  const changes = real.filter(d => after(d.updatedAt || d.createdAt)).length
    + Object.values(state.hospitalNotes || {}).filter(n => n && after(n.updatedAt)).length;
  if (!changes) return null;
  if (state.lastBackup) return now - since >= 7 * DAY_MS ? { changes, days: Math.floor((now - since) / DAY_MS) } : null;
  const first = Math.min(...real.map(d => Date.parse(d.createdAt || d.updatedAt || '') || now));
  return now - first >= DAY_MS ? { changes, days: null } : null;
}
function backupBanner() {
  const due = backupDue();
  if (!due) return null;
  const cards = [...state.procedures.values()].filter(p => p && !p.sample).length;
  const saveAgain = h('button', { class: 'btn btn-primary btn-sm', type: 'button', hidden: true, onclick: () => shareBackup(pendingBackup, saveAgain, null) }, icon('download'), 'Save the file');
  const btn = h('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: async () => {
    await makeBackup(btn, saveAgain, null);
    if (!saveAgain.hidden) btn.hidden = true;   // the phone wants one more tap to open the menu
  } }, icon('download'), 'Back up now');
  const later = h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => {
    state.backupSnooze = new Date(Date.now() + 3 * DAY_MS).toISOString();
    store.setMeta('backupSnooze', state.backupSnooze);
    paintHome();
  } }, 'Later');
  const what = cards ? plural(cards, 'card') : 'your surgeons';
  const text = due.days == null
    ? 'Your cards are only on this phone. If it’s lost or broken, they’re gone. One tap saves ' + what + ' to a file. Keep it in iCloud Drive, Google Drive or your email.'
    : 'Your last backup was ' + plural(due.days, 'day') + ' ago, and ' + (due.changes === 1 ? '1 change isn’t' : due.changes + ' changes aren’t') + ' in it. One tap saves a new file. Keep it in iCloud Drive, Google Drive or your email.';
  return h('div', { class: 'banner banner-backup', role: 'status' }, icon('download'),
    h('div', { class: 'banner-txt' },
      h('b', null, due.days == null ? 'Back up your cards' : 'Time for your weekly backup'),
      h('p', null, text),
      h('div', { class: 'banner-row' }, btn, saveAgain, later)));
}
function installBanner() {
  if (isStandalone() || state.installDismissed || !state.ready) return null;
  const dismiss = h('button', { class: 'icon-btn icon-btn-sm', type: 'button', 'aria-label': 'Hide this tip', onclick: () => { state.installDismissed = true; store.setMeta('installDismissed', true); paintHome(); } }, icon('x'));
  if (installPrompt) {
    return h('div', { class: 'banner banner-install' }, icon('download'),
      h('div', { class: 'banner-txt' }, h('b', null, 'Install OR Mate on this phone'), h('p', null, 'It gets its own icon and opens full screen, even without signal.')),
      h('div', { class: 'banner-actions' }, h('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: runInstall }, 'Install'), dismiss));
  }
  const text = isIOS()
    ? 'In Safari, tap Share (it may be under •••), then Add to Home Screen. It gets its own icon and works without signal.'
    : 'Use your browser’s menu to install it or add it to your home screen. It gets its own icon and works without signal.';
  return h('div', { class: 'banner banner-install' }, icon('download'),
    h('div', { class: 'banner-txt' }, h('b', null, 'Put OR Mate on your home screen'), h('p', null, text)),
    dismiss);
}
async function runInstall() {
  if (!installPrompt) return;
  const p = installPrompt;
  installPrompt = null;
  try { p.prompt(); await p.userChoice; } catch (e) { /* the browser decides */ }
  refresh();
}

/* ---------- Surgeon page ---------- */
function barNav(title, actions) {
  const bar = $('#bar');
  bar.className = 'bar';
  put(bar, h('div', { class: 'bar-in bar-nav' },
    h('button', { class: 'btn btn-ghost btn-back', type: 'button', onclick: back }, icon('back'), h('span', null, backLabel())),
    h('span', { class: 'bar-title', 'aria-hidden': 'true' }, title || ''),
    h('div', { class: 'bar-actions' }, actions)));
  updateBarScrolled();
}
function barSurgeon() {
  const id = state.view.id;
  const s = state.surgeons.get(id);
  barNav(s ? s.name : '', s && canEdit() ? [
    h('button', { class: 'icon-btn star' + (s.pinned ? ' on' : ''), type: 'button', 'aria-pressed': s.pinned ? 'true' : 'false', 'aria-label': s.pinned ? 'Unpin surgeon' : 'Pin surgeon to the top', onclick: () => togglePin(id) }, icon('star')),
    h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => openSurgeonSheet(id) }, 'Edit'),
  ] : null);
}
async function togglePin(id) {
  const s = state.surgeons.get(id);
  if (!s) return;
  try {
    await saveDoc('surgeons', id, Object.assign({}, s, { pinned: !s.pinned }));
    toast(!s.pinned ? 'Pinned to the top of your list' : 'Unpinned');
  } catch (e) { toast(saveError(), true); }
}
function paintSurgeon() {
  const inner = $('#main-in');
  if (!inner) return;
  const id = state.view.id;
  const s = state.surgeons.get(id);
  if (!s) { put(inner, banners(), skeletonList()); return; }
  const t = faceOf(s);
  const edit = key => () => openSurgeonSheet(id, null, key);
  put(inner,
    banners(),
    s.sample ? banner('info', 'Sample card', 'This shows what a finished card looks like. Delete it once you’ve added your own surgeons.') : null,
    h('section', { class: 'hero' },
      avatar(s, 'lg'),
      h('div', { class: 'hero-txt' },
        h('h1', { class: 'hero-name' }, s.name),
        (s.specialty || s.hospital) ? h('p', { class: 'hero-spec' }, [s.specialty, s.hospital].filter(Boolean).join(' · ')) : null,
        t ? chip(t.l, null, t.e) : null)),
    canEdit() ? h('div', { class: 'page-actions' },
      h('button', { class: 'btn btn-quiet btn-sm', type: 'button', onclick: () => openVoiceSheet(id, null) }, icon('mic'), 'Say what changed')) : null,
    recentCallout([srcFor('surgeons', id)], () => openHistorySheet(sourcesForSurgeon(id), 'Changes · ' + shortName(s.name))),
    kitSection(s),
    factsGrid(s),
    h('section', { class: 'paper' },
      roomPart(s, edit),
      stylePart(s, edit),
      part(h('span', { class: 'lab' }, icon('lock'), 'Private tips'), s.tips ? h('p', { class: 'tips' }, s.tips) : addLine('Add tips only you will see', edit('tips'))),
      smallTalkPart(s, edit)),
    checkinSection(id, s),
    procsSection(id),
    historySection(sourcesForSurgeon(id), 'Changes · ' + shortName(s.name)));
}
function kitSection(s) {
  const kv = (label, v) => h('div', { class: 'k' }, h('span', { class: 'k-l' }, label), h('span', { class: 'k-v' + (v ? '' : ' is-empty') }, v || 'Not set'));
  return h('section', { class: 'kit', 'aria-label': 'Gloves and gown' },
    h('div', { class: 'glove' + (s.gloveSize ? '' : ' no-size') }, h('b', null, s.gloveSize ? gloveText(s.gloveSize) : '–'), h('small', null, 'Gloves')),
    h('div', { class: 'kit-detail' }, kv('Glove notes', s.gloveNotes), kv('Gown', s.gown)));
}
function paceMeter(v) {
  const n = { slow: 1, steady: 2, fast: 3 }[v] || 0;
  return h('span', { class: 'meter', 'aria-hidden': 'true' }, [1, 2, 3].map(i => h('i', { class: i <= n ? 'on' : null })));
}
function factsGrid(s) {
  const f = (label, v, lead) => h('div', { class: 'fact' }, h('span', { class: 'fact-l' }, label), h('span', { class: 'fact-v' + (v ? '' : ' is-empty') }, v ? lead : null, v || 'Not set'));
  return h('section', { class: 'facts', 'aria-label': 'At the table' },
    f('Hand', s.hand ? lab('hand', s.hand) + '-handed' : ''),
    f('Stands', s.side ? 'Patient’s ' + lab('side', s.side).toLowerCase() : ''),
    f('Pace', lab('pace', s.pace), paceMeter(s.pace)),
    f('Talks with', s.comms === 'both' ? 'Signals + verbal' : lab('comms', s.comms)));
}
function roomPart(s, edit) {
  const rows = [['Temperature', s.roomTemp], ['Lighting', s.lighting], ['Music', s.music]].filter(r => r[1]);
  return part('Room', rows.length ? dl(rows) : addLine('Add temperature, lighting and music', edit('room')));
}
// Hobbies, favorite food, pets and their names: something friendly to chat about. Private, never printed.
const HOBBY_CHIPS = ['Golf', 'Running', 'Gym', 'Cycling', 'Fishing', 'Cooking', 'Travel', 'Sports fan', 'Music', 'Reading', 'Family time'];
const FOOD_CHIPS = ['Hot coffee', 'Iced coffee', 'Tea', 'Pizza', 'Sushi', 'Bagels', 'Donuts', 'Chocolate', 'Healthy snacks'];
const PET_CHIPS = ['Dog', 'Cat', 'Bird', 'Loves animals', 'No pets'];
function smallTalkPart(s, edit) {
  const rows = [['Hobbies', s.hobbies], ['Favorite food', s.food], ['Pets', s.pets], ['Pet’s name', s.petName]].filter(r => r[1]);
  return part(h('span', { class: 'lab' }, icon('lock'), 'Small talk'),
    rows.length ? dl(rows) : addLine('Add hobbies, favorite food and pets', edit('smalltalk')));
}
function stylePart(s, edit) {
  const rows = [];
  if (s.quizzes) rows.push(['Asks the team questions', chip(lab('quizzes', s.quizzes))]);
  if (s.learners) rows.push(['PAs & residents', chip(lab('learners', s.learners))]);
  if (s.anticipate) rows.push(['Next step before asking', chip(s.anticipate === 'yes' ? 'Yes, have it ready' : 'No, waits to ask')]);
  if (s.timeout) rows.push(['Time-out', chip(lab('timeout', s.timeout), TIMEOUT_TONE[s.timeout])]);
  const kids = [rows.length
    ? h('ul', { class: 'kv' }, rows.map(([k, v]) => h('li', null, h('span', { class: 'kv-k' }, k), v)))
    : addLine('Add how they work with the team', edit('style'))];
  if (s.timeout === 'rushes' || s.timeout === 'skips') {
    kids.push(callout('stop', 'The time-out is required before every incision.', 'If it gets rushed or skipped, speak up, and report it through your hospital’s safety reporting process.'));
  }
  return part('Work style', ...kids);
}
function procsSection(id) {
  const procs = procsFor(id);
  return h('section', { class: 'stack' },
    h('div', { class: 'stack-head' },
      h('h2', { class: 'sec-h' }, 'Procedure cards · ' + procs.length),
      canEdit() && procs.length ? h('button', { class: 'btn btn-quiet btn-sm', type: 'button', onclick: () => openTemplatePicker(id) }, icon('plus'), 'Add') : null),
    procs.length
      ? h('div', { class: 'list' }, procs.map(([pid, p]) => procRow(pid, p, false)))
      : h('div', { class: 'empty' },
          h('p', { class: 'empty-s' }, 'No procedure cards yet. Start from a standard card and change what this surgeon does differently.'),
          canEdit() ? h('button', { class: 'btn btn-primary', type: 'button', onclick: () => openTemplatePicker(id) }, icon('plus'), 'Add procedure card') : null));
}

/* ---------- Procedure page: the card used during setup ---------- */
function barProcedure() {
  const id = state.view.id;
  const p = state.procedures.get(id);
  barNav(p ? p.name : '', p ? [
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Print this card', onclick: () => openPrintSheet(id) }, icon('printer')),
    canEdit() ? h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => openProcSheet(id) }, 'Edit') : null,
  ] : null);
}
let lastRecent = null;
function paintProcedure() {
  const inner = $('#main-in');
  if (!inner) return;
  const id = state.view.id;
  const p = state.procedures.get(id);
  if (!p) { put(inner, banners(), skeletonList()); return; }
  if (lastRecent !== id) { lastRecent = id; rememberRecent(id); }
  const s = state.surgeons.get(p.surgeonId) || {};
  const t = faceOf(s);
  const edit = key => () => openProcSheet(id, null, key);
  const quick = [
    approachText(p) ? chip(approachText(p), 'accent') : null,
    s.gloveSize ? chip('Gloves ' + gloveText(s.gloveSize), 'wrap') : null,
    s.hand ? chip(lab('hand', s.hand) + '-handed') : null,
    s.side ? chip('Stands patient’s ' + lab('side', s.side).toLowerCase()) : null,
    s.pace ? chip(lab('pace', s.pace)) : null,
    t ? chip(t.l, null, t.e) : null,
  ].filter(Boolean);
  const template = p.templateId ? C.STANDARD_CARDS.find(x => x.id === p.templateId) : null;
  const odd = [...new Set(S.cardMismatches(p, S.expand(S.contextFor(p, s))).map(m => m.item))];
  const checkCard = odd.length ? h('div', { class: 'callout callout-warn check-card', role: 'note' }, icon('alert'),
    h('div', { class: 'check-txt' },
      h('p', null, h('strong', null, 'Check this card. '), 'Not usually used for ' + p.name + ': ', h('b', null, odd.join(', ')), '.'),
      canEdit() ? h('button', { class: 'btn btn-sm btn-quiet', type: 'button', onclick: () => openProcSheet(id) }, 'Review') : null)) : null;

  // Scrub: what goes on the field. Circulator: the room, positioning, prep and equipment. Everyone: all of it.
  const scrub = state.role === 'scrub', circ = state.role === 'circ';
  const sections = [
    circ ? roomSection(s) : null,
    setupSection(p, scrub ? ['dressings'] : null),
    pullSection('Trays & instruments', id, [['Trays', 'tray', p.trays], ['Must-have instruments', 'inst', p.instruments], ['Have in the room (hold)', 'hold', p.hold]]),
    implantsSection(p),
    scrub ? null : equipmentSection(p, id),
    pullSection('Sutures & meds', id, [['Sutures', 'sut', p.sutures], ['Medications on the field', 'med', p.meds]]),
    specimenSection(p),
    photosSection(p, id, state.role),
    p.notes ? h('section', { class: 'paper' }, part('Notes', h('p', { class: 'tips' }, p.notes))) : null,
  ];
  const missing = [
    !hasSetup(p) && ['Setup', 'basics'],
    !lines(p.trays).length && !lines(p.instruments).length && !lines(p.hold).length && ['Trays & instruments', 'trays'],
    !hasImplants(p) && ['Implants & vendor', 'implants'],
    !hasEquipment(p) && ['Equipment & settings', 'equipment'],
    !lines(p.sutures).length && !lines(p.meds).length && ['Sutures & meds', 'sutures'],
    !hasSpecimen(p) && ['Specimen & count', 'specimen'],
    !p.notes && ['Notes', 'notes'],
  ].filter(Boolean);

  put(inner,
    banners(),
    caseNavBar(id),
    h('section', { class: 'proc-hero' },
      h('button', { class: 'by', type: 'button', onclick: () => go({ name: 'surgeon', id: p.surgeonId }) },
        avatar(s, 'xs'), h('span', null, [s.name, s.specialty].filter(Boolean).join(' · ') || 'Surgeon')),
      h('h1', { class: 'proc-name' }, p.name, p.sample ? ' ' : null, p.sample ? h('span', { class: 'tag' }, 'Sample') : null),
      quick.length ? h('div', { class: 'quick' }, quick) : null,
      template ? h('p', { class: 'based-on' }, icon('layers'), 'Started from the standard ' + template.name.toLowerCase() + ' card') : null,
      roleSwitch()),
    quickLook(p, s),
    canEdit() && state.surgeons.has(p.surgeonId) ? h('div', { class: 'page-actions' },
      h('button', { class: 'btn btn-quiet btn-sm', type: 'button', onclick: () => openVoiceSheet(p.surgeonId, id) }, icon('mic'), 'Say what changed')) : null,
    recentCallout(sourcesForProcedure(id), () => openHistorySheet(sourcesForProcedure(id), 'Changes · ' + (p.name || 'card'))),
    checkCard,
    wasteCallout(id, p),
    p.countNote ? callout('info', 'Count note:', p.countNote) : null,
    sections,
    canEdit() && missing.length ? h('section', { class: 'more' },
      h('h2', { class: 'sec-h' }, 'Add to this card'),
      h('div', { class: 'more-chips' }, missing.map(([label, key]) => h('button', { class: 'more-chip', type: 'button', onclick: edit(key) }, icon('plus'), label)))) : null,
    canEdit() && state.surgeons.has(p.surgeonId) ? h('section', { class: 'case-cta' },
      h('button', { class: 'btn btn-pink btn-block', type: 'button', onclick: () => openCheckinSheet(p.surgeonId, id) }, icon('smile'), 'Case done? Log how ' + shortName(s.name) + ' was'),
      hasWasteItems(p) ? h('button', { class: 'btn btn-quiet btn-block', type: 'button', onclick: () => openWasteSheet(id) }, icon('trash'), 'Anything opened and not used?') : null,
      h('p', { class: 'hint' }, icon('lock'), hasWasteItems(p) ? 'Private. A few taps after each case show their pattern and what goes to waste.' : 'Private. A few taps after each case build up their pattern.')) : null,
    historySection(sourcesForProcedure(id), 'Changes · ' + (p.name || 'card')),
    h('section', { class: 'print-cta' },
      h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => openShareSheet(id) }, icon('qr'), 'Share card'),
      h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => openPrintSheet(id) }, icon('printer'), 'Print card')));
}
// Quick look: the few things to know at a glance before the case, shortened from what the card
// says further down. Six lines at most; the full card is still below.
function quickLook(p, s) {
  const cut = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
  const few = (items, n) => items.length > n ? items.slice(0, n).join(', ') + ' +' + (items.length - n) + ' more' : items.join(', ');
  const rows = [
    ['Gloves', cut([gloveText(s.gloveSize), s.gloveNotes].filter(Boolean).join(', '), 60)],
    ['Position', cut(p.positioning, 60)],
    ['Prep', cut(p.prep, 40)],
    ['Key items', few(lines(p.instruments).map(x => cut(x, 28)), 3)],
    ['Sutures', few(lines(p.sutures).map(x => cut(x, 28)), 3)],
    ['Implants', cut([p.vendor, p.system].filter(Boolean).join(' '), 50)],
    ['Robot', cut(p.robot, 30)],
  ].filter(r => r[1]).slice(0, 6);
  if (rows.length < 2) return null;
  return h('section', { class: 'quick-look', 'aria-label': 'Quick look' },
    h('h2', { class: 'sec-h' }, h('span', { class: 'lab' }, icon('bolt'), 'Quick look')),
    h('dl', { class: 'ql' }, rows.map(([k, v]) => [h('dt', null, k), h('dd', null, v)])));
}
function hasSetup(p) { return !!(p.positioning || p.prep || p.dressings); }
function hasImplants(p) { return !!(p.vendor || p.system || p.sizes || p.repName || p.repPhone || p.repInRoom || lines(p.loaners).length || p.loanerNote || p.cement); }
function hasEquipment(p) { return !!(p.power || (p.cArm && p.cArm !== '') || p.tourniquet || p.tourniquetPressure || p.esu || lines(p.machines).length); }
function hasSpecimen(p) { return !!(p.specimen || (p.specimenHandling && p.specimenHandling.length) || p.specimenNotes || p.countNote); }

function setupSection(p, only) {
  const rows = [['positioning', 'Positioning', p.positioning], ['prep', 'Skin prep', p.prep], ['dressings', 'Dressings', p.dressings]]
    .filter(r => r[2] && (!only || only.includes(r[0]))).map(r => [r[1], r[2]]);
  if (!rows.length) return null;
  return h('section', { class: 'paper' }, part('Setup', dl(rows)));
}
// For the circulator: how the surgeon likes the room, from their card.
function roomSection(s) {
  const rows = [['Temperature', s.roomTemp], ['Lighting', s.lighting], ['Music', s.music]].filter(r => r[1]);
  return rows.length ? h('section', { class: 'paper' }, part('Room', dl(rows))) : null;
}
const ROLES = [['all', 'Everyone'], ['scrub', 'Scrub'], ['circ', 'Circulator']];
function roleSwitch() {
  return h('div', { class: 'role-seg', role: 'radiogroup', 'aria-label': 'Show this card for' },
    h('span', { class: 'role-l' }, 'Show for'),
    h('div', { class: 'role-opts' }, ROLES.map(([v, l]) => h('button', {
      type: 'button', class: 'role-opt' + (state.role === v ? ' on' : ''), role: 'radio', 'aria-checked': state.role === v ? 'true' : 'false',
      onclick: () => { if (state.role === v) return; state.role = v; store.setMeta('role', v); const y = window.scrollY; paintProcedure(); window.scrollTo(0, y); },
    }, l))));
}
function pullSection(title, pid, groups) {
  const filled = groups.filter(g => lines(g[2]).length);
  if (!filled.length) return null;
  return h('section', { class: 'paper' },
    h('div', { class: 'part part-head' }, h('h2', { class: 'sec-h' }, title), h('p', { class: 'hint-line' }, 'Tap items as you pull them.')),
    filled.map(([label, key, text]) => pullPart(label, key, text, pid)));
}
function pullPart(title, key, text, pid) {
  const items = lines(text);
  const set = state.pulled[pid] || (state.pulled[pid] = new Set());
  const counter = h('span', { class: 'count-pill' });
  const keyOf = (it, i) => key + ':' + i + ':' + it;
  const update = () => {
    const n = items.filter((it, i) => set.has(keyOf(it, i))).length;
    counter.textContent = n + '/' + items.length;
    counter.classList.toggle('is-done', n === items.length);
  };
  const list = h('ul', { class: 'pull-list' }, items.map((it, i) => {
    const k = keyOf(it, i);
    const cid = 'pull-' + key + '-' + i;
    const box = h('input', { type: 'checkbox', id: cid, class: 'sr-only', checked: set.has(k) });
    box.addEventListener('change', () => { if (box.checked) set.add(k); else set.delete(k); update(); });
    // Instruments get a little drawing; tap it for a bigger one and what it's for.
    const art = key === 'inst' || key === 'hold' ? ART.artKey(it) : null;
    return h('li', { class: art ? 'has-art' : null },
      h('label', { class: 'pull-item', for: cid }, box, h('span', { class: 'box', 'aria-hidden': 'true' }, icon('check')), h('span', { class: 'pull-t' }, it)),
      art ? h('button', { class: 'ia-thumb', type: 'button', 'aria-label': 'Picture of ' + it, onclick: () => openArtSheet(it, art) }, artEl(art, it)) : null);
  }));
  update();
  return h('div', { class: 'part' }, h('h3', { class: 'sub-h' }, h('span', null, title), counter), list);
}
function implantsSection(p) {
  if (!hasImplants(p)) return null;
  const rows = [['Usual sizes', p.sizes], ['Cement', p.cement]].filter(r => r[1]);
  const loaners = lines(p.loaners);
  const phoneDigits = String(p.repPhone || '').replace(/[^\d+]/g, '');
  return h('section', { class: 'paper' },
    h('div', { class: 'part' },
      h('h2', { class: 'sec-h' }, 'Implants & vendor'),
      (p.vendor || p.system) ? h('div', { class: 'vendor' }, p.vendor ? h('span', { class: 'vendor-name' }, p.vendor) : null, p.system ? h('span', { class: 'vendor-sys' }, p.system) : null) : null,
      rows.length ? dl(rows) : null),
    (p.repName || p.repPhone || p.repInRoom) ? h('div', { class: 'part' },
      h('h3', { class: 'sub-h' }, 'Vendor rep'),
      h('div', { class: 'rep' },
        h('div', { class: 'rep-who' },
          h('b', null, p.repName || 'Rep'),
          p.repPhone ? h('a', { class: 'rep-phone', href: phoneDigits ? 'tel:' + phoneDigits : null }, icon('phone'), p.repPhone) : null),
        p.repInRoom ? chip(lab('repInRoom', p.repInRoom), p.repInRoom === 'required' ? 'warn' : null) : null)) : null,
    (loaners.length || p.loanerNote) ? h('div', { class: 'part' },
      h('h3', { class: 'sub-h' }, 'Loaner trays'),
      loaners.length ? h('ul', { class: 'plain-list' }, loaners.map(x => h('li', null, x))) : null,
      p.loanerNote ? callout('warn', null, p.loanerNote) : null) : null);
}
function equipmentSection(p, pid) {
  if (!hasEquipment(p)) return null;
  const carm = p.cArm ? [lab('cArm', p.cArm), p.cArmSide ? 'comes in from the ' + lab('cArmSide', p.cArmSide).toLowerCase() : '', p.cArmMonitor ? 'monitor: ' + p.cArmMonitor : ''].filter(Boolean).join(', ') : '';
  const tq = (p.tourniquet || p.tourniquetPressure) ? [lab('tourniquet', p.tourniquet), p.tourniquetPressure].filter(Boolean).join(' · ') : '';
  const rows = [['Power', p.power], ['C-arm', carm], ['Tourniquet', tq], ['Bovie', p.esu]].filter(r => r[1]);
  const mach = lines(p.machines);
  return h('section', { class: 'paper' },
    rows.length ? part('Equipment & settings', dl(rows)) : null,
    mach.length ? pullPart(rows.length ? 'Machines & extras' : 'Equipment & settings', 'mach', p.machines, pid) : null);
}
function specimenSection(p) {
  if (!(p.specimen || (p.specimenHandling && p.specimenHandling.length) || p.specimenNotes)) return null;
  const handling = (p.specimenHandling || []).map(v => lab('handling', v)).filter(Boolean);
  const rows = [];
  if (p.specimen) rows.push(['Expected', p.specimen]);
  if (handling.length) rows.push(['Send', h('span', { class: 'chips-inline' }, handling.map(x => chip(x, x === 'Dry' || x === 'Fresh to pathology' ? 'warn' : null)))]);
  if (p.specimenNotes) rows.push(['Notes', p.specimenNotes]);
  return h('section', { class: 'paper' }, part('Specimen', dl(rows)));
}
// The scrub sees the back table and Mayo stand; the circulator the room and positioning. Unlabeled photos show for both.
const ROLE_HIDES = { scrub: ['room', 'position'], circ: ['back-table', 'mayo'] };
function photosSection(p, id, role) {
  const all = p.photos || [];
  const hide = ROLE_HIDES[role] || [];
  const photos = all.filter(aid => !hide.includes((p.photoLabels || {})[aid]));
  if (!photos.length) return null;
  const labels = photos.map(aid => photoLabel(p, aid));
  return h('section', { class: 'stack' },
    h('div', { class: 'stack-head' }, h('h2', { class: 'sec-h' }, 'Setup photos · ' + (photos.length < all.length ? photos.length + ' of ' + all.length : photos.length))),
    h('div', { class: 'ph-grid' }, photos.map((aid, i) => h('button', { class: 'ph-view', type: 'button', 'aria-label': 'Open setup photo ' + (i + 1) + (labels[i] ? ', ' + labels[i] : ''), onclick: () => openLightbox(photos, i, labels) },
      photoImg(aid, labels[i] || 'Setup photo ' + (i + 1)),
      labels[i] ? h('span', { class: 'ph-cap', 'aria-hidden': 'true' }, labels[i]) : null))));
}

/* ---------- Change history: what changed, when, and who changed it ---------- */
const HX_FMT = { lab, glove: gloveText };
function timeText(d) { try { return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } }
function dayKey(d) { return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
function dayLabel(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return '';
  const today = new Date();
  const yest = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (dayKey(d) === dayKey(today)) return 'Today';
  if (dayKey(d) === dayKey(yest)) return 'Yesterday';
  try { return d.toLocaleDateString(undefined, d.getFullYear() === today.getFullYear() ? { weekday: 'short', month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' }); }
  catch (e) { return shortDate(iso); }
}
// "today 12:31 AM", "yesterday 4:05 PM", "Wed, Dec 2 4:05 PM"
function fmtWhen(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return '';
  const day = dayLabel(iso);
  return (day === 'Today' || day === 'Yesterday' ? day.toLowerCase() : day) + ' ' + timeText(d);
}
function srcFor(kind, id) {
  const doc = state[kind].get(id);
  if (!doc) return null;
  if (kind === 'surgeons') return { kind, id, doc, title: doc.name || 'Surgeon', sub: 'Surgeon details' };
  const s = state.surgeons.get(doc.surgeonId) || {};
  return { kind, id, doc, title: doc.name || 'Procedure card', sub: s.name || '' };
}
function sourcesForSurgeon(sid) { return [srcFor('surgeons', sid), ...procsFor(sid).map(([pid]) => srcFor('procedures', pid))].filter(Boolean); }
function sourcesForProcedure(pid) {
  const p = state.procedures.get(pid);
  return [srcFor('procedures', pid), p ? srcFor('surgeons', p.surgeonId) : null].filter(Boolean);
}
function allSources() {
  const out = [...state.surgeons.keys()].map(id => srcFor('surgeons', id));
  for (const [pid, p] of state.procedures) if (state.surgeons.has(p.surgeonId)) out.push(srcFor('procedures', pid));
  return out.filter(Boolean);
}
function groupByDay(items) {
  const groups = [];
  for (const x of items) {
    const label = dayLabel(x.entry.at) || 'Earlier';
    const last = groups[groups.length - 1];
    if (last && last[0] === label) last[1].push(x); else groups.push([label, [x]]);
  }
  return groups;
}
// One change, drawn as "Glove size  ~~7~~ → 7½" or "Sutures  + 2-0 Vicryl  − 0 Vicryl".
// inline: spans instead of list items, for use inside a button.
function changeItem(kind, c, inline) {
  const d = HX.describe(kind, c, HX_FMT);
  const wrap = (...kids) => h(inline ? 'span' : 'li', { class: 'chg-row' }, ...kids);
  const label = h('span', { class: 'chg-l' }, d.label);
  if (d.note) return wrap(label, h('span', { class: 'chg-v' }, d.note));
  if (d.added || d.removed) {
    return wrap(label, h('span', { class: 'chg-v chg-items' },
      d.added.map(t => h('span', { class: 'chg-add' }, h('span', { class: 'sr-only' }, 'added '), '+ ' + t)),
      d.removed.map(t => h('span', { class: 'chg-del' }, h('span', { class: 'sr-only' }, 'removed '), '− ' + t))));
  }
  // Filled in for the first time, or cleared: just the one value.
  if (!d.from) return wrap(label, h('span', { class: 'chg-v' }, h('span', { class: 'chg-add' }, h('span', { class: 'sr-only' }, 'added '), '+ ' + d.to)));
  if (!d.to) return wrap(label, h('span', { class: 'chg-v' }, h('span', { class: 'chg-del' }, h('span', { class: 'sr-only' }, 'removed '), '− ' + d.from)));
  return wrap(label, h('span', { class: 'chg-v' },
    h('span', { class: 'sr-only' }, 'was '), h('s', { class: 'chg-from' }, d.from),
    h('span', { class: 'chg-arrow', 'aria-hidden': 'true' }, '→'),
    h('span', { class: 'sr-only' }, ', now '),
    h('b', { class: 'chg-to' }, d.to)));
}
function entryHead(x) {
  const e = x.entry;
  if (e.created) return (x.kind === 'surgeons' ? 'Surgeon added' : 'Card added') + (e.from ? ', shared by ' + e.from : e.shared ? ' from a shared card' : '');
  if (e.undo) return 'Undid the change from ' + fmtWhen(e.undo);
  return null;
}
function entryChanges(x, inline) {
  return x.entry.created ? [] : HX.visibleChanges(x.kind, x.entry.changes).map(c => changeItem(x.kind, c, inline));
}
// Flagged at the top of a card when it changed in the last two weeks.
function recentCallout(sources, onSee) {
  const now = Date.now();
  const hits = sources.filter(Boolean).map(src => ({ src, e: HX.recentChange(src.doc, now) })).filter(x => x.e)
    .sort((a, b) => String(b.e.at).localeCompare(String(a.e.at)));
  if (!hits.length) return null;
  const top = hits[0];
  const all = hits.flatMap(x => HX.visibleChanges(x.src.kind, x.e.changes).map(c => HX.summary(x.src.kind, c, HX_FMT)));
  const shown = all.slice(0, 3);
  return h('section', { class: 'recent', 'aria-label': 'Changed recently' },
    h('div', { class: 'recent-head' }, icon('clock'),
      h('p', null, h('b', null, 'Changed ' + fmtWhen(top.e.at)), top.e.by ? ' by ' + top.e.by : '')),
    h('ul', { class: 'recent-list' }, shown.map(t => h('li', null, t))),
    h('div', { class: 'recent-foot' },
      all.length > shown.length ? h('span', { class: 'recent-more' }, '+ ' + plural(all.length - shown.length, 'more change')) : h('span'),
      h('button', { class: 'btn btn-sm recent-btn', type: 'button', onclick: onSee }, 'See changes')));
}
// At the bottom of a card: the latest change, and a button for the full list.
function historySection(sources, title) {
  const all = HX.timeline(sources.filter(Boolean));
  const last = all[0];
  const items = last ? entryChanges(last) : [];
  const head = last ? entryHead(last) : null;
  return h('section', { class: 'paper hist' },
    part(h('span', { class: 'lab' }, icon('clock'), 'Changes'),
      last ? h('p', { class: 'hist-meta' }, h('b', null, last.title), ' · ', [fmtWhen(last.entry.at), last.entry.by].filter(Boolean).join(' · ')) : null,
      head ? h('p', { class: 'hist-head' }, head) : null,
      items.length ? h('ul', { class: 'chg' }, items.slice(0, 4)) : null,
      items.length > 4 ? h('p', { class: 'muted' }, '+ ' + plural(items.length - 4, 'more')) : null,
      last
        ? h('button', { class: 'btn btn-quiet btn-block', type: 'button', onclick: () => openHistorySheet(sources, title) }, icon('clock'), 'See all changes · ' + all.length)
        : h('p', { class: 'muted' }, 'No changes yet. From now on, every edit shows up here: what changed, when, and who changed it.')));
}
function nameForm(onSaved, id) {
  const input = h('input', { class: 'input', id: id || null, type: 'text', value: state.me, placeholder: 'e.g. Nawal O.', maxlength: 40, autocomplete: 'off', autocapitalize: 'words', 'aria-label': 'Your name or initials' });
  const btn = h('button', { class: 'btn btn-primary btn-sm', type: 'button' }, 'Save');
  const save = async () => {
    state.me = input.value.trim().replace(/\s+/g, ' ').slice(0, 40);
    input.value = state.me;
    await store.setMeta('me', state.me);
    toast(state.me ? 'Your name is saved' : 'Name removed');
    if (onSaved) onSaved();
  };
  btn.addEventListener('click', save);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
  return h('div', { class: 'name-form' }, input, btn);
}
function nameNudge(after) {
  return h('div', { class: 'banner banner-name' }, icon('user'),
    h('div', { class: 'banner-txt' },
      h('b', null, 'Add your name to your changes'),
      h('p', null, 'Then everyone who uses these cards can see who changed what.'),
      nameForm(after)));
}
// The full list of changes for a surgeon or a card, newest first. The newest change can be undone.
function openHistorySheet(sources, title) {
  const body = h('div', { class: 'form hist-sheet' });
  const paint = () => {
    const fresh = sources.filter(Boolean).map(s => srcFor(s.kind, s.id)).filter(Boolean);
    const all = HX.timeline(fresh);
    const top = all[0];
    const undoable = top && top.newest && canEdit() && HX.canUndo(top.doc) ? top : null;
    put(body,
      !state.me ? nameNudge(paint) : null,
      all.length ? groupByDay(all).map(([day, items]) => h('section', { class: 'stack' },
        h('h3', { class: 'sec-h' }, day),
        h('div', { class: 'list' }, items.map(x => {
          const head = entryHead(x);
          const changes = entryChanges(x);
          return h('div', { class: 'hist-row' },
            h('div', { class: 'hist-top' },
              h('span', { class: 'hist-what' }, x.title, x.sub ? h('span', { class: 'hist-sub' }, ' · ' + x.sub) : null),
              h('span', { class: 'hist-when' }, [timeText(new Date(x.entry.at)), x.entry.by].filter(Boolean).join(' · '))),
            head ? h('p', { class: 'hist-head' }, head) : null,
            changes.length ? h('ul', { class: 'chg' }, changes) : null,
            x === undoable ? h('button', { class: 'btn btn-quiet btn-sm hist-undo', type: 'button', onclick: async e => {
              e.currentTarget.disabled = true;
              await undoLatest(x.kind, x.id);
              paint();
            } }, icon('undo'), 'Undo this change') : null);
        })))) : h('p', { class: 'muted' }, 'No changes yet. From now on, every edit shows up here.'),
      h('p', { class: 'hint hist-note' }, icon('info'), 'Changes are saved with the card, so they come along in backups. Temper faces, private tips and case check-ins are never listed.'));
  };
  paint();
  openSheet({ title: title || 'Changes', body, viewOnly: true });
}
async function undoLatest(kind, id) {
  const doc = state[kind].get(id);
  if (!doc || !HX.canUndo(doc)) return;
  const next = HX.undone(kind, doc, state.me, nowIso());
  next.updatedAt = nowIso();
  try { await saveDoc(kind, id, next); toast('Change undone'); }
  catch (e) { toast(saveError(), true); }
}
// Every change on this phone, newest first.
function paintChanges() {
  const inner = $('#main-in');
  if (!inner) return;
  if (!state.ready) { put(inner, banners(), skeletonList()); return; }
  const all = HX.timeline(allSources()).slice(0, 200);
  const open = x => go(x.kind === 'surgeons' ? { name: 'surgeon', id: x.id } : { name: 'procedure', id: x.id });
  put(inner,
    banners(),
    h('section', { class: 'page-head' },
      h('h1', { class: 'page-title' }, 'Recent changes'),
      h('p', { class: 'hero-spec' }, 'Every edit to your cards: what changed, when, and who changed it.')),
    !state.me ? nameNudge(paintChanges) : null,
    all.length
      ? groupByDay(all).map(([day, items]) => h('section', { class: 'stack' },
          h('h2', { class: 'sec-h' }, day),
          h('div', { class: 'list' }, items.map(x => {
            const head = entryHead(x);
            const changes = entryChanges(x, true);
            return h('button', { class: 'row hist-link', type: 'button', onclick: () => open(x) },
              x.kind === 'surgeons' ? avatar(x.doc, 'sm') : h('span', { class: 'proc-ic', 'aria-hidden': 'true' }, icon('card')),
              h('span', { class: 'row-main' },
                h('span', { class: 'row-title' }, h('span', { class: 't' }, x.title)),
                h('span', { class: 'row-sub' }, [x.sub, timeText(new Date(x.entry.at)), x.entry.by].filter(Boolean).join(' · ')),
                head ? h('span', { class: 'hist-head' }, head) : null,
                changes.length ? h('span', { class: 'chg' }, changes.slice(0, 3)) : null,
                changes.length > 3 ? h('span', { class: 'muted' }, '+ ' + plural(changes.length - 3, 'more')) : null),
              icon('chev'));
          }))))
      : h('div', { class: 'empty' },
          h('p', { class: 'empty-t' }, 'No changes yet'),
          h('p', { class: 'empty-s' }, 'When a card is edited, it shows up here with what changed, when, and who changed it.')));
}

/* ---------- Update a card by voice ---------- */
// Say (or type) what changed; the app lists each change it found, the nurse unticks any it got
// wrong, and Save puts the rest on the card with the change history.
const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition || null;
function fmtField(doc, field, v) {
  const f = (HX.FIELDS[doc] || []).find(x => x[0] === field);
  const type = f ? f[2] : 'text';
  if (type === 'glove') return gloveText(v);
  if (type.startsWith('opt:')) return lab(type.slice(4), v) || v;
  return v;
}
function openVoiceSheet(sid, pid) {
  if (!state.surgeons.get(sid)) return;
  const area = h('textarea', { class: 'input vc-text', id: 'vc-text', rows: 4, maxlength: 2000, autocapitalize: 'sentences', 'aria-label': 'What changed',
    placeholder: pid ? 'e.g. Gloves 7½, 3-0 Vicryl on an SH, room cold, LigaSure instead of Harmonic' : 'e.g. Gloves 7½, double gloves, likes the room cold, classic rock' });
  const listBox = h('div', { class: 'vc-list', 'aria-live': 'polite' });
  const status = h('p', { class: 'hint vc-status', role: 'status' });
  const off = new Set();     // changes the nurse unticked, by what they say
  let changes = [];
  let timer = null, ctl = null;
  const keyOf = c => c.doc + '|' + c.field + '|' + c.op + '|' + norm(c.value);
  // Listening, one sentence at a time. Phones (iPhones most of all) don't always stop when asked,
  // or stop sending anything without saying so. So the button changes the moment it's tapped, a
  // stopped microphone is forced off, and listening gives up by itself instead of hanging.
  let rec = null;            // the recognizer listening now
  let tail = null;           // one just stopped, which may still send its last words
  let listening = false, lastTap = 0, idle = null, cap = null;
  const micBtn = SpeechRec ? h('button', { class: 'btn btn-pink btn-block vc-mic', type: 'button', onclick: () => {
    const now = Date.now();
    if (now - lastTap < 500) return;   // a double tap shouldn't stop and start again
    lastTap = now;
    if (listening) stopRec(); else startRec();
  } }) : null;
  const paintMic = () => {
    if (!micBtn) return;
    put(micBtn, h('span', { class: 'vc-dot' + (listening ? ' on' : ''), 'aria-hidden': 'true' }), icon('mic'),
      listening ? 'Listening… tap to stop' : area.value.trim() ? 'Tap and say more' : 'Tap and talk');
    micBtn.setAttribute('aria-pressed', listening ? 'true' : 'false');
  };
  function quiet(r) {      // no more words from this one, and its microphone off
    if (!r) return;
    r.onstart = r.onresult = r.onerror = r.onend = null;
    try { r.abort(); } catch (e) { /* already off */ }
  }
  function settle() {      // back to "Tap and talk"
    clearTimeout(idle); clearTimeout(cap);
    rec = null;
    listening = false;
    if (status.textContent.startsWith('Say one change')) status.textContent = '';
    paintMic();
  }
  function startRec() {
    quiet(tail); tail = null;
    quiet(rec); rec = null;
    const base = area.value.trim() ? area.value.trim().replace(/[,.]?$/, ', ') : '';
    let r, heard = false;
    try {
      r = new SpeechRec();
      r.lang = 'en-US';
      r.interimResults = true;
      r.continuous = false;   // stops by itself at the first pause; tap again to add more
      r.onresult = e => {
        if (r !== rec && r !== tail) return;
        heard = true;
        let said = '';
        for (let i = 0; i < e.results.length; i++) said += e.results[i][0].transcript;
        area.value = base + said.trim();
        if (ctl) ctl.markDirty();
        update();
        if (r === rec) { clearTimeout(idle); idle = setTimeout(stopRec, 6000); }
      };
      r.onerror = e => {
        if (r !== rec) return;
        settle();
        quiet(r);
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') status.textContent = 'The microphone isn’t allowed here. Tap the box, then the 🎤 on your keyboard, and talk.';
        else if (e.error === 'no-speech') status.textContent = 'Didn’t catch that. Tap and try again.';
        else if (e.error === 'audio-capture') status.textContent = 'The microphone is busy (on a call?). Tap the 🎤 on your keyboard instead.';
        else if (e.error === 'network') status.textContent = 'Voice needs signal here. Tap the box, then the 🎤 on your keyboard, and talk.';
      };
      r.onend = () => {
        if (r === tail) { tail = null; return; }
        if (r !== rec) return;
        settle();
        quiet(r);   // some iPhones keep the microphone on after the end
      };
      r.start();
    } catch (e) {
      quiet(r);
      settle();
      status.textContent = 'Voice isn’t available here. Tap the box, then the 🎤 on your keyboard, and talk.';
      return;
    }
    rec = r;
    listening = true;
    status.textContent = 'Say one change, then pause. It stops by itself.';
    // Nothing heard in 8 seconds (or the phone never answered): stop instead of hanging. Never more than a minute.
    idle = setTimeout(() => {
      if (rec !== r) return;
      stopRec();
      if (!heard) status.textContent = 'Didn’t hear anything. Tap and try again, or use the 🎤 on your keyboard.';
    }, 8000);
    cap = setTimeout(() => { if (rec === r) stopRec(); }, 60000);
    paintMic();
  }
  function stopRec() {
    const r = rec;
    settle();
    if (!r) return;
    tail = r;   // its last words can still come in for a moment
    try { r.stop(); } catch (e) { /* already stopped */ }
    setTimeout(() => { if (tail === r) { quiet(r); tail = null; } }, 800);
  }
  function shutMic() { clearTimeout(idle); clearTimeout(cap); quiet(rec); quiet(tail); rec = tail = null; listening = false; }
  const onHide = () => { if (document.hidden && listening) stopRec(); };
  document.addEventListener('visibilitychange', onHide);
  function update() {
    const s = state.surgeons.get(sid), p = pid ? state.procedures.get(pid) : null;
    changes = area.value.trim() ? V.parse(area.value, { surgeon: s, procedure: p, gloves: GLOVES }) : [];
    if (!area.value.trim()) { put(listBox); return; }
    if (!changes.length) {
      put(listBox, h('p', { class: 'muted' }, 'No changes found yet. Say the item and the new value, like “gloves 7½” or “3-0 Vicryl”.'));
      return;
    }
    put(listBox,
      h('h3', { class: 'group-h' }, 'Changes I found · ' + changes.length),
      h('div', { class: 'list vc-items' }, changes.map((c, i) => {
        const id = 'vc-' + i;
        const box = h('input', { type: 'checkbox', id, class: 'sr-only', checked: !off.has(keyOf(c)) });
        box.addEventListener('change', () => { if (box.checked) off.delete(keyOf(c)); else off.add(keyOf(c)); });
        const where = c.doc === 'surgeons' ? 'Surgeon' : 'This card';
        const v = fmtField(c.doc, c.field, c.value);
        const what = c.op === 'add' ? h('span', { class: 'chg-add' }, '+ ' + v)
          : c.op === 'remove' ? h('span', { class: 'chg-del' }, '− ' + v)
          : [c.from ? [h('s', { class: 'chg-from' }, fmtField(c.doc, c.field, c.from)), h('span', { class: 'chg-arrow', 'aria-hidden': 'true' }, ' → ')] : null, h('b', null, v)];
        return h('label', { class: 'vc-item', for: id }, box, h('span', { class: 'box', 'aria-hidden': 'true' }, icon('check')),
          h('span', { class: 'vc-txt' }, h('span', { class: 'chg-l' }, c.label + (pid ? ' · ' + where : '')), h('span', { class: 'vc-v' }, what)));
      })),
      h('p', { class: 'hint' }, 'Untick anything I got wrong, then tap Save.'));
  }
  area.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { update(); if (!listening) paintMic(); }, 200); });
  const s0 = state.surgeons.get(sid);
  const body = h('div', { class: 'form' },
    h('p', { class: 'form-for' }, 'What changed for ', h('strong', null, pid ? ((state.procedures.get(pid) || {}).name || 'this card') : (s0.name || 'this surgeon')), '?'),
    h('section', { class: 'group' },
      micBtn,
      h('p', { class: 'hint vc-tip' }, icon('info'), SpeechRec ? 'Or tap the 🎤 on your keyboard and talk.' : 'Tap the box, then the 🎤 on your keyboard, and talk.'),
      area, status),
    listBox);
  paintMic();
  ctl = openSheet({
    title: 'Say what changed', body, onSave: save,
    beforeClose: () => { if (listening) stopRec(); },
    onClose: () => { clearTimeout(timer); shutMic(); document.removeEventListener('visibilitychange', onHide); },
  });
  async function save() {
    clearTimeout(timer);
    update();
    const picked = changes.filter(c => !off.has(keyOf(c)));
    if (!picked.length) { toast(changes.length ? 'Nothing ticked to save.' : 'Say what changed first.'); return; }
    shutMic();
    paintMic();
    const s = state.surgeons.get(sid), p = pid ? state.procedures.get(pid) : null;
    const next = V.apply(picked, s, p);
    const at = nowIso();
    ctl.setBusy(true);
    try {
      if (next.surgeon) { next.surgeon.updatedAt = at; HX.record('surgeons', s, next.surgeon, state.me, at); await saveDoc('surgeons', sid, next.surgeon); }
      if (next.procedure) { next.procedure.updatedAt = at; HX.record('procedures', p, next.procedure, state.me, at); await saveDoc('procedures', pid, next.procedure); }
    } catch (e) { ctl.setBusy(false); toast(saveError(), true); return; }
    ctl.close(false);
    toast(plural(picked.length, 'change') + ' saved');
  }
}

/* ---------- Read my notes ---------- */
// A photo of the nurse's own notes: Claude reads the handwriting and says which surgeon and card
// each detail belongs on. She checks where each part goes, unticks anything wrong, and Save puts the
// rest on the cards with the change history, the same as Say what changed. The photo isn't kept.
const READ_LABELS = { tips: 'Private tips' };
const READ_ERRORS = {
  key: 'That key didn’t work. Paste it again.',
  credit: 'The account for this key is out of credit. Add credit, then try again.',
  busy: 'Reading is busy right now. Try again in a minute.',
  'too-big': 'That was too much at once. Try fewer pages.',
  photo: 'That photo couldn’t be opened. Take it again, or try a screenshot.',
  offline: 'Reading needs signal. Try again when you’re connected.',
  network: 'Couldn’t connect. Check your signal and try again.',
  slow: 'That took too long. Check your signal and try again.',
  other: 'Something went wrong reading that. Try again.',
};
// Typing in these isn't an unsaved change to the sheet.
function hushInput(el) { const stop = e => e.stopPropagation(); el.addEventListener('input', stop); el.addEventListener('change', stop); return el; }
// Read my notes sends a photo (and the surgeon and card names) to Anthropic, so it asks first, once,
// and can be turned off in Settings. Nothing is sent without it.
const PRIVACY_URL = 'privacy.html';
async function setAiConsent(on) {
  state.aiConsent = on ? nowIso() : null;
  if (state.storage === 'device') { try { await store.setMeta('aiConsent', state.aiConsent); } catch (e) { /* kept for this visit */ } }
}
function consentPart(onAllow, onLater) {
  return [
    h('p', { class: 'form-for' }, 'Before Claude reads your notes'),
    h('section', { class: 'group' },
      h('p', null, 'Read my notes sends your photo to Anthropic, the company that makes Claude, an AI. Claude reads the handwriting and sends back what it found, and you check it before anything is saved.'),
      h('ul', { class: 'rd-consent' },
        h('li', null, h('b', null, 'What’s sent: '), 'the photo you take, and the names of your surgeons and cards, so each note lands on the right card.'),
        h('li', null, h('b', null, 'When: '), 'only when you take or pick a photo here. Nothing else on your phone is sent.'),
        h('li', null, h('b', null, 'After: '), 'OR Mate doesn’t keep the photo. Anthropic handles it under ', h('a', { href: 'https://www.anthropic.com/legal/privacy', target: '_blank', rel: 'noopener' }, 'its privacy policy'), '.'),
        h('li', null, h('b', null, 'Never: '), 'patient names, stickers or paperwork in the photo.')),
      h('button', { class: 'btn btn-pink btn-block', type: 'button', id: 'rd-allow', onclick: onAllow }, icon('check'), 'Allow and continue'),
      h('button', { class: 'btn btn-quiet btn-block', type: 'button', id: 'rd-later', onclick: onLater }, 'Not now'),
      h('p', { class: 'hint' }, 'You can turn this off any time in Settings. ', h('a', { href: PRIVACY_URL, target: '_blank', rel: 'noopener' }, 'Privacy policy'))),
  ];
}
async function setReadKey(v) {
  state.readKey = v;
  if (state.storage === 'device') { try { await store.setMeta('readKey', v); } catch (e) { /* kept for this visit */ } }
}
function keyForm(onSaved) {
  const input = hushInput(h('input', { class: 'input', type: 'password', id: 'read-key', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'sk-ant-…', 'aria-label': 'Key' }));
  const err = h('p', { class: 'err', role: 'alert', hidden: true });
  const save = async () => {
    const v = input.value.trim();
    if (!/^sk-ant-[A-Za-z0-9_-]{20,}$/.test(v)) { err.textContent = 'That doesn’t look like a key. It starts with sk-ant-.'; err.hidden = false; input.focus(); return; }
    err.hidden = true;
    await setReadKey(v);
    onSaved();
  };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
  return h('div', { class: 'rd-key' },
    h('p', { class: 'hint' }, 'Paste your key. It starts with sk-ant-.'),
    input, err, h('button', { class: 'btn btn-primary btn-block', type: 'button', id: 'read-key-save', onclick: save }, icon('lock'), 'Save the key on this phone'));
}
function notesSettings() {
  const box = h('div', { class: 'rd-key' });
  const paint = () => {
    if (state.readKey) put(box,
      h('p', { class: 'hint key-line' }, icon('lock'), h('span', null, 'Key saved on this phone, ending ', h('b', null, state.readKey.slice(-4)), '. It’s never in backups or links.')),
      h('button', { class: 'btn btn-quiet btn-block', type: 'button', id: 'read-key-remove', onclick: async () => { await setReadKey(''); paint(); toast('Key removed from this phone'); } }, icon('trash'), 'Remove the key'));
    else put(box, h('p', { class: 'hint' }, 'To turn it on, paste your key once.'), keyForm(() => { paint(); toast('Key saved on this phone'); }));
  };
  const allow = h('div', { class: 'rd-key' });
  const paintAllow = () => put(allow, state.aiConsent
    ? [h('p', { class: 'hint key-line' }, icon('check'), h('span', null, 'You allowed Read my notes to send photos, on ' + shortDate(state.aiConsent) + '.')),
      h('button', { class: 'btn btn-quiet btn-block', type: 'button', id: 'rd-revoke', onclick: async () => { await setAiConsent(false); paintAllow(); toast('Read my notes is off. Nothing will be sent.'); } }, icon('x'), 'Stop sending photos')]
    : h('p', { class: 'hint' }, 'Off. It asks before sending anything the next time you use it.'));
  paint();
  paintAllow();
  return h('section', { class: 'group', id: 'set-notes' },
    h('h3', { class: 'group-h' }, 'Read my notes'),
    h('p', null, 'Take a photo of your own notes and each detail goes on the right card. You check everything before it saves, and the photo isn’t kept. Each reading costs a few cents on the account the key belongs to.'),
    allow, box);
}
function allSurgeons() { return [...state.surgeons].sort((a, b) => sortKey(a[1].name).localeCompare(sortKey(b[1].name))); }
function newSurgeonDoc(name, at) {
  const blank = { hand: '', side: '', pace: '', comms: '', gloveSize: '', gloveNotes: '', gown: '', roomTemp: '', lighting: '', music: '', temper: '', quizzes: '', learners: '', anticipate: '', timeout: '', tips: '', hobbies: '', food: '', pets: '', petName: '' };
  // The hospital she's filtering by, or the one all her surgeons share.
  const real = [...state.surgeons.values()].filter(s => !s.sample && s.hospital);
  const pool = state.hospital ? real.filter(s => norm(s.hospital) === norm(state.hospital)) : real;
  const one = pool.length && pool.every(s => norm(s.hospital) === norm(pool[0].hospital)) ? pool[0] : null;
  return Object.assign(blank, { name, specialty: '', hospital: one ? one.hospital : '', hospitalId: one ? one.hospitalId || '' : '', createdAt: at, updatedAt: at, history: [{ at, by: state.me, created: true }] });
}
function newCardDoc(name, sid, at) {
  const doc = { surgeonId: sid, templateId: null, name, specimenHandling: [], photos: [], photoLabels: {}, createdAt: at, updatedAt: at };
  for (const [f, , type] of HX.FIELDS.procedures) if (!(f in doc) && type !== 'photos') doc[f] = type.startsWith('multi:') ? [] : '';
  return doc;
}
// Like V.apply, with note fields (private tips, card notes) kept one line per note.
function applyRead(changes, s, p) {
  const notes = changes.filter(c => (R.SPOTS[c.field] || {}).kind === 'note');
  const out = V.apply(changes.filter(c => !notes.includes(c)), s, p);
  for (const c of notes) {
    const k = c.doc === 'surgeons' ? 'surgeon' : 'procedure';
    const base = c.doc === 'surgeons' ? s : p;
    if (!base) continue;
    if (!out[k]) out[k] = Object.assign({}, base);
    const d = out[k];
    const ls = String(d[c.field] || '').split('\n').map(x => x.trim()).filter(Boolean);
    if (c.op === 'remove') d[c.field] = ls.filter(l => norm(l) !== norm(c.value)).join('\n');
    else if (!ls.some(l => norm(l) === norm(c.value))) d[c.field] = ls.concat([c.value]).join('\n');
  }
  return out;
}
function openNotesSheet() {
  let ctl = null, ctrl = null, stopWhy = '', closed = false;
  let phase = !state.aiConsent ? 'consent' : state.readKey ? 'start' : 'key';
  let note = '';          // why the last try didn't work
  let code = '';          // the short code behind it, so a problem can be reported
  let cut = false;        // the answer was too long and got cut off: some of the notes may be missing
  let stop = '';          // 'patient', 'unreadable' or 'nothing'
  let groups = [], unsure = [], pages = [];   // pages: [{ file, url }], the photos waiting to be read
  const off = new Set();  // rows the nurse unticked
  let fixing = null;      // the line being fixed by hand: { k: its key, value: what's typed so far }
  let adding = null;      // the line being added by hand: { text, g: group index, from: index in unsure or -1, where: field }
  let byHand = false;     // she's typing her notes in herself, after a photo couldn't be read
  let commitOpen = null;  // keeps what's typed in an open fix or add box; false if it doesn't fit
  const keyOf = c => c.doc + '|' + c.field + '|' + c.op + '|' + norm(c.value);
  const picker = hushInput(h('input', { type: 'file', accept: 'image/*', multiple: true, class: 'sr-only', tabindex: '-1', 'aria-hidden': 'true', id: 'read-file' }));
  picker.addEventListener('change', () => {
    const files = [...(picker.files || [])];
    picker.value = '';
    if (files.length) addPages(files);
  });
  const body = h('div', { class: 'form rd' });
  const pick = () => picker.click();
  // The photo buttons are labels for the file input: tapping one opens the camera or photos the
  // phone's own way, the most reliable on iPhones.
  const photoBtn = (cls, text, id) => {
    const l = h('label', { class: cls, for: 'read-file', role: 'button', tabindex: '0', id }, icon('camera'), text);
    l.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    return l;
  };
  const noteBox = () => note ? [callout('stop', null, note), code ? h('p', { class: 'hint rd-code' }, 'Code: ' + code) : null] : null;
  const dropPages = () => { pages.forEach(pg => URL.revokeObjectURL(pg.url)); pages = []; };
  // Photos wait here until she taps Read, so she can take a page, then the next, then the next.
  function addPages(files) {
    if (phase !== 'pages') dropPages();   // a photo after a reading starts a new set
    const imgs = files.filter(f => !f.type || /^image\//.test(f.type));
    if (!imgs.length) { note = READ_ERRORS.photo; code = 'not a photo'; phase = pages.length ? 'pages' : 'start'; paint(); return; }
    const room = R.MAX_PHOTOS - pages.length;
    for (const f of imgs.slice(0, room)) pages.push({ file: f, url: URL.createObjectURL(f) });
    if (imgs.length > room) toast('Up to ' + R.MAX_PHOTOS + ' pages at a time. Read these, then do the rest.');
    note = ''; code = ''; phase = 'pages';
    paint();
  }
  function removePage(i) {
    const [pg] = pages.splice(i, 1);
    if (pg) URL.revokeObjectURL(pg.url);
    if (!pages.length) phase = 'start';
    note = ''; code = '';
    paint();
  }
  const sOk = g => !!g.sel.s && g.sel.s !== 'skip';
  const usable = (g, c) => sOk(g) && (c.doc === 'surgeons' || (!!g.sel.p && g.sel.p !== 'skip'));
  // A new surgeon or card takes the name the notes give, which she can type or fix herself.
  const newLabel = (what, name) => String(name || '').trim() ? what + ': ' + String(name).trim() : what + ' (type the name)';
  const bare = n => norm(n).replace(/^dr\.?\s+/, '').replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim();
  const needOf = g => !g.sel.s ? 'Pick the surgeon these notes are about.'
    : g.sel.s === 'new' && !g.sname.trim() ? 'Type the surgeon’s name.'
    : sOk(g) && g.hasCard && !g.sel.p ? 'Pick the card for the procedure details.'
    : sOk(g) && g.hasCard && g.sel.p === 'new' && !g.pname.trim() ? 'Type the name of the card.' : '';

  function paint() {
    commitOpen = null;
    const saveBtn = $('#sheet-save');   // kept in place so the title stays centered
    if (saveBtn) { saveBtn.style.visibility = phase === 'review' ? '' : 'hidden'; saveBtn.disabled = phase !== 'review'; }
    if (phase === 'consent') put(body, consentPart(
      async () => { await setAiConsent(true); phase = !state.readKey ? 'key' : pages.length ? 'pages' : 'start'; paint(); },
      () => { if (ctl) ctl.close(); }));
    else if (phase === 'key') put(body,
      h('p', { class: 'form-for' }, 'Snap your notes and each detail goes on the right surgeon’s card.'),
      noteBox(),
      h('section', { class: 'group' },
        h('h3', { class: 'group-h' }, 'One-time setup'),
        h('p', null, 'Paste your key once. It stays on this phone and is never in backups or links.'),
        keyForm(() => { note = ''; code = ''; phase = pages.length ? 'pages' : 'start'; paint(); })));
    else if (phase === 'start') put(body,
      h('p', { class: 'form-for' }, 'Snap a page of your notes. Add the next pages if there are more, then it reads them all together.'),
      noteBox(),
      photoBtn('btn btn-pink btn-block rd-go', 'Take a photo of your notes', 'read-go'),
      callout('warn', 'No patient, no photo.', 'Only your own notes about surgeons. No patient names, stickers or paperwork.'),
      h('p', { class: 'hint' }, 'Best results: lay the page flat in good light and fill the screen with it.'),
      h('p', { class: 'hint' }, 'It reads your notes and you check them. Nothing changes until you tap Save, and the photos aren’t kept. Up to ' + R.MAX_PHOTOS + ' pages at a time.'),
      picker);
    else if (phase === 'pages') put(body,
      h('p', { class: 'form-for' }, pages.length === 1 ? 'Page 1 is in. Add the next page, or read it now.' : pages.length + ' pages are in. Add another, or read them all now.'),
      noteBox(),
      h('div', { class: 'rd-pages' }, pages.map((pg, i) => h('figure', { class: 'rd-page' },
        h('img', { src: pg.url, alt: 'Page ' + (i + 1) }),
        h('figcaption', null, 'Page ' + (i + 1)),
        h('button', { class: 'rd-page-x', type: 'button', 'aria-label': 'Remove page ' + (i + 1), onclick: () => removePage(i) }, icon('x'))))),
      pages.length < R.MAX_PHOTOS ? photoBtn('btn btn-quiet btn-block rd-add', 'Add another page', 'read-add')
        : h('p', { class: 'hint' }, 'That’s ' + R.MAX_PHOTOS + ' pages, the most at once. Read these, then do the rest.'),
      h('button', { class: 'btn btn-pink btn-block rd-go', type: 'button', id: 'read-now', onclick: () => read() }, icon('check'), pages.length === 1 ? 'Read this page' : 'Read all ' + pages.length + ' pages'),
      h('p', { class: 'hint' }, 'No patient names, stickers or paperwork on any page.'),
      picker);
    else if (phase === 'reading') put(body,
      h('div', { class: 'rd-shots' }, pages.map(pg => h('img', { src: pg.url, alt: '' }))),
      h('p', { class: 'rd-wait', role: 'status' }, h('span', { class: 'rd-spin', 'aria-hidden': 'true' }), 'Reading your notes…'),
      h('button', { class: 'btn btn-quiet btn-block', type: 'button', onclick: () => { stopWhy = 'stopped'; if (ctrl) ctrl.abort(); } }, 'Stop'));
    else if (phase === 'stop') put(body,
      stop === 'patient' ? callout('stop', 'Patient information.', 'This photo looks like it shows a patient’s name, number or sticker, so nothing went on your cards. Cover that part, or copy just your surgeon notes, and try again.')
        : stop === 'unreadable' ? callout('warn', 'Couldn’t read that.', 'Try again closer, with the page flat and in good light. One page at a time works best.')
        : callout('info', 'No surgeon details found.', 'Nothing in these notes looked like gloves, sutures, setup or other card details.'),
      unsure.length ? unsurePart() : null,
      photoBtn('btn btn-pink btn-block rd-go', 'Try another photo'),
      h('button', { class: 'btn btn-quiet btn-block', type: 'button', id: 'rd-type', onclick: typeItIn }, icon('pen'), 'Type it in yourself'),
      picker);
    else put(body,
      h('p', { class: 'form-for' }, byHand ? 'Pick the surgeon, type each line from your notes, then tap Save.'
        : 'Here’s what I read. Check where each part goes, fix or untick anything I got wrong, then tap Save.'),
      cut ? callout('warn', 'That was a lot at once.', 'Some of your notes may be missing below. Read fewer pages at a time to get the rest.') : null,
      hardToRead() ? callout('warn', plural(hardToRead(), 'item') + ' hard to read.', 'They’re marked below. Check them against your notes. Tap the pencil to fix one, or untick it.') : null,
      groups.map(groupPart),
      unsure.length ? unsurePart() : null,
      photoBtn('btn btn-quiet btn-block', byHand ? 'Read a photo instead' : 'Read a different photo instead'),
      picker);
  }
  function hardToRead() { return groups.reduce((n, g) => n + rowsOf(g).filter(c => c.check).length, 0); }
  function unsurePart() {
    const canAdd = phase === 'review' && groups.length > 0;
    return h('section', { class: 'group' },
      h('h3', { class: 'group-h' }, 'Couldn’t place these'),
      h('ul', { class: 'rd-unsure' }, unsure.map((u, i) => adding && adding.from === i ? h('li', { class: 'rd-unsure-add' }, addForm(adding))
        : h('li', null, h('span', null, u),
          canAdd ? h('button', { class: 'btn btn-sm btn-quiet', type: 'button', 'aria-label': 'Add “' + u + '” to a card', onclick: () => startAdding({ text: u, g: 0, from: i }) }, icon('plus'), 'Add') : null))),
      h('p', { class: 'hint' }, canAdd ? 'Tap Add to put one on a card. You can fix the words first.'
        : phase === 'stop' ? 'To keep these, tap Type it in yourself.' : 'Add them to a card yourself if they matter.'));
  }
  function prepGroup(g, i) {
    const sid = g.sid && state.surgeons.has(g.sid) ? g.sid : R.matchSurgeon(g.sname, allSurgeons());
    const hasCard = g.changes.some(c => c.doc === 'procedures');
    let pid = '';
    if (hasCard && sid) pid = g.pid && (state.procedures.get(g.pid) || {}).surgeonId === sid ? g.pid : R.matchCard(g.pname, procsFor(sid));
    return { id: 'g' + i, sname: g.sname || '', pname: g.pname || '', raw: g.changes, hasCard, rows: [],
      sel: { s: sid || (g.sname ? 'new' : ''), p: hasCard ? (pid || (g.pname ? 'new' : '')) : '' } };
  }
  // What would really change on the card it's going to (nothing already there).
  function rowsOf(g) {
    const s = sOk(g) && g.sel.s !== 'new' ? state.surgeons.get(g.sel.s) || {} : {};
    const p = g.sel.p && g.sel.p !== 'new' && g.sel.p !== 'skip' ? state.procedures.get(g.sel.p) || {} : {};
    return V.settle(g.raw.map(c => Object.assign({}, c)), { surgeon: s, procedure: p });
  }
  function choose(opts, value, label, onPick) {
    const sel = h('select', { class: 'ph-sel rd-sel' + (value && value !== 'skip' ? ' is-set' : ''), 'aria-label': label },
      opts.map(([v, l]) => h('option', { value: v, selected: v === value ? true : null }, l)));
    sel.addEventListener('change', () => onPick(sel.value));
    return sel;
  }
  function pickSurgeon(g, v) {
    g.sel.s = v;
    if (g.hasCard) {
      const pid = v && v !== 'new' && v !== 'skip' ? R.matchCard(g.pname, procsFor(v)) : '';
      g.sel.p = v === 'skip' ? '' : (pid || (g.pname.trim() || v === 'new' ? 'new' : ''));
    }
  }
  function whoSelect(g) {
    const opts = [];
    if (!g.sel.s) opts.push(['', 'Which surgeon?']);
    if (g.sname.trim()) opts.push(['new', newLabel('New surgeon', g.sname)]);
    for (const [id, s] of allSurgeons()) opts.push([id, s.name || 'Surgeon']);
    if (!g.sname.trim()) opts.push(['new', newLabel('New surgeon', g.sname)]);
    opts.push(['skip', 'Don’t save these']);
    return choose(opts, g.sel.s, 'Surgeon' + (g.sname ? ', the notes say ' + g.sname : ''), v => {
      pickSurgeon(g, v);
      paint();
      if (v === 'new' && !g.sname.trim()) { const el = $('#rd-sname-' + g.id); if (el) el.focus(); }
    });
  }
  function cardSelect(g) {
    const opts = [];
    if (!g.sel.p) opts.push(['', 'Which card?']);
    if (g.pname.trim()) opts.push(['new', newLabel('New card', g.pname)]);
    if (sOk(g) && g.sel.s !== 'new') for (const [id, p] of procsFor(g.sel.s)) opts.push([id, p.name || 'Card']);
    if (!g.pname.trim()) opts.push(['new', newLabel('New card', g.pname)]);
    opts.push(['skip', 'Don’t save the card details']);
    return choose(opts, g.sel.p, 'Card' + (g.pname ? ', the notes say ' + g.pname : ''), v => {
      g.sel.p = v;
      paint();
      if (v === 'new' && !g.pname.trim()) { const el = $('#rd-pname-' + g.id); if (el) el.focus(); }
    });
  }
  // The name box under a "New surgeon" or "New card" choice. Typing changes only the labels and the
  // hint in place, so the keyboard stays up; a typed name that's already one of her surgeons picks them.
  function nameBox(g, key, label, placeholder, refresh) {
    const el = hushInput(h('input', { class: 'input rd-name', type: 'text', id: 'rd-' + key + '-' + g.id, placeholder, 'aria-label': label,
      autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'done', maxlength: 80 }));
    el.value = g[key];
    el.addEventListener('input', () => { g[key] = el.value; refresh(); });
    el.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); el.blur(); } });
    if (key === 'sname') el.addEventListener('change', () => {
      const b = bare(g.sname);
      const hit = b ? allSurgeons().find(([, s]) => bare(s.name) === b) : null;
      if (hit) { pickSurgeon(g, hit[0]); paint(); toast('That’s ' + (hit[1].name || 'one of your surgeons') + ', already in your list.'); }
    });
    return el;
  }
  function groupPart(g) {
    g.rows = rowsOf(g);
    const who = whoSelect(g);
    const card = g.hasCard ? cardSelect(g) : null;
    const needTxt = h('span');
    const needEl = h('p', { class: 'hint rd-need' }, icon('info'), needTxt);
    const refresh = () => {
      const need = needOf(g);
      needTxt.textContent = need;
      needEl.hidden = !need;
      const o1 = who.querySelector('option[value="new"]');
      if (o1) o1.textContent = newLabel('New surgeon', g.sname);
      const o2 = card && card.querySelector('option[value="new"]');
      if (o2) o2.textContent = newLabel('New card', g.pname);
    };
    refresh();
    return h('section', { class: 'group rd-group' },
      h('div', { class: 'rd-where' },
        who,
        g.sel.s === 'new' ? nameBox(g, 'sname', 'Surgeon’s name', 'Dr. First Last', refresh) : null,
        card,
        card && sOk(g) && g.sel.p === 'new' ? nameBox(g, 'pname', 'Card name', 'Procedure, e.g. Lap chole', refresh) : null),
      needEl,
      g.rows.length ? h('div', { class: 'list vc-items' }, g.rows.map((c, i) => rowOf(g, c, i)))
        : g.raw.length ? h('p', { class: 'muted' }, 'All of this is already on the card.') : null,
      adding && adding.from < 0 && groups[adding.g] === g ? addForm(adding)
        : h('button', { class: 'btn btn-sm btn-ghost rd-addline', type: 'button', onclick: () => startAdding({ text: '', g: groups.indexOf(g), from: -1 }) }, icon('plus'), byHand ? 'Add a line' : 'Add a line it missed'));
  }
  function rowOf(g, c, i) {
    const k = g.id + '|' + keyOf(c);
    if (fixing && fixing.k === k) return fixForm(g, c);
    const ok = usable(g, c);
    const id = 'rd-' + g.id + '-' + i;
    const box = h('input', { type: 'checkbox', id, class: 'sr-only', checked: ok && !off.has(k), disabled: !ok });
    box.addEventListener('change', () => { if (box.checked) off.delete(k); else off.add(k); });
    const v = fmtField(c.doc, c.field, c.value);
    const what = c.op === 'add' ? h('span', { class: 'chg-add' }, '+ ' + v)
      : c.op === 'remove' ? h('span', { class: 'chg-del' }, '− ' + v)
      : [c.from ? [h('s', { class: 'chg-from' }, fmtField(c.doc, c.field, c.from)), h('span', { class: 'chg-arrow', 'aria-hidden': 'true' }, ' → ')] : null, h('b', null, v)];
    const name = READ_LABELS[c.field] || c.label;
    return h('div', { class: 'rd-row' },
      h('label', { class: 'vc-item' + (ok ? '' : ' is-off'), for: id }, box, h('span', { class: 'box', 'aria-hidden': 'true' }, icon('check')),
        h('span', { class: 'vc-txt' },
          h('span', { class: 'chg-l' }, c.field === 'tips' ? icon('lock') : null, name + (g.hasCard ? ' · ' + (c.doc === 'surgeons' ? 'Surgeon' : 'Card') : '')),
          h('span', { class: 'vc-v' }, what),
          c.check ? h('span', { class: 'rd-check' }, icon('alert'), 'Hard to read. Check it.') : null)),
      h('button', { class: 'icon-btn rd-fix', type: 'button', 'aria-label': 'Fix ' + name + ': ' + v, onclick: () => {
        if (commitOpen && !commitOpen()) return;
        fixing = { k, value: c.value }; adding = null; paint(); focusIn('#rd-fix-in');
      } }, icon('pen')));
  }
  // Where a line can go, in the words on the card.
  const spotName = f => READ_LABELS[f] || V.labelOf(R.SPOTS[f].doc, f);
  const focusIn = sel => {
    const el = $(sel);
    if (!el) return;
    el.focus();
    if (typeof el.setSelectionRange === 'function' && el.value) { try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) { /* not a text box */ } }
  };
  // Escape closes the box she's typing in, not the whole sheet.
  const escCloses = (el, close) => el.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } });
  // The box for a value: a list for glove sizes and set choices, otherwise text.
  function valueBox(field, value, id) {
    const spot = R.SPOTS[field];
    if (spot.kind === 'glove' || spot.kind === 'one') {
      const opts = spot.kind === 'glove' ? GLOVES : spot.opts;
      return h('select', { class: 'ph-sel rd-sel is-set', id }, opts.map(v => h('option', { value: v, selected: v === value ? true : null }, fmtField(spot.doc, field, v))));
    }
    const long = spot.kind === 'note';
    const el = h(long ? 'textarea' : 'input', { class: 'input rd-in', id, type: long ? null : 'text', rows: long ? 3 : null,
      autocomplete: 'off', autocapitalize: 'sentences', maxlength: long ? 400 : 160, enterkeyhint: 'done' });
    el.value = value || '';
    return el;
  }
  const typedProblem = (got, field) => got.patient ? 'No patient details on the cards.' : 'That doesn’t fit ' + spotName(field) + '. Check it, or put it somewhere else.';
  const shown = (g, c) => (g.rows || []).some(r => keyOf(r) === keyOf(c));
  // Fixing a line by hand: what she types replaces what was read.
  function fixForm(g, c) {
    const me = fixing;
    const box = valueBox(c.field, me.value, 'rd-fix-in');
    const keep = () => { me.value = box.value; };
    box.addEventListener('input', keep);
    box.addEventListener('change', keep);
    const err = h('p', { class: 'err', role: 'alert', hidden: true });
    const done = () => {
      const got = R.fitTyped(c.field, c.op, box.value);
      if (!got.change) { err.textContent = typedProblem(got, c.field); err.hidden = false; box.focus(); return false; }
      const was = keyOf(c);
      let hit = false;   // the same line may have been read twice: it's fixed once and the copy goes
      g.raw = g.raw.flatMap(r => keyOf(r) !== was ? [r] : hit ? [] : (hit = true, [got.change]));
      if (!hit) g.raw.push(got.change);
      off.delete(g.id + '|' + was);
      off.delete(g.id + '|' + keyOf(got.change));
      fixing = null;
      paint();
      if (!shown(g, got.change)) toast('That’s already on the card.');
      return true;
    };
    const cancel = () => { fixing = null; paint(); };
    commitOpen = () => (me.value === c.value ? (cancel(), true) : done());
    box.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); done(); } });
    escCloses(box, cancel);
    return h('div', { class: 'rd-edit' },
      h('label', { class: 'chg-l', for: 'rd-fix-in' }, spotName(c.field) + (g.hasCard ? ' · ' + (c.doc === 'surgeons' ? 'Surgeon' : 'Card') : '')),
      box, err,
      h('div', { class: 'rd-edit-actions' },
        h('button', { class: 'btn btn-sm btn-ghost', type: 'button', onclick: cancel }, 'Cancel'),
        h('button', { class: 'btn btn-sm btn-primary', type: 'button', id: 'rd-fix-done', onclick: done }, icon('check'), 'Done')));
  }
  // Adding a line by hand: something it couldn't place, something it missed, or her notes typed in.
  const ADD_SPOTS = [['On the card', ['sutures', 'instruments', 'trays', 'hold', 'meds', 'machines', 'positioning', 'prep', 'dressings', 'esu', 'notes']],
    ['About the surgeon', ['gloveSize', 'gloveNotes', 'gown', 'roomTemp', 'music', 'tips']]];
  const defaultWhere = g => g && (g.hasCard || !g.raw.length) ? 'notes' : 'tips';
  const groupName = g => [g.sel.s && g.sel.s !== 'new' && g.sel.s !== 'skip' ? (state.surgeons.get(g.sel.s) || {}).name : g.sname,
    g.hasCard ? (g.sel.p && g.sel.p !== 'new' && g.sel.p !== 'skip' ? (state.procedures.get(g.sel.p) || {}).name : g.pname) : ''].filter(Boolean).join(' · ') || 'Notes ' + (groups.indexOf(g) + 1);
  function addForm(a) {
    const more = a.from < 0;   // "Add a line": the box stays open for the next line
    const text = h('input', { class: 'input rd-in', type: 'text', id: 'rd-add-in', placeholder: 'e.g. 3-0 Vicryl SH', autocomplete: 'off', autocapitalize: 'sentences', maxlength: 400, enterkeyhint: more ? 'next' : 'done' });
    text.value = a.text;
    text.addEventListener('input', () => { a.text = text.value; });
    const where = h('select', { class: 'ph-sel rd-sel is-set', id: 'rd-add-where' },
      ADD_SPOTS.map(([part, fs]) => h('optgroup', { label: part }, fs.map(f => h('option', { value: f, selected: f === a.where ? true : null }, spotName(f))))));
    where.addEventListener('change', () => { a.where = where.value; });
    // Which surgeon and card, when the photos had more than one (a line it missed is added where she tapped).
    const toGroup = !more && groups.length > 1 ? h('select', { class: 'ph-sel rd-sel is-set', id: 'rd-add-group' },
      groups.map((g, i) => h('option', { value: String(i), selected: i === a.g ? true : null }, groupName(g)))) : null;
    if (toGroup) toGroup.addEventListener('change', () => { a.g = Number(toGroup.value); });
    const err = h('p', { class: 'err', role: 'alert', hidden: true });
    const add = next => {
      if (!String(text.value).trim()) { err.textContent = 'Type what it says first.'; err.hidden = false; text.focus(); return false; }
      const g = groups[a.g] || groups[0];
      const field = where.value, kind = R.SPOTS[field].kind;
      const got = R.fitTyped(field, kind === 'glove' || kind === 'one' ? 'set' : 'add', text.value);
      if (!got.change) { err.textContent = typedProblem(got, field); err.hidden = false; text.focus(); return false; }
      g.raw.push(got.change);
      off.delete(g.id + '|' + keyOf(got.change));
      if (got.change.doc === 'procedures' && !g.hasCard) { g.hasCard = true; pickSurgeon(g, g.sel.s); }
      if (a.from >= 0) unsure.splice(a.from, 1);
      adding = next ? { text: '', g: a.g, from: -1, where: kind === 'glove' || kind === 'one' ? defaultWhere(g) : field } : null;   // one glove size is enough
      if (ctl) ctl.markDirty();
      paint();
      if (!shown(g, got.change)) toast('That’s already on the card.');
      if (adding) focusIn('#rd-add-in');
      return true;
    };
    const close = () => { adding = null; paint(); };
    commitOpen = () => (String(text.value).trim() ? add(false) : true);
    text.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(more); } });
    escCloses(text, close);
    return h('div', { class: 'rd-edit rd-addform' },
      h('label', { class: 'chg-l', for: 'rd-add-in' }, 'What it says'), text,
      h('label', { class: 'chg-l', for: 'rd-add-where' }, 'Put it in'), where,
      toGroup ? [h('label', { class: 'chg-l', for: 'rd-add-group' }, 'For'), toGroup] : null,
      err,
      h('div', { class: 'rd-edit-actions' },
        more ? h('button', { class: 'btn btn-sm btn-ghost', type: 'button', id: 'rd-add-close', onclick: () => { if (String(text.value).trim()) add(false); else close(); } }, 'Done')
          : h('button', { class: 'btn btn-sm btn-ghost', type: 'button', onclick: close }, 'Cancel'),
        h('button', { class: 'btn btn-sm btn-primary', type: 'button', id: 'rd-add-done', onclick: () => add(more) }, icon('plus'), more ? 'Add' : 'Add it')));
  }
  function startAdding(a) {
    if (commitOpen && !commitOpen()) return;
    adding = Object.assign({ where: defaultWhere(groups[a.g]) }, a);
    fixing = null;
    paint();
    focusIn('#rd-add-in');
  }
  // When a photo can't be read, she types her notes in herself, one line at a time.
  function typeItIn() {
    groups = [{ id: 'g0', sname: '', pname: '', raw: [], hasCard: false, rows: [], sel: { s: '', p: '' } }];
    byHand = true; cut = false; note = ''; code = '';
    off.clear(); fixing = null;
    phase = 'review';
    startAdding({ text: '', g: 0, from: -1 });
  }

  // Reads the pages waiting in pages. They stay if it doesn't work, so Read can just be tapped again.
  async function read() {
    if (!state.aiConsent) { phase = 'consent'; paint(); return; }   // never sent without permission
    if (!state.readKey) { phase = 'key'; paint(); return; }
    const files = pages.map(pg => pg.file).slice(0, R.MAX_PHOTOS);
    if (!files.length) { phase = 'start'; paint(); return; }
    phase = 'reading'; note = ''; code = ''; stopWhy = '';
    paint();
    ctrl = new AbortController();
    const timer = setTimeout(() => { stopWhy = 'slow'; if (ctrl) ctrl.abort(); }, 150000 + 15000 * files.length);   // thinking runs by default on Sonnet 5.5
    try {
      const images = [];
      for (const f of files) images.push(await R.shrink(f));
      if (stopWhy) throw Object.assign(new Error(stopWhy), { code: stopWhy });
      const list = R.cardList(allSurgeons(), [...state.procedures]);
      const answer = await R.read({ key: state.readKey, images, cards: list.text, signal: ctrl.signal });
      const got = R.parseReply(answer, list, { surgeons: state.surgeons, procedures: state.procedures });
      off.clear();
      fixing = null; adding = null; byHand = false;
      unsure = got.unsure;
      if (got.patient) { phase = 'stop'; stop = 'patient'; groups = []; unsure = []; }
      else if (!got.groups.length) { phase = 'stop'; stop = got.unreadable ? 'unreadable' : 'nothing'; groups = []; }
      else { groups = got.groups.map(prepGroup); phase = 'review'; cut = got.cut; if (ctl) ctl.markDirty(); }
      dropPages();
    } catch (e) {
      const why = stopWhy || (e && e.code) || 'other';
      code = why === 'stopped' ? '' : [why, e && e.detail].filter(Boolean).join(': ');
      if (why === 'stopped') { phase = 'pages'; note = ''; }
      else if (why === 'key') { phase = 'key'; note = READ_ERRORS.key; }
      else { phase = 'pages'; note = READ_ERRORS[why] || READ_ERRORS.other; }
    } finally {
      clearTimeout(timer);
      ctrl = null;
    }
    if (!closed) paint();
  }

  ctl = openSheet({
    title: 'Read my notes', body, onSave: save,
    onClose: () => { closed = true; if (ctrl) { stopWhy = 'stopped'; ctrl.abort(); } dropPages(); },
  });
  paint();

  async function save() {
    if (phase !== 'review') return;
    if (commitOpen && !commitOpen()) return;   // what's still typed in a fix or add box goes in too
    const plan = [];
    for (const g of groups) {
      const picked = (g.rows || []).filter(c => usable(g, c) && !off.has(g.id + '|' + keyOf(c)));
      if (picked.length) plan.push([g, picked]);
    }
    if (!plan.length) { toast('Nothing ticked to save.'); return; }
    for (const [g, picked] of plan) {
      const key = g.sel.s === 'new' && !g.sname.trim() ? 'sname'
        : picked.some(c => c.doc === 'procedures') && g.sel.p === 'new' && !g.pname.trim() ? 'pname' : '';
      if (!key) continue;
      toast(key === 'sname' ? 'Type the surgeon’s name first.' : 'Type the name of the card first.', true);
      const el = $('#rd-' + key + '-' + g.id);
      if (el) { el.scrollIntoView({ block: 'center' }); el.focus(); }
      return;
    }
    ctl.setBusy(true);
    const at = nowIso();
    const madeS = new Map(), madeP = new Map();
    const went = [];
    let n = 0;
    try {
      for (const [g, picked] of plan) {
        let sid = g.sel.s;
        if (sid === 'new') {
          const k = norm(g.sname);
          if (madeS.has(k)) sid = madeS.get(k);
          else { sid = newId(); await saveDoc('surgeons', sid, newSurgeonDoc(g.sname.trim(), at)); madeS.set(k, sid); }
        }
        const s0 = state.surgeons.get(sid);
        let pid = picked.some(c => c.doc === 'procedures') ? g.sel.p : '', p0 = null, fresh = false;
        if (pid === 'new') {
          const k = sid + '|' + norm(g.pname);
          if (madeP.has(k)) { pid = madeP.get(k); p0 = state.procedures.get(pid); }
          else { pid = newId(); p0 = newCardDoc(g.pname.trim(), sid, at); fresh = true; madeP.set(k, pid); }
        } else if (pid) p0 = state.procedures.get(pid);
        const next = applyRead(picked, s0, p0);
        if (next.surgeon) { next.surgeon.updatedAt = at; HX.record('surgeons', s0, next.surgeon, state.me, at); await saveDoc('surgeons', sid, next.surgeon); }
        if (next.procedure) { next.procedure.updatedAt = at; HX.record('procedures', fresh ? null : p0, next.procedure, state.me, at); await saveDoc('procedures', pid, next.procedure); }
        n += picked.length;
        const to = pid ? 'procedure:' + pid : 'surgeon:' + sid;
        if (!went.includes(to)) went.push(to);
      }
    } catch (e) { ctl.setBusy(false); toast(saveError(), true); return; }
    ctl.close(false);
    toast(plural(n, 'change') + ' saved' + (went.length > 1 ? ' across ' + went.length + ' cards' : ''));
    if (went.length === 1) { const [name, id] = went[0].split(':'); go({ name, id }); }
  }
}

/* ---------- Share a card: QR code or link, no server ---------- */
let pendingShare = null;   // a card link the app was opened with, shown once the cards are loaded
let qrJob = null;
function loadQR() {
  if (window.qrcode) return Promise.resolve(window.qrcode);
  if (qrJob) return qrJob;
  qrJob = new Promise((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = 'vendor/qrcode-generator.js';
    tag.onload = () => (window.qrcode ? resolve(window.qrcode) : reject(new Error('qr-missing')));
    tag.onerror = () => { tag.remove(); reject(new Error('qr-load')); };
    document.head.append(tag);
  });
  qrJob.catch(() => { qrJob = null; });
  return qrJob;
}
// Dark squares on white with a quiet border, sized to the screen by CSS. The link's address goes in
// as text and the code as capital letters and digits, which QR codes store more tightly.
// prefix is the address up to the code: …/#c/ for a card, …/#l/ for a day's cases.
function makeQR(qrcode, prefix, code, level) {
  const qr = qrcode(0, level || 'L');
  qr.addData(prefix, 'Byte');
  if (code && /^[A-Z0-9]+$/.test(code)) qr.addData(code, 'Alphanumeric'); else if (code) qr.addData(code, 'Byte');
  qr.make();
  return qr;
}
// The QR code at the end of a printed card: rows of '0'/'1'. The same link as Share card, without
// your name, since paper gets left around. Extra error correction where it fits, for laminated cards.
// A card too long for a code a phone can read off paper gets a code that opens the app instead.
const PRINT_QR_MAX = 125;   // squares across, at most (version 27)
async function printQR(p, s) {
  const qrcode = await loadQR();
  const cells = qr => { const n = qr.getModuleCount(), out = []; for (let r = 0; r < n; r++) { let row = ''; for (let c = 0; c < n; c++) row += qr.isDark(r, c) ? '1' : '0'; out.push(row); } return out; };
  const fits = (prefix, code, level) => { try { const qr = makeQR(qrcode, prefix, code, level); return qr.getModuleCount() <= PRINT_QR_MAX ? qr : null; } catch (e) { return null; } };
  let code = '';
  try { code = await SH.encode(SH.packCard(p, s, '')); } catch (e) { /* the app's own link instead */ }
  const card = code && (fits(shareBase() + '#c/', code, 'M') || fits(shareBase() + '#c/', code, 'L'));
  if (card) return { kind: 'card', cells: cells(card) };
  return { kind: 'app', cells: cells(makeQR(qrcode, shareBase(), '', 'M')) };
}
function qrSvg(qrcode, prefix, code) {
  const qr = makeQR(qrcode, prefix, code, 'L');
  const n = qr.getModuleCount(), q = 4, size = n + q * 2;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += 'M' + (c + q) + ' ' + (r + q) + 'h1v1h-1z';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + ' ' + size + '" shape-rendering="crispEdges" role="img" aria-label="QR code for this card">' +
    '<rect width="' + size + '" height="' + size + '" fill="#fff"/><path d="' + d + '" fill="#0E1A33"/></svg>';
}
function shareBase() { return location.origin + location.pathname.replace(/index\.html$/, ''); }
async function copyText(text, done) {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; }
  catch (e) {
    const ta = h('textarea', { class: 'sr-only', readonly: true });
    ta.value = text;
    document.body.append(ta);
    ta.select();
    try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
    ta.remove();
  }
  toast(ok ? (done || 'Copied') : 'Couldn’t copy on this phone.', !ok);
}
async function openShareSheet(pid) {
  const p = state.procedures.get(pid);
  if (!p) return;
  const s = state.surgeons.get(p.surgeonId) || {};
  const qrBox = h('div', { class: 'qr-box' }, h('p', { class: 'hint' }, 'Making the QR code…'));
  const sendBtn = h('button', { class: 'btn btn-pink', type: 'button', disabled: true }, icon('share'), 'Send link');
  const copyBtn = h('button', { class: 'btn btn-quiet', type: 'button', disabled: true }, icon('copy'), 'Copy link');
  const body = h('div', { class: 'form' },
    h('section', { class: 'group' },
      h('p', null, 'Another nurse points her phone camera at this code, or you send her the link. She gets this card with ', h('strong', null, s.name || 'the surgeon'), '’s preferences.'),
      qrBox,
      h('div', { class: 'print-actions' }, sendBtn, copyBtn),
      h('p', { class: 'print-private' }, icon('lock'), 'Only the clinical card is shared. The temper face, private tips, small talk, case check-ins, time-out rating, photos and change history stay on your phone.')));
  openSheet({ title: 'Share card', body, viewOnly: true });
  let link, code;
  try { code = await SH.encode(SH.packCard(p, s, state.me)); link = shareBase() + '#c/' + code; }
  catch (e) { put(qrBox, h('p', { class: 'err' }, 'Couldn’t make a share link on this phone.')); return; }
  sendBtn.disabled = false;
  copyBtn.disabled = false;
  sendBtn.addEventListener('click', async () => {
    const data = { title: 'OR Mate: ' + p.name, text: [s.name, p.name].filter(Boolean).join(' · ') + '. Tap to add this card to OR Mate.', url: link };
    if (navigator.share) {
      try { await navigator.share(data); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    copyText(link, 'Link copied. Paste it in a text or email.');
  });
  copyBtn.addEventListener('click', () => copyText(link, 'Link copied'));
  try {
    const qrcode = await loadQR();
    qrBox.innerHTML = qrSvg(qrcode, shareBase() + '#c/', code);
    qrBox.append(h('p', { class: 'hint qr-hint' }, 'Hold it steady about a foot from her camera.'));
  } catch (e) {
    put(qrBox, h('p', { class: 'hint' }, /overflow/i.test(String((e && e.message) || e)) ? 'This card is too long for one QR code. Send the link instead.' : 'The QR code didn’t load. Send the link instead.'));
  }
}
function shareSummary(card) {
  const p = card.p, s = card.s, out = [];
  if (s.gloveSize) out.push('Gloves ' + gloveText(s.gloveSize) + (s.gloveNotes ? ' · ' + s.gloveNotes : ''));
  const approach = approachText(p);
  if (approach) out.push(approach);
  const n = ['trays', 'instruments', 'hold'].reduce((a, k) => a + lines(p[k]).length, 0);
  if (n) out.push(plural(n, 'tray and instrument', 'trays and instruments'));
  const sut = lines(p.sutures);
  if (sut.length) out.push('Sutures: ' + sut.slice(0, 3).join(', ') + (sut.length > 3 ? '…' : ''));
  if (p.vendor || p.system) out.push([p.vendor, p.system].filter(Boolean).join(' · '));
  return out;
}
function surgeonForShare(s) {
  for (const [id, x] of state.surgeons) if ((s.npi && x.npi === s.npi) || (s.name && norm(x.name) === norm(s.name))) return id;
  return null;
}
async function importCard(card) {
  const at = nowIso();
  let sid = surgeonForShare(card.s);
  if (sid) {
    // Fill in only what your card for this surgeon doesn't have yet.
    const cur = state.surgeons.get(sid);
    const fill = {};
    for (const [k, v] of Object.entries(card.s)) if (k !== 'name' && (cur[k] == null || String(cur[k]).trim() === '')) fill[k] = v;
    if (Object.keys(fill).length) {
      const next = Object.assign({}, cur, fill, { updatedAt: at });
      HX.record('surgeons', cur, next, state.me, at);
      await saveDoc('surgeons', sid, next);
    }
  } else {
    sid = newId();
    const hx = card.s.hospital ? HL.findHospital(card.s.hospital) : null;
    await saveDoc('surgeons', sid, Object.assign({}, card.s, { name: card.s.name || 'Shared surgeon', hospitalId: hx ? hx.id : '', createdAt: at, updatedAt: at, history: [{ at, by: state.me, created: true, from: card.from, shared: true }] }));
  }
  let name = card.p.name;
  if (procsFor(sid).some(([, x]) => norm(x.name) === norm(name))) name += card.from ? ' (from ' + card.from + ')' : ' (shared)';
  const pid = newId();
  await saveDoc('procedures', pid, Object.assign({}, card.p, { name, surgeonId: sid, photos: [], createdAt: at, updatedAt: at, history: [{ at, by: state.me, created: true, from: card.from, shared: true }] }));
  return pid;
}
// A link another nurse sent: one card, or a day's cases.
async function openShared(code) {
  let got;
  try { got = await SH.decodeAny(code); }
  catch (e) {
    toast(e && e.message === 'old-browser' ? 'Update your phone’s software to open shared links.' : 'That link didn’t work. Ask for a new one.', true);
    return;
  }
  if (got.kind === 'lineup') openLineupSheet(got.lineup, code);
  else if (got.kind === 'notes') openNotesImport(got, code);
  else openImportSheet(got.card, code);
}
// On an iPhone, a link opens in Safari, which keeps its own cards apart from the home-screen app.
function homeScreenCallout(link) {
  if (!isIOS() || isStandalone()) return null;
  return h('div', { class: 'callout callout-info' }, icon('info'), h('div', { class: 'check-txt' },
    h('p', null, h('strong', null, 'Use OR Mate from your home screen? '), 'It keeps its own cards. Tap Copy, open OR Mate from your home screen, then Menu → Add from a link.'),
    h('button', { class: 'btn btn-sm btn-quiet', type: 'button', onclick: () => copyText(link, 'Copied. Now open OR Mate from your home screen.') }, icon('copy'), 'Copy')));
}
function openImportSheet(card, code) {
  const s = card.s, p = card.p;
  const mine = surgeonForShare(s);
  const body = h('div', { class: 'form' },
    h('section', { class: 'group' },
      card.from ? h('p', { class: 'form-for' }, 'Shared by ', h('strong', null, card.from)) : null,
      h('div', { class: 'share-card' },
        h('p', { class: 'share-t' }, p.name),
        h('p', { class: 'hint' }, [s.name, s.specialty, s.hospital].filter(Boolean).join(' · ')),
        h('ul', { class: 'share-sum' }, shareSummary(card).map(x => h('li', null, x)))),
      h('p', { class: 'hint' }, mine ? 'It goes with your other cards for ' + state.surgeons.get(mine).name + '. Anything you already filled in for them stays as it is.' : s.name ? s.name + ' will be added to your surgeons.' : ''),
      homeScreenCallout(shareBase() + '#c/' + code)));
  const ctl = openSheet({ title: 'Add shared card', body, onSave: save });
  ctl.markDirty();
  async function save() {
    ctl.setBusy(true, 'Adding…');
    let pid;
    try { pid = await importCard(card); }
    catch (e) { ctl.setBusy(false); toast(saveError(), true); return; }
    ctl.close(false);
    go({ name: 'procedure', id: pid });
    toast('Card added');
  }
}
// In the app from the home screen, links open in the browser instead, so the nurse pastes the link here.
function openPasteSheet() {
  const area = h('textarea', { class: 'input', rows: 3, placeholder: 'Paste the link here', 'aria-label': 'Link', autocapitalize: 'off', spellcheck: 'false' });
  let ctl = null;
  const use = text => {
    const code = SH.codeFrom(text);
    if (!code) { toast('That doesn’t look like an OR Mate link.', true); return; }
    ctl.close(false);
    openShared(code);
  };
  const pasteBtn = navigator.clipboard && navigator.clipboard.readText
    ? h('button', { class: 'btn btn-pink btn-block', type: 'button', onclick: async () => {
        try { const t = await navigator.clipboard.readText(); area.value = t; use(t); }
        catch (e) { toast('Couldn’t read what you copied. Paste it in the box instead.'); area.focus(); }
      } }, icon('copy'), 'Paste the link I copied')
    : null;
  const body = h('div', { class: 'form' },
    h('section', { class: 'group' },
      h('p', null, 'Got a card, your cases or hospital notes from another nurse? Copy her link (press and hold it, then Copy), then paste it here.'),
      pasteBtn, area,
      h('button', { class: 'btn btn-quiet btn-block', type: 'button', onclick: () => use(area.value) }, 'Open this link')));
  ctl = openSheet({ title: 'Add from a link', body, viewOnly: true });
}

/* ---------- My cases: tomorrow's lineup, in order ---------- */
// Only the card, the time and the room: never patient names or details.
function dayIso(offset) {
  const d = new Date();
  d.setDate(d.getDate() + (offset || 0));
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function casesOn(day) { return (state.cases[day] || []).filter(c => state.procedures.has(c.pid) && state.surgeons.has(state.procedures.get(c.pid).surgeonId)); }
function dayName(day) {
  if (day === dayIso(0)) return 'Today';
  if (day === dayIso(1)) return 'Tomorrow';
  if (day === dayIso(-1)) return 'Yesterday';
  try { return new Date(day + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }); } catch (e) { return day; }
}
function fmtTime(t) {
  const m = /^(\d{1,2}):(\d{2})/.exec(t || '');
  if (!m) return '';
  try { return new Date(2000, 0, 1, Number(m[1]), Number(m[2])).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); } catch (e) { return t; }
}
function defaultCaseDay() { return casesOn(dayIso(0)).length || new Date().getHours() < 12 ? dayIso(0) : dayIso(1); }
async function saveCases(day, list) {
  const keep = dayIso(-14);
  const next = {};
  for (const [d, l] of Object.entries(state.cases)) if (d >= keep && Array.isArray(l) && l.length) next[d] = l;
  if (list.length) next[day] = list; else delete next[day];
  state.cases = next;
  await store.setMeta('cases', next);
}
function openCase(day, idx, replace) {
  const c = casesOn(day)[idx];
  if (!c) return;
  state.caseNav = { day, idx };
  const view = { name: 'procedure', id: c.pid };
  if (replace) { history.replaceState(history.state, '', urlFor(view)); show(view, 0); }
  else go(view);
}
function caseRow(day, c, i, n, compact) {
  const p = state.procedures.get(c.pid);
  const s = state.surgeons.get(p.surgeonId) || {};
  const when = [fmtTime(c.time), c.room].filter(Boolean).join(' · ');
  const main = h('span', { class: 'row-main' },
    when ? h('span', { class: 'case-when' }, when) : null,
    h('span', { class: 'row-title' }, h('span', { class: 't' }, p.name)),
    h('span', { class: 'row-sub' }, [s.name, s.gloveSize ? 'Gloves ' + gloveText(s.gloveSize) : ''].filter(Boolean).join(' · ')));
  const num = h('span', { class: 'case-num', 'aria-hidden': 'true' }, String(i + 1));
  if (!compact && state.casesEdit) {
    const list = () => casesOn(day).slice();
    const move = async d => { const l = list(); const [x] = l.splice(i, 1); l.splice(i + d, 0, x); await saveCases(day, l); paintCases(); };
    return h('div', { class: 'row case-row is-edit' }, num, main,
      h('div', { class: 'case-tools' },
        h('button', { class: 'icon-btn icon-btn-sm', type: 'button', disabled: i === 0, 'aria-label': 'Move up', onclick: () => move(-1) }, icon('up')),
        h('button', { class: 'icon-btn icon-btn-sm', type: 'button', disabled: i === n - 1, 'aria-label': 'Move down', onclick: () => move(1) }, icon('down')),
        h('button', { class: 'icon-btn icon-btn-sm case-del', type: 'button', 'aria-label': 'Remove ' + p.name, onclick: async () => { const l = list(); l.splice(i, 1); await saveCases(day, l); paintCases(); toast('Case removed'); } }, icon('x'))));
  }
  return h('button', { class: 'row case-row', type: 'button', onclick: () => openCase(day, i) }, num, main, icon('chev'));
}
function homeCases() {
  const today = casesOn(dayIso(0)), tomorrow = casesOn(dayIso(1));
  const day = today.length ? dayIso(0) : tomorrow.length ? dayIso(1) : '';
  if (!day) return null;
  const list = today.length ? today : tomorrow;
  return h('section', { class: 'stack' },
    h('div', { class: 'stack-head' },
      h('h2', { class: 'sec-h' }, h('span', { class: 'lab' }, icon('calendar'), dayName(day) + ' · ' + plural(list.length, 'case'))),
      h('button', { class: 'btn btn-quiet btn-sm', type: 'button', onclick: () => go({ name: 'cases', day }) }, 'My cases')),
    h('div', { class: 'list' }, list.slice(0, 8).map((c, i) => caseRow(day, c, i, list.length, true))));
}
function paintCases() {
  const inner = $('#main-in');
  if (!inner) return;
  if (!state.ready) { put(inner, banners(), skeletonList()); return; }
  const day = state.view.day || defaultCaseDay();
  const list = casesOn(day);
  if (!list.length) state.casesEdit = false;
  const pick = d => { history.replaceState(history.state, '', urlFor({ name: 'cases', day: d })); state.view = { name: 'cases', day: d }; state.casesEdit = false; paintCases(); };
  const chipFor = (d, label) => h('button', { type: 'button', class: 'filter' + (d === day ? ' on' : ''), 'aria-pressed': d === day ? 'true' : 'false', onclick: () => pick(d) }, label,
    casesOn(d).length ? h('span', { class: 'filter-n' }, String(casesOn(d).length)) : null);
  // The real date box sits invisibly over the chip, so a tap opens the phone's own date picker.
  const dateInput = h('input', { type: 'date', class: 'date-overlay', 'aria-label': 'Pick a day', value: day });
  dateInput.addEventListener('change', () => { if (/^\d{4}-\d{2}-\d{2}$/.test(dateInput.value)) pick(dateInput.value); });
  dateInput.addEventListener('click', () => { try { if (dateInput.showPicker) dateInput.showPicker(); } catch (e) { /* the phone opens it anyway */ } });
  const other = day !== dayIso(0) && day !== dayIso(1);
  put(inner,
    banners(),
    h('section', { class: 'page-head' },
      h('h1', { class: 'page-title' }, 'My cases'),
      h('p', { class: 'hero-spec' }, 'Line up your cases the night before, and every card is ready, in order.')),
    h('div', { class: 'filters', role: 'group', 'aria-label': 'Day' },
      chipFor(dayIso(0), 'Today'), chipFor(dayIso(1), 'Tomorrow'),
      other ? chipFor(day, dayName(day)) : null,
      h('label', { class: 'filter filter-date' }, icon('calendar'), 'Pick a day', dateInput)),
    list.length
      ? h('section', { class: 'stack' },
          h('div', { class: 'stack-head' },
            h('h2', { class: 'sec-h' }, dayName(day) + ' · ' + plural(list.length, 'case')),
            canEdit() ? h('button', { class: 'btn btn-quiet btn-sm', type: 'button', onclick: () => { state.casesEdit = !state.casesEdit; paintCases(); } }, state.casesEdit ? 'Done' : 'Reorder') : null),
          h('div', { class: 'list' }, list.map((c, i) => caseRow(day, c, i, list.length))),
          state.casesEdit ? null : h('div', { class: 'case-actions' },
            h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => go({ name: 'pull', day }) }, icon('check'), 'Pull list for the day'),
            h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => openSendSheet(day) }, icon('share'), 'Send to my team')))
      : h('div', { class: 'empty' },
          h('p', { class: 'empty-t' }, 'No cases for ' + ([dayIso(-1), dayIso(0), dayIso(1)].includes(day) ? dayName(day).toLowerCase() : dayName(day))),
          h('p', { class: 'empty-s' }, 'Add each case from your cards, with the time and the room, or have the charge nurse line them up and send them to you. Then open the first one and go case by case.')),
    canEdit() ? h('button', { class: 'btn btn-pink btn-block', type: 'button', onclick: () => openCaseSheet(day) }, icon('plus'), 'Add a case') : null,
    h('p', { class: 'hint case-priv' }, icon('lock'), 'No patient names or details here: just the card, the time and the room.'));
}
function openCaseSheet(day) {
  const cards = [...state.procedures].filter(([, p]) => state.surgeons.has(p.surgeonId))
    .sort((a, b) => sortKey(state.surgeons.get(a[1].surgeonId).name).localeCompare(sortKey(state.surgeons.get(b[1].surgeonId).name)) || norm(a[1].name).localeCompare(norm(b[1].name)));
  let chosen = null;
  const find = h('input', { class: 'input', type: 'search', placeholder: 'Find a surgeon or procedure', autocomplete: 'off', 'aria-label': 'Find a card' });
  const listBox = h('div', { class: 'list case-pick' });
  const time = h('input', { class: 'input', type: 'time', id: 'case-time', 'aria-label': 'Start time' });
  const room = h('input', { class: 'input', type: 'text', id: 'case-room', placeholder: 'e.g. OR 4', maxlength: 20, autocapitalize: 'characters', 'aria-label': 'Room' });
  const paint = () => {
    const q = find.value.trim();
    const shown = cards.filter(([, p]) => !q || matches(p.name + ' ' + state.surgeons.get(p.surgeonId).name, q)).slice(0, 60);
    put(listBox, shown.length ? shown.map(([pid, p]) => {
      const s = state.surgeons.get(p.surgeonId);
      return h('button', { type: 'button', class: 'row row-tight case-opt' + (chosen === pid ? ' on' : ''), 'aria-pressed': chosen === pid ? 'true' : 'false', onclick: () => { chosen = pid; paint(); } },
        h('span', { class: 'row-main' }, h('span', { class: 'row-title' }, h('span', { class: 't' }, p.name)), h('span', { class: 'row-sub' }, s.name)),
        chosen === pid ? icon('check') : null);
    }) : h('p', { class: 'muted case-none' }, cards.length ? 'No card matches.' : 'No cards yet. Add the surgeon and a procedure card first.'));
  };
  find.addEventListener('input', paint);
  paint();
  const body = h('div', { class: 'form' },
    h('p', { class: 'form-for' }, 'Case for ', h('strong', null, dayName(day))),
    h('section', { class: 'group' }, h('h3', { class: 'group-h' }, 'Which card'), find, listBox),
    h('section', { class: 'group' }, h('h3', { class: 'group-h' }, 'When and where'),
      h('div', { class: 'case-when-row' },
        h('div', { class: 'field' }, h('label', { class: 'field-l', for: 'case-time' }, 'Time'), time),
        h('div', { class: 'field' }, h('label', { class: 'field-l', for: 'case-room' }, 'Room'), room)),
      h('p', { class: 'hint' }, icon('lock'), ' No patient names or details: just the card, the time and the room.')));
  const ctl = openSheet({ title: 'Add a case', body, onSave: save });
  async function save() {
    if (!chosen) { toast('Pick a card first.'); find.focus(); return; }
    const c = { id: newId(), pid: chosen, time: /^\d{2}:\d{2}/.test(time.value) ? time.value.slice(0, 5) : '', room: room.value.trim().slice(0, 20) };
    const l = casesOn(day).slice();
    // Goes in time order when it has a time; otherwise at the end.
    let at = l.length;
    if (c.time) { const j = l.findIndex(x => x.time && x.time > c.time); if (j >= 0) at = j; }
    l.splice(at, 0, c);
    ctl.setBusy(true);
    await saveCases(day, l);
    ctl.close(false);
    if (state.view.name === 'cases') paintCases(); else refresh();
    toast('Case added');
  }
}
// On a card opened from My cases: which case this is, with the one before and after.
function caseNavBar(pid) {
  const nav = state.caseNav;
  if (!nav) return null;
  const list = casesOn(nav.day);
  const c = list[nav.idx];
  if (!c || c.pid !== pid) return null;
  const n = list.length;
  return h('div', { class: 'case-nav' },
    h('button', { class: 'icon-btn', type: 'button', disabled: nav.idx === 0, 'aria-label': 'Previous case', onclick: () => openCase(nav.day, nav.idx - 1, true) }, icon('left')),
    h('button', { class: 'case-nav-mid', type: 'button', onclick: () => go({ name: 'cases', day: nav.day }) },
      h('b', null, dayName(nav.day) + ' · Case ' + (nav.idx + 1) + ' of ' + n),
      h('span', null, [fmtTime(c.time), c.room].filter(Boolean).join(' · ') || 'Tap for the whole list')),
    h('button', { class: 'icon-btn', type: 'button', disabled: nav.idx === n - 1, 'aria-label': 'Next case', onclick: () => openCase(nav.day, nav.idx + 1, true) }, icon('right')));
}

/* ---------- Send to my team: a day's cases in one link ---------- */
// Whoever makes the assignments lines up the cases, then sends them in a text. The link carries each
// case's time, room and clinical card, and nothing else: no patient names or details, and none of
// the private things (temper face, tips, small talk, check-ins, photos).
function roomKey(r) { return norm(r).replace(/[^a-z0-9]/g, ''); }
function roomsOf(list) {
  const seen = new Map();
  for (const c of list) { const k = roomKey(c.room); if (k && !seen.has(k)) seen.set(k, c.room); }
  return [...seen];   // [[key, label]]
}
function fullDay(day) { try { return new Date(day + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }); } catch (e) { return day; } }
function shortDay(day) { try { return new Date(day + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }); } catch (e) { return day; } }
function whenText(c) { return [fmtTime(c.time), c.room].filter(Boolean).join(' · '); }
function roomChips(rooms, count, current, onPick) {
  return h('div', { class: 'filters', role: 'group', 'aria-label': 'Room' },
    [['', 'All rooms'], ...rooms].map(([k, label]) => h('button', {
      type: 'button', class: 'filter' + (current === k ? ' on' : ''), 'aria-pressed': current === k ? 'true' : 'false', onclick: () => onPick(k),
    }, h('span', { class: 'filter-t' }, label), h('span', { class: 'filter-n' }, String(count(k))))));
}
function openSendSheet(day) {
  const all = casesOn(day);
  if (!all.length) return;
  const rooms = roomsOf(all);
  let room = '', link = '', text = '', job = 0;
  const roomBox = h('div', { class: 'send-rooms' });
  const preview = h('ol', { class: 'send-list' });
  const tooMany = h('p', { class: 'hint', hidden: true }, 'One link holds up to ' + SH.LINEUP_MAX + ' cases. Pick a room to send the rest.');
  const nameBox = h('div', { class: 'send-name' });
  const qrBox = h('div', { class: 'qr-box', hidden: true });
  const sendBtn = h('button', { class: 'btn btn-pink', type: 'button', disabled: true }, icon('share'), 'Send link');
  const copyBtn = h('button', { class: 'btn btn-quiet', type: 'button', disabled: true }, icon('copy'), 'Copy link');
  const body = h('div', { class: 'form' },
    h('section', { class: 'group' },
      h('p', null, 'Send these cases in a text. She taps the link, and they’re in her ', h('strong', null, 'My cases'), ' with each surgeon’s card ready.'),
      roomBox, preview, tooMany, nameBox,
      h('div', { class: 'print-actions' }, sendBtn, copyBtn),
      qrBox,
      h('p', { class: 'print-private' }, icon('lock'), 'Only each case’s time, room and card go in the link. No patient names or details. Temper faces, private tips, small talk, check-ins and photos stay on your phone.')));
  const picked = () => all.filter(c => !room || roomKey(c.room) === room);
  function paintName() {
    put(nameBox, state.me ? null : h('div', { class: 'callout callout-info' }, icon('user'), h('div', { class: 'check-txt' },
      h('p', null, h('strong', null, 'Add your name '), 'so she knows who the cases are from.'),
      nameForm(() => { paintName(); build(); }))));
  }
  async function build() {
    const mine = ++job;
    const list = picked().slice(0, SH.LINEUP_MAX);
    tooMany.hidden = picked().length <= SH.LINEUP_MAX;
    put(roomBox, rooms.length > 1 ? roomChips(rooms, k => all.filter(c => !k || roomKey(c.room) === k).length, room, k => { room = k; build(); }) : null);
    put(preview, list.map(c => {
      const p = state.procedures.get(c.pid);
      const s = state.surgeons.get(p.surgeonId) || {};
      return h('li', null, h('span', { class: 'case-when' }, whenText(c) || 'No time set'), h('b', null, p.name), h('span', { class: 'hint' }, s.name || ''));
    }));
    sendBtn.disabled = copyBtn.disabled = true;
    qrBox.hidden = true;
    const items = list.map(c => { const p = state.procedures.get(c.pid); return { time: c.time, room: c.room, p, s: state.surgeons.get(p.surgeonId) || {} }; });
    let code;
    try { code = await SH.encodeLineup(day, items, state.me); }
    catch (e) { if (mine === job) toast('Couldn’t make a link on this phone.', true); return; }
    if (mine !== job) return;
    const roomLabel = room ? (rooms.find(r => r[0] === room) || [])[1] : '';
    link = shareBase() + '#l/' + code;
    text = ['Cases for ' + shortDay(day) + (roomLabel ? ' · ' + roomLabel : '') + ':',
      ...items.map((it, i) => (i + 1) + '. ' + [fmtTime(it.time), it.room, it.p.name, it.s.name].filter(Boolean).join(' · ')),
      'Tap the link to get them in OR Mate with the cards:'].join('\n');
    sendBtn.disabled = copyBtn.disabled = false;
    // A long day makes a QR code too dense to scan from a screen: then the link alone does it.
    if (code.length > 2000) return;
    try {
      const qrcode = await loadQR();
      if (mine !== job) return;
      qrBox.innerHTML = qrSvg(qrcode, shareBase() + '#l/', code);
      qrBox.append(h('p', { class: 'hint qr-hint' }, 'Standing together? She can point her camera here.'));
      qrBox.hidden = false;
    } catch (e) { /* too many cases for one QR code: the link carries them */ }
  }
  sendBtn.addEventListener('click', async () => {
    if (navigator.share) {
      try { await navigator.share({ title: 'OR Mate · ' + shortDay(day), text, url: link }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    copyText(text + '\n' + link, 'Copied. Paste it in a text or email.');
  });
  copyBtn.addEventListener('click', () => copyText(link, 'Link copied'));
  openSheet({ title: 'Send to my team', body, viewOnly: true });
  paintName();
  build();
}
// The card on this phone for a case someone sent: same surgeon, and the same procedure name
// (or the only card started from the same standard card).
function lineupMatch(card) {
  const sid = surgeonForShare(card.s);
  if (!sid) return null;
  const procs = procsFor(sid);
  let hit = procs.find(([, x]) => norm(x.name) === norm(card.p.name));
  if (!hit && card.p.templateId) {
    const same = procs.filter(([, x]) => x.templateId && x.templateId === card.p.templateId);
    if (same.length === 1) hit = same[0];
  }
  return hit ? hit[0] : null;
}
function openLineupSheet(lu, code) {
  const have = casesOn(lu.day);
  let mode = have.length ? 'replace' : 'add';
  const newCards = new Set(lu.cases.filter(c => !lineupMatch(c.card)).map(c => norm(c.card.s.name) + '|' + norm(c.card.p.name))).size;
  const n = lu.cases.length;
  const modeBox = h('div', { class: 'lu-mode' });
  const go2 = h('button', { class: 'btn btn-pink btn-block', type: 'button' }, icon('calendar'), 'Put ' + plural(n, 'case') + ' in My cases');
  const paintMode = () => {
    if (!have.length) return;
    const opt = (v, label) => h('button', { type: 'button', class: 'filter' + (mode === v ? ' on' : ''), 'aria-pressed': mode === v ? 'true' : 'false', onclick: () => { mode = v; paintMode(); } }, label);
    put(modeBox,
      h('p', { class: 'hint' }, 'You already have ' + plural(have.length, 'case') + ' for ' + (dayName(lu.day) === 'Today' || dayName(lu.day) === 'Tomorrow' ? dayName(lu.day).toLowerCase() : fullDay(lu.day)) + '.'),
      h('div', { class: 'filters', role: 'group', 'aria-label': 'Your cases for that day' }, opt('replace', 'Replace them'), opt('add', 'Keep them and add these')));
  };
  const body = h('div', { class: 'form' },
    h('section', { class: 'group' },
      h('p', { class: 'form-for' }, lu.from ? h('strong', null, lu.from) : 'Someone', ' sent you ' + plural(n, 'case') + ' for ', h('strong', null, fullDay(lu.day)), '.'),
      h('ol', { class: 'send-list' }, lu.cases.map(c => h('li', null,
        h('span', { class: 'case-when' }, whenText(c) || 'No time set'),
        h('b', null, c.card.p.name),
        h('span', { class: 'lu-sub' }, h('span', { class: 'hint' }, c.card.s.name || ''),
          lineupMatch(c.card) ? h('span', { class: 'tag' }, 'Card on your phone') : h('span', { class: 'tag tag-new' }, 'New card'))))),
      newCards ? h('p', { class: 'hint' }, plural(newCards, 'new card') + ' will be added to your surgeons. Cards you already have stay as they are.') : null,
      modeBox,
      homeScreenCallout(shareBase() + '#l/' + code),
      go2,
      h('p', { class: 'print-private' }, icon('lock'), 'Just the cards, the times and the rooms. No patient names or details.')));
  paintMode();
  const ctl = openSheet({ title: 'Your cases', body, viewOnly: true, leftLabel: 'Not now' });
  go2.addEventListener('click', async () => {
    go2.disabled = true;
    ctl.setBusy(true);
    let list;
    try {
      list = [];
      for (const c of lu.cases) {
        const pid = lineupMatch(c.card) || await importCard(c.card);
        list.push({ id: newId(), pid, time: c.time, room: c.room });
      }
      let next = list;
      if (mode === 'add' && have.length) {
        const key = c => c.pid + '|' + c.time + '|' + roomKey(c.room);
        const seen = new Set(have.map(key));
        // In time order; a case without a time stays after the timed ones, in the order it came.
        next = have.concat(list.filter(c => !seen.has(key(c))))
          .map((c, i) => [c, i]).sort((a, b) => (a[0].time || '99:99').localeCompare(b[0].time || '99:99') || a[1] - b[1]).map(x => x[0]);
      }
      await saveCases(lu.day, next);
    } catch (e) {
      go2.disabled = false;
      ctl.setBusy(false);
      toast(saveError(), true);
      return;
    }
    ctl.close(false);
    go({ name: 'cases', day: lu.day });
    toast(plural(n, 'case') + ' in My cases' + (newCards ? ' · ' + plural(newCards, 'new card') : ''));
  });
}

/* ---------- The day's pull list ---------- */
// Every case's trays, instruments, sutures and meds in one list, with what repeats counted.
// Ticks are kept for the day, so a pull that gets interrupted picks up where it stopped.
const DAY_PULL = [
  ['trays', 'Trays'], ['loaners', 'Loaner trays'], ['implants', 'Implants & reps'], ['instruments', 'Must-have instruments'],
  ['sutures', 'Sutures'], ['meds', 'Medications on the field'], ['machines', 'Machines & equipment'], ['hold', 'Have in the room (don’t open)'],
];
function pullLinesFor(p, field) {
  if (field === 'implants') {
    const what = [p.vendor, p.system].filter(Boolean).join(' · ');
    if (!what && !p.repName) return [];
    return [[what || 'Implants', p.repName ? 'rep ' + p.repName : '', p.repInRoom === 'required' ? 'rep must be in the room' : ''].filter(Boolean).join(' · ')];
  }
  if (field === 'machines') {
    const out = lines(p.machines);
    if (p.cArm === 'yes') out.unshift('C-arm');
    else if (p.cArm === 'hold') out.unshift('C-arm (on call)');
    if (p.tourniquet) out.push('Tourniquet' + (lab('tourniquet', p.tourniquet) ? ' (' + lab('tourniquet', p.tourniquet).toLowerCase() + ')' : ''));
    if (p.power) out.push(p.power);
    return out;
  }
  return lines(p[field]);
}
// list = [[case, number]] -> [{ field, title, items: [{ text, k, cases: [numbers], often }] }]
// often: that card's not-used log says it usually goes unused, so pull it but keep it closed.
function dayPullGroups(list) {
  const out = [];
  const hints = new Map(list.map(([c]) => [c.pid, wasteHints(state.procedures.get(c.pid))]));
  for (const [field, title] of DAY_PULL) {
    const byKey = new Map();
    for (const [c, num] of list) {
      const p = state.procedures.get(c.pid);
      for (const it of pullLinesFor(p, field)) {
        const k = field + ':' + norm(it).replace(/\s+/g, ' ').replace(/[.,;:]+$/, '');
        const x = byKey.get(k) || { text: it, k, cases: [], often: false };
        if (!x.cases.includes(num)) x.cases.push(num);
        if (hints.get(c.pid).some(w => w.field === field && norm(w.item) === norm(it))) x.often = true;
        byKey.set(k, x);
      }
    }
    if (byKey.size) out.push({ field, title, items: [...byKey.values()] });
  }
  return out;
}
async function saveDayPulls(day, set) {
  const keep = dayIso(-14);
  const next = {};
  for (const [d, l] of Object.entries(state.dayPulls)) if (d >= keep && Array.isArray(l) && l.length) next[d] = l;
  if (set.size) next[day] = [...set]; else delete next[day];
  state.dayPulls = next;
  try { await store.setMeta('dayPulls', next); } catch (e) { /* ticks still work for this visit */ }
}
function paintPull() {
  const inner = $('#main-in');
  if (!inner) return;
  if (!state.ready) { put(inner, banners(), skeletonList()); return; }
  const day = state.view.day || defaultCaseDay();
  const all = casesOn(day).map((c, i) => [c, i + 1]);
  const rooms = roomsOf(all.map(x => x[0]));
  if (state.pullRoom && !rooms.some(r => r[0] === state.pullRoom)) state.pullRoom = '';
  const room = rooms.length > 1 ? state.pullRoom : '';
  const list = all.filter(([c]) => !room || roomKey(c.room) === room);
  const done = new Set(state.dayPulls[day] || []);
  const groups = dayPullGroups(list);
  const total = groups.reduce((a, g) => a + g.items.length, 0);
  const progress = h('span', { class: 'count-pill' });
  const update = () => {
    const n = groups.reduce((a, g) => a + g.items.filter(x => done.has(x.k)).length, 0);
    progress.textContent = n + ' of ' + total + ' pulled';
    progress.classList.toggle('is-done', total > 0 && n === total);
  };
  const repaint = () => { const y = window.scrollY; paintPull(); window.scrollTo(0, y); };
  put(inner,
    banners(),
    h('section', { class: 'page-head' },
      h('h1', { class: 'page-title' }, 'Pull list'),
      h('p', { class: 'hero-spec' }, fullDay(day) + ' · ' + plural(list.length, 'case') + (room ? ' · ' + (rooms.find(r => r[0] === room) || [])[1] : ''))),
    rooms.length > 1 ? roomChips(rooms, k => all.filter(([c]) => !k || roomKey(c.room) === k).length, room, k => { state.pullRoom = k; repaint(); }) : null,
    !list.length ? h('div', { class: 'empty' },
      h('p', { class: 'empty-t' }, 'No cases for ' + dayName(day).toLowerCase()),
      h('p', { class: 'empty-s' }, 'Line up the day in My cases first. The pull list puts all their cards together.'),
      h('button', { class: 'btn btn-pink', type: 'button', onclick: () => go({ name: 'cases', day }) }, 'My cases')) : [
      h('section', { class: 'paper' }, h('div', { class: 'part' },
        h('h2', { class: 'sec-h' }, 'The cases'),
        h('ol', { class: 'pull-cases' }, list.map(([c, num]) => {
          const p = state.procedures.get(c.pid);
          const s = state.surgeons.get(p.surgeonId) || {};
          return h('li', null, h('button', { type: 'button', class: 'pull-case', onclick: () => openCase(day, num - 1) },
            h('span', { class: 'case-num', 'aria-hidden': 'true' }, String(num)),
            h('span', { class: 'row-main' },
              whenText(c) ? h('span', { class: 'case-when' }, whenText(c)) : null,
              h('span', { class: 'pull-case-t' }, p.name, h('span', { class: 'hint' }, s.name ? ' · ' + shortName(s.name) : '')))));
        })))),
      total ? h('div', { class: 'pull-bar' }, progress,
        h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: async () => { done.clear(); await saveDayPulls(day, done); repaint(); toast('Ticks cleared'); } }, icon('refresh'), 'Start over')) : null,
      groups.map(g => {
        const counter = h('span', { class: 'count-pill' });
        const count = () => { const n = g.items.filter(x => done.has(x.k)).length; counter.textContent = n + '/' + g.items.length; counter.classList.toggle('is-done', n === g.items.length); };
        count();
        return h('section', { class: 'paper' }, h('div', { class: 'part' },
          h('h3', { class: 'sub-h' }, h('span', null, g.title), counter),
          h('ul', { class: 'pull-list day-pull' }, g.items.map((x, i) => {
            const cid = 'dp-' + g.field + '-' + i;
            const box = h('input', { type: 'checkbox', id: cid, class: 'sr-only', checked: done.has(x.k) });
            box.addEventListener('change', () => { if (box.checked) done.add(x.k); else done.delete(x.k); count(); update(); saveDayPulls(day, done); });
            const art = g.field === 'instruments' || g.field === 'hold' ? ART.artKey(x.text) : null;
            const many = x.cases.length > 1;
            return h('li', null,
              h('label', { class: 'pull-item', for: cid }, box, h('span', { class: 'box', 'aria-hidden': 'true' }, icon('check')),
                h('span', { class: 'pull-t' }, x.text, h('span', { class: 'pull-for' }, (many ? 'Cases ' : 'Case ') + listJoin(x.cases.map(String)),
                  x.often ? h('span', { class: 'tag tag-warn' }, 'Often not used: keep it closed') : null))),
              many ? h('span', { class: 'pull-x', title: 'For ' + x.cases.length + ' cases' }, '×' + x.cases.length) : null,
              art ? h('button', { class: 'ia-thumb', type: 'button', 'aria-label': 'Picture of ' + x.text, onclick: () => openArtSheet(x.text, art) }, artEl(art, x.text)) : null);
          }))));
      }),
      total ? null : h('p', { class: 'muted' }, 'These cards don’t list any trays, instruments, sutures or meds yet.')],
    h('p', { class: 'hint case-priv' }, icon('lock'), 'Ticks are saved on this phone for the day.'));
  update();
}

/* ---------- Opened, not used ---------- */
// After a case, tap what was opened and went unused. When something goes unused in 3 of the last 4
// logged cases, the card suggests keeping it in the room unopened. Saved on this phone only: never
// shared, printed or listed in changes.
const WASTE_FIELDS = [['trays', 'Trays'], ['instruments', 'Must-have instruments'], ['sutures', 'Sutures'], ['meds', 'Medications on the field']];
const WASTE_KEEP = 30, WASTE_LOOK = 4, WASTE_HITS = 3;
function wasteOf(p) { return Array.isArray(p && p.waste) ? p.waste : []; }
function wasteOk(p) { return Array.isArray(p && p.wasteOk) ? p.wasteOk : []; }   // [[item, when it was settled]]
function wasteHints(p) {
  if (!p) return [];
  const settled = new Map(wasteOk(p));
  const out = [];
  for (const [field] of WASTE_FIELDS) for (const it of lines(p[field])) {
    const k = norm(it);
    const since = settled.get(k) || '';
    // Only cases logged after you last moved or kept this item count.
    const logs = wasteOf(p).filter(l => String(l.at || '') > since).slice(-WASTE_LOOK);
    if (logs.length < WASTE_HITS) continue;
    const n = logs.filter(l => (l.unused || []).some(u => norm(u) === k)).length;
    if (n >= WASTE_HITS && !out.some(x => norm(x.item) === k)) out.push({ field, item: it, n, of: logs.length });
  }
  return out;
}
function settleWaste(p, item, at) {
  const k = norm(item);
  return wasteOk(p).filter(x => x[0] !== k).concat([[k, at]]).slice(-60);
}
async function wasteMove(pid, x) {
  const cur = state.procedures.get(pid);
  if (!cur) return;
  const at = nowIso(), k = norm(x.item);
  const next = Object.assign({}, cur, {
    [x.field]: lines(cur[x.field]).filter(l => norm(l) !== k).join('\n'),
    hold: lines(cur.hold).some(l => norm(l) === k) ? cur.hold : lines(cur.hold).concat([x.item]).join('\n'),
    wasteOk: settleWaste(cur, x.item, at),
    updatedAt: at,
  });
  HX.record('procedures', cur, next, state.me, at);
  try { await saveDoc('procedures', pid, next); toast('Moved to Have in the room'); }
  catch (e) { toast(saveError(), true); }
}
async function wasteKeep(pid, x) {
  const cur = state.procedures.get(pid);
  if (!cur) return;
  try { await saveDoc('procedures', pid, Object.assign({}, cur, { wasteOk: settleWaste(cur, x.item, nowIso()) })); toast('It stays as it is'); }
  catch (e) { toast(saveError(), true); }
}
function wasteCallout(pid, p) {
  if (!canEdit()) return null;
  const hints = wasteHints(p);
  if (!hints.length) return null;
  return h('div', { class: 'callout callout-info waste-tip', role: 'note' }, icon('info'),
    h('div', { class: 'check-txt' },
      h('p', null, h('strong', null, 'Often opened, not used. '), 'Keep ' + (hints.length === 1 ? 'it' : 'these') + ' in the room unopened, and open ' + (hints.length === 1 ? 'it' : 'them') + ' only when asked?'),
      h('ul', { class: 'waste-list' }, hints.map(x => h('li', null,
        h('span', { class: 'waste-t' }, h('b', null, x.item), h('span', { class: 'hint' }, 'Not used in ' + x.n + ' of the last ' + x.of + ' cases')),
        h('span', { class: 'waste-acts' },
          h('button', { class: 'btn btn-sm btn-quiet', type: 'button', onclick: () => wasteMove(pid, x) }, 'Move to hold'),
          h('button', { class: 'btn btn-sm btn-ghost', type: 'button', onclick: () => wasteKeep(pid, x) }, 'Keep it')))))));
}
function hasWasteItems(p) { return WASTE_FIELDS.some(([f]) => lines(p[f]).length); }
function openWasteSheet(pid) {
  const p = state.procedures.get(pid);
  if (!p) return;
  const picked = new Set();
  const groups = WASTE_FIELDS.map(([f, label]) => [f, label, lines(p[f])]).filter(g => g[2].length);
  const form = h('div', { class: 'form' },
    h('p', { class: 'form-for' }, 'What was opened but not used in this ', h('strong', null, p.name), ' case?'),
    groups.map(([f, label, items]) => h('section', { class: 'group' }, h('h3', { class: 'group-h' }, label),
      h('ul', { class: 'pull-list' }, items.map((it, i) => {
        const cid = 'ws-' + f + '-' + i;
        const box = h('input', { type: 'checkbox', id: cid, class: 'sr-only' });
        box.addEventListener('change', () => { if (box.checked) picked.add(it); else picked.delete(it); });
        return h('li', null, h('label', { class: 'pull-item', for: cid }, box, h('span', { class: 'box', 'aria-hidden': 'true' }, icon('check')), h('span', { class: 'waste-pick-t' }, it)));
      })))),
    h('p', { class: 'hint' }, 'Nothing ticked means everything opened was used. After ' + WASTE_HITS + ' cases, the card points out what usually goes unused.'),
    h('p', { class: 'print-private' }, icon('lock'), 'Saved on this phone only. Never shared or printed.'));
  const ctl = openSheet({ title: 'Opened, not used', body: form, onSave: save });
  async function save() {
    const cur = state.procedures.get(pid);
    if (!cur) { ctl.close(false); return; }
    const unused = [...picked];
    const before = wasteHints(cur).length;
    const next = Object.assign({}, cur, { waste: wasteOf(cur).concat([{ at: nowIso(), unused }]).slice(-WASTE_KEEP) });
    ctl.setBusy(true);
    try { await saveDoc('procedures', pid, next); }
    catch (e) { ctl.setBusy(false); toast(saveError(), true); return; }
    ctl.close(false);
    if (wasteHints(next).length > before) {
      toast('Logged. Here’s a tip for this card.');
      requestAnimationFrame(() => { const tip = $('.waste-tip'); if (tip) tip.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
    } else toast(unused.length ? 'Logged ' + plural(unused.length, 'item') + ' not used' : 'Logged: everything was used');
  }
}

/* ---------- Instrument pictures ---------- */
function artEl(key, label) {
  const t = document.createElement('template');
  t.innerHTML = ART.artSvg(key, label);   // our own drawings; the label is cleaned for the attribute
  return t.content.firstElementChild;
}
function artDetail(name, key) {
  const a = ART.artInfo(key);
  return h('section', { class: 'group ia-view' },
    h('div', { class: 'ia-big' }, artEl(key, name)),
    h('h3', { class: 'ia-name' }, name),
    norm(a.name) !== norm(name) ? h('p', { class: 'ia-kind' }, a.name) : null,
    h('p', null, a.desc),
    h('p', { class: 'hint ia-note' }, icon('info'), 'A simple drawing, not to scale. Your hospital’s instruments may look a little different.'));
}
function openArtSheet(name, key) {
  if (!ART.artInfo(key)) return;
  openSheet({ title: 'Instrument', body: h('div', { class: 'form' }, artDetail(name, key)), viewOnly: true });
}
// Every drawing in one place, for learning the names. Tap one for the big picture; Back returns to all.
function openArtGuide() {
  const body = h('div', { class: 'form' });
  const top = () => { const sb = $('#sheet-body'); if (sb) sb.scrollTop = 0; };
  const grid = () => {
    // The basics every case uses first, then each specialty's extras.
    put(body,
      h('p', null, 'Every case starts with the same basic set. Each specialty adds a few extras. Tap a picture to see what it’s for.'),
      ART.ART_GROUPS.map(g => h('section', { class: 'ia-group' },
        h('h3', { class: 'ia-group-h' }, g.title, h('span', null, ' · ' + g.keys.length)),
        g.note ? h('p', { class: 'hint' }, g.note) : null,
        h('div', { class: 'ia-grid' }, g.keys.map(k => {
          const a = ART.artInfo(k);
          return h('button', { class: 'ia-cell', type: 'button', onclick: () => one(k) }, artEl(k, a.name), h('span', { class: 'ia-cell-t' }, a.name));
        })))),
      h('p', { class: 'hint ia-note' }, icon('info'), 'Simple drawings, not to scale. Your hospital’s instruments may look a little different.'));
    top();
  };
  const one = k => {
    put(body, h('button', { class: 'btn btn-ghost ia-back', type: 'button', onclick: grid }, icon('back'), 'All instruments'), artDetail(ART.artInfo(k).name, k));
    top();
  };
  grid();
  openSheet({ title: 'Instrument pictures', body, viewOnly: true });
}

/* ---------- Case check-ins: the screens ---------- */
function cap(t) { return t ? t.charAt(0).toUpperCase() + t.slice(1) : t; }
function caseProcName(c) { const p = c && c.procId ? state.procedures.get(c.procId) : null; return p ? p.name : ''; }
const CHECK_TONE = { impatient: 'warn', frustrated: 'warn', 'loses-it': 'stop' };
function patternValue(key, v) {
  const label = checkLabel(key, v.top);
  const text = v.word === 'Varies' ? 'Varies' : v.word + ' ' + label.toLowerCase();
  return h('span', { class: 'ci-val' }, chip(text, v.word === 'Varies' ? null : CHECK_TONE[v.top]), h('span', { class: 'ci-n' }, v.word === 'Varies' ? 'mixed' : v.n + ' of ' + v.of));
}
// On the surgeon page: what their check-ins add up to.
function checkinSection(id, s) {
  const pat = casePattern(s);
  const list = checkinsOf(s);
  const last = list[list.length - 1];
  const ready = pat.mood || pat.patience || pat.delays || pat.talk;
  const kids = [];
  if (!list.length) {
    kids.push(h('p', { class: 'muted' }, 'After a case, log how they were in a few taps: mood, patience, how they handle delays and how much they talk. Their pattern shows after ' + PATTERN_AFTER + ' cases.'));
  } else if (!ready) {
    kids.push(h('p', null, plural(list.length, 'case') + ' logged. Their pattern shows after ' + PATTERN_AFTER + ', so one good or bad day doesn’t decide it.'));
  } else {
    const m = pat.mood;
    if (m) {
      const top = temperOf(m.top);
      kids.push(h('div', { class: 'ci-mood' },
        m.word !== 'Varies' ? h('span', { class: 'ci-face', 'aria-hidden': 'true' }, top.e) : null,
        h('div', { class: 'ci-mood-txt' },
          h('b', { class: 'ci-mood-t' }, m.word === 'Varies' ? 'Mood varies' : m.word + ' ' + top.l.toLowerCase()),
          h('span', { class: 'ci-mood-s' }, m.word === 'Varies' ? 'No clear pattern yet' : m.n + ' of ' + m.of + ' cases'))),
        h('div', { class: 'ci-dist' }, m.counts.map(([v, n]) => { const t = temperOf(v); return h('span', { class: 'ci-pill' }, t.e + ' ' + t.l + ' · ' + n); })));
    }
    const rows = ['patience', 'delays', 'talk'].filter(k => pat[k]);
    if (rows.length) kids.push(h('ul', { class: 'kv' }, rows.map(k => h('li', null, h('span', { class: 'kv-k' }, CHECK_LABELS[k]), patternValue(k, pat[k])))));
    kids.push(h('p', { class: 'hint' }, 'From your last ' + plural(pat.recent, 'case') + '.'));
    // The face you picked doesn't match what the cases say.
    const manual = temperOf(s.temper);
    if (manual && m && m.word !== 'Varies' && m.top !== manual.v && canEdit()) {
      const t = temperOf(m.top);
      kids.push(h('div', { class: 'callout callout-info' }, icon('info'), h('div', { class: 'check-txt' },
        h('p', null, 'Their face is ' + manual.e + ' ' + manual.l + ', but your recent cases say ' + t.e + ' ' + t.l + '.'),
        h('button', { class: 'btn btn-sm btn-quiet', type: 'button', onclick: async () => {
          const cur = state.surgeons.get(id);
          if (!cur) return;
          try { await saveDoc('surgeons', id, Object.assign({}, cur, { temper: t.v })); toast('Face updated'); }
          catch (e) { toast(saveError(), true); }
        } }, 'Use ' + t.e + ' ' + t.l))));
    }
  }
  if (last) {
    kids.push(h('p', { class: 'ci-last' }, 'Last case: ', h('b', null, fmtWhen(last.at)),
      caseProcName(last) ? ' · ' + caseProcName(last) : '', last.mood ? ' · ' + checkLabel('mood', last.mood) : ''));
  }
  kids.push(h('div', { class: 'ci-actions' },
    canEdit() ? h('button', { class: 'btn btn-pink', type: 'button', onclick: () => openCheckinSheet(id, null) }, icon('plus'), 'Log a case') : null,
    list.length ? h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => openCheckinList(id) }, 'See all · ' + list.length) : null));
  return h('section', { class: 'paper checkins' }, part(h('span', { class: 'lab' }, icon('lock'), 'How they are in cases'), ...kids));
}
// A few taps after a case. Private: never printed, shared or listed in changes.
function openCheckinSheet(sid, pid) {
  const s = state.surgeons.get(sid);
  if (!s) return;
  const procs = procsFor(sid);
  const form = h('form', { class: 'form', id: 'checkin-form', novalidate: true, onsubmit: e => e.preventDefault() },
    h('p', { class: 'form-for' }, 'How was ', h('strong', null, s.name || 'this surgeon'), ' in today’s case?'),
    h('p', { class: 'print-private' }, icon('lock'), 'Private. Saved on this phone only, never printed or shared. Their pattern shows after ' + PATTERN_AFTER + ' cases.'),
    procs.length ? group('grp-ci-case', 'Which case', seg('ciProc', 'Procedure (optional)', procs.map(([pid2, p]) => [pid2, p.name || 'Untitled procedure']), pid || '')) : null,
    group('grp-ci-mood', 'Mood', moodPicker('', { name: 'mood', label: 'Today they were…' })),
    group('grp-ci-more', 'A few more taps',
      seg('patience', CHECK_LABELS.patience, CHECK.patience, ''),
      seg('delays', CHECK_LABELS.delays, CHECK.delays, ''),
      seg('talk', CHECK_LABELS.talk, CHECK.talk, '')),
    h('p', { class: 'hint' }, 'Skip anything you’re not sure about. Tap an answer again to clear it.'));
  radioToggle(form);
  const ctl = openSheet({ title: 'Log a case', body: form, onSave: save });
  async function save() {
    const g = formValues(form);
    const c = { id: newId(), at: nowIso() };
    for (const [k, field] of [['mood', 'mood'], ['patience', 'patience'], ['delays', 'delays'], ['talk', 'talk'], ['procId', 'ciProc']]) { const v = g(field); if (v) c[k] = v; }
    if (!c.mood && !c.patience && !c.delays && !c.talk) { toast('Tap at least one answer.'); return; }
    const cur = state.surgeons.get(sid);
    if (!cur) { ctl.close(false); return; }
    const was = casePattern(cur);
    const next = Object.assign({}, cur, { checkins: checkinsOf(cur).concat([c]).slice(-200) });
    ctl.setBusy(true);
    try { await saveDoc('surgeons', sid, next); }
    catch (e) { ctl.setBusy(false); toast(saveError(), true); return; }
    ctl.close(false);
    const now = casePattern(next);
    const fresh = !(was.mood || was.patience || was.delays || was.talk) && (now.mood || now.patience || now.delays || now.talk);
    toast(fresh ? 'Logged. Their pattern is ready on their page.' : 'Case logged');
  }
}
function openCheckinList(sid) {
  const body = h('div', { class: 'form' });
  async function remove(cid) {
    const s = state.surgeons.get(sid);
    if (!s) return;
    try { await saveDoc('surgeons', sid, Object.assign({}, s, { checkins: checkinsOf(s).filter(c => c.id !== cid) })); toast('Check-in deleted'); paint(); }
    catch (e) { toast(saveError(), true); }
  }
  function paint() {
    const list = checkinsOf(state.surgeons.get(sid)).slice().reverse();
    put(body,
      h('p', { class: 'print-private' }, icon('lock'), 'Private to this phone. Delete any you logged by mistake.'),
      list.length ? h('div', { class: 'list' }, list.map(c => {
        const bits = ['mood', 'patience', 'delays', 'talk'].map(k => (c[k] ? checkLabel(k, c[k]) : '')).filter(Boolean);
        const confirm = h('div', { class: 'ci-confirm', hidden: true },
          h('span', null, 'Delete this check-in?'),
          h('button', { class: 'btn btn-sm btn-ghost', type: 'button', onclick: () => { confirm.hidden = true; del.hidden = false; } }, 'Keep'),
          h('button', { class: 'btn btn-sm btn-danger', type: 'button', onclick: () => remove(c.id) }, 'Delete'));
        const del = h('button', { class: 'icon-btn icon-btn-sm', type: 'button', 'aria-label': 'Delete the check-in from ' + fmtWhen(c.at), onclick: () => { del.hidden = true; confirm.hidden = false; } }, icon('trash'));
        return h('div', { class: 'hist-row ci-row' },
          h('div', { class: 'ci-row-top' },
            h('span', { class: 'hist-what' }, cap(fmtWhen(c.at)), caseProcName(c) ? h('span', { class: 'hist-sub' }, ' · ' + caseProcName(c)) : null),
            canEdit() ? del : null),
          h('p', null, bits.join(' · ')),
          confirm);
      })) : h('p', { class: 'muted' }, 'No cases logged.'));
  }
  paint();
  openSheet({ title: 'Cases · ' + shortName((state.surgeons.get(sid) || {}).name), body, viewOnly: true });
}

/* ---------- Photo viewer ---------- */
let lbKeys = null;
function openLightbox(ids, start, labels) {
  let i = start;
  const img = h('img', { class: 'lb-img', alt: '' });
  const counter = h('span', { class: 'lb-count' });
  const showAt = n => {
    i = (n + ids.length) % ids.length;
    img.removeAttribute('src');
    photoURL(ids[i]).then(url => { if (url) img.src = url; }).catch(() => {});
    const label = (labels && labels[i]) || '';
    img.alt = (label ? label + ', s' : 'S') + 'etup photo ' + (i + 1) + ' of ' + ids.length;
    counter.textContent = (label ? label + ' · ' : '') + (i + 1) + ' / ' + ids.length;
  };
  const stage = h('div', { class: 'lb-stage' }, img);
  const closeBtn = h('button', { class: 'lb-btn', type: 'button', 'aria-label': 'Close photos', onclick: closeLightbox }, icon('x'));
  const box = h('div', { class: 'lb', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Setup photos' },
    h('div', { class: 'lb-top' }, counter, closeBtn),
    stage,
    ids.length > 1 ? h('div', { class: 'lb-nav' },
      h('button', { class: 'lb-btn', type: 'button', 'aria-label': 'Previous photo', onclick: () => showAt(i - 1) }, icon('left')),
      h('button', { class: 'lb-btn', type: 'button', 'aria-label': 'Next photo', onclick: () => showAt(i + 1) }, icon('right'))) : null);
  stage.addEventListener('click', e => { if (e.target === stage) closeLightbox(); });
  let x0 = null;
  stage.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', e => {
    if (x0 == null || ids.length < 2) return;
    const dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 40) showAt(dx < 0 ? i + 1 : i - 1);
  });
  put($('#lb-root'), box);
  document.documentElement.classList.add('locked');
  showAt(i);
  lbKeys = e => {
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft' && ids.length > 1) showAt(i - 1);
    else if (e.key === 'ArrowRight' && ids.length > 1) showAt(i + 1);
  };
  document.addEventListener('keydown', lbKeys);
  closeBtn.focus();
}
function closeLightbox() {
  const root = $('#lb-root');
  if (!root || !root.firstChild) return;
  root.replaceChildren();
  if (lbKeys) document.removeEventListener('keydown', lbKeys);
  lbKeys = null;
  if (!$('#sheet-root').firstChild) document.documentElement.classList.remove('locked');
}

/* ---------- Sheets (full-screen forms) ---------- */
function openSheet({ title, body, onSave, onClose, beforeClose, scrollTo, viewOnly, leftLabel }) {
  const root = $('#sheet-root');
  let dirty = false, busy = false;
  const saveBtn = viewOnly ? null : h('button', { type: 'button', class: 'btn btn-primary btn-sm', id: 'sheet-save' }, 'Save');
  const cancelBtn = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', id: 'sheet-cancel' }, leftLabel || (viewOnly ? 'Done' : 'Cancel'));
  const discard = h('div', { class: 'confirm-bar', hidden: true, role: 'alert' },
    h('span', null, 'Discard your changes?'),
    h('div', { class: 'confirm-actions' },
      h('button', { type: 'button', class: 'btn btn-sm btn-ghost', onclick: () => { discard.hidden = true; } }, 'Keep editing'),
      h('button', { type: 'button', class: 'btn btn-sm btn-danger', onclick: () => close(true) }, 'Discard')));
  const panel = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'sheet-title' },
    h('div', { class: 'sheet-head' }, h('div', { class: 'sheet-head-in' + (viewOnly ? ' view-only' : '') }, cancelBtn, h('h2', { class: 'sheet-title', id: 'sheet-title' }, title), saveBtn || h('span', { class: 'sheet-spacer' }))),
    discard,
    h('div', { class: 'sheet-body', id: 'sheet-body' }, h('div', { class: 'sheet-body-in' }, body)));
  put(root, h('div', { class: 'sheet-scrim' }), panel);
  document.documentElement.classList.add('locked');
  if (!viewOnly) {
    body.addEventListener('input', () => { dirty = true; });
    body.addEventListener('change', () => { dirty = true; });
  }
  const onKey = e => { if (e.key === 'Escape') tryClose(); };
  document.addEventListener('keydown', onKey);
  function tryClose() {
    if (busy) return;
    if (beforeClose) beforeClose();
    if (dirty) { discard.hidden = false; const b = discard.querySelector('button'); if (b) b.focus(); }
    else close(true);
  }
  function close(discarded) {
    document.removeEventListener('keydown', onKey);
    root.replaceChildren();
    if (!$('#lb-root').firstChild) document.documentElement.classList.remove('locked');
    sheetCtl = null;
    if (onClose) onClose(discarded);
  }
  function setBusy(b, label) {
    busy = b;
    if (saveBtn) { saveBtn.disabled = b; saveBtn.textContent = b ? (label || 'Saving…') : 'Save'; }
    cancelBtn.disabled = b;
  }
  cancelBtn.addEventListener('click', tryClose);
  if (saveBtn) saveBtn.addEventListener('click', () => { if (!busy) onSave(); });
  if (scrollTo) {
    requestAnimationFrame(() => {
      const el = document.getElementById(scrollTo);
      if (!el) return;
      if (el.tagName === 'DETAILS') el.open = true;
      el.scrollIntoView({ block: 'start' });
    });
  }
  sheetCtl = { close, tryClose, setBusy, markDirty: () => { dirty = true; }, isDirty: () => dirty };
  return sheetCtl;
}

function group(id, title, ...kids) {
  return h('section', { class: 'group', id, 'aria-labelledby': id + '-h' }, h('h3', { class: 'group-h', id: id + '-h' }, title), ...kids);
}
function fold(id, title, open, ...kids) {
  return h('details', { class: 'fold', id, open },
    h('summary', { class: 'fold-h' }, h('span', null, title), icon('down')),
    h('div', { class: 'fold-body' }, ...kids));
}
function textField(id, name, label, value, o) {
  o = o || {};
  const input = h('input', {
    class: 'input', id, name, type: o.type || 'text', value: value || '', placeholder: o.placeholder,
    autocomplete: 'off', autocapitalize: o.cap || 'sentences', list: o.list, maxlength: o.max || 200, inputmode: o.inputmode,
    'aria-describedby': o.err ? id + '-err' : null,
  });
  return h('div', { class: 'field' },
    h('label', { class: 'field-l', for: id }, label, o.required ? h('span', { class: 'req' }, ' (required)') : null, o.private ? h('span', { class: 'private' }, icon('lock'), 'Private') : null),
    o.hint ? h('p', { class: 'hint' }, o.hint) : null,
    input,
    o.quick ? quickAdd(input, o.quick, o.quickMode || 'csv', o) : null,
    o.check ? warnNote(input, o.check, o) : null,
    o.err ? h('p', { class: 'err', id: id + '-err', hidden: true }, o.err) : null);
}
function textArea(id, name, label, value, o) {
  o = o || {};
  const area = h('textarea', { class: 'input', id, name, rows: o.rows || 4, placeholder: o.placeholder, autocapitalize: 'sentences', maxlength: 4000, 'aria-describedby': o.hint ? id + '-hint' : null }, value || '');
  return h('div', { class: 'field' },
    h('label', { class: 'field-l', for: id }, label, o.private ? h('span', { class: 'private' }, icon('lock'), 'Private') : null),
    o.hint ? h('p', { class: 'hint', id: id + '-hint' }, o.hint) : null,
    area,
    o.quick ? quickAdd(area, o.quick, 'lines', o) : null,
    o.check ? warnNote(area, o.check, o) : null);
}
// A note under a field when it holds something from another kind of surgery.
function warnNote(input, kind, o) {
  const el = h('p', { class: 'warn-note', hidden: true, role: 'status' });
  el.update = () => {
    const bad = S.fieldMismatches(kind, input.value, o.getEx ? o.getEx() : null);
    if (!bad.length) { el.hidden = true; el.replaceChildren(); return; }
    const name = o.procName ? o.procName() : '';
    put(el, icon('alert'), h('span', null, 'Not usually used for ' + (name || 'this procedure') + ': ', h('b', null, bad.join(', ')), '. Keep it only if it’s right for this surgeon.'));
    el.hidden = false;
  };
  input.addEventListener('input', el.update);
  if (o.notes) o.notes.push(el);
  el.update();
  return el;
}
// Where a chip's words appear in a field as whole words ("Tea" isn't in "Steak"), or -1.
function findWord(text, word) {
  const t = String(text || '').toLowerCase(), w = String(word || '').toLowerCase();
  if (!w) return -1;
  for (let i = t.indexOf(w); i >= 0; i = t.indexOf(w, i + 1)) {
    const before = i ? t[i - 1] : '', after = t[i + w.length] || '';
    if (!/[a-z0-9]/.test(before) && !/[a-z0-9]/.test(after)) return i;
  }
  return -1;
}
// A row of tap-to-add suggestions under a field. Tapping again removes it.
// On a procedure card it only shows items that fit the kind of surgery; Show all lists everything.
function quickAdd(target, options, mode, o) {
  o = o || {};
  const strip = h('div', { class: 'qa', role: 'group', 'aria-label': 'Quick add' });
  let showAll = false;
  const asItem = x => (typeof x === 'string' ? { label: x, tags: ['any'] } : x);
  const opts = () => ((typeof options === 'function' ? options() : options) || []).map(asItem);
  const has = opt => {
    const v = target.value;
    if (mode === 'lines') return lines(v).some(l => norm(l) === norm(opt));
    if (mode === 'set') return norm(v) === norm(opt);
    return findWord(v, opt) >= 0;
  };
  function toggle(opt) {
    let v = target.value;
    if (mode === 'lines') {
      const ls = lines(v);
      const i = ls.findIndex(l => norm(l) === norm(opt));
      if (i >= 0) ls.splice(i, 1); else ls.push(opt);
      v = ls.join('\n');
    } else if (mode === 'set') {
      v = has(opt) ? '' : opt;
    } else if (has(opt)) {
      const at = findWord(v, opt);
      if (at >= 0) v = v.slice(0, at) + v.slice(at + opt.length);
      v = v.replace(/\s*,\s*(,\s*)+/g, ', ').replace(/^[\s,]+|[\s,]+$/g, '');
    } else {
      v = v.trim() ? v.trim().replace(/[,;]\s*$/, '') + ', ' + opt : opt;
    }
    target.value = v;
    target.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function paint() {
    const all = opts();
    const ctx = o.getCtx ? o.getCtx() : null;
    const fitting = ctx && ctx.size ? S.filterOptions(all, ctx) : all;
    const list = showAll ? all : fitting;
    // Something already picked stays visible so it can be removed, even if it doesn't fit.
    const picked = all.filter(x => has(x.label) && !list.includes(x));
    strip.hidden = !all.length;
    const chip = x => {
      const on = has(x.label);
      return h('button', { type: 'button', class: 'qa-chip' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: () => toggle(x.label) }, icon(on ? 'check' : 'plus'), x.label);
    };
    const more = fitting.length < all.length
      ? h('button', { type: 'button', class: 'qa-chip qa-more', 'aria-pressed': showAll ? 'true' : 'false', onclick: () => { showAll = !showAll; paint(); } }, showAll ? 'Only matching' : 'Show all')
      : null;
    put(strip, more, picked.map(chip), list.map(chip));
  }
  target.addEventListener('input', paint);
  strip.repaint = paint;
  if (o.strips) o.strips.push(strip);
  paint();
  return strip;
}
function seg(name, label, opts, value, extra, o) {
  o = o || {};
  const lid = 'lbl-' + name;
  return h('div', { class: 'seg', role: 'radiogroup', 'aria-labelledby': lid, id: o.id },
    h('span', { class: 'field-l', id: lid }, label, o.private ? h('span', { class: 'private' }, icon('lock'), 'Private') : null),
    h('div', { class: 'seg-opts' + (extra ? ' ' + extra : '') }, opts.map(([v, l]) => {
      const id = 'opt-' + name + '-' + v;
      return h('label', { class: 'opt', for: id }, h('input', { type: 'radio', name, value: v, id, checked: value === v }), h('span', null, l));
    })));
}
function multi(name, label, opts, values) {
  const lid = 'lbl-' + name;
  const set = new Set(values || []);
  return h('div', { class: 'seg', role: 'group', 'aria-labelledby': lid },
    h('span', { class: 'field-l', id: lid }, label),
    h('div', { class: 'seg-opts' }, opts.map(([v, l]) => {
      const id = 'opt-' + name + '-' + v;
      return h('label', { class: 'opt opt-check', for: id }, h('input', { type: 'checkbox', name, value: v, id, checked: set.has(v) }), h('span', null, icon('check'), l));
    })));
}
// The five faces. o = { name, label } when used for something other than the surgeon's usual mood.
function moodPicker(value, o) {
  o = o || {};
  const name = o.name || 'temper';
  const lid = 'lbl-' + name;
  return h('div', { class: 'seg', role: 'radiogroup', 'aria-labelledby': lid },
    h('span', { class: 'field-l', id: lid }, o.label || 'Most days, this surgeon is…', h('span', { class: 'private' }, icon('lock'), 'Private')),
    h('div', { class: 'moods' }, TEMPERS.map(t => {
      const id = 'opt-' + name + '-' + t.v;
      return h('label', { class: 'opt mood', for: id },
        h('input', { type: 'radio', name, value: t.v, id, checked: value === t.v }),
        h('span', null, h('span', { class: 'e', 'aria-hidden': 'true' }, t.e), h('span', null, t.l)));
    })));
}
// Tapping a picked option again clears it, so "not sure" stays possible.
function radioToggle(form) {
  const last = {};
  form.querySelectorAll('input[type=radio]:checked').forEach(r => { last[r.name] = r.value; });
  form.addEventListener('click', e => {
    const r = e.target;
    if (!(r instanceof HTMLInputElement) || r.type !== 'radio') return;
    if (last[r.name] === r.value) {
      r.checked = false;
      last[r.name] = null;
      r.dispatchEvent(new Event('change', { bubbles: true }));
    } else last[r.name] = r.value;
  });
  form.addEventListener('change', e => {
    const r = e.target;
    if (r instanceof HTMLInputElement && r.type === 'radio' && r.checked) last[r.name] = r.value;
  });
}
function dangerZone(label, question, onDelete) {
  const confirm = h('div', { class: 'danger-confirm', hidden: true },
    h('p', null, question),
    h('div', { class: 'confirm-actions' },
      h('button', { type: 'button', class: 'btn btn-sm btn-ghost', onclick: () => { confirm.hidden = true; btn.hidden = false; } }, 'Keep it'),
      h('button', { type: 'button', class: 'btn btn-sm btn-danger', onclick: onDelete }, icon('trash'), 'Delete')));
  const btn = h('button', { type: 'button', class: 'btn btn-danger btn-block', onclick: () => { btn.hidden = true; confirm.hidden = false; } }, icon('trash'), label);
  return h('div', { class: 'danger' }, btn, confirm);
}
function formValues(form) {
  const fd = new FormData(form);
  const get = k => String(fd.get(k) || '').trim();
  get.all = k => fd.getAll(k).map(String);
  return get;
}
function requireField(form, id, ok) {
  const err = form.querySelector('#' + id + '-err');
  if (err) err.hidden = ok;
  if (!ok) {
    const el = form.querySelector('#' + id);
    if (el) {
      const d = el.closest('details');
      if (d) d.open = true;
      el.focus();
      el.scrollIntoView({ block: 'center' });
    }
  }
  return ok;
}
function datalist(id, values) {
  let dlEl = document.getElementById(id);
  if (!dlEl) { dlEl = h('datalist', { id }); document.body.append(dlEl); }
  put(dlEl, values.map(v => h('option', { value: v })));
  return id;
}

/* ---------- Suggestions under a text field ---------- */
// find(text) returns matches, row(item) draws one, pick(item) fills the form.
function suggestBox(input, find, row, pick) {
  const box = h('div', { class: 'sg', hidden: true, role: 'listbox', 'aria-label': 'Suggestions' });
  let items = [];
  let quiet = false;
  const close = () => { box.hidden = true; box.replaceChildren(); items = []; };
  const choose = it => { quiet = true; pick(it); quiet = false; close(); };
  const paint = () => {
    if (quiet) return;
    items = document.activeElement === input ? find(input.value) : [];
    if (!items.length) { close(); return; }
    put(box, items.map(it => h('button', { type: 'button', class: 'sg-row', role: 'option', onclick: () => choose(it) }, row(it))));
    box.hidden = false;
  };
  input.addEventListener('input', paint);
  input.addEventListener('focus', paint);
  input.addEventListener('keydown', e => {
    if (box.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === 'Enter' && items.length) { e.preventDefault(); choose(items[0]); }
  });
  // Tapping a suggestion blurs the field first, so wait a moment before closing.
  input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== input) close(); }, 200));
  box.addEventListener('mousedown', e => e.preventDefault());
  return box;
}
function setField(input, v) {
  input.value = v;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
function hospitalSub(x) { return [x.area, x.system].filter(Boolean).join(' · '); }
// Hospitals already on your cards that are on the built-in list.
function myHospitalIds() {
  return new Set([...state.surgeons.values()].map(s => s.hospitalId || (HL.findHospital(s.hospital) || {}).id).filter(Boolean));
}
// The Hospital field: type a few letters and pick the exact campus. Anything else can still be typed.
function hospitalField(value, onPick) {
  const f = textField('sf-hosp', 'hospital', 'Hospital', value, { placeholder: 'Start typing, e.g. Mount Sinai', cap: 'words', quick: hospitals().slice(0, 8), quickMode: 'set' });
  const input = f.querySelector('input');
  const info = h('p', { class: 'sg-pick', hidden: true });
  const showInfo = () => {
    const x = HL.findHospital(input.value);
    if (x) put(info, icon('hospital'), hospitalSub(x));
    info.hidden = !x;
  };
  const box = suggestBox(input,
    text => HL.searchHospitals(text, 8, myHospitalIds()).filter(x => x.name !== input.value.trim()),
    x => [h('span', { class: 'sg-t' }, x.name), h('span', { class: 'sg-s' }, hospitalSub(x))],
    x => { setField(input, x.name); if (onPick) onPick(x); });
  input.addEventListener('input', showInfo);
  input.after(box, info);
  showInfo();
  return f;
}

/* ---------- Surgeon names from Medicare's public data ---------- */
// data/surgeons/index.json says which hospitals have a surgeon list and how many names each has.
// Each hospital's names (name, credential, specialty) are in data/surgeons/<hospital id>.json
// and load only when needed. People add the preferences themselves.
let dirIndex = null;          // { hospital id: number of surgeons }
let dirTogether = {};         // { hospital id: [campuses Medicare reports with it] }
let dirBuilt = '';
let dirIndexJob = null;
let dirMissing = false;       // nothing published: don't ask again until the app reloads
const dirLists = new Map();   // hospital id -> [surgeon]
const dirJobs = new Map();
const dirFailed = new Set();  // lists that didn't load this session
function loadDirIndex() {
  if (dirIndex) return Promise.resolve(dirIndex);
  if (dirMissing) return Promise.resolve(null);
  if (!dirIndexJob) {
    dirIndexJob = fetch('data/surgeons/index.json')
      .then(r => { if (r.status === 404) dirMissing = true; return r.ok ? r.json() : null; })
      .then(d => {
        if (!d || !d.hospitals) return null;
        dirIndex = d.hospitals;
        dirTogether = d.together || {};
        dirBuilt = d.built || '';
        return dirIndex;
      })
      .catch(() => null);
    dirIndexJob.then(d => { if (!d) dirIndexJob = null; });
  }
  return dirIndexJob;
}
function hasList(hid) { return !!(dirIndex && hid && dirIndex[hid]); }
function loadDirList(hid) {
  if (dirLists.has(hid)) return Promise.resolve(dirLists.get(hid));
  if (!hasList(hid)) return Promise.resolve(null);
  if (!dirJobs.has(hid)) {
    dirJobs.set(hid, fetch('data/surgeons/' + hid + '.json')
      .then(r => (r.ok ? r.json() : null))
      .catch(() => null)
      .then(d => {
        dirJobs.delete(hid);
        if (!d || !Array.isArray(d.surgeons)) { dirFailed.add(hid); return null; }
        dirFailed.delete(hid);
        const list = d.surgeons.map(x => Object.assign({}, x, { hospitals: [hid], _f: HL.fold(x.name.replace(/^dr\.?\s+/i, '')) }));
        dirLists.set(hid, list);
        return list;
      }));
  }
  return dirJobs.get(hid);
}
// Loads these hospitals' lists in the background; then() runs once something new arrives.
function ensureDirLists(hids, then) {
  const need = hids.filter(hid => hasList(hid) && !dirLists.has(hid) && !dirFailed.has(hid));
  if (!need.length) return;
  Promise.all(need.map(loadDirList)).then(r => { if (r.some(Boolean) && then) then(); });
}
// Hospitals whose lists are worth searching: yours, plus one more (like the one in the form).
function dirHospitalsFor(extra) {
  const hids = new Set([...myHospitalIds()].filter(hasList));
  if (hasList(extra)) hids.add(extra);
  return [...hids];
}
// Everyone on the loaded lists for these hospitals, one entry per person.
function dirPool(hids) {
  const byKey = new Map();
  for (const hid of hids) {
    for (const x of dirLists.get(hid) || []) {
      const k = x.npi || x.name;
      const have = byKey.get(k);
      if (have) { if (!have.hospitals.includes(hid)) have.hospitals.push(hid); }
      else byKey.set(k, Object.assign({}, x, { hospitals: [hid] }));
    }
  }
  return [...byKey.values()];
}
function dirHospitalNames(x) { return x.hospitals.map(id => (HL.hospitalById(id) || {}).name).filter(Boolean); }
function searchDirectory(text, hospitalId, limit, pool) {
  const q = HL.fold(String(text || '').replace(/^\s*dr\.?\s*/i, ''));
  if (q.length < 2 || !pool || !pool.length) return [];
  const tokens = q.split(' ');
  const out = [];
  for (const x of pool) {
    const words = x._f.split(' ');
    if (!tokens.every(t => words.some(w => w.startsWith(t)))) continue;
    let score = 0;
    if (hospitalId && x.hospitals.includes(hospitalId)) score += 50;
    if (words[words.length - 1].startsWith(tokens[0])) score += 10;
    out.push([score, x]);
  }
  out.sort((a, b) => b[0] - a[0] || a[1].name.localeCompare(b[1].name));
  return out.slice(0, limit || 6).map(([, x]) => x);
}
// The id of your surgeon who is this person, if you already added them.
function surgeonFromDirectory(x) {
  for (const [id, s] of state.surgeons) {
    if ((x.npi && s.npi === x.npi) || norm(s.name) === norm(x.name)) return id;
  }
  return null;
}
function homeHospitalFor(x) {
  const mine = myHospitalIds();
  const id = x.hospitals.find(hid => mine.has(hid)) || x.hospitals[0];
  return HL.hospitalById(id);
}
async function addFromDirectory(x, hospitalId) {
  const hx = HL.hospitalById(hospitalId) || homeHospitalFor(x);
  const blank = { hand: '', side: '', pace: '', comms: '', gloveSize: '', gloveNotes: '', gown: '', roomTemp: '', lighting: '', music: '', temper: '', quizzes: '', learners: '', anticipate: '', timeout: '', tips: '', hobbies: '', food: '', pets: '', petName: '' };
  const sid = newId();
  const at = nowIso();
  await saveDoc('surgeons', sid, Object.assign(blank, {
    name: x.name, specialty: x.specialty, hospital: hx ? hx.name : '', hospitalId: hx ? hx.id : '', npi: x.npi || '',
    createdAt: at, updatedAt: at, history: [{ at, by: state.me, created: true }],
  }));
  return sid;
}
// Browse the surgeons at a hospital and add the ones you work with, one tap each.
async function openSurgeonList(startHospitalId) {
  const index = await loadDirIndex();
  if (!index) { toast('The surgeon list didn’t load. Connect to the internet once and try again.', true); return; }
  const listed = Object.keys(index).filter(id => HL.hospitalById(id));
  const mine = [...myHospitalIds()].filter(id => HL.hospitalById(id));
  let current = HL.hospitalById(startHospitalId) ? startHospitalId : (mine.find(hasList) || mine[0] || '');
  let q = '';
  const find = h('input', { class: 'input', type: 'search', placeholder: 'Find a hospital, e.g. Hackensack', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', 'aria-label': 'Find a hospital' });
  const findBox = suggestBox(find,
    text => HL.searchHospitals(text, 8, myHospitalIds()),
    x => [h('span', { class: 'sg-t' }, x.name), h('span', { class: 'sg-s' }, [x.area, hasList(x.id) ? plural(index[x.id], 'surgeon') : 'no surgeon list yet'].filter(Boolean).join(' · '))],
    x => { current = x.id; find.value = ''; find.blur(); showHospital(); });
  const chips = h('div', { class: 'filters', role: 'group', 'aria-label': 'Hospital' });
  const search = h('input', { class: 'input', type: 'search', placeholder: 'Search a name or specialty', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Search the surgeon list' });
  const info = h('p', { class: 'hint' });
  const list = h('div', { class: 'dir' });
  const notesBox = h('div', { class: 'hn-box' });
  search.addEventListener('input', () => { q = search.value; paintList(); });
  function paintNotesBox() {
    if (!current) { put(notesBox); return; }
    const n = hospitalNotes(current);
    if (!n && !canEdit()) { put(notesBox); return; }
    const hid = current;
    put(notesBox, h('button', { class: 'hn-card', type: 'button', onclick: () => { ctl.close(false); openHospitalNotes(hid, () => openSurgeonList(hid)); } },
      h('span', { class: 'hn-ic', 'aria-hidden': 'true' }, icon('info')),
      h('span', { class: 'row-main' },
        h('span', { class: 'hn-t' }, n ? 'Hospital notes' : 'Add hospital notes'),
        h('span', { class: 'row-sub' }, n ? notesSummary(n) : 'Phone numbers, where things are, what’s good to know')),
      icon('chev')));
  }
  function row(x) {
    const sid = surgeonFromDirectory(x);
    const btn = sid
      ? h('button', { class: 'btn btn-quiet btn-sm dir-btn', type: 'button', onclick: () => { ctl.close(false); go({ name: 'surgeon', id: sid }); } }, icon('check'), 'Open')
      : h('button', { class: 'btn btn-primary btn-sm dir-btn', type: 'button', 'aria-label': 'Add ' + x.name, onclick: async () => {
        btn.disabled = true;
        try { await addFromDirectory(x, current); paintList(); toast(x.name + ' added'); }
        catch (e) { btn.disabled = false; toast(saveError(), true); }
      } }, icon('plus'), 'Add');
    return h('div', { class: 'dir-row' },
      h('span', { class: 'row-main' },
        h('span', { class: 'dir-name' }, x.name),
        h('span', { class: 'row-sub' }, [x.specialty, x.cred].filter(Boolean).join(' · '))),
      btn);
  }
  function paintChips() {
    const ids = mine.slice();
    if (current && !ids.includes(current)) ids.unshift(current);
    put(chips, ids.map(id => {
      const on = id === current;
      return h('button', { type: 'button', class: 'filter' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: () => { current = id; showHospital(); } }, icon('hospital'), h('span', { class: 'filter-t' }, HL.hospitalById(id).name));
    }));
    chips.hidden = !ids.length;
  }
  function showHospital() {
    paintChips();
    paintNotesBox();
    q = '';
    search.value = '';
    if (!current) {
      search.hidden = true;
      info.textContent = 'Type a hospital above to see its surgeons. ' + listed.length + ' hospitals have a list so far.';
      put(list);
      return;
    }
    if (!hasList(current)) {
      search.hidden = true;
      info.textContent = 'There’s no surgeon list for ' + HL.hospitalById(current).name + ' yet. Add the surgeons you work with there using Add surgeon.';
      put(list);
      return;
    }
    search.hidden = false;
    if (dirLists.has(current)) { paintList(); return; }
    info.textContent = 'Loading the surgeons at ' + HL.hospitalById(current).name + '…';
    put(list);
    const want = current;
    loadDirList(want).then(l => {
      if (want !== current) return;
      if (!l) { info.textContent = 'This list didn’t load. Check your connection and try again.'; return; }
      paintList();
    });
  }
  function paintList() {
    const here = dirLists.get(current) || [];
    const shown = here.filter(x => !q.trim() || matches(x.name + ' ' + x.specialty, q));
    const me = HL.hospitalById(current);
    const sharers = (dirTogether[current] || []).map(id => HL.hospitalById(id)).filter(Boolean);
    const sameSystem = me.system && sharers.every(x => x.system === me.system);
    let shared = '';
    if (sharers.length >= 3 && sameSystem) {
      shared = ' Medicare lists this hospital together with ' + sharers.length + ' other ' + me.system + ' campuses, so their surgeons are here too.';
    } else if (sharers.length) {
      shared = ' Medicare lists this hospital together with ' + listJoin(sharers.map(x => x.name + (x.area ? ' (' + x.area.split(',')[0] + ')' : ''))) + ', so their surgeons are here too.';
    }
    info.textContent = plural(here.length, 'surgeon') + ' at ' + me.name + '. Tap Add for the ones you work with, then fill in their preferences.' + shared;
    // Grouped by specialty, A to Z by last name.
    const groups = new Map();
    for (const x of shown) { if (!groups.has(x.specialty)) groups.set(x.specialty, []); groups.get(x.specialty).push(x); }
    const kids = [];
    for (const sp of [...groups.keys()].sort()) {
      kids.push(h('div', { class: 'letter' }, sp + ' · ' + groups.get(sp).length));
      kids.push(...groups.get(sp).sort((a, b) => sortKey(a.name).localeCompare(sortKey(b.name))).map(row));
    }
    put(list, kids.length ? h('div', { class: 'list' }, kids) : h('p', { class: 'empty-s' }, 'No one matches “' + q.trim() + '”.'));
  }
  const body = h('div', { class: 'form' },
    h('section', { class: 'group' }, find, findBox, chips, notesBox, search, info),
    list,
    h('p', { class: 'hint dir-source' }, icon('info'), 'Names come from Medicare’s public list of doctors and the hospitals they work at' + (dirBuilt ? ' (updated ' + shortDate(dirBuilt + 'T12:00:00') + ')' : '') + '. Someone missing? Add them with Add surgeon.'));
  const ctl = openSheet({ title: 'Surgeon list', body, viewOnly: true });
  showHospital();
}
// What home needs: whether there's a list, and the names at your hospitals for search.
// Loads them in the background and repaints home when they arrive.
function homeDirectory() {
  if (!dirIndex) {
    loadDirIndex().then(d => { if (d && state.view.name === 'home') paintHome(); });
    return null;
  }
  const hids = dirHospitalsFor('');
  ensureDirLists(hids, () => { if (state.view.name === 'home') paintHome(); });
  return { count: Object.keys(dirIndex).length, pool: dirPool(hids) };
}

/* ---------- Hospital notes ---------- */
// What a per diem nurse needs on her first shift at a hospital: phone numbers, where things are,
// and what's good to know. A nurse who works there writes them once and sends them with one link.
// Never patient information, door codes or passwords.
const NOTE_PARTS = [
  { key: 'phones', title: 'Phone numbers', ph: 'Charge desk: 4500\nCore: 4512',
    labels: ['Charge desk', 'Core / sterile supply', 'Pathology', 'Blood bank', 'Radiology / C-arm', 'Anesthesia tech', 'Pharmacy', 'EVS / turnover', 'Biomed'] },
  { key: 'places', title: 'Where things are', ph: 'Specimen drop-off: lab window, 1st floor',
    labels: ['Core / sterile supply', 'Specimen drop-off', 'Med room / Pyxis', 'Warm blankets', 'Locker room', 'Break room', 'Assignment board'] },
  { key: 'more', title: 'Good to know', ph: 'Parking: garage B, any level',
    labels: ['Parking', 'Entrance', 'Report to', 'Scrubs', 'Charting system', 'Breaks'] },
];
// Door codes and passwords never belong in notes that get passed around.
const SECRET_RE = /\b(code|password|passcode|pin|login)\b[^\n]*\d{3,}|\b(password|passcode|pin)\s*[:=]/i;
function hospitalNotes(hid) {
  const n = hid && state.hospitalNotes[hid];
  return n && NOTE_PARTS.some(p => lines(n[p.key]).length) ? n : null;
}
function notesSummary(n) {
  const c = k => lines(n[k]).length;
  return [c('phones') ? plural(c('phones'), 'phone number') : '', c('places') ? plural(c('places'), 'place') : '', c('more') ? plural(c('more'), 'tip') : ''].filter(Boolean).join(' · ');
}
async function saveNotes(hid, n) {
  const next = Object.assign({}, state.hospitalNotes);
  if (n) next[hid] = n; else delete next[hid];
  state.hospitalNotes = next;
  if (state.storage === 'device') await store.setMeta('hospitalNotes', next);
}
// "Label: value", with the label in bold. A full phone number becomes a call link; an extension can't be dialed from a cell phone.
function noteItem(text, phone) {
  const i = text.indexOf(':');
  if (i > 0 && i <= 40) {
    const label = text.slice(0, i).trim(), value = text.slice(i + 1).trim();
    const digits = value.replace(/\D/g, '');
    const dial = phone && /^[+()\d][\d\s().+-]*$/.test(value) && digits.length >= 10 && digits.length <= 11;
    return h('li', null, h('b', null, label), ' ', dial ? h('a', { class: 'hn-tel', href: 'tel:' + digits }, value) : value);
  }
  return h('li', null, text);
}
// Tap a label to start a line with it ("Pathology: "), then type the rest.
function labelChips(ta, labels) {
  const strip = h('div', { class: 'qa', role: 'group', 'aria-label': 'Start a line' });
  const paint = () => put(strip, labels.map(l => {
    const used = lines(ta.value).some(x => norm(x).startsWith(norm(l)));
    return h('button', { type: 'button', class: 'qa-chip' + (used ? ' on' : ''), 'aria-pressed': used ? 'true' : 'false', onclick: () => {
      if (used) return;
      const v = ta.value.replace(/\s+$/, '');
      ta.value = (v ? v + '\n' : '') + l + ': ';
      ta.focus();
      const end = ta.value.length;
      try { ta.setSelectionRange(end, end); } catch (e) { /* fine */ }
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    } }, icon(used ? 'check' : 'plus'), l);
  }));
  ta.addEventListener('input', paint);
  paint();
  return strip;
}
// The notes, to read. toList: what to go back to when they're closed (the hospital's surgeon list).
function openHospitalNotes(hid, toList) {
  const n = hospitalNotes(hid);
  if (!n) { if (canEdit()) openNotesEditor(hid, toList); return; }
  const hosp = HL.hospitalById(hid);
  let switching = false;
  let ctl = null;
  const body = h('div', { class: 'form' },
    h('p', { class: 'form-for' }, h('strong', null, hosp ? hosp.name : (n.name || 'This hospital'))),
    NOTE_PARTS.filter(p => lines(n[p.key]).length).map(p => h('section', { class: 'group' },
      h('h3', { class: 'group-h' }, p.title),
      h('ul', { class: 'hn-list' }, lines(n[p.key]).map(t => noteItem(t, p.key === 'phones'))))),
    h('p', { class: 'hint' }, [n.updatedAt ? 'Updated ' + shortDate(n.updatedAt) : '', n.by ? 'by ' + n.by : '', n.from && n.from !== n.by ? 'first sent by ' + n.from : ''].filter(Boolean).join(' · ')),
    h('div', { class: 'case-actions' },
      h('button', { class: 'btn btn-pink', type: 'button', onclick: () => sendNotes(hid) }, icon('share'), 'Send to a nurse'),
      canEdit() ? h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => { switching = true; ctl.close(false); openNotesEditor(hid, toList); } }, icon('edit'), 'Edit') : null),
    h('p', { class: 'print-private' }, icon('lock'), 'Never patient information, door codes or passwords.'));
  ctl = openSheet({ title: 'Hospital notes', body, viewOnly: true, onClose: () => { if (!switching && toList) toList(); } });
}
function openNotesEditor(hid, toList) {
  const hosp = HL.hospitalById(hid);
  const cur = state.hospitalNotes[hid] || {};
  const areas = {};
  const warn = h('div', { class: 'callout callout-warn', role: 'alert', hidden: true }, icon('alert'),
    h('p', { class: 'check-txt' }, h('strong', null, 'That looks like a code or a password. '), 'Leave those out: notes get passed around.'));
  const check = () => { warn.hidden = !NOTE_PARTS.some(p => SECRET_RE.test(areas[p.key].value)); };
  const parts = NOTE_PARTS.map(p => {
    const ta = h('textarea', { class: 'input', id: 'hn-' + p.key, rows: 4, maxlength: 2000, placeholder: p.ph, autocapitalize: 'sentences' });
    ta.value = cur[p.key] || '';
    ta.addEventListener('input', check);
    areas[p.key] = ta;
    return h('section', { class: 'group' }, h('label', { class: 'group-h', for: 'hn-' + p.key }, p.title), labelChips(ta, p.labels), ta);
  });
  const body = h('div', { class: 'form' },
    h('p', { class: 'form-for' }, 'What a nurse needs on her first shift at ', h('strong', null, hosp ? hosp.name : (cur.name || 'this hospital')), '. One thing per line; tap a label to start one.'),
    warn,
    parts,
    h('p', { class: 'print-private' }, icon('lock'), 'Never patient information, door codes or passwords.'));
  let saved = false;
  const ctl = openSheet({
    title: 'Hospital notes', body, onSave: save,
    onClose: () => { if (saved) return; if (hospitalNotes(hid)) openHospitalNotes(hid, toList); else if (toList) toList(); },
  });
  check();
  async function save() {
    const next = { hid, name: hosp ? hosp.name : (cur.name || ''), updatedAt: nowIso(), by: state.me || '', from: cur.from || '' };
    for (const p of NOTE_PARTS) next[p.key] = lines(areas[p.key].value).filter(l => !/^[^:]{1,40}:\s*$/.test(l)).join('\n').slice(0, 2000);
    const empty = NOTE_PARTS.every(p => !next[p.key]);
    ctl.setBusy(true);
    await saveNotes(hid, empty ? null : next);
    saved = true;
    ctl.close(false);
    if (empty) { toast('Notes removed'); if (toList) toList(); return; }
    openHospitalNotes(hid, toList);
    toast('Notes saved');
  }
}
async function sendNotes(hid) {
  const n = hospitalNotes(hid);
  if (!n) return;
  let code;
  try { code = await SH.encodeNotes(n, state.me); }
  catch (e) { toast('Couldn’t make a link on this phone.', true); return; }
  const link = shareBase() + '#n/' + code;
  const text = 'Notes for ' + (n.name || 'the hospital') + ': phone numbers, where things are and what’s good to know. Tap to add them to OR Mate:';
  if (navigator.share) {
    try { await navigator.share({ title: 'OR Mate · ' + (n.name || 'Hospital notes'), text, url: link }); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  copyText(text + '\n' + link, 'Copied. Paste it in a text or email.');
}
// Notes someone sent: they join yours, line by line. Nothing you wrote is changed.
function openNotesImport(got, code) {
  const n = got.notes;
  const hosp = HL.hospitalById(n.hid);
  const name = hosp ? hosp.name : (n.name || 'a hospital');
  const mine = hospitalNotes(n.hid);
  const merged = {};
  let added = 0;
  for (const p of NOTE_PARTS) {
    const have = lines(mine ? mine[p.key] : '');
    const seen = new Set(have.map(norm));
    const extra = lines(n[p.key]).filter(l => !seen.has(norm(l)));
    added += extra.length;
    merged[p.key] = have.concat(extra).join('\n').slice(0, 4000);
  }
  let ctl = null;
  const go2 = h('button', { class: 'btn btn-pink btn-block', type: 'button' }, icon('plus'), mine ? (added ? 'Add ' + plural(added, 'new line') + ' to my notes' : 'Open my notes') : 'Add these notes');
  const body = h('div', { class: 'form' },
    h('p', { class: 'form-for' }, got.from ? h('strong', null, got.from) : 'A nurse', ' sent you notes for ', h('strong', null, name), '.'),
    NOTE_PARTS.filter(p => lines(n[p.key]).length).map(p => h('section', { class: 'group' },
      h('h3', { class: 'group-h' }, p.title),
      h('ul', { class: 'hn-list' }, lines(n[p.key]).map(t => noteItem(t, p.key === 'phones'))))),
    mine ? h('p', { class: 'hint' }, added ? 'You already have notes for this hospital. Only the new lines are added; yours stay as they are.' : 'You already have all of these.') : null,
    homeScreenCallout(shareBase() + '#n/' + code),
    go2,
    h('p', { class: 'print-private' }, icon('lock'), 'Never patient information, door codes or passwords.'));
  ctl = openSheet({ title: 'Hospital notes', body, viewOnly: true, leftLabel: 'Not now' });
  go2.addEventListener('click', async () => {
    if (mine && !added) { ctl.close(false); openHospitalNotes(n.hid, null); return; }
    go2.disabled = true;
    const next = Object.assign({ hid: n.hid, name, updatedAt: nowIso(), by: mine ? mine.by || '' : '', from: got.from || (mine && mine.from) || '' }, merged);
    try { await saveNotes(n.hid, next); }
    catch (e) { go2.disabled = false; toast(saveError(), true); return; }
    ctl.close(false);
    openHospitalNotes(n.hid, null);
    toast(mine ? plural(added, 'line') + ' added' : 'Notes added');
  });
}

/* ---------- Surgeon form ---------- */
function openSurgeonSheet(id, prefillName, scrollKey) {
  const s = id ? (state.surgeons.get(id) || {}) : {};
  datalist('dl-specialties', C.SPECIALTIES);
  const nameField = textField('sf-name', 'name', 'Name', s.name || prefillName || '', { placeholder: 'Dr. First Last', cap: 'words', required: true, err: 'Add the surgeon’s name.' });
  const specField = textField('sf-spec', 'specialty', 'Specialty', s.specialty, { placeholder: 'e.g. General Surgery', cap: 'words', list: 'dl-specialties' });
  const hospField = hospitalField(s.hospital);
  const nameInput = nameField.querySelector('input');
  const specInput = specField.querySelector('input');
  const hospInput = hospField.querySelector('input');
  // Typing a name suggests surgeons from the hospital list; picking one fills specialty and hospital.
  let picked = s.npi ? { npi: s.npi, name: s.name } : null;
  const formHospital = () => (HL.findHospital(hospInput.value) || {}).id || '';
  loadDirIndex().then(() => ensureDirLists(dirHospitalsFor(formHospital())));
  hospInput.addEventListener('input', () => ensureDirLists(dirHospitalsFor(formHospital())));
  nameInput.after(suggestBox(nameInput,
    text => searchDirectory(text, formHospital(), 6, dirPool(dirHospitalsFor(formHospital()))).filter(x => x.name !== nameInput.value.trim()),
    x => [h('span', { class: 'sg-t' }, x.name), h('span', { class: 'sg-s' }, [x.specialty, dirHospitalNames(x).join(', ')].filter(Boolean).join(' · '))],
    x => {
      setField(nameInput, x.name);
      picked = { npi: x.npi, name: x.name };
      if (!specInput.value.trim()) setField(specInput, x.specialty);
      if (!hospInput.value.trim()) { const hx = homeHospitalFor(x); if (hx) setField(hospInput, hx.name); }
    }));
  const form = h('form', { class: 'form', id: 'surgeon-form', novalidate: true, onsubmit: e => e.preventDefault() },
    group('grp-who', 'Surgeon', nameField, specField, hospField),
    group('grp-table', 'At the table',
      seg('hand', 'Dominant hand', OPTS.hand, s.hand),
      seg('side', 'Stands on the patient’s', OPTS.side, s.side),
      seg('pace', 'Pace', OPTS.pace, s.pace),
      seg('comms', 'Talks with', OPTS.comms, s.comms)),
    group('grp-kit', 'Gloves & gown',
      seg('gloveSize', 'Glove size', GLOVES.map(g => [g, gloveText(g)]), s.gloveSize, 'gloves'),
      textField('sf-glove', 'gloveNotes', 'Glove brand & notes', s.gloveNotes, { placeholder: 'e.g. Biogel PI, double gloves' }),
      textField('sf-gown', 'gown', 'Gown', s.gown, { placeholder: 'e.g. Large, reinforced' })),
    group('grp-room', 'Room',
      textField('sf-temp', 'roomTemp', 'Room temperature', s.roomTemp, { placeholder: 'e.g. 64°F, likes it cold' }),
      textField('sf-light', 'lighting', 'Lighting', s.lighting, { placeholder: 'e.g. Dim for the lap portion' }),
      textField('sf-music', 'music', 'Music', s.music, { placeholder: 'e.g. Classic rock, low volume' })),
    group('grp-temper', 'Temper',
      moodPicker(s.temper),
      h('p', { class: 'hint' }, 'Only you see this. It stays on your phone and is never shared. Not sure yet? Leave it blank and log a few cases: the face then comes from their pattern.')),
    group('grp-style', 'Work style',
      seg('quizzes', 'Asks the team questions', OPTS.quizzes, s.quizzes),
      seg('learners', 'PAs & residents', OPTS.learners, s.learners),
      seg('anticipate', 'Wants the next step before asking', OPTS.anticipate, s.anticipate),
      seg('timeout', 'Time-out', OPTS.timeout, s.timeout)),
    group('grp-tips', 'Private tips',
      textArea('sf-tips', 'tips', 'Tips', s.tips, { rows: 4, private: true, placeholder: 'e.g. Have the clip applier loaded before she asks', hint: 'Keep it professional. Write it as if the surgeon could read it.' })),
    group('grp-smalltalk', 'Small talk',
      textField('sf-hobbies', 'hobbies', 'Hobbies', s.hobbies, { private: true, placeholder: 'e.g. Golf, Yankees fan', quick: HOBBY_CHIPS }),
      textField('sf-food', 'food', 'Favorite food & coffee', s.food, { private: true, placeholder: 'e.g. Sushi, iced coffee with oat milk', quick: FOOD_CHIPS }),
      textField('sf-pets', 'pets', 'Pets', s.pets, { private: true, placeholder: 'e.g. Dog, loves animals', quick: PET_CHIPS }),
      textField('sf-petname', 'petName', 'Pet’s name', s.petName, { private: true, placeholder: 'e.g. Max', cap: 'words', max: 80 }),
      h('p', { class: 'hint' }, 'Something friendly to chat about between cases, or to know what to bring for the team. Only you see this, and it never prints.')));
  radioToggle(form);
  let ctl;
  if (id) {
    const n = procsFor(id).length;
    form.append(dangerZone('Delete surgeon', 'Delete ' + (s.name || 'this surgeon') + (n ? ' and ' + plural(n, 'procedure card') : '') + '? This can’t be undone.', doDelete));
  }
  ctl = openSheet({ title: id ? 'Edit surgeon' : 'New surgeon', body: form, onSave: save, scrollTo: scrollKey ? 'grp-' + scrollKey : null });

  async function save() {
    const g = formValues(form);
    const hx = HL.findHospital(g('hospital'));
    const body = Object.assign({}, s, {
      name: g('name'), specialty: g('specialty'), hospital: g('hospital'),
      hospitalId: hx ? hx.id : '',
      npi: picked && picked.name === g('name') ? picked.npi : '',
      hand: g('hand'), side: g('side'), pace: g('pace'), comms: g('comms'),
      gloveSize: g('gloveSize'), gloveNotes: g('gloveNotes'), gown: g('gown'),
      roomTemp: g('roomTemp'), lighting: g('lighting'), music: g('music'),
      temper: g('temper'),
      quizzes: g('quizzes'), learners: g('learners'), anticipate: g('anticipate'), timeout: g('timeout'),
      tips: g('tips'), hobbies: g('hobbies'), food: g('food'), pets: g('pets'), petName: g('petName'),
    });
    if (!requireField(form, 'sf-name', !!body.name)) return;
    body.createdAt = s.createdAt || nowIso();
    body.updatedAt = nowIso();
    HX.record('surgeons', id ? s : null, body, state.me, body.updatedAt);
    const sid = id || newId();
    ctl.setBusy(true);
    try { await saveDoc('surgeons', sid, body); }
    catch (e) { ctl.setBusy(false); toast(saveError(), true); return; }
    ctl.close(false);
    toast(id ? 'Changes saved' : 'Surgeon added');
    if (!id) go({ name: 'surgeon', id: sid });
  }
  async function doDelete() {
    ctl.setBusy(true, 'Deleting…');
    try {
      for (const [pid, p] of procsFor(id)) {
        await removeDoc('procedures', pid);
        (p.photos || []).forEach(dropPhoto);
      }
      await removeDoc('surgeons', id);
    } catch (e) { ctl.setBusy(false); toast(saveError(), true); return; }
    ctl.close(false);
    if (state.view.name !== 'home') goHome();
    toast('Surgeon deleted');
  }
}

/* ---------- Standard card picker ---------- */
function openTemplatePicker(surgeonId) {
  const s = state.surgeons.get(surgeonId) || {};
  const input = h('input', { class: 'input', id: 'tp-q', type: 'search', placeholder: 'Search standard cards', autocomplete: 'off', 'aria-label': 'Search standard cards' });
  const listBox = h('div', { class: 'tp-list' });
  let ctl = null;
  const pick = t => { ctl.close(false); openProcSheet(null, surgeonId, null, t); };
  const paint = () => {
    const q = input.value.trim();
    const cards = C.STANDARD_CARDS.filter(t => !q || matches(t.name + ' ' + t.specialty, q));
    const specs = [...new Set(cards.map(t => t.specialty))];
    // The surgeon's own kind of surgery comes first.
    const mine = S.expand(new Set(S.specialtyDomains(s.specialty)));
    const fitsMine = sp => mine.size > 0 && cards.some(t => t.specialty === sp && t.domains.some(d => mine.has(d)));
    specs.sort((a, b) => fitsMine(b) - fitsMine(a));
    put(listBox,
      cards.length ? specs.map(sp => h('section', { class: 'stack' },
        h('h3', { class: 'sec-h' }, sp),
        h('div', { class: 'list' }, cards.filter(t => t.specialty === sp).map(t => h('button', { class: 'row row-tight', type: 'button', onclick: () => pick(t) },
          h('span', { class: 'row-main' }, h('span', { class: 'row-title' }, h('span', { class: 't' }, t.name)), h('span', { class: 'row-sub' }, [lab('approach', t.approach), lines((t.trays || []).join('\n'))[0]].filter(Boolean).join(' · '))),
          icon('chev')))))) : h('p', { class: 'muted' }, 'No standard card matches. Start from scratch instead.'));
  };
  input.addEventListener('input', paint);
  const body = h('div', { class: 'form' },
    h('p', { class: 'form-for' }, 'Card for ', h('strong', null, s.name || 'this surgeon')),
    h('button', { class: 'btn btn-quiet btn-block', type: 'button', onclick: () => { ctl.close(false); openProcSheet(null, surgeonId); } }, icon('plus'), 'Start from scratch'),
    h('div', { class: 'tp-head' },
      h('h3', { class: 'group-h' }, 'Or start from a standard card'),
      h('p', { class: 'hint' }, 'Pick the closest one, then change only what this surgeon does differently. Check it against your hospital’s card.')),
    input,
    listBox);
  paint();
  ctl = openSheet({ title: 'New procedure card', body, viewOnly: true, leftLabel: 'Cancel' });
}
function fromTemplate(t, surgeonId) {
  const p = { surgeonId, templateId: t.id };
  for (const [k, v] of Object.entries(t)) {
    if (k === 'id' || k === 'specialty' || k === 'domains') continue;
    p[k] = Array.isArray(v) && k !== 'specimenHandling' ? v.join('\n') : v;
  }
  return p;
}

/* ---------- Procedure form ---------- */
async function shrinkPhoto(file) {
  if (file.type === 'image/gif') return file;
  try {
    let src = null;
    if (window.createImageBitmap) {
      try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { src = null; }
    }
    if (!src) {
      const url = URL.createObjectURL(file);
      try {
        src = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; });
      } finally { setTimeout(() => URL.revokeObjectURL(url), 2000); }
    }
    const w = src.naturalWidth || src.width, ht = src.naturalHeight || src.height;
    const k = Math.min(1, 1600 / Math.max(w, ht));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k));
    c.height = Math.max(1, Math.round(ht * k));
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    if (typeof src.close === 'function') src.close();
    const out = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82));
    if (out && out.size) return out;
  } catch (e) { /* fall through */ }
  if (PHOTO_TYPES.has(file.type)) return file;
  throw new Error('unsupported');
}
function photoField(draft, onChange) {
  const grid = h('div', { class: 'ph-grid ph-edit' });
  const file = h('input', { type: 'file', accept: 'image/*', multiple: true, id: 'pf-file', class: 'sr-only', tabindex: '-1' });
  file.addEventListener('change', () => {
    const files = [...file.files];
    file.value = '';
    if (files.length) addPhotos(files);
  });
  async function addPhotos(files) {
    for (const f of files) {
      const tile = { uploading: true, preview: URL.createObjectURL(f) };
      draft.photos.push(tile);
      paint();
      onChange();
      try {
        const blob = await shrinkPhoto(f);
        const id = await addPhoto(blob);
        if (draft.closed) { dropPhoto(id); continue; }
        tile.id = id;
        tile.uploading = false;
        draft.fresh.add(id);
      } catch (e) {
        const i = draft.photos.indexOf(tile);
        if (i >= 0) draft.photos.splice(i, 1);
        if (!draft.closed) toast('Couldn’t add that photo. Try a JPG or PNG.', true);
      }
      if (!draft.closed) paint();
    }
  }
  function paint() {
    const tiles = draft.photos.map((t, i) => {
      // What the photo shows: Back table, Mayo stand… Printed under the photo.
      const sel = h('select', { class: 'ph-sel' + (t.label ? ' is-set' : ''), 'aria-label': 'What photo ' + (i + 1) + ' shows' },
        h('option', { value: '' }, 'Add label'),
        PHOTO_LABELS.map(([v, l]) => h('option', { value: v, selected: t.label === v }, l)));
      sel.addEventListener('change', () => { t.label = sel.value; sel.classList.toggle('is-set', !!sel.value); onChange(); });
      return h('div', { class: 'ph-item' },
        h('div', { class: 'ph-tile' + (t.uploading ? ' is-up' : '') },
          t.preview ? h('img', { src: t.preview, alt: 'Setup photo ' + (i + 1) }) : photoImg(t.id, 'Setup photo ' + (i + 1)),
          t.uploading
            ? h('span', { class: 'ph-spin', role: 'status', 'aria-label': 'Adding photo' })
            : h('button', { type: 'button', class: 'ph-del', 'aria-label': 'Remove photo ' + (i + 1), onclick: () => { draft.photos.splice(draft.photos.indexOf(t), 1); paint(); onChange(); } }, icon('x'))),
        sel);
    });
    put(grid, tiles, h('button', { type: 'button', class: 'ph-add', id: 'pf-add', onclick: () => file.click() }, icon('camera'), h('span', null, 'Add photo')));
  }
  paint();
  return h('div', { class: 'field' }, grid, file,
    h('p', { class: 'hint' }, 'Back table, Mayo stand, positioning. Label each photo so it’s easy to find. Keep patients, faces and anything with patient information out of the picture.'));
}
function openProcSheet(pid, surgeonId, scrollKey, template) {
  const base = pid ? (state.procedures.get(pid) || {}) : (template ? fromTemplate(template, surgeonId) : {});
  const p = base;
  const sid = p.surgeonId || surgeonId;
  const s = state.surgeons.get(sid) || {};
  const draft = { photos: (pid ? (p.photos || []) : []).map(id => ({ id, label: (p.photoLabels && p.photoLabels[id]) || '' })), fresh: new Set(), closed: false };
  let ctl = null;
  const labels = list => list.map(x => x.label);
  datalist('dl-robots', labels(C.ROBOTS));
  datalist('dl-vendors', labels(C.VENDORS));
  datalist('dl-cements', labels(C.CEMENTS));
  datalist('dl-power', labels(C.POWER));

  // Smart suggestions: what kind of surgery this card is, kept up to date as the name and approach change.
  let ctx = new Set(), ex = new Set();
  let nameInput = null;
  const smart = {
    getCtx: () => ctx, getEx: () => ex, strips: [], notes: [],
    procName: () => (nameInput && nameInput.value.trim()) || '',
  };
  const opt = extra => Object.assign({}, smart, extra);

  const vendorField = textField('pf-vendor', 'vendor', 'Company', p.vendor, opt({ placeholder: 'e.g. Stryker', cap: 'words', list: 'dl-vendors', quick: C.VENDORS, quickMode: 'set', check: 'vendor' }));
  const vendorInput = vendorField.querySelector('input');
  const systemsFor = () => { const v = C.VENDORS.find(x => norm(x.name) === norm(vendorInput.value)); return v ? v.systems : []; };
  const systemField = textField('pf-system', 'system', 'Implant system', p.system, opt({ placeholder: 'e.g. Triathlon knee', cap: 'words', quick: systemsFor, quickMode: 'set', check: 'system' }));
  const systemStrip = systemField.querySelector('.qa');
  vendorInput.addEventListener('input', () => { if (systemStrip) systemStrip.repaint(); });
  const ctxHint = h('p', { class: 'ctx-hint', 'aria-live': 'polite' });
  const tqNote = h('p', { class: 'warn-note', hidden: true, role: 'status' });

  const filledImplants = hasImplants(p), filledEquip = hasEquipment(p), filledSpec = hasSpecimen(p);
  const form = h('form', { class: 'form', id: 'proc-form', novalidate: true, onsubmit: e => e.preventDefault() },
    h('p', { class: 'form-for' }, 'Card for ', h('strong', null, s.name || 'this surgeon')),
    template ? callout('info', 'Started from the standard ' + template.name.toLowerCase() + ' card.', 'Change anything this surgeon does differently, and check it against your hospital’s card.') : null,
    fold('grp-basics', 'Procedure & setup', true,
      textField('pf-name', 'name', 'Procedure name', p.name, { placeholder: 'e.g. Laparoscopic cholecystectomy', required: true, err: 'Add the procedure name.' }),
      ctxHint,
      seg('approach', 'Approach', OPTS.approach, p.approach),
      textField('pf-robot', 'robot', 'Robot or navigation', p.robot, opt({ placeholder: 'e.g. da Vinci Xi, Mako', list: 'dl-robots', quick: C.ROBOTS, quickMode: 'set', check: 'robot' })),
      textField('pf-pos', 'positioning', 'Positioning', p.positioning, opt({ placeholder: 'e.g. Supine, arms out', quick: C.POSITIONS, check: 'positioning' })),
      textField('pf-prep', 'prep', 'Skin prep', p.prep, opt({ placeholder: 'e.g. ChloraPrep', quick: C.PREPS })),
      textField('pf-dress', 'dressings', 'Dressings', p.dressings, opt({ placeholder: 'e.g. Dermabond', quick: C.DRESSINGS, check: 'dressings' }))),
    fold('grp-trays', 'Trays & instruments', true,
      textArea('pf-trays', 'trays', 'Trays', p.trays, opt({ rows: 2, hint: 'One per line. Main tray first, then add-ons.', placeholder: 'Laparoscopy tray', quick: C.TRAYS, check: 'trays' })),
      textArea('pf-inst', 'instruments', 'Must-have instruments', p.instruments, opt({ rows: 5, hint: 'One per line. What this surgeon always wants open.', placeholder: '#10 blade\nMetzenbaum scissors', quick: C.INSTRUMENTS, check: 'instruments' })),
      textArea('pf-hold', 'hold', 'Have in the room (hold)', p.hold, opt({ rows: 2, hint: 'Ready in the room but not opened.', placeholder: 'Open conversion tray', quick: C.HOLD, check: 'hold' }))),
    fold('grp-implants', 'Implants & vendor', filledImplants,
      vendorField,
      systemField,
      textField('pf-sizes', 'sizes', 'Usual sizes', p.sizes, { placeholder: 'e.g. Femur 4–5, tibia 4, poly 9–11' }),
      textField('pf-rep', 'repName', 'Rep name', p.repName, { placeholder: 'Name', cap: 'words' }),
      textField('pf-repphone', 'repPhone', 'Rep phone', p.repPhone, { type: 'tel', inputmode: 'tel', placeholder: 'e.g. (201) 555-0142' }),
      seg('repInRoom', 'Rep in the room', OPTS.repInRoom, p.repInRoom),
      textArea('pf-loaners', 'loaners', 'Loaner trays', p.loaners, opt({ rows: 2, hint: 'One per line.', placeholder: 'Knee instrument set 1 of 3', check: 'loaners' })),
      textField('pf-loanernote', 'loanerNote', 'Loaner note', p.loanerNote, { placeholder: 'e.g. Must arrive the day before for sterilization' }),
      textField('pf-cement', 'cement', 'Cement', p.cement, opt({ placeholder: 'e.g. Simplex P with Tobramycin', list: 'dl-cements', quick: C.CEMENTS, quickMode: 'set', check: 'cement' }))),
    fold('grp-equipment', 'Equipment & settings', filledEquip,
      textField('pf-power', 'power', 'Power equipment', p.power, opt({ placeholder: 'e.g. Stryker System 8, 2 batteries', list: 'dl-power', quick: C.POWER, quickMode: 'set', check: 'power' })),
      seg('cArm', 'C-arm', OPTS.cArm, p.cArm),
      seg('cArmSide', 'C-arm comes in from', OPTS.cArmSide, p.cArmSide),
      textField('pf-monitor', 'cArmMonitor', 'C-arm monitor', p.cArmMonitor, { placeholder: 'e.g. Head of the bed, patient’s right' }),
      seg('tourniquet', 'Tourniquet', OPTS.tourniquet, p.tourniquet),
      tqNote,
      textField('pf-tqp', 'tourniquetPressure', 'Tourniquet pressure', p.tourniquetPressure, { placeholder: 'e.g. 250 mmHg' }),
      textField('pf-esu', 'esu', 'Bovie settings', p.esu, { placeholder: 'e.g. Cut 30, Coag 30' }),
      textArea('pf-mach', 'machines', 'Machines & extras', p.machines, opt({ rows: 2, hint: 'One per line.', placeholder: 'Bair Hugger\nSmoke evacuator', quick: C.MACHINES, check: 'machines' }))),
    fold('grp-sutures', 'Sutures & meds', true,
      textArea('pf-sut', 'sutures', 'Sutures', p.sutures, opt({ rows: 3, hint: 'One per line.', placeholder: '0 Vicryl UR-6\n4-0 Monocryl', quick: C.SUTURES, check: 'sutures' })),
      textArea('pf-med', 'meds', 'Medications on the field', p.meds, opt({ rows: 2, hint: 'One per line.', placeholder: 'Bupivacaine 0.25% with epi, 20 mL', quick: C.MEDS, check: 'meds' }))),
    fold('grp-specimen', 'Specimen & count', filledSpec,
      textField('pf-spec', 'specimen', 'Expected specimen', p.specimen, { placeholder: 'e.g. Gallbladder' }),
      multi('specimenHandling', 'Send it', OPTS.handling, p.specimenHandling),
      textField('pf-specnotes', 'specimenNotes', 'Labeling or culture notes', p.specimenNotes, { placeholder: 'e.g. Label right and left separately' }),
      textField('pf-count', 'countNote', 'Count note', p.countNote, { placeholder: 'e.g. Closes fast, start the closing count early', hint: 'One line, only what’s different in this case. Counts always follow hospital policy.' })),
    fold('grp-photos', 'Setup photos', true, photoField(draft, () => { if (ctl) ctl.markDirty(); })),
    fold('grp-notes', 'Notes', !!p.notes,
      textArea('pf-notes', 'notes', 'Notes', p.notes, { rows: 4, placeholder: 'Anything else the team should know' })));
  radioToggle(form);
  nameInput = form.querySelector('#pf-name');
  const approachNow = () => { const r = form.querySelector('input[name="approach"]:checked'); return r ? r.value : ''; };
  tqNote.update = () => {
    const r = form.querySelector('input[name="tourniquet"]:checked');
    if (!S.tourniquetMismatch(r ? r.value : '', ex)) { tqNote.hidden = true; tqNote.replaceChildren(); return; }
    put(tqNote, icon('alert'), h('span', null, 'A tourniquet isn’t usually used for ' + (smart.procName() || 'this procedure') + '. Keep it only if it’s right for this surgeon.'));
    tqNote.hidden = false;
  };
  function recompute() {
    ctx = S.contextFor({ name: nameInput.value, approach: approachNow(), templateId: p.templateId }, s);
    ex = S.expand(ctx);
    const label = S.contextLabel(ctx);
    put(ctxHint, icon('layers'), label ? 'Suggestions for ' + label + '.' : 'Type the procedure name to see suggestions that fit it.');
    smart.strips.forEach(st => st.repaint());
    smart.notes.forEach(n => n.update());
    tqNote.update();
  }
  let recomputeTimer = null;
  nameInput.addEventListener('input', () => { clearTimeout(recomputeTimer); recomputeTimer = setTimeout(recompute, 150); });
  form.addEventListener('change', e => {
    const n = e.target && e.target.name;
    if (n === 'approach') recompute();
    else if (n === 'tourniquet') tqNote.update();
  });
  recompute();
  if (pid) form.append(dangerZone('Delete procedure card', 'Delete the ' + (p.name || 'procedure') + ' card? This can’t be undone.', doDelete));
  const scrollMap = { basics: 'grp-basics', trays: 'grp-trays', implants: 'grp-implants', equipment: 'grp-equipment', sutures: 'grp-sutures', specimen: 'grp-specimen', photos: 'grp-photos', notes: 'grp-notes' };
  ctl = openSheet({
    title: pid ? 'Edit procedure card' : 'New procedure card',
    body: form,
    onSave: save,
    onClose: discarded => {
      draft.closed = true;
      for (const t of draft.photos) if (t.preview) URL.revokeObjectURL(t.preview);
      if (discarded) draft.fresh.forEach(dropPhoto);
    },
    scrollTo: scrollKey ? scrollMap[scrollKey] : null,
  });
  if (template) ctl.markDirty();

  async function save() {
    if (draft.photos.some(t => t.uploading)) { toast('Wait for the photos to finish adding.'); return; }
    const g = formValues(form);
    const body = {
      surgeonId: sid,
      templateId: p.templateId || null,
      name: g('name'), approach: g('approach'), robot: g('robot'),
      positioning: g('positioning'), prep: g('prep'), dressings: g('dressings'),
      trays: g('trays'), instruments: g('instruments'), hold: g('hold'),
      vendor: g('vendor'), system: g('system'), sizes: g('sizes'),
      repName: g('repName'), repPhone: g('repPhone'), repInRoom: g('repInRoom'),
      loaners: g('loaners'), loanerNote: g('loanerNote'), cement: g('cement'),
      power: g('power'), cArm: g('cArm'), cArmSide: g('cArmSide'), cArmMonitor: g('cArmMonitor'),
      tourniquet: g('tourniquet'), tourniquetPressure: g('tourniquetPressure'), esu: g('esu'), machines: g('machines'),
      sutures: g('sutures'), meds: g('meds'),
      specimen: g('specimen'), specimenHandling: g.all('specimenHandling'), specimenNotes: g('specimenNotes'), countNote: g('countNote'),
      photos: draft.photos.map(t => t.id).filter(Boolean),
      photoLabels: Object.fromEntries(draft.photos.filter(t => t.id && t.label).map(t => [t.id, t.label])),
      notes: g('notes'),
    };
    if (!requireField(form, 'pf-name', !!body.name)) return;
    body.createdAt = p.createdAt || nowIso();
    body.updatedAt = nowIso();
    if (p.sample) body.sample = true;
    if (pid && Array.isArray(p.waste)) body.waste = p.waste;
    if (pid && Array.isArray(p.wasteOk)) body.wasteOk = p.wasteOk;
    HX.record('procedures', pid ? p : null, body, state.me, body.updatedAt);
    const id = pid || newId();
    ctl.setBusy(true);
    try { await saveDoc('procedures', id, body); }
    catch (e) { ctl.setBusy(false); toast(saveError(), true); return; }
    const kept = new Set(body.photos);
    const gone = [...(pid ? (p.photos || []) : []), ...draft.fresh].filter(a => !kept.has(a));
    ctl.close(false);
    gone.forEach(dropPhoto);
    toast(pid ? 'Changes saved' : 'Procedure card added');
    if (!pid) go({ name: 'procedure', id });
  }
  async function doDelete() {
    ctl.setBusy(true, 'Deleting…');
    try { await removeDoc('procedures', pid); }
    catch (e) { ctl.setBusy(false); toast(saveError(), true); return; }
    ctl.close(false);
    [...(p.photos || []), ...draft.fresh].forEach(dropPhoto);
    toast('Procedure card deleted');
  }
}

/* ---------- Sample cards ---------- */
async function addSamples() {
  const stamp = nowIso();
  const ago = days => new Date(Date.now() - days * 86400000).toISOString();
  const gen = 'sample-' + newId().slice(0, 10);
  const ortho = 'sample-' + newId().slice(0, 10);
  try {
    // The samples come with a short change history, to show how it looks.
    await saveDoc('surgeons', gen, {
      name: 'Dr. Maya Sample', specialty: 'General Surgery', hospital: 'Sample Hospital',
      hand: 'right', side: 'left', pace: 'fast', comms: 'both',
      gloveSize: '7', gloveNotes: 'Biogel PI, double gloves (7½ under)', gown: 'Large, reinforced', hobbies: 'Running, cooking', food: 'Sushi, iced coffee', pets: 'Dog, loves animals', petName: 'Biscuit',
      roomTemp: '64°F, likes it cold', lighting: 'Room lights dimmed for the lap portion', music: 'Soft jazz, low volume',
      temper: 'calm', quizzes: 'sometimes', learners: 'likes', anticipate: 'yes', timeout: 'always',
      tips: 'Have the clip applier loaded before she asks.\nKeep the room quiet during the critical view of safety.',
      sample: true, createdAt: ago(30), updatedAt: ago(2),
      checkins: [
        { id: 'sample-c1', at: ago(20), mood: 'calm', patience: 'patient', delays: 'calm', talk: 'needed' },
        { id: 'sample-c2', at: ago(13), mood: 'easygoing', patience: 'patient', delays: 'calm', talk: 'chatty' },
        { id: 'sample-c3', at: ago(6), mood: 'calm', patience: 'okay', delays: 'frustrated', talk: 'needed' },
        { id: 'sample-c4', at: ago(1), mood: 'calm', patience: 'patient', delays: 'calm', talk: 'needed' },
      ],
      history: [
        { at: ago(30), by: 'Sample nurse', created: true },
        { at: ago(2), by: 'Sample nurse', changes: [{ f: 'gloveSize', from: '6.5', to: '7' }, { f: 'music', from: 'Classic rock', to: 'Soft jazz, low volume' }] },
      ],
    });
    for (const tid of ['lap-chole', 'open-inguinal-hernia']) {
      const t = C.STANDARD_CARDS.find(x => x.id === tid);
      const p = Object.assign(fromTemplate(t, gen), { sample: true, createdAt: ago(30), updatedAt: ago(30), history: [{ at: ago(30), by: 'Sample nurse', created: true }] });
      if (tid === 'lap-chole') {
        p.countNote = 'Ports close fast. Start the closing count when the bag comes out.';
        p.updatedAt = ago(1);
        p.history.push({ at: ago(1), by: 'Sample nurse', changes: [{ f: 'countNote', from: '', to: p.countNote }] });
      }
      await saveDoc('procedures', 'sample-' + newId().slice(0, 10), p);
    }
    await saveDoc('surgeons', ortho, {
      name: 'Dr. Alex Sample', specialty: 'Orthopedics', hospital: 'Sample Hospital',
      hand: 'left', side: 'right', pace: 'steady', comms: 'verbal',
      gloveSize: '8', gloveNotes: 'Biogel Ortho, double gloves', gown: 'XL, reinforced',
      roomTemp: '62°F', lighting: 'Full lights', music: 'Classic rock',
      temper: 'business', quizzes: 'often', learners: 'either', anticipate: 'yes', timeout: 'always',
      tips: 'Wants the saw handed with the blade already locked.',
      sample: true, createdAt: stamp, updatedAt: stamp,
    });
    const tka = Object.assign(fromTemplate(C.STANDARD_CARDS.find(x => x.id === 'tka'), ortho), {
      approach: 'robotic', robot: 'Mako (Stryker)',
      vendor: 'Stryker', system: 'Triathlon knee', sizes: 'Femur 4–5, tibia 4, poly 9–11',
      repName: 'Sample rep', repPhone: '(201) 555-0142', repInRoom: 'required',
      loaners: 'Triathlon instrument sets\nMako knee instrument set', loanerNote: 'Loaners must arrive the day before for sterilization.',
      cement: 'Simplex P with Tobramycin', power: 'Stryker System 8, 2 batteries',
      tourniquetPressure: '300 mmHg', esu: 'Cut 30, Coag 30',
      countNote: 'Closes fast once the cement sets. Start the closing count early.',
      sample: true, createdAt: stamp, updatedAt: stamp,
    });
    await saveDoc('procedures', 'sample-' + newId().slice(0, 10), tka);
    toast('Sample cards added');
  } catch (e) { toast(saveError(), true); }
}

/* ---------- Print a procedure card ---------- */
// Regular letter-size paper. The temper face, private tips and time-out rating never print.
const PRINT_FNS = { lab, gloveText, approachText, photoLabel };
let printTitle = null;
let printAuto = false;
function isMobile() { return isIOS() || /android/i.test(navigator.userAgent); }
function printModelFor(pid) {
  const p = state.procedures.get(pid);
  return p ? P.printModel(p, state.surgeons.get(p.surgeonId) || {}, PRINT_FNS) : null;
}
// The browser prints a hidden copy of the card (see #print-root in styles.css).
function fillPrintRoot(m) {
  put($('#print-root'), P.renderPrintDoc(m, h, photoImg));
  document.documentElement.classList.add('has-print');
  if (printTitle == null) printTitle = document.title;
  document.title = P.fileBase(m);   // browsers name a saved PDF after the page title
}
function clearPrintRoot() {
  put($('#print-root'));
  document.documentElement.classList.remove('has-print');
  if (printTitle != null) { document.title = printTitle; printTitle = null; }
}
function photosPending(root) {
  return [...root.querySelectorAll('img')].filter(im => !im.dataset.missing && !(im.complete && im.naturalWidth));
}
function whenLoaded(imgs, ms) {
  return Promise.race([
    Promise.all(imgs.map(im => new Promise(r => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); }))),
    new Promise(r => setTimeout(r, ms)),
  ]);
}
// Photos go into the PDF as JPEGs, at most 1400 px on the long side.
async function photoForPdf(id) {
  const url = await photoURL(id);
  if (!url) return null;
  const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; });
  const w = img.naturalWidth, ht = img.naturalHeight;
  if (!w || !ht) return null;
  const k = Math.min(1, 1400 / Math.max(w, ht));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(ht * k));
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return { data: c.toDataURL('image/jpeg', 0.85), w: c.width, h: c.height };
}
function downloadFile(file) {
  const url = URL.createObjectURL(file);
  const a = h('a', { href: url, download: file.name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function openPrintSheet(pid) {
  const m = printModelFor(pid);
  if (!m) return;
  // The iPhone home-screen app can't print the page itself, so it prints a PDF through the share menu.
  const shareFirst = isIOS() && isStandalone() && !!navigator.canShare;
  const name = P.pdfName(m);
  let pdfFile = null, pdfJob = null, closed = false;
  // The QR code is made on the phone, with no signal needed; the page is redrawn once it's ready.
  const p = state.procedures.get(pid);
  const qrReady = printQR(p, state.surgeons.get(p.surgeonId) || {})
    .then(qr => {
      m.qr = qr;
      if (closed) return;
      put(page, P.renderPrintDoc(m, h, photoImg));
      fillPrintRoot(m);
      fit();
    })
    .catch(() => { /* the card prints without it */ });
  const makePdf = () => {
    if (!pdfJob) {
      pdfJob = qrReady.then(() => P.buildPdf(m, photoForPdf)).then(blob => (pdfFile = new File([blob], name, { type: 'application/pdf' })));
      pdfJob.catch(() => { pdfJob = null; });
    }
    return pdfJob;
  };

  const status = h('p', { class: 'hint print-status', role: 'status' });
  const printBtn = h('button', { class: 'btn btn-primary', type: 'button' }, icon('printer'), 'Print');
  const pdfBtn = h('button', { class: 'btn btn-quiet', type: 'button' }, icon('download'), 'Save as PDF');
  const again = h('button', { class: 'btn btn-primary btn-block', type: 'button', hidden: true }, icon('printer'), 'Open the menu');
  const busy = (on, text) => { printBtn.disabled = on; pdfBtn.disabled = on; status.textContent = text || ''; };

  const share = async file => {
    again.hidden = true;
    try { await navigator.share({ files: [file], title: file.name }); }
    catch (e) {
      if (e && e.name === 'AbortError') return;   // they closed the menu
      if (e && e.name === 'NotAllowedError') { again.hidden = false; status.textContent = 'Your phone needs one more tap.'; again.focus(); return; }
      toast('Couldn’t open the menu. Try Save as PDF.', true);
    }
  };
  const deliver = async () => {
    let file = pdfFile;
    if (!file) {
      busy(true, 'Making the PDF…');
      try { file = await makePdf(); }
      catch (e) { busy(false); toast('Couldn’t make the PDF. Try again.', true); return; }
      busy(false);
      if (closed) return;
    }
    if (isMobile() && navigator.canShare && navigator.canShare({ files: [file] })) await share(file);
    else downloadFile(file);
  };
  again.addEventListener('click', () => { status.textContent = ''; if (pdfFile) share(pdfFile); });
  printBtn.addEventListener('click', async () => {
    if (shareFirst) { deliver(); return; }
    await qrReady;
    if (closed) return;
    const pending = photosPending($('#print-root'));
    if (pending.length) {
      busy(true, 'Loading photos…');
      await whenLoaded(pending, 2500);
      busy(false);
      if (closed) return;
    }
    window.print();
  });
  pdfBtn.addEventListener('click', deliver);

  // Preview: the real letter-size page, shrunk to fit the screen.
  const page = h('div', { class: 'pd-page' }, P.renderPrintDoc(m, h, photoImg));
  const frame = h('div', { class: 'pd-frame' }, page);
  const fit = () => {
    const k = Math.min(1, frame.clientWidth / (page.offsetWidth || 1));
    page.style.transform = k < 1 ? 'scale(' + k + ')' : '';
    const height = Math.ceil(page.offsetHeight * k) + 'px';
    if (frame.style.height !== height) frame.style.height = height;
  };
  const ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
  if (ro) { ro.observe(frame); ro.observe(page); } else window.addEventListener('resize', fit);

  const body = h('div', { class: 'form' },
    h('section', { class: 'group' },
      h('p', null, shareFirst
        ? 'Tap Print, then tap Print again in the menu that opens. You can also save the PDF to Files or send it by email.'
        : 'Prints on regular letter-size paper. Save as PDF makes a file you can email, text or print later.'),
      h('p', { class: 'print-private' }, icon('lock'), 'Left off the printout: temper face, private tips, small talk (hobbies, food, pets), case check-ins and time-out rating.'),
      h('p', { class: 'print-private' }, icon('qr'), 'The QR code at the end lets another nurse scan the paper card into her own OR Mate. Your name isn’t in it.'),
      h('div', { class: 'print-actions' }, printBtn, pdfBtn),
      again, status),
    h('section', { class: 'group' },
      h('h3', { class: 'group-h' }, 'Preview'),
      frame));
  openSheet({
    title: 'Print card', body, viewOnly: true,
    onClose: () => {
      closed = true;
      if (ro) ro.disconnect(); else window.removeEventListener('resize', fit);
      clearPrintRoot();
    },
  });
  fillPrintRoot(m);
  requestAnimationFrame(fit);
  if (isMobile()) makePdf().catch(() => {});   // ready before they tap, so the menu opens on the first tap
}

/* ---------- Settings: install, backup, restore, about ---------- */
let pendingBackup = null;
function openSettings(focusKey) {
  const status = h('p', { class: 'hint', id: 'backup-status' }, state.lastBackup ? 'Last backup: ' + shortDate(state.lastBackup) : 'No backup yet.');
  const saveAgain = h('button', { class: 'btn btn-primary btn-block', type: 'button', hidden: true, onclick: () => shareBackup(pendingBackup, saveAgain, status) }, icon('download'), 'Save the backup file');
  const backupBtn = h('button', { class: 'btn btn-primary btn-block', type: 'button', onclick: () => makeBackup(backupBtn, saveAgain, status) }, icon('download'), 'Back up now');
  const restoreInput = h('input', { type: 'file', accept: 'application/json,.json', id: 'restore-file', class: 'sr-only', tabindex: '-1' });
  const restoreConfirm = h('div', { class: 'danger-confirm', hidden: true });
  restoreInput.addEventListener('change', () => {
    const f = restoreInput.files && restoreInput.files[0];
    restoreInput.value = '';
    if (f) prepareRestore(f, restoreConfirm);
  });
  const installPart = isStandalone() ? null : h('section', { class: 'group' },
    h('h3', { class: 'group-h' }, 'Put it on your home screen'),
    isIOS()
      ? h('ol', { class: 'steps' }, h('li', null, 'Open this page in Safari.'), h('li', null, 'Tap Share. It may be under •••.'), h('li', null, 'Tap Add to Home Screen, then Add.'))
      : installPrompt
        ? h('button', { class: 'btn btn-primary btn-block', type: 'button', onclick: runInstall }, icon('download'), 'Install OR Mate')
        : h('p', { class: 'hint' }, 'Open your browser’s menu and choose Install app or Add to Home Screen.'));
  const body = h('div', { class: 'form' },
    installPart,
    h('section', { class: 'group', id: 'set-me' },
      h('h3', { class: 'group-h' }, 'Your name on changes'),
      h('p', null, 'Saved with every change you make to a card, so everyone who uses these cards can see who changed what. Initials are fine.'),
      nameForm(null, 'set-me-input'),
      h('button', { class: 'btn btn-quiet btn-block', type: 'button', onclick: () => { if (sheetCtl) sheetCtl.close(true); if (state.view.name !== 'changes') go({ name: 'changes' }); } }, icon('clock'), 'See all recent changes')),
    h('section', { class: 'group' },
      h('h3', { class: 'group-h' }, 'Backup'),
      h('p', null, 'Your cards are saved only on this phone. Back up now and then, and keep the file somewhere safe like iCloud Drive, Google Drive or email, so a new phone can get everything back. Once a week, if anything changed, the home screen reminds you.'),
      status, backupBtn, saveAgain,
      h('button', { class: 'btn btn-quiet btn-block', type: 'button', onclick: () => restoreInput.click() }, icon('upload'), 'Restore from a backup file'),
      restoreInput, restoreConfirm),
    notesSettings(),
    h('section', { class: 'group' },
      h('h3', { class: 'group-h' }, 'Privacy'),
      h('p', null, 'OR Mate never asks for patient information. Keep patient names, details and faces out of cards and photos. Temper faces, private tips, small talk (hobbies, food, pets) and case check-ins stay on this phone.'),
      h('a', { class: 'btn btn-quiet btn-block', href: PRIVACY_URL, target: '_blank', rel: 'noopener' }, icon('lock'), 'Read the privacy policy')),
    h('section', { class: 'group' },
      h('h3', { class: 'group-h' }, 'Works without signal'),
      h('p', null, 'Cards, photos and the hospital surgeon lists you’ve opened are saved on this phone, so OR Mate works in the OR even with no signal. Changes you make offline are saved right away.')),
    h('section', { class: 'group' },
      h('h3', { class: 'group-h' }, 'About'),
      h('p', null, 'OR Mate ' + APP_VERSION + '. Preference cards for OR nurses and surgical techs. Standard cards are starting points; always check them against your hospital’s own cards.'),
      h('button', { class: 'btn btn-quiet btn-block', type: 'button', onclick: () => checkForUpdate() }, icon('refresh'), state.updateReady ? 'Update to the new version' : 'Check for a new version')));
  openSheet({ title: 'Settings', body, viewOnly: true, scrollTo: focusKey === 'me' ? 'set-me' : null });
  if (focusKey === 'me') requestAnimationFrame(() => { const el = $('#set-me-input'); if (el) el.focus({ preventScroll: true }); });
}
async function makeBackup(btn, saveAgain, status) {
  btn.disabled = true;
  btn.textContent = 'Preparing…';
  try {
    if (state.storage !== 'device') throw new Error('no-storage');
    const data = await store.exportBackup();
    const name = 'mise-or-backup-' + nowIso().slice(0, 10) + '.json';
    pendingBackup = new File([JSON.stringify(data)], name, { type: 'application/json' });
    await shareBackup(pendingBackup, saveAgain, status);
  } catch (e) {
    toast('Couldn’t make a backup on this device.', true);
  } finally {
    btn.disabled = false;
    put(btn, icon('download'), 'Back up now');
  }
}
async function shareBackup(file, saveAgain, status) {
  if (!file) return;
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'OR Mate backup' });
      await markBackedUp(status, saveAgain);
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      saveAgain.hidden = false;   // The phone needs one more tap to open the share sheet.
    }
    return;
  }
  const url = URL.createObjectURL(file);
  const a = h('a', { href: url, download: file.name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  await markBackedUp(status, saveAgain);
}
async function markBackedUp(status, saveAgain) {
  state.lastBackup = nowIso();
  store.setMeta('lastBackup', state.lastBackup);
  if (status) status.textContent = 'Last backup: ' + shortDate(state.lastBackup);
  if (saveAgain) saveAgain.hidden = true;
  toast('Backup saved');
  refresh();
}
async function prepareRestore(file, box) {
  let parsed;
  try { parsed = store.readBackup(JSON.parse(await file.text())); }
  catch (e) { toast('That file isn’t an OR Mate backup.', true); return; }
  put(box,
    h('p', null, 'Add ' + plural(parsed.surgeons.length, 'surgeon') + ' and ' + plural(parsed.procedures.length, 'card') + ' from this backup? Cards already on this phone stay. Matching cards are replaced with the backup’s version.'),
    h('div', { class: 'confirm-actions' },
      h('button', { type: 'button', class: 'btn btn-sm btn-ghost', onclick: () => { box.hidden = true; } }, 'Cancel'),
      h('button', { type: 'button', class: 'btn btn-sm btn-primary', onclick: () => runRestore(parsed, box) }, 'Restore')));
  box.hidden = false;
}
async function runRestore(parsed, box) {
  try {
    if (state.storage === 'device') {
      await store.importBackup(parsed);
      const [surgeons, procedures, notes] = await Promise.all([store.getAll('surgeons'), store.getAll('procedures'), store.getMeta('hospitalNotes', {})]);
      state.surgeons = new Map(surgeons.map(s => [s.id, s]));
      state.procedures = new Map(procedures.map(p => [p.id, p]));
      if (notes && typeof notes === 'object' && !Array.isArray(notes)) state.hospitalNotes = notes;
    } else {
      parsed.surgeons.forEach(s => state.surgeons.set(s.id, s));
      parsed.procedures.forEach(p => state.procedures.set(p.id, p));
      state.hospitalNotes = Object.assign({}, parsed.hospitalNotes || {}, state.hospitalNotes);
    }
    box.hidden = true;
    refresh();
    toast('Backup restored');
  } catch (e) { toast('Couldn’t restore that backup.', true); }
}

/* ---------- Side menu ---------- */
// Slides in from the left: every place in the app, one tap each.
let menuKeys = null;
let menuTimer = null;
// On iPhones a swipe that starts outside a list, or keeps going past its end, scrolls the page
// behind instead. This stops those swipes; the list itself (scroller) still scrolls normally.
function keepSwipes(el, scroller) {
  let x0 = 0, y0 = 0;
  el.addEventListener('touchstart', e => { if (e.touches.length === 1) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } }, { passive: true });
  el.addEventListener('touchmove', e => {
    if (e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
    if (Math.abs(dx) > Math.abs(dy)) return;   // sideways: not a scroll
    if (!scroller || !scroller.contains(e.target)) { e.preventDefault(); return; }
    const top = scroller.scrollTop <= 0;
    const bottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
    if ((dy > 0 && top) || (dy < 0 && bottom)) e.preventDefault();
  }, { passive: false });
}
function openMenu() {
  const root = $('#menu-root');
  if (!root) return;
  if (root.firstChild) {
    if (root.classList.contains('open')) return;
    clearTimeout(menuTimer);   // still sliding out: finish that first
    root.replaceChildren();
  }
  const pick = fn => () => { closeMenu(); fn(); };
  const item = (ic, label, sub, fn, extra) => h('button', { class: 'menu-item', type: 'button', onclick: pick(fn) },
    h('span', { class: 'menu-ic' + (ic === 'hospitalSign' ? ' menu-ic-red' : ''), 'aria-hidden': 'true' }, icon(ic)),
    h('span', { class: 'menu-txt' }, h('span', { class: 'menu-l' }, label), sub ? h('span', { class: 'menu-s' }, sub) : null),
    extra || null,
    icon('chev'));
  const today = casesOn(dayIso(0)).length, tomorrow = casesOn(dayIso(1)).length;
  const panel = h('div', { class: 'menu', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Menu' },
    h('div', { class: 'menu-head' },
      h('div', { class: 'brand' }, h('span', { class: 'brand-or' }, 'OR'), h('span', null, 'Mate')),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close menu', onclick: () => closeMenu() }, icon('x'))),
    h('nav', { class: 'menu-body', 'aria-label': 'OR Mate' },
      h('div', { class: 'menu-group' },
        item('calendar', 'My cases', [today ? 'Today ' + today : '', tomorrow ? 'Tomorrow ' + tomorrow : ''].filter(Boolean).join(' · ') || 'Line up tomorrow’s cases', () => go({ name: 'cases' })),
        item('surgeon', 'Add a surgeon', 'Then a card for each procedure', () => openSurgeonSheet(null)),
        item('camera', 'Read my notes', 'Snap your notes onto the right cards', () => openNotesSheet()),
        item('hospitalSign', 'Hospital surgeon lists', 'Surgeons and notes for each hospital', () => openSurgeonList()),
        item('qr', 'Add from a link', 'Anything a nurse sent you', () => openPasteSheet()),
        item('scissors', 'Instrument pictures', 'What each instrument looks like', () => openArtGuide())),
      h('div', { class: 'menu-group' },
        item('gear', 'Settings', 'Your name, backup' + (isStandalone() ? '' : ', home screen'), () => openSettings())),
      h('div', { class: 'menu-foot' },
        h('p', { class: 'menu-foot-l' }, icon(state.online ? 'lock' : 'offline'),
          state.online ? 'Saved on this phone. Works without signal.' : 'No signal right now. Your cards still work.'),
        h('p', { class: 'menu-foot-l' }, 'Version ' + APP_VERSION + ' · ',
          h('button', { class: 'foot-link', type: 'button', onclick: () => { closeMenu(true); checkForUpdate(); } }, state.updateReady ? 'Update now' : 'Check for update')))));
  const scrim = h('div', { class: 'menu-scrim', onclick: () => closeMenu() });
  put(root, scrim, panel);
  document.documentElement.classList.add('locked');
  keepSwipes(scrim, null);
  keepSwipes(panel, panel.querySelector('.menu-body'));
  menuKeys = e => {
    if (e.key === 'Escape') { closeMenu(); return; }
    if (e.key !== 'Tab') return;
    // Keep the keyboard inside the menu while it's open.
    const els = [...panel.querySelectorAll('button')];
    const first = els[0], lastEl = els[els.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
    else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
  };
  document.addEventListener('keydown', menuKeys);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    root.classList.add('open');
    const first = panel.querySelector('.menu-item');
    if (first) first.focus({ preventScroll: true });
  }));
}
function closeMenu(instant) {
  const root = $('#menu-root');
  if (!root || !root.firstChild) return;
  if (menuKeys) document.removeEventListener('keydown', menuKeys);
  menuKeys = null;
  root.classList.remove('open');
  const done = () => {
    root.replaceChildren();
    if (!$('#sheet-root').firstChild && !$('#lb-root').firstChild) document.documentElement.classList.remove('locked');
    const btn = $('#menu-btn');
    if (btn && !$('#sheet-root').firstChild && document.activeElement === document.body) btn.focus({ preventScroll: true });
  };
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (instant || reduce) done(); else { clearTimeout(menuTimer); menuTimer = setTimeout(done, 220); }
}

/* ---------- Toast ---------- */
let toastTimer = null;
function toast(msg, isError) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.toggle('is-error', !!isError);
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, isError ? 4500 : 2200);
}

/* ---------- Offline support and updates ---------- */
let wantReload = false;
function applyUpdate() {
  if (!state.updateReady) return;
  wantReload = true;
  state.updateReady.postMessage({ type: 'SKIP_WAITING' });
}
let swReg = null;
let shownAt = Date.now();   // when the app was last opened or came back to the screen
// Nothing half-done on screen: no form, menu or photo open.
function calmScreen() { return !sheetCtl && !$('#menu-root').firstChild && !$('#lb-root').firstChild; }
// A new version that arrives right after the app opens is put in straight away: the page reloads
// on the same screen. Later, it waits for the Update button, so nobody loses what they're doing.
function updateArrived(w) {
  state.updateReady = w;
  if (Date.now() - shownAt < 20000 && calmScreen()) { applyUpdate(); return; }
  refresh();
}
async function checkForUpdate() {
  if (state.updateReady) { applyUpdate(); return; }
  if (!swReg) { toast('You have version ' + APP_VERSION + '.'); return; }
  toast('Checking for a new version…');
  try { await swReg.update(); }
  catch (e) { toast('Couldn’t check right now. Try again when you have signal.', true); return; }
  const w = swReg.installing || swReg.waiting;
  if (!w) { toast('You have the newest version (' + APP_VERSION + ').'); return; }
  const take = () => { state.updateReady = w; applyUpdate(); };
  if (w.state === 'installed') { take(); return; }
  toast('Getting the new version…');
  w.addEventListener('statechange', () => {
    if (w.state === 'installed') take();
    else if (w.state === 'redundant') toast('The update didn’t finish. Try again when you have signal.', true);
  });
}
function setupServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (location.protocol !== 'https:' && !local) return;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (wantReload) location.reload(); });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    swReg = reg;
    const watch = w => {
      if (!w) return;
      w.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) updateArrived(w);
      });
    };
    if (reg.waiting && navigator.serviceWorker.controller) updateArrived(reg.waiting);
    reg.addEventListener('updatefound', () => watch(reg.installing));
    // Coming back to the app (from another app, or reopened from the app switcher) looks for a new version.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      shownAt = Date.now();
      if (state.updateReady && calmScreen()) { applyUpdate(); return; }
      reg.update().catch(() => {});
    });
  }).catch(() => { /* works without offline support */ });
}

/* ---------- Start ---------- */
function start() {
  const fab = $('#fab');
  put(fab, icon('plus'), 'Add surgeon');
  fab.addEventListener('click', () => openSurgeonSheet(null));
  const fabNotes = $('#fab-notes');
  put(fabNotes, icon('camera'), h('span', { class: 'fab-l' }, 'Read notes'));
  fabNotes.setAttribute('aria-label', 'Read my notes');
  fabNotes.addEventListener('click', () => openNotesSheet());
  window.addEventListener('scroll', updateBarScrolled, { passive: true });
  // No signal in the OR is normal: everything is saved on the phone. Home just says "Offline".
  const net = () => { const on = navigator.onLine !== false; if (on !== state.online) { state.online = on; paintCount(); } };
  window.addEventListener('online', net);
  window.addEventListener('offline', net);
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; refresh(); });
  window.addEventListener('appinstalled', () => { installPrompt = null; refresh(); });
  // Printing from the browser's own menu on a procedure card prints the paper version too.
  window.addEventListener('beforeprint', () => {
    if ($('#print-root').firstChild || state.view.name !== 'procedure') return;
    const m = printModelFor(state.view.id);
    if (!m) return;
    fillPrintRoot(m);
    printAuto = true;
  });
  window.addEventListener('afterprint', () => { if (printAuto) { printAuto = false; clearPrintRoot(); } });
  // Opened from a shared link (a card, or a day's cases): show home, then open it once the cards are loaded.
  const shared = SH.codeFrom(location.hash);
  if (shared) pendingShare = shared;
  history.replaceState({ depth: 0 }, '', shared ? location.pathname + location.search : location.href);
  lastURL = location.href;
  lastState = history.state;
  window.addEventListener('hashchange', () => {
    const code = SH.codeFrom(location.hash);
    if (!code) return;
    history.replaceState({ depth: 0 }, '', location.pathname + location.search);
    show({ name: 'home' }, 0);
    if (state.ready) openShared(code); else pendingShare = code;
  });
  state.view = parseRoute();
  mount();
  boot();
  setupServiceWorker();
}
start();
