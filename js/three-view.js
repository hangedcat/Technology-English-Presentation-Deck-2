'use strict';
/* =====================================================================
   3D views (three.js).  A view is a box on the stage showing one model.
   Its numbers ("params") are given per beat by at(beat); when you click,
   they glide to the new values.  Nothing moves unless a click changed a
   param.  Drag inside a view to turn the model (it resets on the next
   section).  Works offline: three.js is in lib/, every model is built in code.

   ONE WebGL context for the whole page.  A single shared WebGLRenderer draws every visible view (viewport + scissor at the
   view's size) and the picture is copied (drawImage) into the view's own 2D canvas.  So the deck holds exactly one WebGL
   context however many views it has, and the presenter window (P) holds none.  A model never touches the canvas:
   it only gets the renderer, as before: model(v) -> {camera, update(p, v), render(renderer, p, v), recolor(pal)}.
   Models are built lazily (a few beats before they are first shown) and their shaders are compiled ahead of time
   (a 1-pixel dry-run render), so a forward click never stutters on the entrance.
   ===================================================================== */
const EASE = {
  inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  out: t => 1 - Math.pow(1 - t, 3),
  linear: t => t
};
const views3d = [];
let tickRaf = 0;
function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

/* palette3d(): EVERY custom property on :root whose value is a colour, as a THREE.Color, keyed by the CSS name without "--":
   p.render, p.body, p['skin-1'], p['cloth-a'], p.headset, p.concrete, p['steel-dark'] …  p.dark = night theme.
   Add a new object colour with `:root{--mytoken:#hex}` in css/deck.css or in a <style> your scene injects: no list to edit. */
const COLOR_RE = /^(#[0-9a-f]{3,8}|rgba?\([^)]*\)|hsla?\([^)]*\))$/i;
const KNOWN_TOKENS = ['bg', 'paper', 'ink', 'muted', 'line', 'render', 'hl', 'body', 'safe', 'sight', 'sound', 'smell', 'taste', 'vocab',
  'page', 'page-ink', 'page-muted', 'page-green', 'page-hl', 'skin-1', 'skin-2', 'skin-3', 'hair',
  'cloth-a', 'cloth-b', 'cloth-c', 'cloth-d', 'cloth-e', 'cloth-f', 'headset', 'visor', 'foam',
  'concrete', 'glass', 'wood', 'grass', 'sky', 'lamp', 'steel', 'steel-dark', 'tape', 'brain', 'brain-2', 'asphalt', 'board'];
function palette3d() {
  const root = document.documentElement, cs = getComputedStyle(root);
  const p = {dark: root.dataset.theme !== 'light'};
  const names = new Set(KNOWN_TOKENS.map(k => '--' + k));
  /* Chrome lists custom properties when you enumerate a computed style; also read every readable :root rule (inline <style>) */
  for (let i = 0; i < cs.length; i++) if (cs[i].startsWith('--')) names.add(cs[i]);
  try {
    for (const ss of document.styleSheets) {
      let rules; try { rules = ss.cssRules; } catch (e) { continue; }
      for (const r of rules) if (r.style && r.selectorText && /(^|,)\s*:root/.test(r.selectorText))
        for (let i = 0; i < r.style.length; i++) if (r.style[i].startsWith('--')) names.add(r.style[i]);
    }
  } catch (e) {}
  for (const n of names) {
    const val = cs.getPropertyValue(n).trim();
    if (COLOR_RE.test(val)) { try { p[n.slice(2)] = new THREE.Color(val); } catch (e) {} }
  }
  return p;
}
let curPal = null;
const palNow = () => curPal || (curPal = palette3d());

/* ---------------- the shared renderer ---------------- */
let R = null, rFail = false, curPR = 1, bufW = 0, bufH = 0;
const calcPR = () => Math.max(0.5, Math.min(2, (window.devicePixelRatio || 1) * (typeof stageScale === 'number' ? stageScale : 1)));
function sharedRenderer() {
  if (R || rFail) return R;
  try {
    if (!window.THREE) throw new Error('three.js missing');
    const r = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: false});
    r.setClearColor(0x000000, 0);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.localClippingEnabled = true;               /* Kit3D.renderIn uses clipping planes */
    r.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); });
    r.domElement.addEventListener('webglcontextrestored', () => { for (const v of views3d) v.dirty = true; kick(); });
    R = r; curPR = calcPR(); r.setPixelRatio(curPR);
  } catch (e) {
    rFail = true; console.warn('[deck] WebGL unavailable', e);
    for (const v of views3d) v.d.innerHTML = '<div class="nogl">這台電腦的瀏覽器無法顯示 3D（WebGL）。<br>請用 Chrome 或 Edge 開啟這個檔案。</div>';
  }
  return R;
}
/* the shared buffer is as large as the biggest active view; each view uses its own corner of it */
function ensureBuffer(w, h) {
  if (!R) return;
  const pr = calcPR();
  if (pr !== curPR) { curPR = pr; R.setPixelRatio(pr); bufW = 0; }
  if (w > bufW || h > bufH) { bufW = Math.max(bufW, w); bufH = Math.max(bufH, h); R.setSize(bufW, bufH, false); }
}
function sizeCanvas(v, on) {
  const c = v.canvas;
  if (!on) { if (c.width !== 1) { c.width = 1; c.height = 1; } v.sized = false; return; }
  const pr = calcPR(), w = Math.max(1, Math.floor(v.cfg.w * pr)), h = Math.max(1, Math.floor(v.cfg.h * pr));
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; v.dirty = true; }
  v.sized = true;
}

/* view3d({x, y, w, h, from, to, model(view) → {camera, update(p, view), render(renderer, p, view), recolor(pal), tween?, anchor?},
           at(beat) → {param: number, …, $dur: {param: seconds}, $delay: {param: seconds}, $ease: {param: 'inOut'|'out'|'linear'}},
           dur: {param: seconds}, delay: {param: seconds}, ease: {param: 'inOut'|'out'|'linear'}, snap: [params never animated],
           backSnap: [params that jump back instead of rewinding], op: {beat: opacity}, overlay(view, p) called after every frame}) */
function view3d(cfg) {
  const d = document.createElement('div');
  d.className = 'view3d';
  Object.assign(d.style, {left: cfg.x + 'px', top: cfg.y + 'px', width: cfg.w + 'px', height: cfg.h + 'px'});
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  d.appendChild(canvas);
  addLayer(d);
  const v = {cfg, d, canvas, ctx: canvas.getContext('2d'), cur: {}, tw: {}, orbit: {yaw: 0, pitch: 0}, visible: false, active: false, sized: false,
    dirty: true, model: null, failed: false, warmed: false, pal: palNow()};
  Object.assign(v.cur, stripMeta(cfg.at(cfg.from)));
  /* stage coordinates of a 3D point (for SVG labels that follow the model) */
  const tmp = new THREE.Vector3();
  v.toStage = (x, y, z) => {
    if (!v.model) return {x: cfg.x + cfg.w / 2, y: cfg.y + cfg.h / 2};
    tmp.set(x, y, z).project(v.model.camera);
    return {x: cfg.x + (tmp.x + 1) / 2 * cfg.w, y: cfg.y + (1 - tmp.y) / 2 * cfg.h};
  };
  /* drag to turn */
  let drag = null;
  d.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    drag = {x: e.clientX, y: e.clientY, yaw: v.orbit.yaw, pitch: v.orbit.pitch};
    try { d.setPointerCapture(e.pointerId); } catch (err) {}
  });
  d.addEventListener('pointermove', e => {
    if (!drag) return;
    v.orbit.yaw = drag.yaw + (e.clientX - drag.x) * 0.008 / stageScale;
    v.orbit.pitch = Math.max(-0.5, Math.min(0.8, drag.pitch + (e.clientY - drag.y) * 0.006 / stageScale));
    v.dirty = true; kick();
  });
  const end = () => { drag = null; };
  d.addEventListener('pointerup', end); d.addEventListener('pointercancel', end);
  views3d.push(v);
  return v;
}
function stripMeta(o) { const r = {}; for (const k in o) if (k[0] !== '$') r[k] = o[k]; return r; }
/* build the model the first time it is needed (a few beats before it is shown, or at once when you jump to it) */
function ensureModel(v) {
  if (v.model || v.failed) return v.model;
  if (!sharedRenderer()) { v.failed = true; return null; }
  try { v.pal = palNow(); v.model = v.cfg.model(v); }
  catch (e) { v.failed = true; console.error('[deck] 3D model failed: ' + (e && e.stack || e)); }
  return v.model;
}
function kick() { if (!tickRaf) tickRaf = requestAnimationFrame(tick3d); }
function tick3d(now) {
  tickRaf = 0;
  let again = false;
  for (const v of views3d) {
    if (!v.visible || !v.model) continue;
    for (const k in v.tw) {
      const t = v.tw[k];
      const u = Math.min(1, Math.max(0, (now - t.t0) / t.dur));
      v.cur[k] = t.from + (t.to - t.from) * t.ease(u);
      if (u >= 1) { v.cur[k] = t.to; delete v.tw[k]; } else again = true;
      v.dirty = true;
    }
    if (v.dirty) { v.dirty = false; drawView(v); }
  }
  if (again) kick();
}
function drawView(v, dry = false) {
  if (!ensureModel(v) || !R) return;
  const r = R, w = v.cfg.w, h = v.cfg.h;
  ensureBuffer(w, h);
  v.model.update(v.cur, v);
  if (dry) {
    /* shader pre-compile: a full render into a 1-pixel corner, nothing is copied */
    r.setViewport(0, 0, 1, 1); r.setScissor(0, 0, 1, 1); r.setScissorTest(true);
    r.clear(); v.model.render(r, v.cur, v);
    r.setScissorTest(false);
    return;
  }
  if (!v.sized) sizeCanvas(v, true);
  r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.setScissorTest(true);
  r.setClearColor(0x000000, 0); r.clear();
  v.model.render(r, v.cur, v);
  r.setScissorTest(false);
  const pw = v.canvas.width, ph = v.canvas.height, src = r.domElement;
  v.ctx.clearRect(0, 0, pw, ph);
  v.ctx.drawImage(src, 0, src.height - ph, pw, ph, 0, 0, pw, ph);
  if (v.cfg.overlay) v.cfg.overlay(v, v.cur);
}

/* ---- ahead-of-time warm-up: build + compile the models of the next few beats, one per timer tick ---- */
let warmTimer = 0;
function scheduleWarm(b) {
  clearTimeout(warmTimer);
  const next = () => {
    const todo = views3d.filter(v => !v.warmed && !v.failed && v.cfg.from - b >= -1 && v.cfg.from - b <= 4 && !v.visible)
      .sort((p, q) => p.cfg.from - q.cfg.from)[0];
    if (!todo) return;
    todo.warmed = true;
    try { if (ensureModel(todo)) { const keep = Object.assign({}, todo.cur); Object.assign(todo.cur, stripMeta(todo.cfg.at(todo.cfg.from))); drawView(todo, true); Object.assign(todo.cur, keep); } }
    catch (e) { console.warn('[deck] 3D warm-up skipped', e); }
    warmTimer = setTimeout(next, 45);
  };
  warmTimer = setTimeout(next, STILL ? 5 : 160);
}

beatHooks.push((b, pb, dir, still) => {
  for (const v of views3d) {
    const vis = b >= v.cfg.from && b < v.cfg.to;
    const act = vis || (b >= v.cfg.from - 3 && b < v.cfg.to + 2);
    if (act !== v.active) { v.active = act; sizeCanvas(v, act); }
    v.d.classList.toggle('on', vis);
    v.d.style.setProperty('--op', keyed(v.cfg.op, b, 1));
    const wasVis = v.visible;
    v.visible = vis;
    if (!vis) { v.tw = {}; continue; }
    if (!ensureModel(v)) continue;
    v.warmed = true;
    const tgtFull = v.cfg.at(b), tgt = stripMeta(tgtFull), durs = tgtFull.$dur || {}, dels = tgtFull.$delay || {}, eases = tgtFull.$ease || {};
    const mt = v.model.tween || {};
    const live = !still && !STILL;
    let animate = live && wasVis;
    if (!wasVis) {
      v.orbit.yaw = 0; v.orbit.pitch = 0; v.tw = {};
      /* entering on a forward click: start from the previous beat's numbers, so the entrance animates */
      if (live && dir > 0 && pb === b - 1) { Object.assign(v.cur, stripMeta(v.cfg.at(pb))); animate = true; }
      else Object.assign(v.cur, tgt);
    }
    for (const k in tgt) {
      const to = tgt[k];
      if (typeof to !== 'number' || !animate || (v.cfg.snap || []).includes(k) ||
          (dir < 0 && (v.cfg.backSnap || []).includes(k))) { v.cur[k] = to; delete v.tw[k]; continue; }
      const tw = v.tw[k];
      if (tw && tw.to === to) continue;               /* already gliding there (e.g. a crash still playing) */
      if (v.cur[k] === to) { delete v.tw[k]; continue; }
      const pick = (a, b2, c, dflt) => a[k] != null ? a[k] : (b2 && b2[k] != null ? b2[k] : (c && c[k] != null ? c[k] : dflt));
      let dur = pick(durs, v.cfg.dur, mt.dur, 0.9);
      let del = pick(dels, v.cfg.delay, mt.delay, 0);
      const easeName = pick(eases, v.cfg.ease, mt.ease, 'inOut');
      if (dir < 0) { dur = Math.min(dur, 0.45); del = 0; }
      v.tw[k] = {from: v.cur[k], to, t0: performance.now() + del * 1000, dur: Math.max(1, dur * 1000), ease: EASE[easeName] || EASE.inOut};
    }
    v.dirty = true;
    /* in jump / screenshot mode draw right away, so the frame is ready */
    if (!live) { v.dirty = false; drawView(v); }
  }
  scheduleWarm(b);
  kick();
});
fitHooks.push(() => {
  for (const v of views3d) if (v.active) sizeCanvas(v, true);
  for (const v of views3d) v.dirty = true;
  kick();
});
themeHooks.push(() => {
  curPal = palette3d();
  for (const v of views3d) { v.pal = curPal; if (v.model && v.model.recolor) v.model.recolor(curPal); v.dirty = true; }
  kick();
});

/* an SVG label with a leader line that follows a point of a 3D model; returns update(ax, ay, lx, ly) */
function label3d(parent, str, color, size = 30) {
  const line = paint(el('path', {}, parent), {stroke: color, w: 2.5});
  const dot = paint(el('circle', {r: 6}, parent), {fill: color});
  const g = el('g', {}, parent);
  tag(g, str, color, {x: 0, y: 0, size});
  return (ax, ay, lx, ly) => {
    line.setAttribute('d', `M${ax} ${ay} L${lx} ${ly}`);
    dot.setAttribute('cx', ax); dot.setAttribute('cy', ay);
    g.setAttribute('transform', `translate(${lx} ${ly})`);
  };
}
