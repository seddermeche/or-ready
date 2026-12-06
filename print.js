// OR Ready printing: turns a procedure card into regular letter-size pages.
// The same content goes to the browser's print and to a PDF (made with jsPDF),
// so it also prints from the iPhone home-screen app through the share menu.
// Private things (temper face, private tips, time-out rating) are never printed.
// A QR code at the end lets another nurse scan the paper card into her own OR Ready.

import { lines } from './smart.js';

export function fmtDate(d) {
  try { return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); }
  catch (e) { return ''; }
}

/* ---------- What goes on the page ---------- */
// f = { lab, gloveText, approachText, photoLabel } from the app, so labels match the screen.
export function printModel(p, s, f) {
  const rows = pairs => pairs.filter(([, v]) => v);
  const listsOf = groups => groups.map(([title, text]) => ({ title, items: lines(text) })).filter(l => l.items.length);
  const sections = [];

  // The surgeon's habits. Temper, private tips and the time-out rating are left out on purpose.
  const surgeon = rows([
    ['Gloves', [f.gloveText(s.gloveSize), s.gloveNotes].filter(Boolean).join(' · ')],
    ['Gown', s.gown],
    ['Dominant hand', s.hand ? f.lab('hand', s.hand) + '-handed' : ''],
    ['Stands', s.side ? 'Patient’s ' + f.lab('side', s.side).toLowerCase() + ' side' : ''],
    ['Pace', f.lab('pace', s.pace)],
    ['Talks with', s.comms === 'both' ? 'Hand signals and verbal' : f.lab('comms', s.comms)],
    ['Room temperature', s.roomTemp],
    ['Lighting', s.lighting],
    ['Music', s.music],
    ['Asks the team questions', f.lab('quizzes', s.quizzes)],
    ['PAs & residents', f.lab('learners', s.learners)],
    ['Next step before asking', s.anticipate === 'yes' ? 'Yes, have it ready' : s.anticipate === 'no' ? 'No, waits to ask' : ''],
  ]);
  if (surgeon.length) sections.push({ title: 'Surgeon', rows: surgeon, cols: 2 });   // short answers, two per line

  const setup = rows([['Positioning', p.positioning], ['Skin prep', p.prep], ['Dressings', p.dressings]]);
  if (setup.length) sections.push({ title: 'Setup', rows: setup });

  const trays = listsOf([['Trays', p.trays], ['Must-have instruments', p.instruments], ['Have in the room (hold)', p.hold]]);
  if (trays.length) sections.push({ title: 'Trays & instruments', lists: trays });

  const rep = [p.repName, p.repPhone, p.repInRoom ? f.lab('repInRoom', p.repInRoom) : ''].filter(Boolean).join(' · ');
  const implants = rows([['Company', p.vendor], ['Implant system', p.system], ['Usual sizes', p.sizes], ['Cement', p.cement], ['Vendor rep', rep], ['Loaner note', p.loanerNote]]);
  const loaners = listsOf([['Loaner trays', p.loaners]]);
  if (implants.length || loaners.length) sections.push({ title: 'Implants & vendor', rows: implants, lists: loaners });

  const carm = p.cArm ? [f.lab('cArm', p.cArm), p.cArmSide ? 'comes in from the ' + f.lab('cArmSide', p.cArmSide).toLowerCase() : '', p.cArmMonitor ? 'monitor: ' + p.cArmMonitor : ''].filter(Boolean).join(', ') : '';
  const tourniquet = [f.lab('tourniquet', p.tourniquet), p.tourniquetPressure].filter(Boolean).join(' · ');
  const equipment = rows([['Power', p.power], ['C-arm', carm], ['Tourniquet', tourniquet], ['Bovie', p.esu]]);
  const machines = listsOf([['Machines & extras', p.machines]]);
  if (equipment.length || machines.length) sections.push({ title: 'Equipment & settings', rows: equipment, lists: machines });

  const sutures = listsOf([['Sutures', p.sutures], ['Medications on the field', p.meds]]);
  if (sutures.length) sections.push({ title: 'Sutures & meds', lists: sutures });

  const handling = (p.specimenHandling || []).map(v => f.lab('handling', v)).filter(Boolean).join(', ');
  const specimen = rows([['Expected specimen', p.specimen], ['Send', handling], ['Specimen notes', p.specimenNotes], ['Count note', p.countNote]]);
  if (specimen.length) sections.push({ title: 'Specimen & count', rows: specimen });

  if (p.notes) sections.push({ title: 'Notes', text: p.notes });

  return {
    procedure: p.name || 'Procedure',
    surgeon: s.name || '',
    subtitle: [s.name, s.specialty, s.hospital].filter(Boolean).join(' · '),
    approach: f.approachText(p),
    glove: f.gloveText(s.gloveSize),
    sample: !!(p.sample || s.sample),
    printed: new Date(),
    sections,
    photos: (p.photos || []).map(id => ({ id, label: f.photoLabel ? f.photoLabel(p, id) : '' })),
  };
}

export function fileBase(m) {
  return ['OR Ready', m.surgeon, m.procedure].filter(Boolean).join(' - ')
    .replace(/[\\/:*?"<>|#%]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
}
export function pdfName(m) { return fileBase(m) + '.pdf'; }

const FOOT = 'Made with OR Ready. Always check it against your hospital’s own card. Never add patient information.';

/* ---------- The QR code on the paper ---------- */
// The app adds m.qr = { cells: ['0110…', …], kind: 'card' | 'app' } once the code is made.
// 'card' opens this card in another nurse's OR Ready (the same link as Share card, without the
// sender's name); 'app' just opens OR Ready, for a card too long for one code.
const QR_TEXT = {
  card: ['Get this card on your phone', 'Point your phone camera at the code. It opens this card in OR Ready, free, with no sign-up.'],
  app: ['Get OR Ready', 'Point your phone camera at the code to get OR Ready, free, with no sign-up. This card is too long for one code, so ask for the link to get the card itself.'],
};
const QR_SMALL = 'Only the clinical card is in the code: no temper face, private tips, photos or names.';
// Width in points, with the white border: big enough for a phone camera to read off paper.
export function qrPoints(cells) { return Math.min(216, Math.max(108, (cells.length + 8) * 1.6)); }
export function qrSvg(cells) {
  const n = cells.length, q = 4, size = n + q * 2;
  let d = '';
  cells.forEach((row, r) => { for (let c = 0; c < n; c++) if (row[c] === '1') d += 'M' + (c + q) + ' ' + (r + q) + 'h1v1h-1z'; });
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + ' ' + size + '" shape-rendering="crispEdges">' +
    '<rect width="' + size + '" height="' + size + '" fill="#fff"/><path d="' + d + '" fill="#0E1A33"/></svg>';
}
function qrBlock(m, h) {
  const [title, text] = QR_TEXT[m.qr.kind] || QR_TEXT.card;
  const pt = qrPoints(m.qr.cells);
  return h('section', { class: 'pd-qr' },
    h('img', { class: 'pd-qr-img', src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(qrSvg(m.qr.cells)), alt: 'QR code: ' + title, style: 'width:' + pt + 'pt;height:' + pt + 'pt' }),
    h('div', { class: 'pd-qr-txt' },
      h('p', { class: 'pd-qr-h' }, title),
      h('p', null, text),
      m.qr.kind === 'card' ? h('p', { class: 'pd-qr-small' }, QR_SMALL) : null));
}

/* ---------- The page, as HTML (the preview, and what the browser prints) ---------- */
// h = the app's element helper; photoImg(id, alt) returns an <img> that loads the photo.
export function renderPrintDoc(m, h, photoImg) {
  const kv = (rows, cols) => {
    const trs = [];
    for (let i = 0; i < rows.length; i += cols) trs.push(h('tr', null, rows.slice(i, i + cols).map(([k, v]) => [h('th', { scope: 'row' }, k), h('td', null, v)])));
    return h('table', { class: 'pd-kv' + (cols === 2 ? ' two' : '') }, h('tbody', null, trs));
  };
  return h('article', { class: 'pd' },
    h('header', { class: 'pd-head' },
      h('div', { class: 'pd-head-txt' },
        h('p', { class: 'pd-brand' }, 'OR Ready · Preference card' + (m.sample ? ' · Sample' : '')),
        h('h1', { class: 'pd-title' }, m.procedure),
        m.subtitle ? h('p', { class: 'pd-sub' }, m.subtitle) : null,
        h('p', { class: 'pd-meta' }, [m.approach, 'Printed ' + fmtDate(m.printed)].filter(Boolean).join(' · '))),
      m.glove ? h('div', { class: 'pd-glove' }, h('b', null, m.glove), h('small', null, 'Gloves')) : null),
    m.sections.map(sec => h('section', { class: 'pd-sec' },
      h('h2', { class: 'pd-h' }, sec.title),
      sec.rows && sec.rows.length ? kv(sec.rows, sec.cols || 1) : null,
      (sec.lists || []).map(l => h('div', { class: 'pd-list' },
        h('h3', { class: 'pd-h3' }, l.title, h('span', null, ' (' + l.items.length + ')')),
        h('ul', { class: 'pd-check' + (l.items.length >= 3 ? ' two' : '') }, l.items.map(it => h('li', null, it))))),
      sec.text ? h('p', { class: 'pd-text' }, sec.text) : null)),
    m.photos.length ? h('section', { class: 'pd-sec' },
      h('h2', { class: 'pd-h' }, 'Setup photos'),
      h('div', { class: 'pd-ph-grid' }, m.photos.map((ph, i) => h('div', { class: 'pd-ph' },
        photoImg(ph.id, ph.label || 'Setup photo ' + (i + 1)),
        ph.label ? h('p', { class: 'pd-ph-cap' }, ph.label) : null)))) : null,
    m.qr ? qrBlock(m, h) : null,
    h('footer', { class: 'pd-foot' }, FOOT));
}

/* ---------- The page, as a PDF ---------- */
let loading = null;
export function loadJsPDF() {
  if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = 'vendor/jspdf.umd.min.js';
    tag.onload = () => (window.jspdf && window.jspdf.jsPDF ? resolve(window.jspdf.jsPDF) : reject(new Error('jspdf-missing')));
    tag.onerror = () => { tag.remove(); reject(new Error('jspdf-load')); };
    document.head.append(tag);
  });
  loading.catch(() => { loading = null; });
  return loading;
}

// The PDF's built-in fonts only cover Western characters, so swap the rest for plain ones.
export function safe(text) {
  return String(text == null ? '' : text)
    .replace(/[‘’‚′]/g, '\'')
    .replace(/[“”„″]/g, '"')
    .replace(/[‐-―−]/g, '-')
    .replace(/…/g, '...')
    .replace(/[•‣◦]/g, '·')
    .replace(/[   ]/g, ' ')
    .replace(/[^\u0009\u000A\u000D -~ -ÿ]/g, '');
}

// Navy ink with a pink accent, like the app.
const INK = [14, 26, 51], GRAY = [72, 84, 111], LIGHT = [94, 106, 132], ACCENT = [28, 51, 102], RULE = [214, 220, 231], PINK = [216, 27, 96];

// getPhoto(id) resolves to { data: 'data:image/jpeg;base64,…', w, h } or null.
export async function buildPdf(m, getPhoto) {
  const JsPDF = await loadJsPDF();
  const doc = new JsPDF({ unit: 'pt', format: 'letter', compress: true });
  doc.setLineHeightFactor(1.3);
  doc.setProperties({ title: fileBase(m), subject: 'Surgeon preference card', creator: 'OR Ready' });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
  const M = 42, CW = W - 2 * M, BOTTOM = H - M - 16;
  const lh = size => size * 1.3;
  let y = M;
  const font = (style, size, color) => { doc.setFont('helvetica', style); doc.setFontSize(size); doc.setTextColor(color[0], color[1], color[2]); };
  const wrap = (text, width) => doc.splitTextToSize(safe(text), width);
  const ensure = need => { if (y + need > BOTTOM) { doc.addPage(); y = M; } };
  const put = (txt, x, top, opts) => doc.text(txt, x, top, Object.assign({ baseline: 'top' }, opts || {}));

  // Header, with the glove size up front like the app.
  const headW = m.glove ? CW - 84 : CW;
  font('bold', 8.5, LIGHT);
  put(safe('OR READY · PREFERENCE CARD' + (m.sample ? ' · SAMPLE' : '')), M, y, { charSpace: 0.6 });
  y += 16;
  font('bold', 22, INK);
  const title = wrap(m.procedure, headW);
  put(title, M, y);
  y += title.length * lh(22);
  if (m.subtitle) { font('normal', 12, GRAY); const sub = wrap(m.subtitle, headW); put(sub, M, y); y += sub.length * lh(12); }
  font('normal', 10, LIGHT);
  const meta = wrap([m.approach, 'Printed ' + fmtDate(m.printed)].filter(Boolean).join(' · '), headW);
  put(meta, M, y + 2);
  y += meta.length * lh(10) + 2;
  if (m.glove) {
    const bx = W - M - 70;
    doc.setFillColor(PINK[0], PINK[1], PINK[2]);
    doc.roundedRect(bx, M, 70, 62, 8, 8, 'F');
    font('bold', 30, [255, 255, 255]);
    put(safe(m.glove), bx + 35, M + 9, { align: 'center' });
    font('bold', 7.5, [255, 255, 255]);
    put('GLOVES', bx + 35, M + 46, { align: 'center', charSpace: 1 });
    y = Math.max(y, M + 66);
  }
  y += 8;
  doc.setDrawColor(PINK[0], PINK[1], PINK[2]);
  doc.setLineWidth(1.6);
  doc.line(M, y, W - M, y);
  y += 16;

  // A section title never sits alone at the bottom of a page.
  const sectionHead = (text, need) => {
    ensure(28 + (need || 24));
    font('bold', 9.5, ACCENT);
    put(safe(text).toUpperCase(), M, y, { charSpace: 0.7 });
    y += 13;
    doc.setDrawColor(RULE[0], RULE[1], RULE[2]);
    doc.setLineWidth(0.75);
    doc.line(M, y, W - M, y);
    y += 8;
  };
  const LABEL_W = 138;
  const row = (k, v) => {
    font('bold', 10.5, INK);
    const val = wrap(v, CW - LABEL_W);
    font('normal', 9.5, GRAY);
    const key = wrap(k, LABEL_W - 12);
    const height = Math.max(val.length * lh(10.5), key.length * lh(9.5));
    ensure(height + 4);
    put(key, M, y + 1);
    font('bold', 10.5, INK);
    put(val, M + LABEL_W, y);
    y += height + 5;
  };
  // Two label/value pairs side by side, for short answers.
  const HALF = (CW - 18) / 2, PAIR_LABEL_W = 104;
  const rowPair = pairs => {
    const cells = pairs.map(([k, v]) => {
      font('bold', 10.5, INK);
      const val = wrap(v, HALF - PAIR_LABEL_W);
      font('normal', 9.5, GRAY);
      const key = wrap(k, PAIR_LABEL_W - 8);
      return { key, val, height: Math.max(val.length * lh(10.5), key.length * lh(9.5)) };
    });
    const height = Math.max(...cells.map(c => c.height));
    ensure(height + 4);
    cells.forEach((c, i) => {
      const x = M + i * (HALF + 18);
      font('normal', 9.5, GRAY);
      put(c.key, x, y + 1);
      font('bold', 10.5, INK);
      put(c.val, x + PAIR_LABEL_W, y);
    });
    y += height + 5;
  };
  const checkItem = (x, top, textLines) => {
    doc.setDrawColor(GRAY[0], GRAY[1], GRAY[2]);
    doc.setLineWidth(0.9);
    doc.rect(x, top + 1.5, 9, 9);
    font('normal', 10.5, INK);
    put(textLines, x + 16, top);
  };
  const list = l => {
    ensure(34);
    font('bold', 10.5, INK);
    const head = safe(l.title);
    put(head, M, y);
    const headW2 = doc.getTextWidth(head);
    font('normal', 10.5, LIGHT);
    put('  (' + l.items.length + ')', M + headW2, y);
    y += 16;
    const two = l.items.length >= 3;
    const colW = two ? (CW - 18) / 2 : CW;
    font('normal', 10.5, INK);
    const blocks = l.items.map(it => { const ls = wrap(it, colW - 18); return { ls, height: ls.length * lh(10.5) + 5 }; });
    for (let i = 0; i < blocks.length; i += two ? 2 : 1) {
      const a = blocks[i], b = two ? blocks[i + 1] : null;
      const height = Math.max(a.height, b ? b.height : 0);
      ensure(height);
      checkItem(M, y, a.ls);
      if (b) checkItem(M + colW + 18, y, b.ls);
      y += height;
    }
    y += 6;
  };
  const paragraph = text => {
    font('normal', 10.5, INK);
    for (const part of String(text).split('\n')) {
      for (const ln of wrap(part || ' ', CW)) { ensure(lh(10.5)); put(ln, M, y); y += lh(10.5); }
    }
  };

  for (const sec of m.sections) {
    sectionHead(sec.title);
    const rows = sec.rows || [];
    if (sec.cols === 2) { for (let i = 0; i < rows.length; i += 2) rowPair(rows.slice(i, i + 2)); }
    else for (const [k, v] of rows) row(k, v);
    for (const l of (sec.lists || [])) list(l);
    if (sec.text) paragraph(sec.text);
    y += 8;
  }

  if (m.photos.length) {
    const photos = [];
    for (const it of m.photos) {
      try { const ph = await getPhoto(it.id); if (ph) photos.push(Object.assign({ label: it.label || '' }, ph)); }
      catch (e) { /* skip that photo */ }
    }
    if (photos.length) {
      const gap = 10, boxW = (CW - 2 * gap) / 3, boxH = boxW * 0.75;
      const capH = photos.some(ph => ph.label) ? 14 : 0;   // room for "Back table", "Mayo stand"… under each photo
      const rowH = boxH + capH;
      sectionHead('Setup photos', rowH);
      photos.forEach((ph, i) => {
        const col = i % 3;
        if (col === 0) { if (i > 0) y += rowH + gap; ensure(rowH + gap); }
        const k = Math.min(boxW / ph.w, boxH / ph.h);
        const w = ph.w * k, hgt = ph.h * k;
        const x0 = M + col * (boxW + gap);
        doc.addImage(ph.data, 'JPEG', x0 + (boxW - w) / 2, y + (boxH - hgt) / 2, w, hgt);
        if (ph.label) {
          font('bold', 8.5, GRAY);
          put(safe(ph.label), x0 + boxW / 2, y + boxH + 3, { align: 'center' });
        }
      });
      y += rowH + gap + 6;
    }
  }

  // The QR code, drawn as squares so it stays sharp at any printer's resolution.
  if (m.qr) {
    const [title, text] = QR_TEXT[m.qr.kind] || QR_TEXT.card;
    const cells = m.qr.cells, n = cells.length;
    const size = qrPoints(cells), unit = size / (n + 8), x0 = M + 4 * unit;
    ensure(size + 12);
    y += 6;
    doc.setFillColor(INK[0], INK[1], INK[2]);
    // Runs of dark squares in each row, then thin strips where a row's dark squares touch the next
    // row's: without them, PDF viewers can show hairline gaps that a phone camera trips over.
    const fillRuns = (dark, draw) => {
      for (let c = 0; c < n; c++) {
        if (!dark(c)) continue;
        let end = c;
        while (end + 1 < n && dark(end + 1)) end++;
        draw(c, end - c + 1);
        c = end;
      }
    };
    const seam = Math.min(0.4, unit / 4);
    cells.forEach((row, r) => {
      fillRuns(c => row[c] === '1', (c, w) => doc.rect(x0 + c * unit, y + (r + 4) * unit, w * unit, unit, 'F'));
      if (r + 1 < n) fillRuns(c => row[c] === '1' && cells[r + 1][c] === '1', (c, w) => doc.rect(x0 + c * unit, y + (r + 5) * unit - seam, w * unit, 2 * seam, 'F'));
    });
    const tx = M + size + 6, tw = CW - size - 6;
    let ty = y + 4 * unit;
    font('bold', 13, INK);
    const head = wrap(title, tw);
    put(head, tx, ty);
    ty += head.length * lh(13) + 3;
    font('normal', 10.5, GRAY);
    const body = wrap(text, tw);
    put(body, tx, ty);
    ty += body.length * lh(10.5) + 5;
    if (m.qr.kind === 'card') { font('normal', 8.5, LIGHT); put(wrap(QR_SMALL, tw), tx, ty); }
    y += size;
  }

  font('normal', 8.5, LIGHT);
  const foot = wrap(FOOT, CW);
  ensure(foot.length * lh(8.5) + 6);
  put(foot, M, y + 4);

  // Running footer on every page: whose card it is, and page numbers.
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    font('normal', 8, LIGHT);
    const label = wrap(['OR Ready', m.surgeon, m.procedure].filter(Boolean).join(' · '), CW - 80);
    put(label.length > 1 ? label[0] + '...' : label[0], M, H - M + 2);
    put('Page ' + i + ' of ' + pages, W - M, H - M + 2, { align: 'right' });
  }
  return doc.output('blob');
}
