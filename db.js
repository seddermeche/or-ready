// OR Mate storage: everything is saved on this phone in IndexedDB.
// Stores: surgeons, procedures, photos (image bytes), meta (small settings).

const DB_NAME = 'or-ready';
const DB_VERSION = 1;
let opening = null;

export function openDB() {
  if (opening) return opening;
  opening = new Promise((resolve, reject) => {
    if (!('indexedDB' in self)) { reject(new Error('no-indexeddb')); return; }
    let req;
    try { req = indexedDB.open(DB_NAME, DB_VERSION); } catch (e) { reject(e); return; }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('surgeons')) db.createObjectStore('surgeons', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('procedures')) db.createObjectStore('procedures', { keyPath: 'id' }).createIndex('surgeonId', 'surgeonId');
      if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('blocked'));
  });
  opening.catch(() => { opening = null; });
  return opening;
}

const asPromise = req => new Promise((resolve, reject) => {
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
const finished = t => new Promise((resolve, reject) => {
  t.oncomplete = () => resolve();
  t.onerror = () => reject(t.error);
  t.onabort = () => reject(t.error || new Error('aborted'));
});

export async function getAll(store) {
  const db = await openDB();
  return asPromise(db.transaction(store).objectStore(store).getAll());
}
export async function get(store, key) {
  const db = await openDB();
  return asPromise(db.transaction(store).objectStore(store).get(key));
}
export async function put(store, value) {
  const db = await openDB();
  const t = db.transaction(store, 'readwrite');
  t.objectStore(store).put(value);
  return finished(t);
}
export async function putMany(store, values) {
  const db = await openDB();
  const t = db.transaction(store, 'readwrite');
  const s = t.objectStore(store);
  for (const v of values) s.put(v);
  return finished(t);
}
export async function remove(store, key) {
  const db = await openDB();
  const t = db.transaction(store, 'readwrite');
  t.objectStore(store).delete(key);
  return finished(t);
}

/* ---------- Settings ---------- */
export async function getMeta(key, fallback) {
  try { const row = await get('meta', key); return row ? row.value : fallback; }
  catch (e) { return fallback; }
}
export function setMeta(key, value) { return put('meta', { key, value }).catch(() => {}); }

/* ---------- Photos (kept as bytes, which every browser can store) ---------- */
export async function savePhoto(id, blob) {
  const data = await blob.arrayBuffer();
  await put('photos', { id, type: blob.type || 'image/jpeg', data, createdAt: new Date().toISOString() });
}
export async function loadPhoto(id) {
  const row = await get('photos', id);
  if (!row) return null;
  return new Blob([row.data], { type: row.type || 'image/jpeg' });
}
export function deletePhoto(id) { return remove('photos', id).catch(() => {}); }

/* ---------- Backup and restore ---------- */
function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let out = '';
  for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(out);
}
function fromBase64(text) {
  const bin = atob(text);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

export async function exportBackup() {
  const [surgeons, procedures, photos, hospitalNotes] = await Promise.all([getAll('surgeons'), getAll('procedures'), getAll('photos'), getMeta('hospitalNotes', {})]);
  return {
    app: 'OR Ready',   // the backup format's name: kept from before the app was renamed (Mise OR, now OR Mate)
    format: 1,
    exportedAt: new Date().toISOString(),
    surgeons,
    procedures,
    photos: photos.map(p => ({ id: p.id, type: p.type, createdAt: p.createdAt, data: toBase64(p.data) })),
    hospitalNotes: hospitalNotes && typeof hospitalNotes === 'object' && !Array.isArray(hospitalNotes) ? hospitalNotes : {},
  };
}

export function readBackup(json) {
  if (!json || json.app !== 'OR Ready' || !Array.isArray(json.surgeons) || !Array.isArray(json.procedures)) {
    throw new Error('not-a-backup');
  }
  const okId = x => x && typeof x.id === 'string' && x.id.length > 0 && x.id.length < 200;
  const notes = {};
  const raw = json.hospitalNotes && typeof json.hospitalNotes === 'object' && !Array.isArray(json.hospitalNotes) ? json.hospitalNotes : {};
  for (const [hid, n] of Object.entries(raw)) {
    if (!/^[a-z0-9-]{2,90}$/.test(hid) || !n || typeof n !== 'object') continue;
    const str = v => (typeof v === 'string' ? v.slice(0, 4000) : '');
    notes[hid] = { hid, name: str(n.name), phones: str(n.phones), places: str(n.places), more: str(n.more), updatedAt: str(n.updatedAt), by: str(n.by), from: str(n.from) };
  }
  return {
    surgeons: json.surgeons.filter(okId),
    procedures: json.procedures.filter(okId),
    photos: (Array.isArray(json.photos) ? json.photos : []).filter(p => okId(p) && typeof p.data === 'string'),
    hospitalNotes: notes,
  };
}

export async function importBackup(parsed) {
  await putMany('surgeons', parsed.surgeons);
  await putMany('procedures', parsed.procedures);
  for (const p of parsed.photos) {
    await put('photos', { id: p.id, type: p.type || 'image/jpeg', createdAt: p.createdAt || new Date().toISOString(), data: fromBase64(p.data) });
  }
  // Hospital notes: lines from the backup join the ones already on this phone.
  const incoming = parsed.hospitalNotes || {};
  if (Object.keys(incoming).length) {
    const have = await getMeta('hospitalNotes', {});
    const next = Object.assign({}, have && typeof have === 'object' && !Array.isArray(have) ? have : {});
    const join = (a, b) => {
      const out = String(a || '').split('\n').map(x => x.trim()).filter(Boolean);
      const seen = new Set(out.map(x => x.toLowerCase()));
      for (const l of String(b || '').split('\n').map(x => x.trim()).filter(Boolean)) if (!seen.has(l.toLowerCase())) { out.push(l); seen.add(l.toLowerCase()); }
      return out.join('\n');
    };
    for (const [hid, n] of Object.entries(incoming)) {
      const cur = next[hid];
      next[hid] = cur ? Object.assign({}, cur, { phones: join(cur.phones, n.phones), places: join(cur.places, n.places), more: join(cur.more, n.more) }) : n;
    }
    await setMeta('hospitalNotes', next);
  }
}
