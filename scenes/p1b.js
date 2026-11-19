'use strict';
/* p1b（12 個 beat）：輸入裝置（滑鼠、線控手套、全方位跑步機）→ 畫面裡走很遠 → 兩種世界（很像真實：飛行模擬；很不一樣：龍）
   → 高擬真還很難（蘋果、滑桿、三條同步軌道）→ 會越來越好 → 課本重點 */
section('p1b', NOTES_BY_SECTION.p1b, (b) => {
  const T = THREE, K = Kit3D;
  const clamp = (v, a = 0, c = 1) => Math.min(c, Math.max(a, v));
  const lerp = (a, c, t) => a + (c - a) * t;
  const sstep = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  /* section-local colour tokens (3D reads every custom property on :root) */
  const rs = document.documentElement.style;
  rs.setProperty('--p1b-apple', '#E5483A');
  rs.setProperty('--p1b-dragon', '#F2B544');
  rs.setProperty('--p1b-belly', '#FFE3A6');
  rs.setProperty('--p1b-wing', '#D9503F');
  rs.setProperty('--p1b-cloud', '#FFFFFF');
  rs.setProperty('--p1b-hill', '#171A4A');
  rs.setProperty('--p1b-runway', '#3A3D6E');
  const BASE = Object.assign({}, K.DEFAULTS.camera);

  /* ============================================================================================
     1. input devices (b … b+3): three pedestals — mouse, wired glove, omni-directional treadmill
     ============================================================================================ */
  const PX = [-5.1, -.5, 4.9];            // pedestal x
  const PTOP = .6;                         // pedestal top height
  const DEVD = Object.assign({}, BASE, {yaw: .3, pitch: .36, dist: 16.5, tx: -.1, ty: .9, drop: 0, mv: 0, glove: 0, curl: 0, pulse: 0, tread: 0, walk: 0, slide: 0, turn: 0});
  const camAt = {
    0: {tx: -.1, dist: 16.5}, 1: {tx: -.4, dist: 14.2}, 2: {tx: 3.7, dist: 12.4}, 3: {tx: 7.8, dist: 12.4}
  };
  const devView = view3d({x: 0, y: 0, w: 1600, h: 900, from: b, to: b + 4,
    model: v => K.stage(v, {
      fov: 30, far: 120, rig: {area: 11, target: [1, 0, 0], key: [4, 10, 8], map: 2048},
      defaults: DEVD,
      tween: {dur: {drop: .8, mv: 1.5, glove: .7, curl: .9, pulse: 1.8, tread: 1.0, walk: 2.1, slide: 2.1, turn: 2.1},
        ease: {pulse: 'linear', walk: 'linear', slide: 'linear', turn: 'linear', mv: 'inOut'}},
      build(S) {
        const M = S.mats;
        S.add(K.gridFloor(M, {size: 34, step: 1, fade: 13}));
        K.shadowCatcher(S.scene, 34, .3);
        const pedM = M.m('cloth-f'), rimM = M.m('concrete');
        PX.forEach(x => {
          K.mesh(K.UNIT.cyl, pedM, S.scene, {p: [x, PTOP / 2, 0], s: [1.7, PTOP, 1.7], receive: true});
          K.mesh(K.UNIT.cyl, rimM, S.scene, {p: [x, PTOP + .02, 0], s: [1.55, .05, 1.55], receive: true});
        });
        /* --- pedestal 1: mouse + mat + monitor with a cursor --- */
        const g1 = new T.Group(); g1.position.set(PX[0], PTOP + .05, 0); S.add(g1);
        K.rbox(M.m('cloth-f', {shade: 1.4}), g1, 2.6, .06, 1.9, .03, [0, 0, .45]);          // mouse mat
        const mouse = new T.Group(); g1.add(mouse);
        K.rbox(M.m('cloth-e'), mouse, 1.3, .5, 2.0, .26, [0, .3, 0]);
        K.rbox(M.m('cloth-f'), mouse, 1.2, .06, .06, .02, [0, .55, -.35]);                  // button split
        K.rbox(M.m('cloth-f'), mouse, .04, .06, .75, .02, [0, .56, -.62]);
        K.mesh(K.UNIT.cylLo, M.m('cloth-a'), mouse, {p: [0, .58, -.4], s: [.09, .1, .09], r: [0, 0, Math.PI / 2]});
        const mon = new T.Group(); mon.position.set(0, 0, -1.0); g1.add(mon);
        K.rbox(M.m('headset'), mon, 2.5, 1.7, .14, .08, [0, 1.05, 0]);
        K.rbox(M.m('headset'), mon, .5, .5, .3, .05, [0, .3, .02]);
        K.rbox(M.m('headset'), mon, 1.0, .08, .6, .04, [0, .05, .05]);
        const scr = K.mesh(K.UNIT.plane, M.basic('visor'), mon, {p: [0, 1.05, .075], s: [2.3, 1.5, 1], cast: false});
        const cs = new T.Shape(); cs.moveTo(0, 0); cs.lineTo(0, -.34); cs.lineTo(.09, -.26); cs.lineTo(.2, -.4); cs.lineTo(.27, -.36); cs.lineTo(.16, -.22); cs.lineTo(.27, -.2); cs.closePath();
        const cursor = new T.Mesh(new T.ShapeGeometry(cs), M.basic('cloth-e')); cursor.position.z = .09; mon.add(cursor);
        /* --- pedestal 2: wired glove, cable, monitor with a wireframe hand --- */
        const g2 = new T.Group(); g2.position.set(PX[1], PTOP + .05, 0); S.add(g2);
        const glove = K.hand(M, {glove: true}); const GS = 6.5;
        glove.group.position.set(-.85, .55, .35); g2.add(glove.group);
        const mon2 = new T.Group(); mon2.position.set(.75, 0, -.5); g2.add(mon2);
        K.rbox(M.m('headset'), mon2, 2.2, 1.6, .14, .08, [0, 1.15, 0]);
        K.rbox(M.m('headset'), mon2, .45, .6, .3, .05, [0, .3, .02]);
        K.rbox(M.m('headset'), mon2, .9, .08, .55, .04, [0, .05, .05]);
        K.mesh(K.UNIT.plane, M.basic('visor'), mon2, {p: [0, 1.15, .075], s: [2.0, 1.4, 1], cast: false});
        const vhand = K.hand(M, {}); const VS = 3.3;
        const wireM = M.wire('render', {transparent: true, opacity: .9});
        vhand.group.traverse(o => { if (o.isMesh) { o.material = wireM; o.castShadow = false; } });
        vhand.group.position.set(0, 1.0, .1); mon2.add(vhand.group);
        glove.setCable(new T.Vector3((.75 - -.85 - .15) / GS, (.2 - .55) / GS, (-.5 + .1 - .35) / GS));
        /* --- pedestal 3: the omni-directional treadmill --- */
        const tm = new T.Group(); tm.position.set(PX[2], PTOP + .05, 0); S.add(tm);
        const dishY = r => .18 + .14 * (r / 2) * (r / 2);
        const prof = [[.001, 0], [2.1, 0], [2.18, .06], [2.18, .34], [2.1, .37]];
        for (let i = 8; i >= 0; i--) { const r = 2.0 * i / 8; prof.push([Math.max(.001, r), dishY(r) - .014]); }
        K.mesh(K.lathe(prof, 40), M.m('cloth-f', {shade: 1.2, side: T.DoubleSide}), tm, {receive: true});
        const floorG = new T.RingGeometry(0, 1.85, 48, 8);
        { const pa = floorG.attributes.position; for (let i = 0; i < pa.count; i++) { const r = Math.hypot(pa.getX(i), pa.getY(i)); pa.setZ(i, dishY(r) + .016); } floorG.computeVertexNormals(); }
        const stripe = K.canvasTexture(M, 512, 512, (ctx, w, h, pal) => {
          ctx.fillStyle = K.hex(pal['cloth-f'].clone().multiplyScalar(1.7)); ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = K.hex(pal['cloth-e']); ctx.lineWidth = 16; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.globalAlpha = .9;
          for (let k = 0; k < 4; k++) { const y = k * 128 + 64; for (let c = 0; c < 4; c++) { const x = c * 128 + 64; ctx.beginPath(); ctx.moveTo(x - 38, y + 22); ctx.lineTo(x, y - 22); ctx.lineTo(x + 38, y + 22); ctx.stroke(); } }
          ctx.globalAlpha = 1;
        });
        stripe.tex.wrapS = stripe.tex.wrapT = T.RepeatWrapping; stripe.tex.repeat.set(1, 1);
        const floor = new T.Mesh(floorG, new T.MeshStandardMaterial({map: stripe.tex, roughness: .9, metalness: 0}));
        floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; tm.add(floor);
        const steel = M.m('steel', {roughness: .5});
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3; K.mesh(K.UNIT.cylLo, steel, tm, {p: [Math.cos(a) * 2.0, .7, Math.sin(a) * 2.0], s: [.07, .9, .07]}); }
        K.mesh(new T.TorusGeometry(2.0, .08, 8, 48), steel, tm, {p: [0, 1.15, 0], r: [Math.PI / 2, 0, 0]});
        const person = K.person(M, {hairStyle: 'short'}); person.group.scale.setScalar(1.3); person.group.rotation.y = Math.PI;
        person.group.position.set(0, dishY(0) + .03, 0); tm.add(person.group);
        /* four direction arrows around the platform */
        const as = new T.Shape(); as.moveTo(0, .42); as.lineTo(.34, 0); as.lineTo(.13, 0); as.lineTo(.13, -.4); as.lineTo(-.13, -.4); as.lineTo(-.13, 0); as.lineTo(-.34, 0); as.closePath();
        const arrowG = new T.ShapeGeometry(as);
        const arrows = [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([dx, dz]) => {       // 前 後 左 右 (the person faces -z)
          const mat = M.basic('render', {transparent: true}); const m = new T.Mesh(arrowG, mat);
          m.rotation.x = -Math.PI / 2; m.rotation.z = Math.atan2(-dx, -dz) + 0;    // shape +y -> direction
          const holder = new T.Group(); holder.position.set(dx * 2.75, .02, dz * 2.75); holder.rotation.y = Math.atan2(dx, dz) + Math.PI;
          m.rotation.set(-Math.PI / 2, 0, 0); holder.add(m); tm.add(holder);
          return {m, mat, holder};
        });
        S.dev = {mouse, cursor, glove, vhand, mon, mon2, tm, person, stripe, arrows, floor, GS, VS, dishY};
      },
      update(p, S) {
        const d = S.dev;
        /* mouse: drops in, then slides over the mat; the cursor copies it */
        d.mouse.visible = p.drop > .002;
        const mvx = lerp(-.6, .6, p.mv), mvz = .5 - .55 * Math.sin(Math.PI * p.mv);
        d.mouse.position.set(mvx, (1 - p.drop) * 4.5, mvz);
        d.mouse.rotation.y = Math.sin(Math.PI * 2 * p.mv) * .12;
        d.cursor.position.set(mvx * 1.1 - .2, 1.05 + (.5 - mvz) * 1.5, .09);
        /* glove */
        const gv = p.glove, show = gv > .002;
        d.glove.group.visible = show; d.glove.group.scale.setScalar(Math.max(.001, gv) * d.GS);
        d.mon2.visible = show; d.mon2.scale.setScalar(Math.max(.001, gv));
        d.glove.set({curl: p.curl, pulse: p.pulse});
        d.vhand.set({curl: p.curl}); d.vhand.group.scale.setScalar(d.VS);
        /* treadmill */
        const t = p.tread; d.tm.visible = t > .002; d.tm.scale.setScalar(Math.max(.001, t));
        d.person.set({headset: 1, walk: p.walk, smile: .6});
        d.stripe.tex.offset.y = p.slide * .25;
        d.arrows.forEach((a, i) => { const lit = clamp(1.25 - 2 * Math.abs(p.turn - i)); a.mat.opacity = .28 + .72 * lit; a.holder.scale.setScalar(1 + .22 * lit); });
      }
    }),
    at: k => {
      if (k < b) return K.params(DEVD, {});
      const cam = camAt[Math.min(3, k - b)] || camAt[3];
      const o = Object.assign({}, cam, {drop: 1, mv: 1, $dur: {}, $delay: {}});
      if (k === b) { o.mv = 1; o.$delay = {mv: .8}; return K.params(DEVD, o); }
      Object.assign(o, {glove: 1, curl: 1, pulse: 3});
      if (k === b + 1) { o.$delay = {pulse: .5, curl: 1.0}; return K.params(DEVD, o); }
      Object.assign(o, {tread: 1, walk: 3, slide: 3, turn: 3});
      if (k === b + 2) { o.$delay = {walk: .7, slide: .7, turn: .7}; o.$dur = {walk: 2.1, slide: 2.1, turn: 2.1}; }
      return K.params(DEVD, o);
    }});

  /* --- captions for b … b+3 --- */
  const chip = item({from: b, to: b + 3, cls: 'fade', top: true});
  tag(chip, '輸入裝置 · input devices', C.render, {x: 800, y: 92, size: 46});
  const cap0 = item({from: b, to: b + 1, cls: 'slide-up', delay: 500, top: true});
  tag(cap0, '滑鼠 · mouse', C.ink, {x: 800, y: 828, size: 46});
  const cap1 = item({from: b + 1, to: b + 2, cls: 'slide-up', delay: 400, top: true});
  Kit2D.term(cap1, {en: 'wired glove', mark: 'b', zh: '線控手套', x: 800, y: 832, size: 46});
  const cap2 = item({from: b + 2, to: b + 3, cls: 'slide-up', delay: 400, top: true});
  { const t1 = Kit2D.term(cap2, {en: 'omni-directional', mark: 'c', x: 0, y: 0, size: 42, anchor: 'start'});
    const t2 = Kit2D.term(cap2, {en: 'treadmill', mark: 3, zh: '全方位跑步機', x: t1.w + 30, y: 0, size: 42, anchor: 'start'});
    cap2.firstChild.parentNode.setAttribute('data-x', 1); const sh = 800 - (t1.w + 30 + t2.w) / 2; [t1, t2].forEach(t => { const m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(t.getAttribute('transform')); t.setAttribute('transform', `translate(${+m[1] + sh} 832)`); }); }
  const dirTags = item({from: b + 2, to: b + 3, cls: 'fade', delay: 900, top: true});

  /* direction labels for the four arrows: the stage pixel of each arrow follows the camera */
  const dl = ['前', '後', '左', '右'].map(s => { const g = el('g', {}, dirTags); tag(g, s, C.render, {x: 0, y: 0, size: 34}); return g; });
  const dirPts = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  devView.cfg.overlay = v => {
    if (!v.model) return;
    for (let i = 0; i < 4; i++) {
      const q = v.toStage(PX[2] + dirPts[i][0] * 3.45, PTOP + .1, dirPts[i][1] * 3.45);
      dl[i].setAttribute('transform', `translate(${q.x} ${q.y})`);
    }
  };

  /* ============================================================================================
     b+3: the headset view (a virtual path over hills, a long trail of footprints) beside the real person
     ============================================================================================ */
  const INS = {x: 790, y: 150, w: 710, h: 560};
  const bgIns = item({from: b + 3, to: b + 4, cls: 'fade'});
  paint(el('rect', {x: INS.x - 6, y: INS.y - 6, width: INS.w + 12, height: INS.h + 12, rx: 46}, bgIns), {fill: C.visor});
  const INSD = Object.assign({}, BASE, {yaw: 0, pitch: .14, dist: 20, tx: 0, ty: 1.5, tz: -12, trail: 0});
  const pathX = z => 2.8 * Math.sin(z * .08);
  const NF = 28;
  const insView = view3d(Object.assign({}, INS, {from: b + 3, to: b + 4,
    model: v => K.stage(v, {
      fov: 30, far: 140, rig: {area: 8, target: [0, 0, -8]},
      defaults: INSD, tween: {dur: {trail: 2.4}, ease: {trail: 'linear'}},
      build(S) {
        const M = S.mats, nx = 44, nz = 64, W = 44, D = 64;
        S.scene.fog = new T.Fog(0x171a4a, 22, 62); 
        const hgt = (x, z) => {
          const far = clamp(-z / 60);
          let h = (Math.sin(x * .28 + z * .09) * .9 + Math.cos(x * .17 - z * .13) * .7 + .4 * Math.sin(x * .6 + z * .21)) * (.35 + 1.9 * far)
            + far * far * 7 * (.5 + .5 * Math.sin(x * .2 + 1));
          const f = sstep((Math.abs(x - pathX(z)) - .9) / 2.4);
          return h * f;
        };
        const geo = new T.PlaneGeometry(W, D, nx, nz); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -D / 2 + 8);
        const pa = geo.attributes.position;
        for (let i = 0; i < pa.count; i++) pa.setY(i, hgt(pa.getX(i), pa.getZ(i)));
        geo.computeVertexNormals();
        const fillM = M.basic('#171A4A', {polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1});
        S.add(new T.Mesh(geo, fillM));
        const seg = [], N1 = nx + 1, vx = i => [pa.getX(i), pa.getY(i) + .01, pa.getZ(i)];
        for (let iz = 0; iz <= nz; iz++) for (let ix = 0; ix <= nx; ix++) {
          const i = ix + iz * N1;
          if (ix < nx) seg.push(...vx(i), ...vx(i + 1));
          if (iz < nz) seg.push(...vx(i), ...vx(i + N1));
        }
        const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(seg, 3));
        S.add(new T.LineSegments(lg, M.line('render', {transparent: true, opacity: .75})));
        /* footprints along the path (instanced) */
        const fp = new T.InstancedMesh(K.UNIT.sphereLo, M.basic('cloth-e'), NF);
        const m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(.2, .03, .4), ps = new T.Vector3();
        for (let i = 0; i < NF; i++) {
          const z = -1.2 - i * (50 / NF), side = i % 2 ? .38 : -.38;
          const ang = Math.atan2(pathX(z - 1) - pathX(z), -1);
          q.setFromAxisAngle(new T.Vector3(0, 1, 0), -ang);
          ps.set(pathX(z) + side, .04, z); m4.compose(ps, q, sc); fp.setMatrixAt(i, m4);
        }
        fp.frustumCulled = false; S.add(fp);
        /* start flag */
        const fl = new T.Group(); fl.position.set(pathX(-.6) + 1.5, 0, -.6); S.add(fl);
        K.mesh(K.UNIT.cylLo, M.basic('cloth-e'), fl, {p: [0, 1.0, 0], s: [.07, 2, .07], cast: false});
        const fs = new T.Shape(); fs.moveTo(0, 0); fs.lineTo(.9, -.35); fs.lineTo(0, -.7); fs.closePath();
        const fm = new T.Mesh(new T.ShapeGeometry(fs), M.basic('cloth-c', {side: T.DoubleSide})); fm.position.set(0, 2, 0); fl.add(fm);
        S.anchors.flag = (i, out) => out.set(pathX(-.6) + 1.5, 2.3, -.6);
        S.anchors.you = (i, out) => { const z = -1.2 - clamp(S.trail) * 49; return out.set(pathX(z), 1.0, z); };
        S.fp = fp; S.trail = 0;
      },
      update(p, S) { S.trail = p.trail; S.fp.count = Math.ceil(p.trail * NF); }
    }),
    at: k => K.params(INSD, {trail: k >= b + 3 ? 1 : 0, $delay: {trail: .35}})}));
  insView.d.style.borderRadius = '40px'; insView.d.style.overflow = 'hidden';
  const frameIns = item({from: b + 3, to: b + 4, cls: 'fade', top: true});
  paint(el('rect', {x: INS.x - 6, y: INS.y - 6, width: INS.w + 12, height: INS.h + 12, rx: 46}, frameIns), {stroke: C.foam, w: 12});
  paint(el('rect', {x: INS.x + 10, y: INS.y + 10, width: INS.w - 20, height: INS.h - 20, rx: 32}, frameIns), {stroke: C.render, w: 3});
  { const hud = item({from: b + 3, to: b + 4, cls: 'fade', delay: 500, top: true});
    text(hud, 'VR 視角', {x: INS.x + 46, y: INS.y + 66, size: 34, font: 'pixel', fill: C.render, anchor: 'start'});
    paint(el('path', {d: `M${INS.x + 46} ${INS.y + 84}h150`}, hud), {stroke: C.render, w: 3}); }
  const youG = item({from: b + 3, to: b + 4, cls: 'fade', delay: 700, top: true});
  const flagG = item({from: b + 3, to: b + 4, cls: 'fade', delay: 700, top: true});
  const flagIn = el('g', {}, flagG);
  text(flagIn, '起點', {x: 0, y: 0, size: 28, font: 'pixel', fill: C.render, anchor: 'start'});
  const youIcon = el('g', {}, youG);
  paint(el('path', {d: 'M0 0 L-16 -30 A22 22 0 1 1 16 -30 Z'}, youIcon), {fill: C.hl});
  text(youIcon, '你', {x: 0, y: -42, size: 28, weight: 900, fill: C.onHl});
  insView.cfg.overlay = v => {
    if (!v.model) return;
    const a = K.stagePoint(v, 'you'), f = K.stagePoint(v, 'flag');
    youIcon.setAttribute('transform', `translate(${a.x} ${a.y})`);
    flagIn.setAttribute('transform', `translate(${f.x + 14} ${f.y + 18})`);
  };
  const t3a = item({from: b + 3, to: b + 4, cls: 'slide-up', delay: 600, top: true});
  tag(t3a, '人在原地', C.ink, {x: 420, y: 780, size: 46});
  const t3b = item({from: b + 3, to: b + 4, cls: 'slide-up', delay: 1500, top: true});
  tag(t3b, '畫面裡走了很遠', C.render, {x: 1145, y: 780, size: 46});

  /* ============================================================================================
     2. two kinds of worlds (b+4 … b+6): split stage
     ============================================================================================ */
  const LP = {x: 80, y: 190, w: 700, h: 540}, RP = {x: 820, y: 190, w: 700, h: 540};
  const panelRect = (g, r, color) => paint(el('rect', {x: r.x, y: r.y, width: r.w, height: r.h, rx: 30}, g), {fill: color});
  const lbg = item({from: b + 4, to: b + 7, cls: 'fade', op: {[b + 6]: .4}}); panelRect(lbg, LP, C.visor);
  const rbg = item({from: b + 4, to: b + 6, cls: 'fade'}); panelRect(rbg, RP, C.visor);
  const skyG = el('linearGradient', {id: 'p1bSky', x1: 0, y1: 0, x2: 0, y2: 1}, defs);
  [[0, 'var(--glass)'], [1, 'var(--sky)']].forEach(([o, c]) => { const s = el('stop', {offset: o}, skyG); s.style.stopColor = c; });
  const rlit = item({from: b + 6, to: b + 7, cls: 'fade'}); paint(el('rect', {x: RP.x, y: RP.y, width: RP.w, height: RP.h, rx: 30, fill: 'url(#p1bSky)'}, rlit), {});
  rlit.querySelector('rect').setAttribute('fill', 'url(#p1bSky)');
  const lh = item({from: b + 4, to: b + 7, cls: 'slide-up', op: {[b + 6]: .45}}); text(lh, '很像真實世界', {x: 430, y: 138, size: 64, weight: 900, fill: C.ink});
  const rh = item({from: b + 6, to: b + 7, cls: 'slide-up', delay: 300}); text(rh, '很不一樣', {x: 1170, y: 138, size: 64, weight: 900, fill: C.render});

  /* ---- left: flight simulator ---- */
  const SIMD = Object.assign({}, BASE, {yaw: 0, pitch: .12, dist: 9.5, tx: 0, ty: 1.6, tz: -3, ent: 0, u: 0});
  const NS = 16;
  const simView = view3d(Object.assign({}, LP, {from: b + 4, to: b + 7, op: {[b + 6]: .4},
    model: v => K.stage(v, {
      fov: 30, far: 200, rig: {area: 14, target: [0, 0, -6], key: [4, 9, 6]},
      defaults: SIMD, tween: {dur: {ent: 1.2, u: 2.8}, ease: {u: 'linear'}},
      build(S) {
        const M = S.mats;
        S.add(K.gridFloor(M, {size: 150, step: 2.5, fade: 70}));
        const rw = K.mesh(K.UNIT.plane, M.m('#3A3D6E'), S.scene, {p: [0, .02, -45], s: [5.2, 130, 1], r: [-Math.PI / 2, 0, 0], cast: false, receive: true});
        for (let i = 0; i < 16; i++) K.mesh(K.UNIT.box, M.basic('cloth-e'), S.scene, {p: [0, .04, 6 - i * 6.2], s: [.22, .02, 2.6], cast: false});
        for (const sx of [-2.4, 2.4]) K.mesh(K.UNIT.box, M.basic('cloth-e'), S.scene, {p: [sx, .04, -45], s: [.12, .02, 130], cast: false});
        /* low-poly plane (nose to -z) */
        const plane = new T.Group(); S.add(plane);
        const fm = M.m('cloth-e', {flatShading: true, side: T.DoubleSide}), wm = M.m('cloth-d', {flatShading: true, side: T.DoubleSide}), am = M.m('cloth-a', {flatShading: true, side: T.DoubleSide});
        K.mesh(new T.CylinderGeometry(.14, .3, 2.8, 7), fm, plane, {r: [Math.PI / 2, 0, 0]});
        K.mesh(new T.ConeGeometry(.3, .8, 7), fm, plane, {p: [0, 0, -1.8], r: [-Math.PI / 2, 0, 0]});
        K.mesh(new T.IcosahedronGeometry(1, 0), wm, plane, {p: [0, .24, -.7], s: [.2, .17, .42]});
        const ws = new T.Shape(); ws.moveTo(0, -.45); ws.lineTo(2.3, .2); ws.lineTo(2.3, .6); ws.lineTo(0, .55); ws.closePath();
        const wgeo = new T.ExtrudeGeometry(ws, {depth: .07, bevelEnabled: false}); wgeo.rotateX(Math.PI / 2);
        K.mesh(wgeo, wm, plane, {p: [0, .02, -.1]});
        K.mesh(wgeo, wm, plane, {p: [0, .02, -.1], s: [-1, 1, 1]});
        K.mesh(K.UNIT.box, am, plane, {p: [0, .6, 1.25], s: [.07, .8, .55], r: [-.3, 0, 0]});
        K.mesh(K.UNIT.box, wm, plane, {p: [0, .1, 1.3], s: [1.7, .05, .45]});
        /* shards */
        const shM = M.wire('render'), shGeo = new T.TetrahedronGeometry(.3, 0), shards = [];
        for (let i = 0; i < NS; i++) {
          const a = i / NS * Math.PI * 2 + (i % 3) * .4, sp = 1.3 + (i * 37 % 10) / 10 * 2.2;
          const m = new T.Mesh(shGeo, shM); const sc = .6 + (i * 53 % 10) / 10 * 1.1; m.scale.set(sc, sc * (.6 + (i % 4) * .25), sc);
          m.visible = false; S.add(m);
          shards.push({m, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp * .8 - .4, vy: 2.2 + (i * 29 % 10) / 10 * 3.2, sx: (i % 5 - 2) * 3.1, sz: (i % 3 - 1) * 4.3});
        }
        S.sim = {plane, shards};
      },
      update(p, S) {
        const {plane, shards} = S.sim;
        const s = p.u < .6 ? p.u : (1 - p.u) * 1.5;
        const d = clamp(s / .38), t = clamp((s - .38) / .22);
        plane.visible = s <= .38;
        plane.position.set(0, 3.0 - 2.7 * d * d, (1 - p.ent) * -14 - d * 9);
        plane.rotation.set(-d * .8, 0, d * .25);
        const cz = -9;
        for (let i = 0; i < shards.length; i++) {
          const q = shards[i], m = q.m; m.visible = s > .38;
          m.position.set(q.vx * t * 1.9, Math.max(.06, .35 + q.vy * t - 4.2 * t * t), cz + q.vz * t * 1.9);
          m.rotation.set(q.sx * t, q.sz * t, q.sx * .5 * t);
        }
      }
    }),
    at: k => K.params(SIMD, {ent: k >= b + 4 ? 1 : 0, u: k >= b + 5 ? 1 : 0, $delay: {u: .35}})}));
  simView.cfg.backSnap = ['u'];
  simView.d.style.borderRadius = '30px'; simView.d.style.overflow = 'hidden';
  /* HUD: horizon + pitch ladder (follow the 3D horizon) and Pixel labels */
  const simClip = el('clipPath', {id: 'p1bSimClip'}, defs); el('rect', {x: LP.x, y: LP.y, width: LP.w, height: LP.h, rx: 30}, simClip);
  const hudTop = item({from: b + 4, to: b + 7, cls: 'fade', delay: 300, top: true, op: {[b + 6]: .4}});
  const hudClip = el('g', {'clip-path': 'url(#p1bSimClip)'}, hudTop);
  const hor = el('g', {}, hudClip), HY = 400, cx = LP.x + LP.w / 2;
  paint(el('path', {d: `M${LP.x} ${HY}H${LP.x + LP.w}`}, hor), {stroke: C.render, w: 3});
  [[-1, 110, 70], [-1, 220, 46], [1, 110, 70], [1, 220, 46]].forEach(([sg, dy, w]) => {
    paint(el('path', {d: `M${cx - 120 - w} ${HY + sg * dy}h${w}M${cx + 120} ${HY + sg * dy}h${w}`}, hor), {stroke: C.render, w: 3});
  });
  paint(el('circle', {cx, cy: 470, r: 15}, hudClip), {stroke: C.render, w: 4});
  paint(el('path', {d: `M${cx - 54} 470h39M${cx + 15} 470h39M${cx} 455v-22`}, hudClip), {stroke: C.render, w: 4});
  text(hudClip, '模擬飛行', {x: LP.x + 36, y: LP.y + 58, size: 34, font: 'pixel', fill: C.render, anchor: 'start'});
  text(hudClip, '高度', {x: LP.x + 36, y: LP.y + 300, size: 28, font: 'pixel', fill: C.render, anchor: 'start'});
  text(hudClip, '速度', {x: LP.x + LP.w - 36, y: LP.y + 300, size: 28, font: 'pixel', fill: C.render, anchor: 'end'});
  for (let i = 0; i < 5; i++) { paint(el('path', {d: `M${LP.x + 36} ${LP.y + 330 + i * 22}h${i % 2 ? 22 : 34}`}, hudClip), {stroke: C.render, w: 3}); paint(el('path', {d: `M${LP.x + LP.w - 36} ${LP.y + 330 + i * 22}h${i % 2 ? -22 : -34}`}, hudClip), {stroke: C.render, w: 3}); }
  simView.cfg.overlay = v => {
    if (!v.model) return;
    const hy = v.toStage(0, 0, -400).y;
    hor.setAttribute('transform', `translate(0 ${hy - HY})`);
  };
  /* icons below (b+4) and the practice tag (b+5) */
  const ic1 = item({from: b + 4, to: b + 5, cls: 'slide-up', delay: 700});
  Kit2D.icon(ic1, 'plane', {x: 170, y: 810, s: 1.3, color: C.ink}); text(ic1, '飛行員訓練', {x: 215, y: 824, size: 36, weight: 700, anchor: 'start'});
  const ic2 = item({from: b + 4, to: b + 5, cls: 'slide-up', delay: 1000});
  Kit2D.icon(ic2, 'target', {x: 505, y: 810, s: 1.3, color: C.ink}); text(ic2, '戰鬥訓練', {x: 550, y: 824, size: 36, weight: 700, anchor: 'start'});
  const prac = item({from: b + 5, to: b + 6, cls: 'slide-up', delay: 2000}); tag(prac, '先在虛擬世界練習', C.render, {x: 430, y: 812, size: 44});
  const rwd = item({from: b + 5, to: b + 6, cls: 'stamp', delay: 2100, top: true});
  Kit2D.icon(rwd, 'rewind', {x: 640, y: 250, s: 1.3, color: C.render}); text(rwd, '重來', {x: 604, y: 322, size: 30, font: 'pixel', fill: C.render, anchor: 'start'});
  /* right, dark: the question, then the plane silhouette with its two price tags */
  const qm = item({from: b + 4, to: b + 5, cls: 'fade', delay: 500}); text(qm, '？', {x: 1170, y: 520, size: 300, weight: 900, fill: C.muted});
  const pl = item({from: b + 5, to: b + 6, cls: 'fade', delay: 300});
  Kit2D.icon(pl, 'plane', {x: 1170, y: 360, s: 4.8, color: C.ink, w: 4});
  const pr1 = item({from: b + 5, to: b + 6, cls: 'slide-right', delay: 800});
  Kit2D.icon(pr1, 'price-tag', {x: 1000, y: 556, s: 1.5, color: C.sound}); text(pr1, '很貴', {x: 1054, y: 572, size: 52, weight: 900, anchor: 'start'});
  const pr2 = item({from: b + 5, to: b + 6, cls: 'stamp', delay: 1400});
  tag(pr2, '摔壞更貴', C.body, {x: 1170, y: 660, size: 50});
  Kit2D.crack(pr2, {x1: 1288, y1: 622, x2: 1312, y2: 672, color: C.body, w: 5, n: 4, amp: 6});

  /* ---- right: the dragon world ---- */
  const DRD = Object.assign({}, BASE, {yaw: .2, pitch: .1, dist: 11.5, tx: .2, ty: 1.4, ent: 0, wing: 0});
  const dragonView = view3d(Object.assign({}, RP, {from: b + 6, to: b + 7,
    model: v => K.stage(v, {
      fov: 30, far: 80, rig: {area: 9, target: [0, 1, 0], key: [3, 8, 6], shadow: false},
      defaults: DRD, tween: {dur: {ent: 1.1, wing: 1.1}, ease: {wing: 'linear'}},
      build(S) {
        const M = S.mats;
        const mB = M.m('#F2B544', {flatShading: true}), mD = M.m('#F2B544', {flatShading: true, shade: .66}), mBelly = M.m('#FFE3A6', {flatShading: true});
        const mW = M.m('#D9503F', {flatShading: true, side: T.DoubleSide}), eyeM = M.basic('render', {toneMapped: false});
        const ico0 = new T.IcosahedronGeometry(1, 0), ico1 = new T.IcosahedronGeometry(1, 1), cone5 = new T.ConeGeometry(1, 1, 5);
        const dragon = new T.Group();
        const part = (g, m, p, s, r, par) => K.mesh(g, m, par || dragon, {p, s, r: r || [0, 0, 0]});
        /* body, chest, belly, neck, head: our own faceted design, facing -x */
        part(ico1, mB, [0, 0, 0], [1.55, .85, .8]);
        part(ico1, mB, [-1.05, .12, 0], [.95, .82, .72]);
        part(ico0, mBelly, [-.25, -.58, 0], [1.3, .3, .55]);
        [[-1.75, .6, .52, .5, .45], [-2.12, 1.12, .44, .42, .38], [-2.4, 1.66, .36, .34, .32]].forEach(([x, y, a, b2, c]) => part(ico0, mB, [x, y, 0], [a, b2, c]));
        part(ico1, mB, [-2.82, 1.97, 0], [.64, .38, .4], [0, 0, .22]);
        part(cone5, mB, [-3.42, 1.9, 0], [.3, .7, .3], [0, 0, Math.PI / 2 + .06]);
        part(ico0, mD, [-3.05, 1.68, 0], [.55, .12, .3], [0, 0, .12]);
        for (const sz of [-1, 1]) {
          part(cone5, mD, [-2.62, 2.34, sz * .22], [.1, .55, .1], [sz * .45, 0, -.95]);
          part(new T.SphereGeometry(1, 8, 6), eyeM, [-3.0, 2.08, sz * .28], [.075, .075, .075]);
          part(ico0, mD, [-3.62, 1.98, sz * .12], [.05, .05, .05]);
        }
        /* spine ridge + tail */
        [[-2.2, 1.55], [-1.95, 1.05], [-1.3, .85], [-.55, .88], [.25, .86], [.95, .7], [1.7, .5], [2.35, .27], [2.95, .06], [3.5, 0]]
          .forEach(([x, y], i) => part(cone5, mD, [x, y, 0], [.11, .3 - i * .01, .11]));
        [[1.55, -.06, .62, .45], [2.2, -.25, .5, .36], [2.85, -.36, .4, .27], [3.45, -.27, .3, .2], [4.0, -.1, .22, .16], [4.4, .08, .16, .12]]
          .forEach(([x, y, a, c]) => part(ico0, mB, [x, y, 0], [a, c, c]));
        part(cone5, mD, [4.8, .2, 0], [.17, .5, .17], [0, 0, -Math.PI / 2 + .35]);
        /* legs */
        for (const sz of [-1, 1]) {
          part(ico0, mB, [-.95, -.7, sz * .55], [.34, .46, .3]); part(ico0, mD, [-1.1, -1.2, sz * .55], [.42, .14, .3]);
          part(ico0, mB, [.85, -.65, sz * .55], [.44, .52, .34]); part(ico0, mD, [.7, -1.18, sz * .55], [.46, .14, .32]);
          for (const cl of [-.12, 0, .12]) part(cone5, mBelly, [-1.5, -1.2, sz * (.55 + cl)], [.05, .2, .05], [0, 0, Math.PI / 2]);
        }
        /* wings: bones + a faceted membrane (fan of triangles) */
        const Sh = new T.Vector3(0, 0, 0), El = new T.Vector3(.25, 1.25, 1.1), Tp = new T.Vector3(.7, 2.0, 2.7), F1 = new T.Vector3(1.9, 1.3, 2.3), F2 = new T.Vector3(2.35, .45, 1.6), Rt = new T.Vector3(1.8, .1, .3);
        const wingMesh = () => {
          const w = new T.Group(), pts = [Sh, El, Tp, F1, F2, Rt], arr = [];
          for (let i = 1; i < pts.length - 1; i++) arr.push(...Sh.toArray(), ...pts[i].toArray(), ...pts[i + 1].toArray());
          const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(arr, 3)); g.computeVertexNormals();
          w.add(new T.Mesh(g, mW));
          [[Sh, El], [El, Tp], [Tp, F1], [Tp, F2], [El, F2]].forEach(([a, c]) => { const bn = new T.Mesh(K.UNIT.cylLo, mD); K.placeLimb(bn, a, c, .06); w.add(bn); });
          return w;
        };
        const wN = new T.Group(); wN.position.set(-.35, .6, .3); dragon.add(wN); wN.add(wingMesh());
        const wF = new T.Group(); wF.position.set(-.35, .6, -.3); dragon.add(wF); const wFi = new T.Group(); wFi.scale.z = -1; wF.add(wFi); wFi.add(wingMesh());
        dragon.scale.setScalar(.82);
        const dRoot = new T.Group(); dRoot.add(dragon); S.add(dRoot);
        /* clouds */
        const cm = M.m('#FFFFFF', {flatShading: true, roughness: 1});
        const clouds = [[-1, -2.4, -1.2, 1.1], [3.4, -2.9, -1.6, 1.3], [-4.6, -.8, -2.6, .9], [5.3, 1.8, -3, 1.0], [.5, -3.1, 1.5, .8]];
        clouds.forEach(([x, y, z, s]) => { const g = new T.Group(); g.position.set(x, y, z); S.add(g);
          [[0, 0, 0, 1], [.9, -.1, .1, .75], [-.9, -.1, 0, .7], [.3, .35, .1, .7]].forEach(([a, c, d, r]) => K.mesh(ico1, cm, g, {p: [a * s, c * s, d * s], s: [r * s * 1.0, r * s * .7, r * s * .8], cast: false})); });
        /* the flying person, with a glowing light-staff */
        const pivot = new T.Group(), person = K.person(M, {hairStyle: 'short', shirt: 'cloth-b', pants: 'cloth-f'});
        person.group.rotation.y = Math.PI / 2; pivot.add(person.group); S.add(pivot);
        person.set({headset: 1, armR: 1, armL: 1.6, smile: 1, lean: .12});
        const staff = new T.Group(); person.hands.R.add(staff);
        K.mesh(K.UNIT.cylLo, M.m('cloth-c'), staff, {p: [0, 0, .25], s: [.028, 1.9, .028], r: [Math.PI / 2, 0, 0], cast: false});
        K.mesh(K.UNIT.sphereLo, M.basic('render', {toneMapped: false}), staff, {p: [0, 0, 1.2], s: [.13, .13, .13], cast: false});
        K.mesh(K.UNIT.sphere, M.glow('render', {opacity: .35}), staff, {p: [0, 0, 1.2], s: [.3, .3, .3], cast: false});
        S.dr = {dRoot, wN, wF, pivot, person};
      },
      update(p, S) {
        const {dRoot, wN, wF, pivot} = S.dr;
        const flap = Math.sin(p.wing * Math.PI * 2) * .6;
        wN.rotation.set(-(.2 + flap), 0, 0); wF.rotation.set(.2 + flap, 0, 0);
        const e = 1 - p.ent;
        dRoot.position.set(2.3 + e * 7, 1.1 + Math.sin(p.wing * Math.PI * 2) * .1, 0);
        pivot.scale.setScalar(1.9); pivot.position.set(-2.5 - e * 7, 1.0, .3); pivot.rotation.z = -.5;
      }
    }),
    at: k => K.params(DRD, {ent: k >= b + 6 ? 1 : 0, wing: k >= b + 6 ? 1 : 0, $delay: {wing: .9}})}));
  dragonView.d.style.borderRadius = '30px'; dragonView.d.style.overflow = 'hidden';
  const vrg = item({from: b + 6, to: b + 7, cls: 'slide-right', delay: 800, top: true});
  tag(vrg, 'VR 遊戲', C.render, {x: 960, y: 262, size: 40, font: 'pixel'});
  const vrg2 = item({from: b + 6, to: b + 7, cls: 'slide-up', delay: 1400, top: true});
  tag(vrg2, '在天上飛，跟龍打架', C.ink, {x: 1170, y: 790, size: 42});
  { /* the frame border for both panels */
    const bd = item({from: b + 4, to: b + 7, cls: 'fade', top: true, op: {[b + 6]: .4}});
    paint(el('rect', {x: LP.x, y: LP.y, width: LP.w, height: LP.h, rx: 30}, bd), {stroke: C.render, w: 4});
    const bd2 = item({from: b + 4, to: b + 7, cls: 'fade', top: true});
    paint(el('rect', {x: RP.x, y: RP.y, width: RP.w, height: RP.h, rx: 30}, bd2), {stroke: C.render, w: 4}); }

  /* ============================================================================================
     3. high-fidelity is still hard (b+7 … b+11 stays under the key-point page): apple, slider, tracks
     ============================================================================================ */
  const APD = Object.assign({}, BASE, {yaw: .35, pitch: .22, dist: 6.4, tx: 0, ty: 1.35, ap: 0});
  const appleView = view3d({x: 60, y: 130, w: 620, h: 650, from: b + 7, to: b + 12,
    model: v => K.stage(v, {
      fov: 30, rig: {area: 4, target: [0, 1, 0], key: [3, 6, 4]},
      defaults: APD, tween: {dur: {ap: 2.4}, ease: {ap: 'linear'}},
      build(S) {
        const M = S.mats;
        K.mesh(K.UNIT.cyl, M.m('cloth-f'), S.scene, {p: [0, .3, 0], s: [1.35, .6, 1.35], receive: true});
        K.mesh(K.UNIT.cyl, M.m('concrete'), S.scene, {p: [0, .62, 0], s: [1.2, .05, 1.2], receive: true});
        S.add(K.gridFloor(M, {size: 12, step: .5, fade: 4.5}));
        K.shadowCatcher(S.scene, 10, .3);
        const shape = (g) => {
          const pa = g.attributes.position;
          for (let i = 0; i < pa.count; i++) {
            let x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i); const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
            const rr = x * x + z * z, wid = 1 + (y > 0 ? .1 * y : .12 * y);
            let py = y * .88;
            if (y > 0) py -= .3 * Math.exp(-rr / .1) * sstep(y * 3);
            else py += .1 * Math.exp(-rr / .08) * sstep(-y * 3);
            pa.setXYZ(i, x * wid, py, z * wid);
          }
          g.computeVertexNormals(); return g;
        };
        const levels = [new T.IcosahedronGeometry(1, 1), new T.IcosahedronGeometry(1, 2), new T.IcosahedronGeometry(1, 5), new T.SphereGeometry(1, 48, 34)].map(shape);
        const apple = new T.Group(); apple.position.y = .64 + .88; S.add(apple);
        const grp = levels.map((g, i) => {
          const gp = new T.Group();
          const m = K.mesh(g, M.m('#E5483A', {flatShading: i < 3}), gp, {receive: true});
          if (i < 3) gp.add(new T.LineSegments(new T.EdgesGeometry(g, 1), M.line('render', {transparent: true, opacity: [.85, .55, .16][i]})));
          apple.add(gp); return gp;
        });
        K.mesh(K.UNIT.cylLo, M.m('wood', {shade: .55}), apple, {p: [0, .72, 0], s: [.05, .3, .05], r: [0, 0, .25]});
        const leaf = K.mesh(K.UNIT.sphereLo, M.m('grass', {flatShading: true}), apple, {p: [.22, .78, 0], s: [.3, .05, .15], r: [0, 0, .3]});
        S.ap = {apple, grp};
      },
      update(p, S) {
        const f = p.ap + .5, lv = Math.min(3, Math.floor(f)), fr = f - Math.floor(f);
        S.ap.grp.forEach((g, i) => { g.visible = i === lv; });
        S.ap.apple.scale.setScalar(1 + (fr < .22 && p.ap > .01 ? .07 * (1 - fr / .22) : 0));
        S.ap.apple.rotation.y = 0;
      }
    }),
    at: k => K.params(APD, {ap: k >= b + 8 ? 3 : 0, $delay: {ap: .25}})});

  /* slider: 非常真實 · high-fidelity ᵈ */
  const SX0 = 760, SX1 = 1470, SY = 270, MX0 = 880;
  const sl0 = item({from: b + 7, to: b + 12, cls: 'fade', delay: 300});
  Kit2D.term(sl0, {en: 'high-fidelity', mark: 'd', zh: '非常真實', x: 1115, y: 190, size: 46});
  paint(el('path', {d: `M${SX0} ${SY}H${SX1}`}, sl0), {stroke: C.line, w: 16});
  paint(el('circle', {cx: SX1, cy: SY, r: 17}, sl0), {fill: C.line});
  const f1 = item({from: b + 7, to: b + 8, cls: 'fade', delay: 500}); paint(el('path', {d: `M${SX0} ${SY}H${MX0}`}, f1), {stroke: C.render, w: 16});
  const f2 = item({from: b + 8, to: b + 12, cls: 'fade'}); bar(f2, SX0, SY, SX1 - SX0, 16, C.render, 250);
  const mk = item({from: b + 7, to: b + 12, cls: 'stamp', delay: 700, pos: {[b + 7]: [0, 0, 1], [b + 8]: [SX1 - MX0, 0, 1]}});
  paint(el('circle', {cx: MX0, cy: SY, r: 27}, mk), {fill: C.hl, stroke: C.ink, w: 5});
  const tNow = item({from: b + 7, to: b + 8, cls: 'slide-up', delay: 1000}); tag(tNow, '現在', C.ink, {x: MX0, y: SY + 76, size: 38});
  const tFut = item({from: b + 8, to: b + 12, cls: 'stamp', delay: 900}); tag(tFut, '總有一天', C.safe, {x: SX1 - 90, y: SY + 76, size: 42});

  /* three tracks: 畫面 聲音 觸覺 */
  const LY = [450, 520, 590], LX0 = 900, LX1 = 1480, LC = [C.sight, C.sound, C.body], LN = ['畫面', '聲音', '觸覺'];
  const PXS = [1010, 1170, 1330], LAG = 46;
  const lanes = item({from: b + 7, to: b + 12, cls: 'fade', delay: 1200});
  LY.forEach((y, i) => { text(lanes, LN[i], {x: 730, y: y + 13, size: 38, weight: 700, fill: LC[i], anchor: 'start'}); paint(el('path', {d: `M${LX0} ${y}H${LX1}`}, lanes), {stroke: C.line, w: 6}); });
  const mkPulses = (y, c, dx, pos, delay) => {
    const g = item({from: b + 7, to: b + 12, cls: 'slide-left', delay, pos});
    PXS.forEach(x => paint(el('rect', {x: x - 24 + dx, y: y - 12, width: 48, height: 24, rx: 12}, g), {fill: c}));
    return g;
  };
  mkPulses(LY[0], LC[0], 0, null, 1400);
  mkPulses(LY[1], LC[1], 0, {[b + 7]: [LAG, 0, 1], [b + 8]: [0, 0, 1]}, 1600);
  mkPulses(LY[2], LC[2], 0, null, 1800);
  const sync = item({from: b + 8, to: b + 12, cls: 'fade', delay: 1000});
  PXS.forEach(x => paint(el('path', {d: `M${x} ${LY[0] - 36}V${LY[2] + 36}`}, sync), {stroke: C.render, w: 3, dash: '8 10'}));
  /* b+7: the brain feels something is off */
  const odd = item({from: b + 7, to: b + 8, cls: 'slide-up', delay: 2100});
  Kit2D.icon(odd, 'brain', {x: 880, y: 712, s: 2.2, color: C.body});
  text(odd, '怪怪的？', {x: 960, y: 735, size: 64, weight: 900, fill: C.body, anchor: 'start'});
  /* b+8: three things rise, the price falls */
  [['chip', '處理器', C.render, 1], ['image', '影像', C.render, 1], ['signal', '資料傳輸', C.render, 1], ['price-tag', '價格', C.safe, -1]].forEach(([ic, lab, col, up], i) => {
    const cx = 790 + i * 205, g = item({from: b + 8, to: b + 12, cls: 'slide-up', delay: 500 + i * 300});
    Kit2D.icon(g, ic, {x: cx - 28, y: 700, s: 1.8, color: col});
    arrow(g, cx + 62, up > 0 ? 742 : 658, cx + 62, up > 0 ? 658 : 742, col, 7);
    text(g, lab, {x: cx + 6, y: 810, size: 36, weight: 700, fill: C.ink});
  });

  /* ============================================================================================
     4. Part 1 key point (b+9 … b+11)
     ============================================================================================ */
  KeyPoint.page({lead: b + 9, beats: [b + 10, b + 11], kp: 0});
});
