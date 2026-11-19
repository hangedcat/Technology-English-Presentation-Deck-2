'use strict';
/* =====================================================================
   Kit2D — flat SVG drawing helpers of the VR deck.  One global: Kit2D.  Documented in docs/KIT.md.
   Every function is Kit2D.fn(parent, {options}) and draws into an SVG group (usually the group an item() returns); (x, y) is the centre
   unless stated.  Icons are flat filled shapes with 4 px round-cap strokes in a 48 x 48 box, so they all weigh the same.
   ===================================================================== */
const Kit2D = (() => {
  /* ---------------- icon data: parts of [kind, path] in a 48 x 48 box ----------------
     'f' fill (nonzero), 'e' fill (even-odd: sub-paths punch holes), 's' 4 px round stroke.  Optional 3rd item t = [tx, ty, scale]. */
  const c = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
  const rr = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
  const poly = pts => 'M' + pts.map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L') + 'z';
  const star = (n, ro, ri, cx = 24, cy = 24, rot = -Math.PI / 2) => poly(Array.from({length: n * 2}, (_, i) => { const a = rot + i * Math.PI / n, r = i % 2 ? ri : ro; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }));
  const gear = () => { const pts = []; for (let k = 0; k < 8; k++) for (const [da, r] of [[-.2, 15], [-.12, 20], [.12, 20], [.2, 15]]) { const a = (k + .5 * 0) * Math.PI / 4 + da; pts.push([24 + r * Math.cos(a), 24 + r * Math.sin(a)]); } return poly(pts); };
  const EYE = [['e', 'M3 24Q24 5 45 24Q24 43 3 24z' + c(24, 24, 9) + c(24, 24, 4)]];
  const EAR = [['s', 'M31 9C21 4 12 12 14 23C15 29 20 30 20 36C20 41 26 42 29 38'], ['s', 'M22 19C22 14 28 13 29 18C30 22 25 23 25 27']];
  const ICON = {
    eye: EYE, ear: EAR,
    nose: [['s', 'M24 7C22 17 18 25 13 31C11 36 17 40 24 37C31 40 37 36 35 31C30 25 26 17 24 7z'], ['f', c(19, 32, 2.2)], ['f', c(29, 32, 2.2)]],
    hand: [['f', rr(11, 8, 6, 24, 3) + rr(18, 4, 6, 28, 3) + rr(25, 5, 6, 27, 3) + rr(32, 10, 6, 22, 3) + rr(10, 24, 28, 18, 8) + 'M10 29L3 21C2 19 4 17 6 18L15 26z']],
    tongue: [['e', 'M10 12H38V22C38 35 31 43 24 43C17 43 10 35 10 22z' + rr(22.2, 22, 3.6, 12, 1.8)], ['s', 'M6 10H42']],
    brain: [['s', 'M24 9C18 4 8 7 8 17C3 19 3 29 8 32C8 39 17 42 24 38C31 42 40 39 40 32C45 29 45 19 40 17C40 7 30 4 24 9z'], ['s', 'M24 9V38'], ['s', 'M15 17C18 18 20 21 18 25'], ['s', 'M33 17C30 18 28 21 30 25'], ['s', 'M14 31C17 30 20 32 20 35'], ['s', 'M34 31C31 30 28 32 28 35']],
    body: [['f', c(24, 9, 6) + rr(14, 18, 20, 18, 8) + rr(6, 19, 7, 19, 3.5) + rr(35, 19, 7, 19, 3.5) + rr(15, 31, 8, 14, 4) + rr(25, 31, 8, 14, 4)]],
    headset: [['e', rr(4, 15, 40, 21, 8) + rr(9, 20, 30, 11, 4)], ['s', 'M12 15C12 7 36 7 36 15']],
    tv: [['s', rr(5, 12, 38, 26, 5)], ['s', 'M15 44H33M24 38V44'], ['s', 'M15 4L24 12L33 4'], ['f', rr(11, 18, 20, 14, 2)]],
    book: [['s', 'M24 12C18 7 10 7 5 9V39C10 37 18 37 24 41C30 37 38 37 43 39V9C38 7 30 7 24 12zM24 12V41']],
    chip: [['s', rr(11, 11, 26, 26, 3)], ['f', rr(18, 18, 12, 12, 2)], ['s', 'M18 5V11M24 5V11M30 5V11M18 37V43M24 37V43M30 37V43M5 18H11M5 24H11M5 30H11M37 18H43M37 24H43M37 30H43']],
    image: [['s', rr(5, 8, 38, 32, 5)], ['f', c(16, 19, 4)], ['f', 'M8 36L19 24L27 32L33 26L41 35V37H8z']],
    signal: [['f', rr(5, 30, 7, 12, 2) + rr(16, 22, 7, 20, 2) + rr(27, 14, 7, 28, 2) + rr(38, 6, 6, 36, 2)]],
    'price-tag': [['s', 'M8 6H25L43 24L25 42L6 23V8z'], ['f', c(16, 16, 3.4)]],
    'heart-plus': [['e', 'M24 42C8 30 3 22 3 15C3 9 8 5 13 5C18 5 22 8 24 12C26 8 30 5 35 5C40 5 45 9 45 15C45 22 40 30 24 42z' + rr(21.5, 14, 5, 17, 1.2) + rr(15.5, 20, 17, 5, 1.2)]],
    plane: [['f', 'M24 3C26 3 27.5 5 27.5 8V18L44 28V33L27.5 28V38L33 42V45L24 43L15 45V42L20.5 38V28L4 33V28L20.5 18V8C20.5 5 22 3 24 3z']],
    gear: [['e', gear() + c(24, 24, 7)]],
    controller: [['e', 'M12 12H36C43 12 47 21 47 30C47 37 42 39 39 36C36 33 35 31 32 31H16C13 31 12 33 9 36C6 39 1 37 1 30C1 21 5 12 12 12z' + 'M13 16h4v3h3v4h-3v3h-4v-3h-3v-4h3z' + c(33, 19, 2.4) + c(39, 24, 2.4)]],
    mouse: [['s', rr(13, 5, 22, 38, 11)], ['s', 'M24 5V19M13 19H35']],
    footprint: [['f', 'M19 12C25 10 29 16 28 24C27 30 25 33 22 34C17 35 13 31 14 25C14 19 14 14 19 12z' + c(30, 10, 2.8) + c(35, 14, 2.4) + c(38, 19, 2.2) + 'M17 37C21 36 25 38 25 41C25 45 20 46 17 44C14 42 14 38 17 37z']],
    'sound-rings': [['f', c(11, 24, 4)], ['s', 'M19 17C22 21 22 27 19 31'], ['s', 'M26 11C32 18 32 30 26 37'], ['s', 'M33 5C43 15 43 33 33 43']],
    speaker: [['f', 'M5 18H13L25 7V41L13 30H5z'], ['s', 'M31 17C34 21 34 27 31 31'], ['s', 'M37 11C43 18 43 30 37 37']],
    scalpel: [['f', 'M5 43L9 30L15 36z'], ['f', 'M12 32L35 9C38 6 42 6 44 8C46 11 46 14 43 17L20 40z']],
    shield: [['e', 'M24 4L41 10V24C41 34 34 41 24 45C14 41 7 34 7 24V10z' + 'M15 24L18 21L22 25L31 14L34 17L22 31z']],
    dial: [['s', c(24, 26, 17)], ['s', 'M24 26L33 14'], ['f', c(24, 26, 3.6)], ['s', 'M7 26H10M38 26H41M24 9V12']],
    stop: [['e', 'M16 4H32L44 16V32L32 44H16L4 32V16z' + rr(14, 20.5, 20, 7, 2)]],
    'loop-arrows': [['s', 'M40 20A16 16 0 0 0 11 14'], ['s', 'M10 5V14H19'], ['s', 'M8 28A16 16 0 0 0 37 34'], ['s', 'M38 43V34H29']],
    check: [['s', 'M9 25L20 36L40 12']],
    cross: [['s', 'M11 11L37 37M37 11L11 37']],
    warning: [['e', 'M24 4L45 41H3z' + rr(22, 16, 4, 14, 2) + c(24, 35.5, 2.6)]],
    lightbulb: [['f', 'M24 4C15 4 10 11 10 18C10 24 14 27 17 31V35H31V31C34 27 38 24 38 18C38 11 33 4 24 4z'], ['s', 'M19 41H29M21 45H27']],
    cloud: [['f', 'M13 38C5 38 3 29 10 27C9 18 19 13 24 19C27 11 39 13 39 22C46 22 47 38 39 38z']],
    star: [['f', star(5, 21, 9)]],
    kid: [['f', c(24, 13, 7.5) + c(14, 12, 2.8) + c(34, 12, 2.8) + rr(15, 22, 18, 14, 7) + rr(8, 24, 5.5, 11, 2.7) + rr(34.5, 24, 5.5, 11, 2.7) + rr(17, 33, 5.5, 11, 2.7) + rr(25.5, 33, 5.5, 11, 2.7)]],
    adult: [['f', c(24, 8, 5.6) + rr(14, 16, 20, 18, 8) + rr(6, 17, 6.5, 19, 3.2) + rr(35.5, 17, 6.5, 19, 3.2) + rr(15, 30, 8, 15, 3.5) + rr(25, 30, 8, 15, 3.5)]],
    door: [['s', rr(11, 5, 26, 38, 2)], ['f', c(31, 25, 2.6)], ['s', 'M4 43H44']],
    wallet: [['s', 'M8 13L33 8V13'], ['s', rr(5, 13, 38, 27, 5)], ['e', rr(29, 22, 14, 10, 3) + c(35, 27, 2)]],
    'coin-stack': [['s', 'M8 11A16 5.5 0 1 0 40 11A16 5.5 0 1 0 8 11zM8 11V19A16 5.5 0 0 0 40 19V11'], ['s', 'M8 19V27A16 5.5 0 0 0 40 27V19'], ['s', 'M8 27V35A16 5.5 0 0 0 40 35V27']],
    cake: [['s', rr(7, 24, 34, 19, 3)], ['s', 'M7 31C11 36 15 27 19 31C23 36 27 27 31 31C35 36 39 27 41 31'], ['s', 'M24 14V24'], ['f', 'M24 4C27 7 27.5 11 24 11C20.5 11 21 7 24 4z']],
    ice: [['s', 'M24 5L41 14V32L24 43L7 32V14z'], ['s', 'M7 14L24 23L41 14M24 23V43']],
    flame: [['e', 'M24 3C26 13 38 18 38 30C38 38 32 45 24 45C16 45 10 38 10 30C10 24 14 20 16 16C18 20 20 22 22 22C22 16 22 10 24 3z' + 'M24 28C28 32 30 34 30 38C30 41 27 42 24 42C21 42 18 41 18 38C18 34 22 32 24 28z']],
    pillow: [['e', 'M5 12C16 7 32 7 43 12C45 20 45 28 43 36C32 41 16 41 5 36C3 28 3 20 5 12z' + c(10, 16, 1.8) + c(38, 16, 1.8) + c(10, 32, 1.8) + c(38, 32, 1.8)]],
    stone: [['e', 'M5 34C3 24 11 12 22 9C33 7 43 15 43 28C43 38 37 42 24 42C14 42 7 40 5 34z' + c(17, 28, 2.2) + c(31, 21, 2.6) + c(30, 33, 1.8)]],
    capsule: [['e', rr(15, 3, 18, 42, 9) + rr(15, 22.5, 18, 3, 0)]],
    tyre: [['e', c(24, 24, 20) + c(24, 24, 11)], ['f', c(24, 24, 4)], ['s', 'M24 13V20M24 28V35M13 24H20M28 24H35']],
    spark: [['f', star(8, 22, 8)]],
    'fuel-can': [['e', rr(7, 13, 28, 32, 4) + rr(13, 19, 16, 8, 2)], ['f', 'M29 13L35 5H43V11L36 13z']],
    document: [['s', 'M11 4H29L38 13V44H11zM29 4V13H38'], ['s', 'M17 24H32M17 31H32M17 38H26']],
    lock: [['e', rr(8, 21, 32, 23, 4) + c(24, 31, 3) + rr(22.5, 32, 3, 7, 1.2)], ['s', 'M15 21V14C15 5 33 5 33 14V21']],
    magnifier: [['s', c(20, 20, 13)], ['s', 'M30 30L43 43']],
    rewind: [['f', 'M24 8L4 24L24 40zM44 8L24 24L44 40z']],
    bag: [['e', 'M8 15H40L43 44H5z' + c(17, 22, 2.2) + c(31, 22, 2.2)], ['s', 'M16 18V13C16 3 32 3 32 13V18']],
    question: [['s', 'M15 16C15 6 33 6 33 16C33 24 24 25 24 33'], ['f', c(24, 41, 3.2)]],
    target: [['s', c(24, 24, 18)], ['s', c(24, 24, 9)], ['f', c(24, 24, 3)]],
    plus: [['s', 'M24 8V40M8 24H40']],
    'arrow-right': [['s', 'M6 24H40M28 11L41 24L28 37']],
    ear2: EAR
  };
  /* composite icon: an eye and an ear side by side (the part-4 panel) */
  ICON['eye-ear'] = EYE.map(p => [p[0], p[1], [-1, 6, .6]]).concat(EAR.map(p => [p[0], p[1], [20, 0, .86]]));
  const ICONS = Object.keys(ICON).filter(k => k !== 'ear2');

  /* drawIcon(ctx, name, cx, cy, size, color): the same icon on a canvas 2D context (used by the 3D VR-home panels) */
  function drawIcon(ctx, name, cx, cy, size, color) {
    const parts = ICON[name]; if (!parts) return;
    const k = size / 48;
    ctx.save(); ctx.translate(cx - 24 * k, cy - 24 * k); ctx.scale(k, k);
    ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [kind, d, t] of parts) {
      ctx.save(); if (t) { ctx.translate(t[0], t[1]); ctx.scale(t[2], t[2]); }
      const p = new Path2D(d);
      if (kind === 's') ctx.stroke(p); else ctx.fill(p, kind === 'e' ? 'evenodd' : 'nonzero');
      ctx.restore();
    }
    ctx.restore();
  }
  /* icon(parent, name, {x, y, s = 1, color = C.ink, w = 4}) — 48 x 48 at s = 1 (s = 3 → 144 px) */
  function icon(parent, name, {x = 0, y = 0, s = 1, color = C.ink, w = 4} = {}) {
    const parts = ICON[name]; if (!parts) throw new Error('Kit2D.icon: unknown icon ' + name);
    const g = el('g', {transform: `translate(${x - 24 * s} ${y - 24 * s}) scale(${s})`}, parent);
    for (const [kind, d, t] of parts) {
      const p = el('path', {d}, t ? el('g', {transform: `translate(${t[0]} ${t[1]}) scale(${t[2]})`}, g) : g);
      if (kind === 's') paint(p, {stroke: color, w}); else { p.style.fill = color; if (kind === 'e') p.setAttribute('fill-rule', 'evenodd'); }
    }
    return g;
  }

  /* ---------------- the five senses ---------------- */
  const SENSES = {sight: ['eye', C.sight, '視覺', '看'], sound: ['ear', C.sound, '聽覺', '聽'], smell: ['nose', C.smell, '嗅覺', '聞'], touch: ['hand', C.body, '觸覺', '摸'], taste: ['tongue', C.taste, '味覺', '嚐']};
  /* sense(g, 'sight'|'sound'|'smell'|'touch'|'taste', {x, y, s = 1, labels = true, dim = false}): the icon in its sense colour, with 視覺 / 看 below */
  function sense(parent, name, {x = 0, y = 0, s = 1, labels = true, dim = false} = {}) {
    const [ic, col, zh, verb] = SENSES[name], g = el('g', {}, parent), color = dim ? C.line : col;
    icon(g, ic, {x, y, s: 3.4 * s, color, w: 3.4});
    if (labels) {
      text(g, zh, {x, y: y + 108 * s, size: 46 * s, weight: 700, fill: dim ? C.muted : C.ink});
      text(g, verb, {x, y: y + 158 * s, size: 40 * s, weight: 700, fill: color});
    }
    return g;
  }

  /* ---------------- textbook marks ---------------- */
  /* term(g, {en, zh, mark, x, y, size = 44, anchor = 'middle'|'start'|'end', page = false, plain = false, zhSize}) — the textbook's marks:
       mark = a NUMBER  → vocabulary: the English in green (C.vocab; --page-green when page: true) with the number as a superscript, e.g. stereoscopic¹
       mark = a LETTER  → terminology: a highlighter swipe draws left → right behind the English, plus the letter as a superscript, e.g. wired glove ᵇ
       mark = null, plain: true → a highlight swipe with no letter (a term that is not in the glossary).
     zh is appended as 「 · zh」 in plain ink.  Put it in an item(): the swipe draws when the item appears.  Returns the group (.w = total width). */
  function term(parent, {en, zh = '', mark = null, x = 0, y = 0, size = 44, anchor = 'middle', page = false, plain = false, zhSize = null, delay = 250} = {}) {
    const g = el('g', {}, parent), inner = el('g', {}, g);
    const isNum = typeof mark === 'number', isLetter = typeof mark === 'string' && mark !== '', hl = isLetter || plain;
    const ink = page ? C.pageInk : C.ink;
    const sw = hl ? paint(el('rect', {rx: 6, class: 'swipe'}, inner), {fill: page ? C.pageHl : C.hl}) : null;
    if (sw) sw.style.transitionDelay = delay + 'ms';
    const t1 = text(inner, en, {x: 0, y: 0, size, anchor: 'start', font: 'en', weight: isNum ? 600 : 500, fill: isNum ? (page ? C.pageGreen : C.vocab) : (hl ? C.onHl : ink)});
    let w = t1.getComputedTextLength();
    if (isNum || isLetter) {
      const t2 = text(inner, String(mark), {x: w + 3, y: -size * .34, size: size * .56, anchor: 'start', font: 'en', weight: 700, fill: isNum ? (page ? C.pageGreen : C.vocab) : (hl ? C.onHl : ink)});
      w += 3 + t2.getComputedTextLength() + 2;
    }
    if (sw) { sw.setAttribute('x', -10); sw.setAttribute('y', -size * .62); sw.setAttribute('width', w + 20); sw.setAttribute('height', size * 1.24); }
    let total = w;
    if (zh) {
      const zs = zhSize || size * .86, pad = hl ? 22 : 0;
      const t3 = text(inner, ' · ' + zh, {x: w + pad, y: 0, size: zs, anchor: 'start', weight: 700, fill: ink});
      total = w + pad + t3.getComputedTextLength();
    }
    const dx = anchor === 'middle' ? -total / 2 : anchor === 'end' ? -total : 0;
    g.setAttribute('transform', `translate(${x + dx} ${y})`);
    g.w = total;
    return g;
  }

  /* meter(g, {n = 5, filled = 0, color, x, y, w = 300, h = 28, gap = 8, step = 120, delay = 0}) — qualitative segments, NO digits; (x, y) = left end of the centre line.
     The filled segments fade in one by one `step` ms apart when the item appears.  Returns the group. */
  function meter(parent, {n = 5, filled = 0, color = C.render, x = 0, y = 0, w = 300, h = 28, gap = 8, step = 120, delay = 0} = {}) {
    const g = el('g', {}, parent), sw = (w - gap * (n - 1)) / n;
    for (let i = 0; i < n; i++) {
      const r = paint(el('rect', {x: x + i * (sw + gap), y: y - h / 2, width: sw, height: h, rx: 6}, g), {fill: C.line});
      if (i < filled) {
        const f = paint(el('rect', {x: x + i * (sw + gap), y: y - h / 2, width: sw, height: h, rx: 6, class: 'cell'}, g), {fill: color});
        f.style.transitionDelay = (delay + i * step) + 'ms';
      }
    }
    return g;
  }

  /* card(g, {x, y, w, h, front(g), back(g), flipAt, fill, stroke}) — a card that flips (squash-turns) when the beat reaches flipAt.
     front / back are functions drawing into a group whose origin is the card centre.  Returns {g, set(flipped)}; with flipAt it is automatic (also on back / still). */
  function card(parent, {x = 0, y = 0, w = 300, h = 400, front = null, back = null, flipAt = null, fill = C.paper, stroke = C.line, r = 20} = {}) {
    const g = el('g', {transform: `translate(${x} ${y})`, class: 'kc'}, parent);
    const mk = (cls, fn) => { const f = el('g', {class: cls}, g); paint(el('rect', {x: -w / 2, y: -h / 2, width: w, height: h, rx: r}, f), {fill, stroke, w: 4}); if (fn) fn(el('g', {}, f)); return f; };
    mk('kc-front', front); mk('kc-back', back);
    const api = {g, set(on) { g.classList.toggle('flipped', !!on); }};
    if (flipAt != null) beatHooks.push(bt => api.set(bt >= flipAt));
    return api;
  }

  /* bubble(g, {x, y, w, h, text, size = 40, kind = 'speech'|'thought', tail = 'left'|'right'|'down'|'none', fill, stroke, color, sw}) — (x, y) = centre of the body; returns the group (.w .h) */
  function bubble(parent, {x = 800, y = 450, w = null, h = null, text: str = '', size = 40, kind = 'speech', tail = 'left', fill = C.paper, stroke = C.line, color = C.ink, sw = 4, font = null, weight = 700} = {}) {
    const g = el('g', {}, parent), body = el('g', {}, g);
    const t = text(g, str, {x, y, size, fill: color, weight, font});
    const tw = str ? t.getComputedTextLength() : 0;
    w = w || tw + size * 1.4; h = h || size * 2; g.w = w; g.h = h;
    const x0 = x - w / 2, y0 = y - h / 2, r = Math.min(h / 2, 34);
    let tailD = '';
    if (kind === 'speech') {
      if (tail === 'left') tailD = `M${x0 + 4} ${y0 + h - r * .7}L${x0 - 26} ${y0 + h + 14}L${x0 + r * 1.3} ${y0 + h - 2}z`;
      else if (tail === 'right') tailD = `M${x0 + w - 4} ${y0 + h - r * .7}L${x0 + w + 26} ${y0 + h + 14}L${x0 + w - r * 1.3} ${y0 + h - 2}z`;
      else if (tail === 'down') tailD = `M${x - 16} ${y0 + h - 2}L${x - 4} ${y0 + h + 30}L${x + 18} ${y0 + h - 2}z`;
    }
    paint(el('rect', {x: x0, y: y0, width: w, height: h, rx: r}, body), {fill, stroke, w: sw});
    if (tailD) { paint(el('path', {d: tailD}, body), {fill, stroke, w: sw}); paint(el('path', {d: `M${x0 + w * .02} ${y0 + h}h${w * .96}`}, body), {stroke: fill, w: sw + 1, cap: 'butt'}); }
    if (kind === 'thought') {
      const sx = tail === 'right' ? 1 : -1, bx = x + sx * (w / 2 - 24), by = y0 + h;
      [[0, 22, 11], [sx * 14, 46, 7], [sx * 24, 64, 4]].forEach(([dx, dy, rr2]) => paint(el('circle', {cx: bx + dx, cy: by + dy - 8, r: rr2}, body), {fill, stroke, w: sw - 1}));
    }
    g.insertBefore(body, t);
    return g;
  }

  /* stamp(g, str, {x, y, size = 64, color = C.body, rot = -8}) — double-border rubber stamp; put it in item({cls: 'stamp'}) for the thud.  Returns .w .h */
  function stamp(parent, str, {x = 0, y = 0, size = 64, color = C.body, rot = -8} = {}) {
    const g = el('g', {transform: `rotate(${rot} ${x} ${y})`}, parent);
    const t = text(g, str, {x, y, size, weight: 900, fill: color});
    const w = t.getComputedTextLength() + 56, h = size * 1.6;
    const r1 = paint(el('rect', {x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 12}, g), {stroke: color, w: 5});
    const r2 = paint(el('rect', {x: x - w / 2 + 9, y: y - h / 2 + 9, width: w - 18, height: h - 18, rx: 7}, g), {stroke: color, w: 2});
    g.w = w; g.h = h;
    return g;
  }
  /* sourceTag(g, str, {x, y, anchor = 'start'|'middle'|'end', size = 22}) — the small source / term tag pill in --muted */
  function sourceTag(parent, str, {x = 0, y = 0, anchor = 'start', size = 22} = {}) {
    const g = el('g', {}, parent), t = text(g, str, {x: 0, y: 0, size, fill: C.muted, anchor: 'start', weight: 500});
    const w = t.getComputedTextLength(), px = size * .6, h = size * 1.7, dx = anchor === 'middle' ? -(w + 2 * px) / 2 : anchor === 'end' ? -(w + 2 * px) : 0;
    const r = paint(el('rect', {x: dx, y: -h / 2, width: w + 2 * px, height: h, rx: h / 2}, g), {fill: 'none', stroke: C.line, w: 2});
    t.setAttribute('x', dx + px); g.insertBefore(r, t); g.setAttribute('transform', `translate(${x} ${y})`); g.w = w + 2 * px;
    return g;
  }
  /* badge(g, {x, y, r = 28, kind = 'check'|'cross'|'warn', color}) — a round tick / cross badge (✓ is --safe, ✕ is --body by default) */
  function badge(parent, {x = 0, y = 0, r = 28, kind = 'check', color = null} = {}) {
    const col = color || (kind === 'check' ? C.safe : C.body), g = el('g', {transform: `translate(${x} ${y})`}, parent);
    paint(el('circle', {r}, g), {fill: col});
    const k = r / 28;
    if (kind === 'check') paint(el('path', {d: `M${-12 * k} ${1 * k}L${-4 * k} ${9 * k}L${13 * k} ${-9 * k}`}, g), {stroke: C.bg, w: 5 * k + 1});
    else if (kind === 'cross') paint(el('path', {d: `M${-10 * k} ${-10 * k}L${10 * k} ${10 * k}M${10 * k} ${-10 * k}L${-10 * k} ${10 * k}`}, g), {stroke: C.bg, w: 5 * k + 1});
    else { paint(el('path', {d: `M0 ${-11 * k}V${4 * k}`}, g), {stroke: C.bg, w: 5 * k + 1}); paint(el('circle', {cy: 11 * k, r: 3 * k}, g), {fill: C.bg}); }
    return g;
  }

  /* ---------------- figures and marks used by several scenes ---------------- */
  /* picto(g, {x, y, h = 140, kind = 'adult'|'kid', color = C.ink, headset = false}) — pictogram person; (x, y) = FEET */
  function picto(parent, {x = 0, y = 0, h = 140, kind = 'adult', color = C.ink, headset = false} = {}) {
    const s = h / 48, g = el('g', {}, parent);
    icon(g, kind, {x, y: y - h / 2, s, color});
    if (headset) {
      const hy = kind === 'kid' ? y - h * .73 : y - h * .82;
      paint(el('rect', {x: x - 8.5 * s, y: hy - 3 * s, width: 17 * s, height: 6.4 * s, rx: 2.6 * s}, g), {fill: C.bg, stroke: color, w: 2.4 * s});
    }
    return g;
  }
  /* dim(g, {x, y1, y2, label, color = C.render, size = 80, side = 'right'|'left', capW = 26}) — a vertical dimension line with end ticks and a label (open·1: 「100 層」) */
  function dim(parent, {x = 0, y1 = 0, y2 = 600, label = '', color = C.render, size = 80, side = 'right', capW = 28, w = 5} = {}) {
    const g = el('g', {}, parent);
    paint(el('path', {d: `M${x} ${y1}V${y2}`}, g), {stroke: color, w});
    paint(el('path', {d: `M${x - capW / 2} ${y1}h${capW}M${x - capW / 2} ${y2}h${capW}`}, g), {stroke: color, w});
    paint(el('path', {d: `M${x} ${y1 + 2}l-12 22h24zM${x} ${y2 - 2}l-12 -22h24z`}, g), {fill: color});
    if (label) text(g, label, {x: x + (side === 'right' ? 28 : -28), y: (y1 + y2) / 2, size, weight: 900, fill: color, anchor: side === 'right' ? 'start' : 'end'});
    return g;
  }
  /* tremor(g, {x, y, n = 3, color = C.body, s = 1, dir = 1}) — coral tremor ticks "(( ((" beside a trembling body part */
  function tremor(parent, {x = 0, y = 0, n = 3, color = C.body, s = 1, dir = 1} = {}) {
    const g = el('g', {transform: `translate(${x} ${y}) scale(${dir * s} ${s})`}, parent);
    for (let i = 0; i < n; i++) paint(el('path', {d: `M${10 + i * 15} -${12 + i * 3}Q${18 + i * 15} 0 ${10 + i * 15} ${12 + i * 3}`}, g), {stroke: color, w: 5});
    return g;
  }
  /* crack(g, {x1, y1, x2, y2, color = C.body, w = 8, n = 7}) — a jagged line (seeded: the same every time) */
  function crack(parent, {x1 = 0, y1 = 0, x2 = 0, y2 = 600, color = C.body, w = 8, n = 7, amp = 26} = {}) {
    const pts = [`${x1} ${y1}`]; let s = 3;
    for (let i = 1; i < n; i++) { s = (s * 16807) % 2147483647; const jit = ((s / 2147483647) - .5) * 2 * amp, t = i / n; pts.push(`${x1 + (x2 - x1) * t + (Math.abs(x2 - x1) < Math.abs(y2 - y1) ? jit : 0)} ${y1 + (y2 - y1) * t + (Math.abs(x2 - x1) < Math.abs(y2 - y1) ? 0 : jit)}`); }
    pts.push(`${x2} ${y2}`);
    return paint(el('path', {d: 'M' + pts.join('L'), class: 'draw'}, parent), {stroke: color, w});
  }
  /* brainLine(g, {x, y, s = 1, color = C.render, w}) — the big --render line-drawn brain (open·4); body(g, {x, y, s, color, tremor}) — the --body silhouette.  ~ 2 x 2 units at s = 100 px */
  function brainLine(parent, {x = 0, y = 0, s = 6, color = C.render, w = 3.2} = {}) { return icon(parent, 'brain', {x, y, s, color, w}); }
  function bodyFigure(parent, {x = 0, y = 0, s = 6, color = C.body} = {}) { return icon(parent, 'body', {x, y, s, color}); }

  return {ICONS, ICON, SENSES, icon, drawIcon, sense, term, meter, card, bubble, stamp, sourceTag, badge, picto, dim, tremor, crack, brainLine, bodyFigure};
})();
