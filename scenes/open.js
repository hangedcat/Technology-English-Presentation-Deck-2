'use strict';
/* 開場（7 個 beat）：戴上頭戴裝置 → 站在一百層高的塔上（線框「渲染」成真）→ 腳發抖 → 其實在教室裡（幻覺破掉）
   → 頭腦知道是假的、身體不相信 → 題目 → VR 首頁（五個部分） */
section('open', NOTES_BY_SECTION.open, (b) => {
  const clamp = (v, a = 0, c = 1) => Math.min(c, Math.max(a, v));
  const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const FULL = {x: 0, y: 0, w: 1600, h: 900};

  /* ============ open·0 (b): the headset turns to face us and glides forward until its visor fills the stage ============ */
  view3d(Object.assign({}, FULL, {from: b, to: b + 1,
    model: v => Kit3D.prop(v, 'headset', {floor: false}),
    at: k => k < b ? Kit3D.params('headset', {yaw: .85, pitch: .16, dist: 3.4, ty: .02, glow: .3})
                   : Kit3D.params('headset', {yaw: 0, pitch: 0, dist: .5, ty: 0, glow: .5}),
    dur: {yaw: 2.1, pitch: 2.1, dist: 2.3, ty: 2.1, glow: 1.5}}));

  /* ============ inside the headset: a dark frame with two lens windows (SVG, above the 3D) ============ */
  const LX = [480, 1120], LY = 450, R0 = 330;
  const lensG = item({from: b, to: b + 2, top: true, delay: 1500, cls: 'fade'});
  const mask = el('mask', {id: 'lensMask', maskUnits: 'userSpaceOnUse', x: -200, y: -200, width: 2000, height: 1300}, defs);
  paint(el('rect', {x: -200, y: -200, width: 2000, height: 1300}, mask), {fill: '#fff'});
  const holes = LX.map(cx => paint(el('circle', {cx, cy: LY, r: R0}, mask), {fill: '#000'}));
  const grad = el('radialGradient', {id: 'lensRim', cx: .5, cy: .5, r: .5}, defs);
  [[0, 0], [.74, 0], [.93, .55], [1, .96]].forEach(([o, a]) => { const s = el('stop', {offset: o}, grad); s.style.stopColor = 'var(--visor)'; s.style.stopOpacity = a; });
  const frame = paint(el('rect', {x: -200, y: -200, width: 2000, height: 1300, mask: 'url(#lensMask)'}, lensG), {fill: C.visor});
  const inner = LX.map(cx => paint(el('circle', {cx, cy: LY, r: R0}, lensG), {fill: C.paper}));
  /* a faint reflection arc on each lens, so "still dark inside" reads as glass */
  const rims = LX.map(cx => paint(el('circle', {cx, cy: LY, r: R0}, lensG), {fill: 'url(#lensRim)'}));
  const setLens = r => { [...holes, ...inner, ...rims].forEach(c => c.setAttribute('r', r)); inner.forEach(c => { c.style.opacity = r > 700 ? 0 : .7; }); };
  let lt = 0;
  beatHooks.push((bt, pb, dir, still) => {
    cancelAnimationFrame(lt);
    if (still || STILL || dir <= 0 || bt < b + 1 || bt > b + 1) { setLens(bt >= b + 1 ? 1700 : R0); return; }
    setLens(R0);
    const t0 = performance.now();
    const step = now => { const u = clamp((now - t0 - 1000) / 1100); setLens(R0 + (1700 - R0) * easeIO(u)); if (u < 1) lt = requestAnimationFrame(step); };
    lt = requestAnimationFrame(step);
  });

  /* ============ open·1–open·3 (b+1 … b+3): the tower plank; open·4 dims it ============ */
  const ledgeView = view3d(Object.assign({}, FULL, {from: b + 1, to: b + 5, op: {[b + 4]: .1},
    model: v => Kit3D.ledge(v),
    at: k => {
      if (k <= b) return Kit3D.params('ledge', {cam: 0, real: 0});
      if (k === b + 1) return Kit3D.params('ledge', {cam: 0, real: 1});
      if (k === b + 2) return Kit3D.params('ledge', {cam: 1, real: 1, person: 1, headset: 1, shake: 1, smile: -.7, $dur: {cam: 1.4, shake: 1.8}, $delay: {shake: 1.0}});
      return Kit3D.params('ledge', {cam: 1, real: 0, classroom: 1, person: 1, headset: 1, shake: 1, smile: .25,
        $dur: {real: 1.5, classroom: 1.5, smile: 1}, $delay: {classroom: .8}});
    }}));

  /* b+1: the 100-storey dimension line (right edge) */
  const d1 = item({from: b + 1, to: b + 2, top: true, delay: 1400, cls: 'fade'});
  Kit2D.dim(d1, {x: 1470, y1: 130, y2: 800, label: '100 層', size: 96, side: 'left', color: C.render});

  /* b+2: tremor ticks beside the knees follow the 3D legs; the question in --body */
  const q = item({from: b + 2, to: b + 3, top: true, delay: 1400, cls: 'fade'});
  text(q, '腳會不會發抖？', {x: 110, y: 130, size: 88, weight: 900, fill: C.body, anchor: 'start'});
  const ticks = item({from: b + 2, to: b + 3, top: true, delay: 1700, cls: 'fade'});
  const tk = [[0, -1], [0, 1], [1, -1], [1, 1]].map(([leg, dir]) => { const g = el('g', {}, ticks); Kit2D.tremor(g, {n: 3, dir, s: 1.15}); return {g, leg, dir}; });
  ledgeView.cfg.overlay = v => {
    for (const t of tk) { const p = Kit3D.stagePoint(v, 'knee', t.leg); t.g.setAttribute('transform', `translate(${p.x + t.dir * 40} ${p.y + 34})`); }
  };

  /* b+3: the illusion breaks — three tags */
  const t3 = item({from: b + 3, to: b + 4, top: true, delay: 1500, cls: 'slide-right'});
  tag(t3, '其實：在教室裡', C.ink, {x: 330, y: 130, size: 52});
  const t3b = item({from: b + 3, to: b + 4, top: true, delay: 1750, cls: 'slide-right'});
  tag(t3b, '地板很平', C.muted, {x: 232, y: 232, size: 52});
  const t3c = item({from: b + 3, to: b + 4, top: true, delay: 2000, cls: 'stamp'});
  Kit2D.badge(t3c, {x: 130, y: 342, r: 36, kind: 'check'});
  tag(t3c, '很安全', C.safe, {x: 308, y: 342, size: 52});

  /* ============ open·4 (b+4): the brain knows, the body does not believe ============ */
  const brainG = item({from: b + 4, to: b + 5, cls: 'fade'});
  Kit2D.brainLine(brainG, {x: 430, y: 400, s: 8, color: C.render, w: 3});
  const bl = item({from: b + 4, to: b + 5, delay: 350, cls: 'slide-up'});
  text(bl, '頭腦：這是假的', {x: 430, y: 705, size: 70, weight: 900, fill: C.render});
  const bodyG = item({from: b + 4, to: b + 5, delay: 600, cls: 'fade'});
  Kit2D.bodyFigure(bodyG, {x: 1170, y: 400, s: 8, color: C.body});
  [[1000, 600, -1], [1340, 600, 1], [1000, 520, -1], [1340, 520, 1]].forEach(([x, y, d]) => Kit2D.tremor(bodyG, {x, y, n: 3, dir: d, s: 1.3, color: C.body}));
  const br = item({from: b + 4, to: b + 5, delay: 950, cls: 'slide-up'});
  text(br, '身體：不相信', {x: 1170, y: 705, size: 70, weight: 900, fill: C.body});
  const crk = item({from: b + 4, to: b + 5, delay: 1300, cls: 'fade'});
  Kit2D.crack(crk, {x1: 800, y1: 110, x2: 800, y2: 790, color: C.ink, w: 8, n: 9, amp: 34});

  /* ============ open·5 (b+5): the title — outline first, then it fills bottom-to-top behind a scan line ============ */
  const ti = item({from: b + 5, to: b + 6, cls: 'fade'});
  const TY = 400, TS = 196;
  const outline = text(ti, '虛擬實境', {x: 800, y: TY, size: TS, weight: 900, fill: 'none'});
  outline.style.stroke = C.ink; outline.style.strokeWidth = 3; outline.style.strokeLinejoin = 'round';
  outline.setAttribute('class', 'draw'); outline.style.strokeDasharray = 3000; outline.style.strokeDashoffset = 3000;
  const clip = el('clipPath', {id: 'titleFill'}, defs), clipRect = el('rect', {x: 0, y: 0, width: 1600, height: 0}, clip);
  const fill = text(ti, '虛擬實境', {x: 800, y: TY, size: TS, weight: 900, fill: C.ink}); fill.setAttribute('clip-path', 'url(#titleFill)');
  const scan = paint(el('rect', {x: 120, y: 0, width: 1360, height: 7, rx: 3}, ti), {fill: C.render});
  const glow = paint(el('rect', {x: 120, y: 0, width: 1360, height: 40, rx: 20}, ti), {fill: C.render}); glow.style.opacity = .16;
  const sub = item({from: b + 5, to: b + 6, delay: 2000, cls: 'slide-up'});
  text(sub, 'Virtual Reality', {x: 800, y: 580, size: 86, font: 'en', italic: true, weight: 500, fill: C.ink});
  const TOP = TY - TS * .62, BOT = TY + TS * .6;
  const setFill = p => {
    const y = BOT - (BOT - TOP) * p;
    clipRect.setAttribute('y', y); clipRect.setAttribute('height', 1000);
    scan.setAttribute('y', y - 3.5); glow.setAttribute('y', y - 20);
    const vis = p > .001 && p < .999; scan.style.opacity = vis ? 1 : 0; glow.style.opacity = vis ? .16 : 0;
  };
  setFill(1);
  let ft = 0;
  beatHooks.push((bt, pb, dir, still) => {
    cancelAnimationFrame(ft);
    if (bt !== b + 5) { setFill(0); return; }
    if (still || STILL || dir <= 0) { setFill(1); return; }
    setFill(0);
    const t0 = performance.now();
    const step = now => { const u = clamp((now - t0 - 1000) / 1300); setFill(easeIO(u)); if (u < 1) ft = requestAnimationFrame(step); };
    ft = requestAnimationFrame(step);
  });

  /* ============ open·6 (b+6): the agenda — the VR home ============ */
  Home.agenda(b + 6);
});
