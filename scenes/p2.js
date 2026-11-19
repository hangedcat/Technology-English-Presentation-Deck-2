'use strict';
/* 第二部分：從科幻到真實產品（p2，beat 32–47）
   一個 3D「時間軌道」場景貫穿 p2·2–p2·14：上軌（故事·夢想，虛線）放電視、頭盔、氣球；下軌（科技·真的做出來，實線鐵軌）放小推車、書、兩款頭戴裝置。
   相機沿著軌道推進；SVG 標籤用 Kit3D.stagePoint 跟著 3D 點走。其餘都是 beat → 參數（按一下才動，結束時靜止）。 */
section('p2', NOTES_BY_SECTION.p2, (b) => {
  const T = THREE, K = Kit3D, TAU = Math.PI * 2;
  const clamp = (v, a = 0, c = 1) => Math.min(c, Math.max(a, v));
  const lerp = (a, c, t) => a + (c - a) * t;
  const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const FULL = {x: 0, y: 0, w: 1600, h: 900};

  /* ---------------- world layout (metres) ---------------- */
  const TOPY = 3.4, BOTY = -2.7, X0 = 0, XEND = 19.4, EXT = 1.6;
  const TVX = 2.6, HELX = 9.0, BALX = 13.4, BOOKX = 8.0, BXA = 14.6, BXB = 17.0, ROOMX = 15.8;
  const WD = {tx: 9.7, ty: 2.2, dist: 23.5, yaw: 0, pitch: .12, fov: 30,
    draw: 0, lit: 0, drift: 0, tvOn: 0, swirl: 0, helm: 0, isle: 0, ball: 0, cart: 0, drop: 0, fog: 0, open: 0, shop: 0, room: 0, ext: 0};
  /* camera presets */
  const CAMS = {
    A: {tx: 9.7, ty: 2.2, dist: 23.5, yaw: 0, pitch: .12},
    TV: {tx: 5.0, ty: 4.6, dist: 9.4, yaw: .1, pitch: .1},
    HEL: {tx: 8.3, ty: 4.3, dist: 8.6, yaw: -.08, pitch: .14},
    ISLE: {tx: 13.0, ty: 7.0, dist: 18, yaw: 0, pitch: .12},
    CART: {tx: 9.2, ty: 1.0, dist: 21, yaw: 0, pitch: .2},
    BOOK: {tx: 7.6, ty: -1.1, dist: 10.5, yaw: 0, pitch: .2},
    BOOK2: {tx: 7.6, ty: -1.1, dist: 10.5, yaw: 0, pitch: .2},
    SHOP: {tx: 15.8, ty: -.9, dist: 10, yaw: 0, pitch: .2},
    W: {tx: 9.9, ty: 1.7, dist: 23.5, yaw: 0, pitch: .12},
    W2: {tx: 10.5, ty: 2.2, dist: 26, yaw: 0, pitch: .12}
  };
  const CAMDUR = {tx: 1.6, ty: 1.6, dist: 1.6, yaw: 1.6, pitch: 1.6};
  /* state after beat k (cumulative) and per-beat timing (not cumulative) */
  const ST = {
    2: Object.assign({draw: 1, tvOn: 1, drift: 1}, CAMS.A),
    3: Object.assign({swirl: 1}, CAMS.TV),
    4: Object.assign({helm: 1}, CAMS.HEL),
    5: Object.assign({isle: 1}, CAMS.ISLE),
    6: Object.assign({lit: 1, cart: 1, ball: 1, isle: 0}, CAMS.CART),
    7: Object.assign({drop: 1}, CAMS.BOOK),
    8: {fog: 1},
    9: Object.assign({fog: 0, open: 1}, CAMS.BOOK2),
    10: Object.assign({shop: 1}, CAMS.SHOP),
    11: Object.assign({room: 1}, CAMS.W),
    12: {},
    13: Object.assign({ext: 1, ball: 0}, CAMS.W2),
    14: {}
  };
  const TM = {
    2: {$dur: {draw: 1.5, tvOn: .6, drift: 1.3}, $delay: {tvOn: .8, drift: 1.3}, $ease: {draw: 'linear'}},
    3: {$dur: Object.assign({swirl: 1.8}, CAMDUR), $delay: {swirl: .6}, $ease: {swirl: 'linear'}},
    4: {$dur: Object.assign({helm: .8}, CAMDUR), $delay: {helm: 1.2}},
    5: {$dur: Object.assign({isle: 1.2}, CAMDUR), $delay: {isle: 1.0}},
    6: {$dur: Object.assign({lit: 1.4, cart: 2.2, ball: .8}, CAMDUR), $delay: {lit: .9, cart: 1.2, ball: .9}, $ease: {lit: 'linear'}},
    7: {$dur: Object.assign({drop: 1.3}, CAMDUR), $delay: {drop: .9}, $ease: {drop: 'linear'}},
    8: {$dur: {fog: .9}, $delay: {fog: .2}},
    9: {$dur: Object.assign({fog: .8, open: 1.1}, CAMDUR), $delay: {open: .5}},
    10: {$dur: Object.assign({shop: .9}, CAMDUR), $delay: {shop: 1.2}},
    11: {$dur: Object.assign({room: 1}, CAMDUR), $delay: {room: 1.0}},
    13: {$dur: Object.assign({ext: 1.0}, CAMDUR), $delay: {ext: 1.8}}
  };
  const stateAt = k => {
    const s = Object.assign({}, WD);
    const n = Math.min(14, k - b);
    for (let i = 2; i <= n; i++) Object.assign(s, ST[i] || {});
    if (n >= 2 && TM[n]) Object.assign(s, TM[n]);
    return s;
  };

  /* ---------------- sequences (short JS tweens for SVG parts) ---------------- */
  const seqs = [];
  let seqRaf = 0;
  function seq(k, dur, fn, delay = 0) { seqs.push({k, dur, fn, delay}); }
  beatHooks.push((bt, pb, dir, still) => {
    cancelAnimationFrame(seqRaf);
    const live = !(still || STILL || dir <= 0), run = [], t0 = performance.now();
    for (const s of seqs) {
      if (live && bt === s.k) { s.fn(0); run.push(s); } else s.fn(bt >= s.k ? 1 : 0);
    }
    if (run.length) {
      const step = now => {
        let any = false;
        for (const s of run) { const u = clamp((now - t0 - s.delay) / (s.dur * 1000)); s.fn(u); if (u < 1) any = true; }
        if (any) seqRaf = requestAnimationFrame(step);
      };
      seqRaf = requestAnimationFrame(step);
    }
  });

  /* ---------------- SVG followers: groups pinned to 3D anchors ---------------- */
  const follow = [], customs = [];
  function fol(parent, name, dx = 0, dy = 0, i = 0) { const g = el('g', {}, parent); follow.push({g, name, i, dx, dy}); return g; }
  function ptag(parent, name, str, color, tx, ty, {size = 34, leader = true, i = 0} = {}) {
    const g = fol(parent, name, 0, 0, i);
    if (leader) { paint(el('path', {d: `M0 0L${tx} ${ty}`}, g), {stroke: color, w: 2.5}); paint(el('circle', {r: 6}, g), {fill: color}); }
    tag(g, str, color, {x: tx, y: ty, size});
    return g;
  }
  const overlay = v => {
    for (const f of follow) { const p = K.stagePoint(v, f.name, f.i); f.g.setAttribute('transform', `translate(${(p.x + f.dx).toFixed(1)} ${(p.y + f.dy).toFixed(1)})`); }
    for (const c of customs) c(v);
  };

  /* ====================================================================================
     3D: the two-track world
     ==================================================================================== */
  let swirlNow = -1;
  const pop = (g, s) => { g.visible = s > .002; g.scale.setScalar(Math.max(.001, s * (1 + .14 * Math.sin(Math.PI * clamp(s))))); };
  function build(S) {
    const M = S.mats, sc = S.scene, A = S.anchors;
    const wholeGeo = new T.BoxGeometry(1, 1, 1).translate(.5, 0, 0);       /* a unit box whose origin is its LEFT end (a rail that grows) */
    const edgeCache = new Map();
    const edgesOf = (geo, th) => { const k = geo.uuid + th; let e = edgeCache.get(k); if (!e) { e = new T.EdgesGeometry(geo, th); edgeCache.set(k, e); } return e; };
    const vFill = M.basic('bg', {polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1}), vLine = M.line('render');
    /* "virtual" object: --render edge lines over an invisible (background-coloured) fill, so it reads as a hidden-line drawing */
    function vwire(geo, parent, {p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], th = 25} = {}) {
      const g = new T.Group(); g.position.set(p[0], p[1], p[2]); g.scale.set(s[0], s[1], s[2]); g.rotation.set(r[0], r[1], r[2]);
      g.add(new T.Mesh(geo, vFill)); g.add(new T.LineSegments(edgesOf(geo, th), vLine));
      parent.add(g); return g;
    }
    const marker = (name, parent, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); parent.add(o); A[name] = o; return o; };
    const pt = (name, x, y, z = 0) => { A[name] = new T.Vector3(x, y, z); };
    const rbox = K.rbox, ball = K.ball;

    /* ---- shadow catchers under each track ---- */
    [TOPY, BOTY].forEach(y => { const c = K.shadowCatcher(sc, 1, .32); c.scale.set(24, 3, 1); c.position.set(10, y + .002, 0); });

    /* ---- top track: dotted --render line (instanced dashes) ---- */
    const DN = 66, dashes = new T.InstancedMesh(K.UNIT.box, M.basic('render'), DN), mtx = new T.Matrix4(), q0 = new T.Quaternion(), sv = new T.Vector3(.2, .05, .08), pv = new T.Vector3();
    for (let i = 0; i < DN; i++) { pv.set(X0 + .15 + i * ((XEND + .2 - X0) / DN), TOPY + .025, 0); mtx.compose(pv, q0, sv); dashes.setMatrixAt(i, mtx); }
    dashes.frustumCulled = false; sc.add(dashes);

    /* ---- bottom track: solid rail (dim) + a bright rail that "lights up" + sleepers + arrowhead ---- */
    const railDim = M.m('line', {roughness: .7}), railLit = M.m('ink', {roughness: .5}), slpM = M.m('line', {roughness: .9, shade: .8});
    const mkRail = (mat, z, h, w) => { const r = new T.Mesh(wholeGeo, mat); r.position.set(X0, BOTY + .05, z); r.scale.set(.001, h, w); r.castShadow = true; sc.add(r); return r; };
    const rA = mkRail(railDim, -.3, .08, .1), rB = mkRail(railDim, .3, .08, .1);
    const lA = mkRail(railLit, -.3, .1, .13), lB = mkRail(railLit, .3, .1, .13);
    const SN = 48, sleepers = new T.InstancedMesh(K.UNIT.box, slpM, SN);
    sv.set(.12, .05, .9); for (let i = 0; i < SN; i++) { pv.set(X0 + .24 + i * .48, BOTY + .02, 0); mtx.compose(pv, q0, sv); sleepers.setMatrixAt(i, mtx); }
    sleepers.frustumCulled = false; sleepers.receiveShadow = true; sc.add(sleepers);
    const arrowhead = new T.Mesh(new T.ConeGeometry(.32, .8, 4), M.m('ink', {roughness: .5}));
    arrowhead.rotation.set(0, Math.PI / 4, -Math.PI / 2); arrowhead.castShadow = true; sc.add(arrowhead);
    const arrowGrp = new T.Group(); sc.add(arrowGrp); marker('arrow', arrowGrp, 0, .6, 0);

    /* ---- clouds and stars on the top track (virtual → --render line drawings) ---- */
    const TVS = [TVX - .1, TOPY + 1.5, .6];
    const cloudGeo = new T.IcosahedronGeometry(1, 1), starGeo = new T.OctahedronGeometry(1, 0);
    const deco = [];
    [[5.4, 1.9, .55], [7.0, 2.8, .45], [11.6, 1.1, .5], [16.4, 2.2, .6], [18.3, 1.2, .45]].forEach(([x, y, s]) => {
      const g = new T.Group(); sc.add(g);
      vwire(cloudGeo, g, {s: [1.0, .62, .6], th: 40}); vwire(cloudGeo, g, {p: [-.85, -.18, 0], s: [.65, .45, .5], th: 40}); vwire(cloudGeo, g, {p: [.9, -.2, 0], s: [.7, .45, .5], th: 40});
      deco.push({g, to: [x, TOPY + y, 0], s});
    });
    [[4.4, 3.0, .2], [7.7, 3.3, .17], [11.1, 3.7, .2], [14.2, 3.1, .17], [17.4, 3.4, .2], [15.4, 1.0, .15], [12.6, 4.5, .17]].forEach(([x, y, s]) => {
      const g = new T.Group(); sc.add(g);
      vwire(starGeo, g, {s: [1, 1.5, .25], th: 10}); vwire(starGeo, g, {s: [1.5, 1, .25], th: 10});
      deco.push({g, to: [x, TOPY + y, 0], s, star: true});
    });

    /* ---- the retro CRT TV ---- */
    const tv = new T.Group(); sc.add(tv); tv.position.set(TVX, TOPY, 0); tv.rotation.y = .16;
    function drawScreen(ctx, w, h, pal, swirl) {
      ctx.fillStyle = K.hex(pal.visor); ctx.fillRect(0, 0, w, h);
      const hl = K.hex(pal.hl); ctx.strokeStyle = hl; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const hy = h * .62;
      ctx.globalAlpha = .55;
      for (let i = -9; i <= 9; i++) { ctx.beginPath(); ctx.moveTo(w / 2 + i * 9, hy); ctx.lineTo(w / 2 + i * w * .17, h); ctx.stroke(); }
      let y = hy, st = 7; while (y < h) { y += st; st *= 1.5; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, hy); ctx.lineTo(w, hy); ctx.stroke();
      ctx.beginPath(); ctx.arc(w * .78, h * .22, h * .085, 0, TAU); ctx.stroke();
      const spiral = (cx, cy, r, dir) => {
        ctx.beginPath();
        for (let t = 0; t <= TAU * 2.4; t += .12) { const rr = r * t / (TAU * 2.4), a = t * dir + swirl * 1.3 * dir; const px = cx + rr * Math.cos(a), py = cy + rr * .62 * Math.sin(a); t === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py); }
        ctx.stroke();
      };
      spiral(w * .24, h * .26, h * .2, 1); spiral(w * .55, h * .14, h * .11, -1); spiral(w * .86, h * .45, h * .1, 1);
      for (let k = 0; k < 6; k++) {                                    /* floating steps rising to the right */
        const x = w * (.2 + k * .075), yy = hy - h * (.02 + k * .055) - 6, sw = w * .08, sh = h * .035, d = w * .03;
        ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + sw, yy); ctx.lineTo(x + sw + d, yy - d * .5); ctx.lineTo(x + d, yy - d * .5); ctx.closePath();
        ctx.moveTo(x, yy); ctx.lineTo(x, yy + sh); ctx.lineTo(x + sw, yy + sh); ctx.lineTo(x + sw, yy); ctx.moveTo(x + sw, yy + sh); ctx.lineTo(x + sw + d, yy + sh - d * .5); ctx.lineTo(x + sw + d, yy - d * .5);
        ctx.stroke();
      }
    }
    const scr = K.canvasTexture(M, 768, 576, (ctx, w, h, pal) => drawScreen(ctx, w, h, pal, Math.max(0, swirlNow)));
    const haloTex = K.canvasTexture(M, 128, 128, (ctx, w, h, pal) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2), c = pal.hl;
      const rgb = `${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)}`;
      g.addColorStop(0, `rgba(${rgb},.9)`); g.addColorStop(.5, `rgba(${rgb},.28)`); g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
    {
      const wood = M.m('wood'), woodD = M.m('wood', {shade: .7}), dark = M.m('visor', {roughness: .4}), steel = M.m('steel', {roughness: .5});
      rbox(wood, tv, 2.8, 2.1, 1.1, .2, [0, 1.4, 0]);
      rbox(woodD, tv, 2.0, 1.55, 1.0, .3, [-.2, 1.45, -.95]);
      rbox(dark, tv, 1.95, 1.62, .12, .16, [-.34, 1.43, .55]);
      tv.userData.scrMat = new T.MeshBasicMaterial({map: scr.tex, toneMapped: false});
      const scrM = new T.Mesh(K.UNIT.plane, tv.userData.scrMat); scrM.position.set(-.34, 1.43, .622); scrM.scale.set(1.66, 1.34, 1); tv.add(scrM);
      const halo = new T.Mesh(K.UNIT.plane, new T.MeshBasicMaterial({map: haloTex.tex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0, toneMapped: false}));
      halo.position.set(-.34, 1.43, .66); halo.scale.set(4.2, 3.7, 1); tv.add(halo); tv.userData.halo = halo;
      for (let i = 0; i < 5; i++) rbox(dark, tv, .6, .07, .06, .03, [1.0, 1.95 - i * .2, .56]);
      [1.35, .88].forEach(y => { K.mesh(K.UNIT.cylLo, steel, tv, {p: [1.0, y - .35, .6], s: [.17, .1, .17], r: [Math.PI / 2, 0, 0]}); });
      [[-1.1, .35], [1.1, .35], [-1.1, -.35], [1.1, -.35]].forEach(([x, z]) => K.mesh(K.UNIT.cylLo, woodD, tv, {p: [x, .17, z], s: [.12, .36, .12]}));
      ball(steel, tv, .24, [0, 2.5, -.2], [1.1, .6, 1.1]);
      [-1, 1].forEach(sx => { K.mesh(K.UNIT.cylLo, steel, tv, {p: [sx * .42, 3.12, -.2], s: [.03, 1.5, .03], r: [0, 0, sx * -.6]}); ball(steel, tv, .06, [sx * .84, 3.78, -.2]); });
    }
    marker('tv', tv, -.3, 1.4, 0);
    pt('tvScreen', TVX - .3, TOPY + 1.4, .6);

    /* ---- the full-dive helmet: original design (cream shell, wrap visor band, top crest, tail fins, warm seam; NOT a dark domed visor helmet) ---- */
    const hel = new T.Group(); sc.add(hel); hel.position.set(HELX, TOPY, 0); hel.rotation.y = -.35;
    {
      const cream = M.m('cloth-e', {roughness: .55}), steel = M.m('steel', {roughness: .5}), conc = M.m('concrete', {shade: .8}), visorM = M.gloss('visor', {roughness: .1, metalness: .3}),
        seam = M.basic('lamp', {toneMapped: false});
      K.mesh(K.UNIT.cyl, conc, hel, {p: [0, .07, 0], s: [.85, .14, .85]});
      K.mesh(K.UNIT.cyl, steel, hel, {p: [0, .6, 0], s: [.14, 1.0, .14]});
      const H = new T.Group(); H.position.set(0, 1.85, 0); hel.add(H);
      ball(cream, H, 1, [0, .1, -.05], [.95, 1.0, 1.12]);                            /* skull shell */
      ball(cream, H, 1, [0, -.5, .3], [.78, .62, .8]);                                 /* chin guard */
      const vg = new T.SphereGeometry(1, 28, 16, Math.PI / 2 - 1.12, 2.24, 1.0, .88);
      const visor = new T.Mesh(vg, visorM); visor.position.set(0, .1, -.05); visor.scale.set(.985, 1.02, 1.145); H.add(visor);
      rbox(steel, H, .1, .26, 1.5, .05, [0, 1.07, -.1]);                               /* crest */
      [-1, 1].forEach(sx => { rbox(steel, H, .08, .5, .5, .04, [sx * .55, .5, -1.0], [-.5, sx * .35, 0]); });   /* tail fins */
      const ring = new T.Mesh(new T.TorusGeometry(.8, .035, 6, 36), seam); ring.rotation.x = Math.PI / 2; ring.position.set(0, -.62, .12); ring.scale.set(1, 1.08, 1); H.add(ring);
      [-1, 1].forEach(sx => { K.mesh(K.UNIT.cylLo, steel, H, {p: [sx * .96, 0, 0], s: [.3, .1, .3], r: [0, 0, Math.PI / 2]}); });
    }
    marker('helm', hel, 0, 1.9, 0);

    /* ---- floating island + wireframe castle above the helmet ---- */
    const isle = new T.Group(); sc.add(isle);
    {
      vwire(new T.ConeGeometry(1.7, 1.4, 7), isle, {p: [0, -.7, 0], r: [Math.PI, 0, 0]});
      vwire(new T.CylinderGeometry(1.7, 1.7, .22, 7), isle, {p: [0, .11, 0]});
      vwire(new T.BoxGeometry(2.1, .6, 1.0), isle, {p: [0, .52, 0]});
      vwire(new T.BoxGeometry(.7, 1.5, .7), isle, {p: [0, 1.17, 0]});
      vwire(new T.ConeGeometry(.55, .75, 4), isle, {p: [0, 2.3, 0], r: [0, Math.PI / 4, 0]});
      [-1, 1].forEach(sx => {
        vwire(new T.CylinderGeometry(.27, .27, 1.2, 8), isle, {p: [sx * 1.05, .96, 0]});
        vwire(new T.ConeGeometry(.36, .55, 8), isle, {p: [sx * 1.05, 1.84, 0]});
        vwire(new T.OctahedronGeometry(.28), isle, {p: [sx * 1.9, -.5, .2], th: 10});
      });
      vwire(new T.OctahedronGeometry(.22), isle, {p: [.5, -1.55, 0], th: 10});
    }

    /* ---- the balloon 「夢想」 on the top track ---- */
    const bal = new T.Group(); sc.add(bal); bal.position.set(BALX, TOPY, 0);
    {
      const lamp = M.m('lamp', {roughness: .5});
      ball(lamp, bal, .64, [0, 2.85, 0], [1, 1.2, 1]); K.mesh(K.UNIT.cone, lamp, bal, {p: [0, 2.0, 0], s: [.16, .24, .16], r: [Math.PI, 0, 0]});
      K.mesh(K.UNIT.cylLo, M.m('muted', {shade: .8}), bal, {p: [0, 1.0, 0], s: [.02, 2.0, .02]});
    }
    marker('ball', bal, 0, 2.9, 0);

    /* ---- the cart 「科技」 on the bottom rail ---- */
    const cart = new T.Group(); sc.add(cart); const wheels = [];
    {
      const body = M.m('cloth-c', {roughness: .6}), crate = M.m('cloth-f', {roughness: .7}), wh = M.m('headset', {roughness: .6}), hub = M.m('steel');
      rbox(body, cart, 1.5, .42, .9, .1, [0, .5, 0]);
      rbox(crate, cart, .8, .5, .6, .08, [-.2, .96, 0]);
      rbox(body, cart, .2, .5, .2, .05, [.6, .95, 0]);
      [[-.5, .5], [.5, .5], [-.5, -.5], [.5, -.5]].forEach(([x, z]) => {
        const w = new T.Group(); w.position.set(x, .28, z); cart.add(w);
        K.mesh(K.UNIT.cylLo, wh, w, {s: [.28, .14, .28], r: [Math.PI / 2, 0, 0]});
        K.mesh(K.UNIT.box, hub, w, {p: [0, 0, z > 0 ? .075 : -.075], s: [.36, .07, .02]});
        wheels.push(w);
      });
    }
    marker('cart', cart, 0, 1.4, 0);

    /* ---- the book (generic cover: "Virtual Reality" / "Howard Rheingold", a grid motif) ---- */
    const book = new T.Group(), bookIn = new T.Group(); sc.add(book); book.add(bookIn);
    let cover;
    {
      const BW = 1.7, BH = 2.3;
      const coverTex = K.canvasTexture(M, 512, 720, (ctx, w, h, pal) => {
        ctx.fillStyle = K.hex(pal['cloth-c']); ctx.fillRect(0, 0, w, h);
        const dk = K.hex(pal['cloth-f']); ctx.strokeStyle = dk; ctx.fillStyle = dk; ctx.lineWidth = 5; ctx.strokeRect(26, 26, w - 52, h - 52);
        ctx.font = '700 84px SerifEN, "Noto Serif", serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('Virtual', w / 2, 118); ctx.fillText('Reality', w / 2, 212);
        const hy = 400; ctx.lineWidth = 3;                                     /* grid motif: sun + horizon + converging floor */
        ctx.beginPath(); ctx.arc(w / 2, hy - 18, 54, Math.PI, TAU); ctx.fill();
        ctx.beginPath(); ctx.moveTo(60, hy); ctx.lineTo(w - 60, hy); ctx.stroke();
        for (let i = -6; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(w / 2 + i * 12, hy); ctx.lineTo(w / 2 + i * 62, hy + 190); ctx.stroke(); }
        let y = hy, st = 9; while (y < hy + 190) { y += st; st *= 1.4; ctx.beginPath(); ctx.moveTo(w / 2 - 6 * ((y - hy) / 190 * 50 + 12), y); ctx.lineTo(w / 2 + 6 * ((y - hy) / 190 * 50 + 12), y); ctx.stroke(); }
        ctx.font = '600 34px SerifEN, "Noto Serif", serif'; ctx.fillText('Howard Rheingold', w / 2, 650);
      });
      const pageTex = K.canvasTexture(M, 512, 720, (ctx, w, h, pal) => {
        ctx.fillStyle = K.hex(pal['cloth-e']); ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = K.hex(pal.steel); ctx.lineWidth = 6; ctx.lineCap = 'round';
        for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(60, 90 + i * 34); ctx.lineTo(60 + (i % 3 === 2 ? 230 : 390), 90 + i * 34); ctx.stroke(); }
        ctx.strokeStyle = K.hex(pal['cloth-f']); ctx.lineWidth = 5; ctx.lineJoin = 'round';
        ctx.strokeRect(130, 420, 160, 150); ctx.beginPath(); ctx.moveTo(130, 420); ctx.lineTo(180, 380); ctx.lineTo(340, 380); ctx.lineTo(290, 420); ctx.moveTo(290, 570); ctx.lineTo(340, 530); ctx.lineTo(340, 380); ctx.stroke();
      });
      const cov = M.m('cloth-c', {roughness: .6, shade: .9}), cream = M.m('cloth-e', {roughness: .9}), spine = M.m('cloth-f', {roughness: .7});
      rbox(cov, bookIn, BW, BH, .06, .03, [0, BH / 2, -.16]);                              /* back cover */
      rbox(cream, bookIn, BW - .1, BH - .08, .26, .03, [.03, BH / 2, -.01]);               /* pages */
      rbox(spine, bookIn, .1, BH, .38, .04, [-BW / 2, BH / 2, -.01]);                      /* spine */
      const pg = new T.Mesh(K.UNIT.plane, new T.MeshBasicMaterial({map: pageTex.tex, toneMapped: false})); pg.position.set(.03, BH / 2, .125); pg.scale.set(BW - .14, BH - .12, 1); bookIn.add(pg);
      cover = new T.Group(); cover.position.set(-BW / 2 + .02, 0, .16); bookIn.add(cover);
      rbox(cov, cover, BW, BH, .06, .03, [BW / 2 - .02, BH / 2, 0]);
      const front = new T.Mesh(K.UNIT.plane, new T.MeshBasicMaterial({map: coverTex.tex, toneMapped: false})); front.position.set(BW / 2 - .02, BH / 2, .032); front.scale.set(BW - .12, BH - .12, 1); cover.add(front);
      const inner = new T.Mesh(K.UNIT.plane, M.m('cloth-e', {side: T.DoubleSide})); inner.position.set(BW / 2 - .02, BH / 2, -.032); inner.rotation.y = Math.PI; inner.scale.set(BW - .1, BH - .1, 1); cover.add(inner);
    }
    book.position.set(BOOKX, BOTY + .06, 0);
    marker('book', book, 0, 1.2, 0); marker('bookBase', book, 0, 0, 0);
    /* fog + padlock */
    const fogMat = M.m('concrete', {transparent: true, opacity: .93, depthWrite: false, shade: 1.0, roughness: 1});
    const fogs = [[-.9, .4, .5, .9], [.8, .5, .5, .85], [0, 1.2, .6, .8], [-.7, 1.8, .4, .7], [.7, 1.75, .4, .7], [0, .3, .8, .9], [-.3, .9, .9, .75], [.4, 1.2, .9, .7], [0, 2.3, .2, .6]].map(([x, y, z, r]) => ({m: K.mesh(K.UNIT.sphereLo, fogMat, book, {p: [x, y, z], s: [r, r, r], cast: false}), x, y, z, r}));
    const lock = new T.Group(); book.add(lock); lock.position.set(0, 1.25, 1.15);
    {
      const gold = M.m('cloth-c', {roughness: .35, metalness: .3}), dk = M.m('visor');
      rbox(gold, lock, .62, .5, .24, .09, [0, 0, 0]);
      const sh = new T.Mesh(new T.TorusGeometry(.2, .05, 6, 16, Math.PI), M.m('steel', {roughness: .3, metalness: .5})); sh.position.set(0, .22, 0); lock.add(sh);
      K.mesh(K.UNIT.cylLo, dk, lock, {p: [0, .02, .13], s: [.06, .02, .06], r: [Math.PI / 2, 0, 0]});
    }

    /* ---- two different generic consumer headsets on shop boxes ---- */
    const shop = new T.Group(); sc.add(shop);
    const boxA = new T.Group(), boxB = new T.Group(); shop.add(boxA, boxB); boxA.position.set(BXA, BOTY + .12, 0); boxB.position.set(BXB, BOTY + .12, 0);
    {
      const dkShell = M.m('headset', {roughness: .5, shade: 1.6}), pan = M.m('cloth-e', {roughness: .5}), acc = M.m('lamp', {roughness: .5}), dk = M.gloss('visor', {roughness: .15}), foam = M.m('foam', {roughness: .95}), steel = M.m('steel', {roughness: .5});
      rbox(M.m('cloth-f', {roughness: .7}), boxA, 2.0, .9, 1.1, .08, [0, .45, 0]); rbox(acc, boxA, 2.02, .16, 1.12, .04, [0, .5, 0]);
      rbox(M.m('concrete', {roughness: .8, shade: .85}), boxB, 2.0, .9, 1.1, .08, [0, .45, 0]); rbox(steel, boxB, 2.02, .16, 1.12, .04, [0, .5, 0]);
      /* A: a boxy block with a light front plate, two sensor dots, thick side struts and a loop strap */
      const A1 = new T.Group(); A1.position.set(0, .9, 0); A1.rotation.y = .35; boxA.add(A1);
      rbox(dkShell, A1, 1.6, .9, .76, .16, [0, .5, 0]); rbox(pan, A1, 1.36, .56, .05, .09, [0, .52, .39]);
      [-1, 1].forEach(sx => { ball(dk, A1, .085, [sx * .42, .6, .42]); rbox(dkShell, A1, .13, .2, 1.1, .05, [sx * .86, .55, -.5]); });
      rbox(dk, A1, .38, .18, .08, .06, [0, .22, .38]); ball(acc, A1, .06, [0, .86, .35]);
      const stA = new T.Mesh(new T.TorusGeometry(.72, .06, 6, 24), foam); stA.rotation.x = Math.PI / 2; stA.position.set(0, .55, -.95); stA.scale.set(1.15, 1.35, 1); A1.add(stA);
      rbox(foam, A1, .16, .06, 1.1, .03, [0, .98, -.35]);
      /* B: a wide, low goggle in a cream shell with a dark wrap panel and a fabric band */
      const B1 = new T.Group(); B1.position.set(0, .9, 0); B1.rotation.y = -.3; boxB.add(B1);
      ball(pan, B1, 1, [0, .5, 0], [1.0, .55, .66]); rbox(dk, B1, 1.62, .58, .1, .22, [0, .5, .44]);
      [-1, 1].forEach(sx => { K.mesh(K.UNIT.cylLo, steel, B1, {p: [sx * .42, .5, .5], s: [.2, .02, .2], r: [Math.PI / 2, 0, 0]}); ball(dkShell, B1, .07, [sx * .72, .78, .22]); });
      const stB = new T.Mesh(new T.TorusGeometry(.78, .07, 6, 28), foam); stB.rotation.x = Math.PI / 2; stB.position.set(0, .5, -.45); stB.scale.set(1.05, 1.1, 1); B1.add(stB);
      const topB = new T.Mesh(new T.TorusGeometry(.62, .05, 6, 20, Math.PI), foam); topB.rotation.set(0, Math.PI / 2, 0); topB.position.set(0, .5, -.2); topB.scale.set(1, 1, 1); B1.add(topB);
    }
    marker('boxA', boxA, 0, 2.4, 0); marker('boxB', boxB, 0, 2.4, 0); marker('boxAb', boxA, 0, -.1, 0);

    /* ---- the living-room vignette 「家裡」 behind the headsets ---- */
    const room = new T.Group(); sc.add(room); room.position.set(ROOMX, BOTY + .06, -1.0);
    {
      const wood = M.m('wood', {shade: .85}), wall = M.m('concrete', {shade: .72}), sofa = M.m('cloth-f', {shade: 1.5}), glassM = M.basic('glass', {transparent: true, opacity: .55}), lampM = M.m('lamp', {emissive: 'lamp', emissiveIntensity: .6, roughness: .6});
      rbox(wood, room, 6.4, .12, 4.2, .04, [0, .06, 0]);
      rbox(wall, room, 6.4, 3.1, .14, .04, [0, 1.6, -2.0]);
      rbox(M.m('wood', {shade: .7}), room, 1.4, 1.2, .08, .03, [-1.9, 1.9, -1.9]); K.mesh(K.UNIT.plane, glassM, room, {p: [-1.9, 1.9, -1.84], s: [1.2, 1.0, 1], cast: false});
      rbox(sofa, room, 2.4, .6, 1.0, .2, [-.2, .45, -1.25]); rbox(sofa, room, 2.4, .8, .3, .12, [-.2, .85, -1.65]);
      [-1, 1].forEach(sx => rbox(sofa, room, .3, .75, 1.0, .12, [-.2 + sx * 1.3, .55, -1.25]));
      K.mesh(K.UNIT.cylLo, M.m('steel'), room, {p: [2.4, 1.1, -1.5], s: [.05, 2.0, .05]}); K.mesh(K.UNIT.cone, lampM, room, {p: [2.4, 2.2, -1.5], s: [.4, .55, .4], r: [Math.PI, 0, 0]});
    }
    marker('room', room, 0, 3.4, 0);
    pt('trkTop', X0 + .2, TOPY - .1); pt('trkBot', X0 + .2, BOTY - .08);
    pt('y1990', BOOKX, BOTY - .1); pt('y2016', ROOMX, BOTY - .1);
    pt('br1', TVX + 1.2, TOPY - .15); pt('br2', TVX + 1.2, 1.6); pt('br3', ROOMX, 1.6); pt('br4', ROOMX, .8); pt('roomL', 17.7, 1.2);
    pt('viewer', 12.0, TOPY);

    S.pieces = {dashes, rA, rB, lA, lB, sleepers, arrowhead, arrowGrp, tv, hel, isle, bal, cart, wheels, book, bookIn, cover, fogs, lock, shop, room, deco, scr, TVS};
  }

  function update(p, S) {
    const P = S.pieces, full = XEND - X0, len = full * p.draw + p.ext * EXT;
    P.dashes.count = Math.round(p.draw * 66); P.dashes.visible = P.dashes.count > 0;
    const setRail = (r, L) => { r.scale.x = Math.max(.001, L); r.visible = L > .01; };
    setRail(P.rA, len); setRail(P.rB, len); setRail(P.lA, len * p.lit); setRail(P.lB, len * p.lit);
    P.sleepers.count = Math.min(48, Math.floor(len / .48)); P.sleepers.visible = P.sleepers.count > 0;
    P.arrowhead.visible = p.draw > .02; P.arrowhead.position.set(X0 + len + .35, BOTY + .09, 0); P.arrowGrp.position.copy(P.arrowhead.position);
    /* clouds + stars drift out of the TV screen */
    for (const d of P.deco) {
      const t = p.drift; d.g.visible = t > .01;
      d.g.position.set(lerp(P.TVS[0], d.to[0], t), lerp(P.TVS[1], d.to[1], t), lerp(P.TVS[2], d.to[2], t));
      d.g.scale.setScalar(Math.max(.001, d.s * t));
    }
    /* TV */
    const tv = P.tv; tv.userData.scrMat.color.setScalar(p.tvOn); tv.userData.halo.material.opacity = .26 * p.tvOn; tv.userData.halo.visible = p.tvOn > .01;
    const sw = Math.round(p.swirl * 40) / 40;
    if (sw !== swirlNow) { swirlNow = sw; P.scr.redraw(); }
    pop(P.hel, p.helm); pop(P.isle, p.isle);
    P.isle.position.set(HELX, lerp(TOPY + 2.9, TOPY + 4.9, clamp(p.isle)), 0); P.isle.rotation.y = -.25;
    pop(P.bal, p.ball);
    const cx = lerp(1.1, 4.2, p.cart); P.cart.position.set(cx, BOTY + .13, 0); P.cart.visible = p.draw > .5;
    for (const w of P.wheels) w.rotation.z = -cx / .28;
    /* book: falls from above and bounces once */
    const d = p.drop, fall = d <= 0 ? 1 : d >= 1 ? 0 : d < .6 ? 1 - Math.pow(d / .6, 2) : .1 * 4 * ((d - .6) / .4) * (1 - (d - .6) / .4);
    P.book.visible = d > .002; P.book.position.set(BOOKX - .8 * p.open, BOTY + .06 + 6 * fall, 0); P.book.rotation.set(0, -.18 + .5 * fall, .5 * fall);
    P.cover.rotation.y = -p.open * 2.7;
    P.fogs.forEach((f, i) => { const s = Math.max(.001, p.fog); f.m.visible = p.fog > .01; f.m.scale.setScalar(f.r * s); f.m.position.set(f.x, f.y + (1 - p.fog) * .5, f.z); });
    P.lock.visible = p.fog > .01; P.lock.scale.setScalar(Math.max(.001, p.fog)); P.lock.rotation.z = (1 - p.fog) * .5;
    pop(P.shop, p.shop); P.shop.position.set(ROOMX * (1 - clamp(p.shop)) * 0, 0, 0);
    pop(P.room, p.room);
  }

  /* the two views: the world, and a separate headset that renders in at p2·12 */
  const world = view3d(Object.assign({}, FULL, {from: b + 2, to: b + 16,
    op: {[b + 12]: .1, [b + 13]: 1, [b + 14]: .12},
    model: v => K.stage(v, {fov: 30, near: .5, far: 120, defaults: WD, tween: {dur: CAMDUR}, rig: {area: 14, target: [10, 0, 0], key: [14, 10, 9], far: 60, map: 2048}, build, update}),
    at: k => stateAt(k)}));
  world.cfg.overlay = overlay;

  const hset = view3d({x: 150, y: 30, w: 1300, h: 760, from: b + 12, to: b + 13,
    model: v => K.prop(v, 'headset', {floor: true}),
    at: k => k < b + 12 ? K.params('headset', {yaw: .5, pitch: .2, dist: 1.75, ty: .0, real: 0, glow: .1})
                         : K.params('headset', {yaw: .5, pitch: .2, dist: 1.75, ty: .0, real: 1, glow: .7, $delay: {real: 1.3, glow: 2.2}, $dur: {real: 1.4, glow: .8}, $ease: {real: 'linear'}})});

  /* ====================================================================================
     SVG, beat by beat
     ==================================================================================== */
  /* p2·0 — header: VR home, panel ② lit */
  Home.header(b, 2, '從科幻到真實產品', null);

  /* p2·1 — who said "virtual reality" first? nobody is sure */
  {
    const bub = item({from: b + 1, to: b + 2, delay: 150});
    Kit2D.bubble(bub, {x: 800, y: 300, w: 1080, h: 230, text: 'virtual reality · 虛擬實境', size: 80, tail: 'down', weight: 900, stroke: C.render});
    [[420, 0], [800, 1], [1180, 2]].forEach(([x, i]) => {
      const g = item({from: b + 1, to: b + 2, delay: 600 + i * 220});
      paint(el('circle', {cx: x, cy: 690, r: 56}, g), {fill: C.line});
      paint(el('path', {d: `M${x - 120} 850Q${x - 120} 760 ${x} 758Q${x + 120} 760 ${x + 120} 850Z`}, g), {fill: C.line});
      text(g, '？', {x: x + 74, y: 612, size: 120, weight: 900, fill: C.ink});
      const ty = 456, tx = 800 + (x - 800) * .32;
      arrow(g, x - 20, 600, tx, ty + 16, C.muted, 4);
    });
    const st = item({from: b + 1, to: b + 2, delay: 1500, cls: 'stamp'});
    Kit2D.stamp(st, '沒有人能確定', {x: 1260, y: 150, size: 64, color: C.ink, rot: -7});
  }

  /* track names (follow the 3D) */
  function trackLabels(k0, k1) {
    const g = item({from: k0, to: k1, top: true, delay: 300, cls: 'fade'});
    const t1 = fol(g, 'trkTop', 0, 30); text(t1, '故事 · 夢想', {size: 36, weight: 700, fill: C.render, anchor: 'start'});
    const t2 = fol(g, 'trkBot', 0, 34); text(t2, '科技 · 真的做出來', {size: 36, weight: 700, fill: C.ink, anchor: 'start'});
  }
  trackLabels(b + 2, b + 3); trackLabels(b + 6, b + 7); trackLabels(b + 11, b + 12); trackLabels(b + 13, b + 14);

  /* p2·2 — two tracks draw in, TV switches on: nothing extra (all 3D) */

  /* photo cards (2D <img>-like SVG images; hard 4 px shadow, paper border, slight tilt) */
  {
    const st = document.createElement('style');
    st.textContent = ':root{--p2-sh:#B9B29E}:root[data-theme="dark"]{--p2-sh:#0A0C2B}';
    document.head.appendChild(st);
  }
  function photo(g, src, w, h, rot, bd = 10) {
    const r = el('g', {transform: `rotate(${rot})`}, g);
    el('rect', {x: -w / 2 - bd + 4, y: -h / 2 - bd + 4, width: w + 2 * bd, height: h + 2 * bd, rx: 3, style: 'fill:var(--p2-sh)'}, r);
    el('rect', {x: -w / 2 - bd, y: -h / 2 - bd, width: w + 2 * bd, height: h + 2 * bd, rx: 3, style: 'fill:var(--paper)'}, r);
    const im = el('image', {x: -w / 2, y: -h / 2, width: w, height: h, preserveAspectRatio: 'xMidYMid slice'}, r);
    im.setAttribute('href', src);
    return r;
  }
  function card(from, x, y, src, w, h, rot, delay, cls = 'pop') {
    const g = item({from, to: from + 1, top: true, x, y, delay, cls});
    return photo(g, src, w, h, rot);
  }

  /* p2·3 — closing on the TV: fanned Doctor Who cards + caption and tags */
  {
    const I = 'assets/img/';
    card(b + 3, 885, 330, I + 'doctor-who-1.jpg', 260, 370, -6, 1100);
    card(b + 3, 1375, 335, I + 'doctor-who-2.jpg', 260, 327, 6, 1400);
    card(b + 3, 1130, 330, I + 'doctor-who-poster.jpg', 260, 365, -1, 1700);
    const cap = item({from: b + 3, to: b + 4, top: true, delay: 2000, cls: 'slide-up'});
    tag(cap, '《超時空奇俠》Doctor Who', C.ink, {x: 1130, y: 760, size: 40});
    [['英國電視劇', C.muted, 735, 0], ['可能是最早的例子', C.render, 815, 1]].forEach(([t, c, y, i]) => {
      const g = item({from: b + 3, to: b + 4, top: true, delay: 900 + i * 300, cls: 'slide-right'});
      tag(g, t, c, {x: 450, y, size: 40});
    });
  }

  /* p2·4 — the helmet: key art + logo cards, small tags */
  {
    const I = 'assets/img/';
    card(b + 4, 265, 262, I + 'sao-art.jpg', 370, 370, -3, 1000);
    card(b + 4, 265, 730, I + 'sao-logo.jpg', 280, 158, 2, 1500);
    const g1 = item({from: b + 4, to: b + 5, top: true, delay: 1900, cls: 'slide-left'});
    tag(g1, '日本動畫', C.muted, {x: 600, y: 730, size: 38});
    const g = item({from: b + 4, to: b + 5, top: true, delay: 2000, cls: 'fade'});
    ptag(g, 'helm', 'NerveGear 頭盔', C.render, -330, 150, {size: 32});
  }

  /* p2·5 — five senses into the helmet; the island world renders in above */
  {
    const SENSES5 = {sight: ['視覺', '看'], sound: ['聽覺', '聽'], smell: ['嗅覺', '聞'], touch: ['觸覺', '摸'], taste: ['味覺', '嚐']};
    const S5 = ['sight', 'sound', 'smell', 'touch', 'taste'], paths = [];
    S5.forEach((nm, i) => {
      const y = 160 + i * 130, col = C[nm], zh = SENSES5[nm];
      const g = item({from: b + 5, to: b + 6, top: true, delay: 250 + i * 160, cls: 'pop'});
      Kit2D.sense(g, nm, {x: 1050, y, s: .9, labels: false});
      text(g, zh[0], {x: 1118, y: y + 14, size: 46, weight: 700, fill: C.ink, anchor: 'start'});
      text(g, zh[1], {x: 1236, y: y + 14, size: 42, weight: 700, fill: col, anchor: 'start'});
      const l = item({from: b + 5, to: b + 6, top: true, delay: 450 + i * 160, cls: 'fade'});
      const path = paint(el('path', {d: 'M0 0'}, l), {stroke: col, w: 4, dash: '10 9'});
      const dot = paint(el('circle', {r: 7}, l), {fill: col});
      paths.push({path, dot, y, i});
    });
    customs.push(v => {
      if (v.cur.draw === undefined) return;
      const h = K.stagePoint(v, 'helm');
      paths.forEach(o => {
        const ex = h.x + 100, ey = h.y + (o.i - 2) * 42, sx = 1000, sy = o.y;
        o.path.setAttribute('d', `M${sx} ${sy}C${sx - 220} ${sy} ${ex + 200} ${ey} ${ex} ${ey}`);
        o.dot.setAttribute('cx', ex); o.dot.setAttribute('cy', ey);
      });
    });
    const t = item({from: b + 5, to: b + 6, top: true, delay: 1300, cls: 'slide-up'});
    tag(t, '好像真的活在遊戲裡', C.render, {x: 800, y: 836, size: 40});
  }

  /* p2·6 — the bottom track lights up: cart 「科技」 far behind the balloon 「夢想」 */
  {
    const g = item({from: b + 6, to: b + 7, top: true, delay: 1100, cls: 'pop'});
    const f1 = fol(g, 'ball', 0, 0); tag(f1, '夢想', C.sound, {x: 0, y: -105, size: 44});
    const f2 = fol(g, 'cart', 0, 0); tag(f2, '科技', C.ink, {x: 0, y: -80, size: 40});
    const a = item({from: b + 6, to: b + 7, top: true, delay: 2000, cls: 'fade'});
    const fa = fol(a, 'cart', 0, 0);
    curveArrow(fa, 90, -70, 250, -330, 480, -290, C.render, 5);
    tag(fa, '慢慢跟上', C.render, {x: 330, y: -200, size: 42});
  }

  /* p2·7..9 — year label under the bottom rail */
  {
    const g = item({from: b + 7, to: b + 10, top: true, delay: 1300, cls: 'pop'});
    const f = fol(g, 'y1990', 0, 64); text(f, '1990 年代', {size: 56, weight: 900, fill: C.ink});
  }
  /* p2·8 — fog + padlock tags, vocabulary chips */
  {
    const l = [['很少人懂', C.ink, 300, 270], ['很神秘', C.ink, 1300, 270]];
    l.forEach(([s, c, x, y], i) => { const g = item({from: b + 8, to: b + 9, top: true, delay: 600 + i * 300, cls: 'pop'}); tag(g, s, c, {x, y, size: 48}); });
    const c1 = item({from: b + 8, to: b + 9, top: true, delay: 1300, cls: 'fade'});
    Kit2D.term(c1, {en: 'niche', zh: '利基', mark: 8, x: 300, y: 380, size: 44});
    const c2 = item({from: b + 8, to: b + 9, top: true, delay: 1600, cls: 'fade'});
    Kit2D.term(c2, {en: 'heretofore', zh: '以前', mark: 7, x: 1300, y: 380, size: 44});
  }
  /* p2·9 — fog clears (demystify), a crowd gathers */
  {
    const d = item({from: b + 9, to: b + 10, top: true, delay: 500, cls: 'fade'});
    Kit2D.term(d, {en: 'demystify', zh: '去除神秘', mark: 6, x: 800, y: 130, size: 52});
    const g = item({from: b + 9, to: b + 10, top: true, delay: 300, cls: 'fade'});
    const cg = fol(g, 'bookBase', 0, 20);
    const people = [[-400, 'r'], [-290, 'r'], [-185, 'r'], [390, 'e'], [500, 'e'], [610, 'e']].map(([x, kind], i) => {
      const pg = el('g', {}, cg);
      Kit2D.picto(pg, {x: 0, y: 0, h: 168, color: C.ink, headset: kind === 'e'});
      if (kind === 'r') [-1, 1].forEach(sx => paint(el('circle', {cx: sx * 9, cy: -168 * .82, r: 7}, pg), {stroke: C.ink, w: 3}));
      return {pg, x, i};
    });
    seq(b + 9, 1.9, u => {
      people.forEach(o => {
        const t = easeOut(clamp(u * 1.2 - o.i * .06)), far = o.x < 0 ? -760 : 760;
        o.pg.setAttribute('transform', `translate(${(lerp(far, o.x, t)).toFixed(1)} ${(-Math.abs(Math.sin(t * 20 + o.i)) * 9 * (t < 1 ? 1 : 0)).toFixed(1)})`);
      });
    });
    const tg = item({from: b + 9, to: b + 10, top: true, delay: 1600, cls: 'pop'});
    const fr = fol(tg, 'bookBase', 0, 0); tag(fr, '一起參與', C.safe, {x: -290, y: -360, size: 42});
    const fe = fol(tg, 'bookBase', 0, 0); const ent = Kit2D.term(fe, {en: 'enthusiasts', mark: 9, x: 500, y: -250, size: 40});
  }

  /* p2·10 — two headsets in shop boxes */
  {
    const g = item({from: b + 10, to: b + 12, top: true, delay: 1500, cls: 'pop'});

    const gb = item({from: b + 10, to: b + 11, top: true, delay: 1500, cls: 'pop'});
    ptag(gb, 'boxA', 'HTC Vive', C.ink, 0, -90, {size: 40, leader: false});
    ptag(gb, 'boxB', 'Facebook Oculus', C.ink, 0, -90, {size: 40, leader: false});
    const y = item({from: b + 10, to: b + 12, top: true, delay: 1400, cls: 'pop'});
    const f = fol(y, 'y2016', 0, 40); text(f, '2016', {size: 60, weight: 900, fill: C.ink});
    const bg = item({from: b + 10, to: b + 11, top: true, delay: 1900, cls: 'pop'});
    Kit2D.icon(bg, 'bag', {x: 540, y: 110, s: 3, color: C.safe});
    tag(bg, '一般人買得到', C.safe, {x: 860, y: 110, size: 52});
  }

  /* p2·11 — the long bracket 「好幾十年」 and the living room 「家裡」 */
  {
    const g = item({from: b + 11, to: b + 12, top: true, delay: 500, cls: 'fade'});
    const br = paint(el('path', {d: 'M0 0'}, g), {stroke: C.render, w: 6});
    const head = paint(el('path', {d: 'M0 0'}, g), {fill: C.render});
    const txt = text(g, '好幾十年', {size: 76, weight: 900, fill: C.render});
    let u = 1, last = null;
    const apply = () => {
      if (!last) return;
      br.setAttribute('d', last.d); const L = br.getTotalLength();
      br.style.strokeDasharray = L; br.style.strokeDashoffset = L * (1 - u);
      head.style.opacity = u > .97 ? 1 : 0;
    };
    customs.push(v => {
      if (v.cur.draw === undefined) return;
      const P = [1, 2, 3, 4].map(i => K.stagePoint(v, 'br' + i));
      const d = `M${P[0].x} ${P[0].y}L${P[1].x} ${P[1].y}L${P[2].x} ${P[2].y}L${P[3].x} ${P[3].y}`;
      head.setAttribute('d', `M${P[3].x} ${P[3].y + 10}l-18 -34h36z`);
      txt.setAttribute('x', (P[1].x + P[2].x) / 2); txt.setAttribute('y', P[1].y - 44);
      last = {d}; apply();
    });
    seq(b + 11, 1.4, t => { u = easeIO(t); apply(); }, 300);
    const room = item({from: b + 11, to: b + 12, top: true, delay: 2000, cls: 'pop'});
    ptag(room, 'roomL', '家裡', C.ink, 0, 0, {size: 46, leader: false});
  }

  /* p2·12 — three tokens merge; a headset renders in (the 3D headset view above) */
  {
    const T3 = [['cloud', '夢想', 260, 200], ['book', '書', 260, 640], ['chip', '技術', 1340, 420]];
    const glow = item({from: b + 12, to: b + 13, cls: 'fade'});
    const gr = el('radialGradient', {id: 'p2glow'}, defs);
    [[0, .75], [.45, .3], [1, 0]].forEach(([o, a]) => el('stop', {offset: o, 'stop-color': '#9be7ff', 'stop-opacity': a}, gr));
    el('ellipse', {cx: 800, cy: 410, rx: 520, ry: 380, fill: 'url(#p2glow)'}, glow);
    const tg = item({from: b + 12, to: b + 13, top: true, cls: 'fade'});
    const toks = T3.map(([ic, zh, x, y]) => {
      const g = el('g', {}, tg);
      paint(el('circle', {r: 84}, g), {fill: C.paper, stroke: C.render, w: 5});
      Kit2D.icon(g, ic, {x: 0, y: -8, s: 2, color: C.ink});
      text(g, zh, {x: 0, y: 118, size: 44, weight: 900, fill: C.ink});
      return {g, x, y};
    });
    const ring = paint(el('circle', {cx: 800, cy: 410, r: 10}, tg), {stroke: C.render, w: 6});
    seq(b + 12, 1.9, u => {
      const f = easeIO(clamp(u / .6)), m = clamp((u - .6) / .4);
      toks.forEach(t => {
        t.g.setAttribute('transform', `translate(${lerp(t.x, 800, f)} ${lerp(t.y, 410, f)}) scale(${Math.max(.001, 1 - m)})`);
        t.g.style.opacity = u >= 1 ? 0 : 1;
      });
      ring.setAttribute('r', 10 + 420 * easeOut(m)); ring.style.opacity = m > 0 && m < 1 ? 1 - m : 0;
    });
    const t = item({from: b + 12, to: b + 13, top: true, delay: 1700, cls: 'slide-up'});
    text(t, '不是一天就出現的', {x: 800, y: 810, size: 80, weight: 900, fill: C.ink});
  }

  /* p2·13 — viewer + helmet: 「我們能不能真的做出來？」, bubble → lightbulb pushes the arrowhead on */
  {
    const v = item({from: b + 13, to: b + 14, top: true, delay: 150, cls: 'fade'});
    const fv = fol(v, 'viewer', 0, 10); Kit2D.picto(fv, {x: 0, y: 0, h: 150, color: C.ink});
    const bb = item({from: b + 13, to: b + 14, top: true, delay: 600, cls: 'pop'});
    Kit2D.bubble(bb, {x: 1150, y: 125, w: 640, h: 100, text: '我們能不能真的做出來？', size: 44, kind: 'thought', tail: 'left', stroke: C.render});
    const bulb = item({from: b + 13, to: b + 14, top: true, delay: 1700, cls: 'stamp'});
    const fl = fol(bulb, 'arrow', 0, 0); Kit2D.icon(fl, 'lightbulb', {x: -100, y: -140, s: 3.2, color: C.render});
    const push = item({from: b + 13, to: b + 14, top: true, delay: 2300, cls: 'fade'});
    const fp = fol(push, 'arrow', 0, 0);
    tag(fp, '一直往前進步', C.render, {x: -175, y: -255, size: 44});
    arrow(fp, -70, -85, -8, -28, C.render, 5);
    card(b + 13, 1062, 305, 'assets/img/sao-art.jpg', 170, 170, 4, 1000);
  }

  /* p2·14–15 — textbook key point, Part 2 */
  KeyPoint.page({lead: b + 14, beats: [b + 15], kp: 1});
});
