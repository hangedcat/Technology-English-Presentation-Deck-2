'use strict';
/* =====================================================================
   KeyPoint — the textbook page that ends every part.  One global: KeyPoint.  Documented in docs/KIT.md.
   KeyPoint.page({lead, beats, kp}):
     lead  = global beat of the lead-in: the scene dims to ~15 % and the paper page slides up (ribbon 「課本重點」, running head, Part badge)
     beats = one global beat per quote segment, in order (KEYPOINTS[kp].segs.length of them): the sentence appears phrase by phrase, its marks are drawn
     kp    = index into KEYPOINTS (js/content.js)
   Earlier segments stay on the page, a little dimmed, so the whole sentence is there at the end.  The page leaves on the beat after the last one.
   Everything is derived from the beat number, so back / jump / ?still all work.
   ===================================================================== */
const KeyPoint = (() => {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  /* split a segment into reading phrases: after commas and semicolons, and long runs at a conjunction / preposition near the middle */
  function phrases(str) {
    const out = []; let s = 0;
    for (let i = 0; i < str.length; i++) if ((str[i] === ',' || str[i] === ';') && str[i + 1] === ' ') { out.push([s, i + 1]); s = i + 2; }
    out.push([s, str.length]);
    const res = [];
    for (const [a, b] of out) {
      if (b - a <= 62) { res.push([a, b]); continue; }
      const seg = str.slice(a, b), mid = (b - a) / 2; let best = -1, bd = 1e9;
      const re = / (?=(?:due|that|which|driven|as|and|by|to|from|with|particularly|made|may|seems|have|has|is|are|can)\b)/g; let m;
      while ((m = re.exec(seg))) { const d = Math.abs(m.index - mid); if (d < bd) { bd = d; best = m.index; } }
      if (best < 0) { const sp = seg.indexOf(' ', Math.floor(mid)); best = sp < 0 ? -1 : sp; }
      if (best < 0) res.push([a, b]); else { res.push([a, a + best]); res.push([a + best + 1, b]); }
    }
    return res;
  }
  function segHtml(seg, marks, bolds, idx) {
    const ann = [];
    for (const m of marks) { const i = seg.indexOf(m.t); if (i >= 0) ann.push({s: i, e: i + m.t.length, kind: typeof m.m === 'number' ? 'vm' : 'tm', mark: m.m}); }
    for (const t of bolds) { const i = seg.indexOf(t); if (i >= 0) ann.push({s: i, e: i + t.length, kind: 'b'}); }
    const ph = phrases(seg), n = ph.length, step = Math.min(.26, 2 / Math.max(1, n));
    let html = '';
    ph.forEach(([a, b], pi) => {
      let inner = '', cut = [a, b];
      for (const x of ann) { if (x.s > a && x.s < b) cut.push(x.s); if (x.e > a && x.e < b) cut.push(x.e); }
      cut = [...new Set(cut)].sort((p, q) => p - q);
      for (let k = 0; k < cut.length - 1; k++) {
        const s0 = cut[k], e0 = cut[k + 1]; let t = esc(seg.slice(s0, e0));
        const here = ann.filter(x => x.s <= s0 && x.e >= e0);
        for (const x of here) {
          const last = x.e === e0;
          if (x.kind === 'b') t = `<b>${t}</b>`;
          else if (x.kind === 'vm') t = `<span class="vm">${t}${last ? `<sup>${x.mark}</sup>` : ''}</span>`;
          else t = `<span class="tm">${t}${last ? `<sup>${x.mark}</sup>` : ''}</span>`;
        }
        inner += t;
      }
      html += `<span class="ph" style="--d:${(pi * step).toFixed(2)}s;--md:${(pi * step + .35).toFixed(2)}s">${inner}${pi < n - 1 ? ' ' : ''}</span>`;
    });
    return `<span class="seg" data-i="${idx}">${html}</span>`;
  }
  function page({lead, beats, kp}) {
    const K = KEYPOINTS[kp];
    if (!K) throw new Error('KeyPoint.page: no KEYPOINTS[' + kp + ']');
    if (K.segs.length !== beats.length) console.warn(`[KeyPoint] KEYPOINTS[${kp}] has ${K.segs.length} segments but ${beats.length} beats were given`);
    const veil = document.createElement('div'); veil.className = 'kp-veil';
    const pg = document.createElement('div'); pg.className = 'kp-page';
    /* one row per segment: English on the left, its Chinese translation (KEYPOINTS[kp].zh) on the right */
    const segs = K.segs.map((s, i) => segHtml(s, K.marks || [], K.bold || [], i) + `<span class="seg zh" data-i="${i}"><span class="ph" style="--d:.2s">${esc((K.zh || [])[i] || '')}</span></span>`).join('');
    pg.innerHTML = `<div class="kp-ribbon">課本重點</div><div class="kp-head"><span>${esc(UNIT)}</span><span class="kp-part">Part ${K.part}</span></div><div class="kp-body"><div class="kp-text">${segs}</div></div>`;
    stage.appendChild(veil); stage.appendChild(pg);
    const tx = pg.querySelector('.kp-text'), segEls = [...pg.querySelectorAll('.seg')];
    /* biggest type that lets the whole sentence fit the page (measured once, fonts are loaded) */
    const fit = () => {
      let fs = 60; tx.style.setProperty('--kpfs', fs + 'px');
      while (fs > 28 && tx.scrollHeight > 790 - 104 - 56 + 2) { fs -= 1; tx.style.setProperty('--kpfs', fs + 'px'); }
    };
    fit();
    const last = Math.max(...beats);
    beatHooks.push(bt => {
      const on = bt >= lead && bt <= last;
      veil.classList.toggle('on', on); pg.classList.toggle('on', on);
      segEls.forEach(el2 => {
        const i = +el2.dataset.i, shown = bt >= beats[i], old = i + 1 < beats.length && bt >= beats[i + 1];
        el2.classList.toggle('old', shown && old);
        el2.querySelectorAll('.ph').forEach(p => p.classList.toggle('in', shown));
      });
    });
    return {veil, page: pg};
  }
  return {page, phrases};
})();
