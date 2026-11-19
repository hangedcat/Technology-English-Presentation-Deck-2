'use strict';
/* Part 3 · VR 當作治療工具（22 個 beat，48–69）
   控制器變成「治療」→ 暴露療法（樓梯＋害怕的小毛球）→ 恐懼症（門框＋陽台）→ 塔上的木板（受不了）→ VR 平台慢慢升高、恐懼量表下降
   → 簡單畫面＋聲音 → 中間那一步 → PTSD（抽象碎片、線框街道、安全的圓頂）→ 邊緣系統（大腦＋壓力表）→ 脫敏（衰減的反應波）
   → 戰場搬不進診所（木箱卡在門口）→ 強度旋鈕＋停止鈕 → 三個徽章 → 健身房舉重 → 課本重點 */
section('p3', NOTES_BY_SECTION.p3, (b) => {
  const T = THREE, M = Kit3D;
  const clamp = (v, a = 0, c = 1) => Math.min(c, Math.max(a, v));
  const sm = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const lerp = (a, c, t) => a + (c - a) * t;
  const TAU = Math.PI * 2;
  const FULL = {x: 0, y: 0, w: 1600, h: 900};
  const FEAR = 'var(--p3-fear)', FEAR2 = 'var(--p3-fear2)';

  /* ---- section-local colours (object colours: the same in both themes) ---- */
  const rs = document.documentElement.style;
  rs.setProperty('--p3-fear', '#6E4A86');      /* the fear blob: dark plum, cute not scary */
  rs.setProperty('--p3-fear2', '#8A66A0');     /* its fuzz */
  rs.setProperty('--p3-sofa', '#B07A5E');
  rs.setProperty('--p3-jacket', '#6B7596');
  rs.setProperty('--p3-shard-a', '#C58E7E');   /* desaturated coral */
  rs.setProperty('--p3-shard-b', '#8F8BA8');   /* grey-violet */
  rs.setProperty('--p3-lo-a', '#D8D2E8');      /* low-poly faces */
  rs.setProperty('--p3-lo-b', '#A9A2C4');
  rs.setProperty('--p3-lo-c', '#8780A6');
  rs.setProperty('--p3-crate', '#B98558');
  rs.setProperty('--p3-crate2', '#8A5F3C');

  /* ---- small timeline helper: apply(ms) runs 0 → total on a forward click, otherwise jumps to the end state ---- */
  const tls = [];
  const timeline = (beat, total, apply) => { tls.push({beat, total, apply, raf: 0}); apply(0); };
  beatHooks.push((bt, pb, dir, still) => {
    for (const L of tls) {
      cancelAnimationFrame(L.raf);
      if (bt === L.beat && dir > 0 && !still && !STILL) {
        L.apply(0);
        const t0 = performance.now();
        const step = now => { const t = Math.min(L.total, now - t0); L.apply(t); if (t < L.total) L.raf = requestAnimationFrame(step); };
        L.raf = requestAnimationFrame(step);
      } else L.apply(bt >= L.beat ? L.total : 0);
    }
  });

  /* ---- a vocabulary term with a trailing English word and the Chinese (the textbook prints `limbic¹⁷ system`) ---- */
  const termTail = (g, {en, mark, tail = '', zh, x, y, size = 46}) => {
    const t = Kit2D.term(g, {en, mark, x, y, size, anchor: 'start'});
    let w = t.w;
    if (tail) { const tt = text(g, tail, {x: x + w + 12, y, size, anchor: 'start', font: 'en', weight: 500, fill: C.ink}); w += 12 + tt.getComputedTextLength(); }
    if (zh) text(g, ' · ' + zh, {x: x + w, y, size: size * .86, anchor: 'start', weight: 700, fill: C.ink});
    return g;
  };

  /* ---- the fear blob in SVG (a scalloped fuzzy circle with two eyes) ---- */
  const svgBlob = (g, x, y, r) => {
    const n = 14, pts = [];
    for (let i = 0; i < n; i++) pts.push(i / n * TAU);
    let d = '';
    pts.forEach((a, i) => {
      const a2 = pts[(i + 1) % n], am = (a + a2) / 2;
      const p = [x + Math.cos(a) * r, y + Math.sin(a) * r], c = [x + Math.cos(am) * r * 1.22, y + Math.sin(am) * r * 1.22], q = [x + Math.cos(a2) * r, y + Math.sin(a2) * r];
      d += (i ? '' : `M${p[0]} ${p[1]}`) + ` Q${c[0]} ${c[1]} ${q[0]} ${q[1]}`;
    });
    const bg = el('g', {}, g);
    paint(el('path', {d: d + 'Z'}, bg), {fill: FEAR, stroke: FEAR2, w: Math.max(3, r * .06)});
    [-1, 1].forEach(s => {
      paint(el('circle', {cx: x + s * r * .32, cy: y - r * .12, r: r * .22}, bg), {fill: '#FFF4E2'});
      paint(el('circle', {cx: x + s * r * .32 + s * -r * .02, cy: y - r * .08, r: r * .1}, bg), {fill: '#2B2230'});
      paint(el('ellipse', {cx: x + s * r * .56, cy: y + r * .22, rx: r * .13, ry: r * .08}, bg), {fill: '#FF7B5C'}).style.opacity = .55;
    });
    paint(el('path', {d: `M${x - r * .17} ${y + r * .3} Q${x} ${y + r * .22} ${x + r * .17} ${y + r * .3}`}, bg), {stroke: '#2B2230', w: Math.max(3, r * .06)});
    return bg;
  };

  /* ---- 3D helpers (called inside a stage's build) ---- */
  const fearBlob3d = (S, parent) => {
    const g = new T.Group(); parent.add(g);
    const dark = S.mats.m('#6E4A86'), lite = S.mats.m('#8A66A0'), white = S.mats.m('cloth-e'), ink = S.mats.m('hair'), cheek = S.mats.m('body', {transparent: true, opacity: .55});
    M.ball(dark, g, .5, [0, .5, 0]);
    const N = 48, im = new T.InstancedMesh(M.UNIT.sphereLo, lite, N), d = new T.Object3D();
    for (let i = 0; i < N; i++) {
      const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), ph = i * 2.399963;
      d.position.set(Math.cos(ph) * r * .49, .5 + y * .49, Math.sin(ph) * r * .49);
      d.scale.setScalar(.085 + .03 * ((i * 7) % 3)); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    }
    im.castShadow = true; g.add(im);
    [-1, 1].forEach(s => {
      M.ball(white, g, .14, [s * .17, .6, .42]); M.ball(ink, g, .07, [s * .165, .58, .54]);
      M.ball(cheek, g, .09, [s * .31, .44, .4], [1, .7, .4], false);
    });
    M.ball(ink, g, .05, [0, .4, .5], [1.7, .7, .5], false);
    return g;
  };
  /* a wall (z = 0) with a door opening, a wooden frame and a floor in front: shared by the phobia door and the clinic door */
  const doorWall = (S, parent, o = {}) => {
    const W = o.w || 7, H = o.h || 3.4, dw = o.dw || 1.2, dh = o.dh || 2.2, th = .3, sideW = (W - dw) / 2;
    const wall = S.mats.m('concrete', {shade: .92}), wood = S.mats.m('wood');
    M.rbox(wall, parent, sideW, H, th, .05, [-(dw / 2 + sideW / 2), H / 2, 0]);
    M.rbox(wall, parent, sideW, H, th, .05, [dw / 2 + sideW / 2, H / 2, 0]);
    M.rbox(wall, parent, dw, H - dh, th, .05, [0, dh + (H - dh) / 2, 0]);
    [-1, 1].forEach(s => M.rbox(wood, parent, .14, dh, th + .1, .03, [s * (dw / 2 - .07), dh / 2, 0]));
    M.rbox(wood, parent, dw, .14, th + .1, .03, [0, dh - .07, 0]);
    M.rbox(S.mats.m('wood', {shade: .85}), parent, W + 1.4, .1, 5.2, .03, [0, -.05, 2.5 - .15]);
    return {dw, dh};
  };

  /* ===================================================================================================================
     p3·0 (b)  heading + the controller 「只是拿來玩？」          p3·1 (b+1)  it flips into a heart-plus 「治療」
     =================================================================================================================== */
  Home.header(b, 3, 'VR 當作治療工具', null);
  view3d(Object.assign({}, FULL, {y: 96, h: 804}, {from: b + 1, to: b + 2,   /* same box as Home.header, so the panels don't jump */
    model: v => M.home(v),
    at: () => M.params('home', {show: 5, active: 2, dim: .55})}));
  const cardG = item({from: b, to: b + 2, top: true, delay: 500, cls: 'fade'});
  Kit2D.card(cardG, {x: 1455, y: 400, w: 170, h: 170, flipAt: b + 1, fill: C.paper, stroke: C.line,
    front: g => Kit2D.icon(g, 'controller', {s: 3, color: C.ink, w: 3}),
    back: g => Kit2D.icon(g, 'heart-plus', {s: 3, color: C.safe, w: 3})});
  const q0 = item({from: b, to: b + 1, top: true, delay: 900, cls: 'slide-up'});
  text(q0, '只是拿來玩？', {x: 1450, y: 540, size: 40, weight: 900, fill: C.ink});
  const q1 = item({from: b + 1, to: b + 2, top: true, delay: 900, cls: 'slide-up'});
  text(q1, '治療', {x: 1450, y: 530, size: 96, weight: 900, fill: C.safe});
  const th = item({from: b + 1, to: b + 2, top: true, delay: 1400, cls: 'fade'});
  Kit2D.term(th, {en: 'therapeutic', mark: 11, zh: '治療的', x: 1385, y: 640, size: 28});

  /* ===================================================================================================================
     p3·2 (b+2) Cut: a short staircase; the person climbs one step, the steps light up, the fear waits at the top
     =================================================================================================================== */
  const STEPS = 5, SX0 = 1.15, SDX = .95, SDY = .27;
  const DST = {yaw: .32, pitch: .2, dist: 8.2, tx: 3.0, ty: 1.45, climb: 0};
  view3d(Object.assign({}, FULL, {from: b + 2, to: b + 3,
    model: v => M.stage(v, {
      fov: 30, rig: {area: 6, target: [3, 0, 0], key: [3, 8, 6]},
      defaults: DST, tween: {dur: {climb: 1.8, walk: 1.8}, ease: {walk: 'linear'}},
      build(S) {
        S.kid = M.person(S.mats, {shirt: 'cloth-d'}); S.add(S.kid.group);
        S.kid.group.rotation.y = Math.PI / 2;
        S.steps = [];
        for (let i = 0; i < STEPS; i++) {
          const top = (i + 1) * SDY, x = SX0 + i * SDX;
          M.rbox(S.mats.m('concrete', {shade: .94 + i * .02}), S.scene, SDX, top, 2.2, .05, [x, top / 2, 0]);
          const lit = S.mats.basic('safe', {transparent: true, opacity: 0, depthWrite: false});
          S.steps.push({lit, mesh: M.mesh(M.UNIT.box, lit, S.scene, {p: [x, top + .012, 0], s: [SDX * .84, .02, 1.9], cast: false})});
        }
        S.blob = fearBlob3d(S, S.scene); S.blob.position.set(SX0 + (STEPS - 1) * SDX + .1, STEPS * SDY, 0); S.blob.scale.setScalar(1.25); S.blob.rotation.y = -Math.PI / 2 + .5;
        M.shadowCatcher(S.scene, 16);
        S.anchors.head = (i, out) => S.kid.anchor('head', out);
      },
      update(p, S) {
        const c = p.climb, e = sm(c);
        S.kid.set({walk: p.walk, smile: -.15});
        S.kid.group.position.set(lerp(.25, SX0 + .02, e), SDY * sm((c - .45) / .55), 0);
        S.steps.forEach((s, i) => { s.lit.opacity = .13 + .87 * sm((c - .55 - i * .3) / .45) * (i === 0 ? 1 : 0) + (i === 0 ? 0 : 0); });
        S.blob.scale.setScalar(1.25 - .06 * e);
      }
    }),
    at: k => M.params(DST, k >= b + 2 ? {climb: 1, walk: 1} : {climb: 0, walk: 0})}));
  const t2 = item({from: b + 2, to: b + 3, top: true, delay: 1000, cls: 'fade'});
  Kit2D.term(t2, {en: 'exposure therapy', mark: 12, zh: '暴露療法', x: 800, y: 110, size: 62});
  const t2b = item({from: b + 2, to: b + 3, top: true, delay: 1700, cls: 'slide-up'});
  tag(t2b, '一步一步面對', C.safe, {x: 800, y: 810, size: 52});

  /* ===================================================================================================================
     p3·3 (b+3)  phobia: clinging to a door frame; the balcony and the sky are outside
     =================================================================================================================== */
  const DDR = {yaw: .5, pitch: .13, dist: 12.5, tx: .1, ty: 1.45, shake: 0};
  const doorView = view3d(Object.assign({}, FULL, {from: b + 3, to: b + 4,
    model: v => M.stage(v, {
      fov: 30, rig: {area: 7, target: [0, 1, 0], key: [3, 7, 6]},
      defaults: DDR, tween: {dur: {shake: 1.6}, ease: {shake: 'linear'}},
      build(S) {
        const dd = doorWall(S, S.scene, {});
        /* balcony + railing + sky behind the door */
        const conc = S.mats.m('concrete', {shade: .8}), rail = S.mats.m('cloth-e');
        M.rbox(conc, S.scene, 3.4, .16, 2.8, .04, [0, -.08, -1.5]);
        M.rbox(rail, S.scene, 3.4, .08, .08, .03, [0, 1.0, -2.85]);
        M.rbox(rail, S.scene, .08, .08, 2.8, .03, [-1.66, 1.0, -1.5]); M.rbox(rail, S.scene, .08, .08, 2.8, .03, [1.66, 1.0, -1.5]);
        for (let i = 0; i < 10; i++) M.rbox(rail, S.scene, .06, .95, .06, .02, [-1.66 + i * .369, .5, -2.85]);
        const sky = M.mesh(M.UNIT.plane, S.mats.basic('sky'), S.scene, {p: [0, 5, -12], s: [60, 26, 1], cast: false});
        M.mesh(M.UNIT.plane, S.mats.basic('lamp'), S.scene, {p: [3.5, 4.2, -11.8], s: [2.2, 2.2, 1], cast: false}).geometry = new T.CircleGeometry(.5, 20);
        [[-4, 2.6, 3.2], [2.5, 1.6, 2.4], [6, 3.4, 3.8]].forEach(([x, y, w]) => M.ball(S.mats.basic('cloth-e'), S.scene, 1, [x, y, -11.6], [w, .55, .01], false));
        S.kid = M.person(S.mats, {shirt: 'cloth-d'}); S.add(S.kid.group);
        S.kid.group.position.set(-.28, 0, .62); S.kid.group.rotation.y = Math.PI - .35;
        M.shadowCatcher(S.scene, 14, .22);
        S.anchors.knee = (i, out) => S.kid.anchor(i ? 'kneeR' : 'kneeL', out);
      },
      update(p, S) { S.kid.set({shake: p.shake, armL: 1, armR: 4, smile: -.9, headTurn: .15, lean: -.12}); }
    }),
    at: k => M.params(DDR, {shake: k >= b + 3 ? 1 : 0, $delay: {shake: .8}})}));
  const t3 = item({from: b + 3, to: b + 4, top: true, delay: 1100, cls: 'fade'});
  paint(el('rect', {x: 90, y: 70, width: 560, height: 100, rx: 18}, t3), {fill: C.paper, stroke: C.line, w: 3}); Kit2D.term(t3, {en: 'phobia', mark: 13, zh: '恐懼症', x: 120, y: 122, size: 62, anchor: 'start'});
  const t3b = item({from: b + 3, to: b + 4, top: true, delay: 1500, cls: 'slide-right'});
  tag(t3b, '怕高：連陽台都不敢去', C.body, {x: 480, y: 800, size: 50});
  const tk3 = item({from: b + 3, to: b + 4, top: true, delay: 1500, cls: 'fade'});
  const tkG = [[0, -1], [0, 1], [1, -1], [1, 1]].map(([leg, dir]) => { const g = el('g', {}, tk3); Kit2D.tremor(g, {n: 3, dir, s: 1.15}); return {g, leg, dir}; });
  doorView.cfg.overlay = v => { for (const t of tkG) { const p = Kit3D.stagePoint(v, 'knee', t.leg); t.g.setAttribute('transform', `translate(${p.x + t.dir * 44} ${p.y + 30})`); } };

  /* ===================================================================================================================
     p3·4 (b+4)  straight to the top floor: the tower plank slams in, the person shakes hard
     =================================================================================================================== */
  view3d(Object.assign({}, FULL, {from: b + 4, to: b + 5,
    model: v => M.ledge(v),
    at: k => k < b + 4 ? M.params('ledge', {cam: 2, real: 1, person: 0, headset: 0, zoom: .8})
                       : M.params('ledge', {cam: 1, real: 1, person: 1, headset: 0, shake: 1, smile: -.9, $dur: {cam: .9, shake: 1.8}, $delay: {shake: .5}})}));
  const x4 = item({from: b + 4, to: b + 5, top: true, delay: 900, cls: 'stamp'});
  cross(x4, 230, 190, 170, C.body, 22);
  const x4b = item({from: b + 4, to: b + 5, top: true, delay: 1200, cls: 'slide-right'});
  text(x4b, '受不了', {x: 370, y: 205, size: 150, weight: 900, fill: C.body, anchor: 'start'});

  /* ===================================================================================================================
     p3·5 (b+5)  in VR the platform starts near the ground and rises in three stops; the fear meter loses a segment at each
     =================================================================================================================== */
  const PH = [.95, 2.25, 3.75], PH0 = .14;
  const platH = l => { let h = PH0; for (let i = 0; i < 3; i++) h += (PH[i] - (i ? PH[i - 1] : PH0)) * sm((l - i) / .7); return h; };
  const DPL = {yaw: .45, pitch: .16, dist: 12.5, tx: .8, ty: 2.5, lvl: 0};
  const platView = view3d(Object.assign({}, FULL, {from: b + 5, to: b + 6,
    model: v => M.stage(v, {
      fov: 30, rig: {area: 8, target: [0, 1, 0], key: [4, 9, 6]},
      defaults: DPL, tween: {dur: {lvl: 2.7}, ease: {lvl: 'linear'}},
      build(S) {
        S.add(M.gridFloor(S.mats, {size: 36, step: 1, fade: 14}));
        const lm = S.mats.line('render'), pm = S.mats.basic('render', {transparent: true, opacity: .14, depthWrite: false, side: T.DoubleSide});
        /* platform: edge box + grid on top + translucent top + four posts */
        S.plat = new T.Group(); S.add(S.plat);
        S.plat.add(new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(2.6, .16, 2.6)), lm));
        const gp = []; for (let i = -2; i <= 2; i++) { const t = i * .52; gp.push(t, .081, -1.3, t, .081, 1.3, -1.3, .081, t, 1.3, .081, t); }
        const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); S.plat.add(new T.LineSegments(gg, lm));
        M.mesh(M.UNIT.plane, pm, S.plat, {p: [0, .082, 0], s: [2.6, 2.6, 1], r: [-Math.PI / 2, 0, 0], cast: false});
        const pst = S.mats.basic('render');
        S.posts = [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]].map(([x, z]) => M.mesh(M.UNIT.cylLo, pst, S.scene, {p: [x, 0, z], s: [.03, 1, .03], cast: false}));
        /* a few wireframe blocks for scale */
        [[-4.2, -2, 1.6, 2.2, 1.6], [-5.6, 1.6, 1.4, 1.2, 1.4], [4.4, -2.4, 1.8, 3.4, 1.8], [5.8, 1.2, 1.5, 1.5, 1.5], [-2.4, -5, 2.4, 1.4, 1.4], [3, -5.4, 1.6, 2.6, 1.6]].forEach(([x, z, w, h, d]) => {
          const bx = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w, h, d)), lm); bx.position.set(x, h / 2, z); S.add(bx);
        });
        S.kid = M.person(S.mats, {shirt: 'cloth-d'}); S.add(S.kid.group);
        S.kid.group.rotation.y = -.35;
        M.shadowCatcher(S.scene, 18, .25);
        S.anchors.lv = (i, out) => out.set(1.55, PH[i], 0);
      },
      update(p, S) {
        const h = platH(p.lvl);
        S.plat.position.y = h - .08;
        S.posts.forEach(m => { m.position.y = (h - .16) / 2; m.scale.y = Math.max(.001, h - .16); });
        S.kid.group.position.y = h;
        S.kid.set({headset: 1, smile: lerp(-.45, .55, sm(p.lvl / 3))});
      }
    }),
    at: k => M.params(DPL, {lvl: k >= b + 5 ? 3 : 0})}));
  const f5 = item({from: b + 5, to: b + 6, top: true, delay: 300, cls: 'fade'});
  text(f5, '害怕', {x: 110, y: 700, size: 52, weight: 900, fill: C.body, anchor: 'start'});
  const seg = [];
  for (let i = 0; i < 5; i++) {
    paint(el('rect', {x: 110 + i * 82, y: 752, width: 70, height: 36, rx: 8}, f5), {fill: C.line});
    seg.push(paint(el('rect', {x: 110 + i * 82, y: 752, width: 70, height: 36, rx: 8}, f5), {fill: C.body}));
  }
  const lvT = [0, 1, 2].map(i => { const g = el('g', {}, f5); tag(g, ['低', '中', '高'][i], C.render, {x: 0, y: 0, size: 44}); return g; });
  const t5 = item({from: b + 5, to: b + 6, top: true, delay: 2200, cls: 'slide-up'});
  tag(t5, '慢慢習慣', C.safe, {x: 1300, y: 780, size: 64});
  platView.cfg.overlay = (v, p) => {
    const l = p.lvl != null ? p.lvl : 0;
    for (let i = 0; i < 3; i++) {
      const a = Kit3D.stagePoint(v, 'lv', i);
      lvT[i].setAttribute('transform', `translate(${a.x + 70} ${a.y})`);
      lvT[i].style.opacity = sm((l - i - .15) / .5);
    }
    for (let k = 0; k < 5; k++) { const j = 4 - k; seg[k].style.opacity = j < 3 ? 1 - sm((l - j - .7) / .3) : 1; }
  };

  /* ===================================================================================================================
     p3·6 (b+6)  a deliberately simple low-poly scene inside a headset-shaped frame, + sound = helpful
     =================================================================================================================== */
  const lp = item({from: b + 6, to: b + 7, cls: 'fade'});
  const FX = 90, FY = 190, FW = 760, FH = 470;
  /* straps */
  paint(el('rect', {x: FX - 36, y: FY + 120, width: 60, height: 230, rx: 28}, lp), {fill: C.headset, stroke: C.line, w: 4});
  paint(el('rect', {x: FX + FW - 24, y: FY + 120, width: 60, height: 230, rx: 28}, lp), {fill: C.headset, stroke: C.line, w: 4});
  /* the shell: rounded front with a nose notch */
  const shell = `M${FX + 70} ${FY} H${FX + FW - 70} Q${FX + FW} ${FY} ${FX + FW} ${FY + 70} V${FY + FH - 90} Q${FX + FW} ${FY + FH} ${FX + FW - 80} ${FY + FH} H${FX + FW / 2 + 90} Q${FX + FW / 2 + 55} ${FY + FH - 90} ${FX + FW / 2} ${FY + FH - 90} Q${FX + FW / 2 - 55} ${FY + FH - 90} ${FX + FW / 2 - 90} ${FY + FH} H${FX + 80} Q${FX} ${FY + FH} ${FX} ${FY + FH - 90} V${FY + 70} Q${FX} ${FY} ${FX + 70} ${FY} Z`;
  paint(el('path', {d: shell}, lp), {fill: C.headset, stroke: C.line, w: 4});
  const clipId = 'p3Screen', cp = el('clipPath', {id: clipId}, defs);
  el('rect', {x: FX + 34, y: FY + 34, width: FW - 68, height: FH - 150, rx: 40}, cp);
  const sc = el('g', {'clip-path': `url(#${clipId})`}, lp);
  const SX = FX + 34, SY = FY + 34, SW = FW - 68, SH = FH - 150;
  paint(el('rect', {x: SX, y: SY, width: SW, height: SH}, sc), {fill: C.sky});
  paint(el('rect', {x: SX, y: SY + SH * .66, width: SW, height: SH * .4}, sc), {fill: C.grass});
  paint(el('path', {d: `M${SX + SW * .78} ${SY + 34} l60 40 l-60 40 z`}, sc), {fill: C.lamp}).style.opacity = .0;
  paint(el('circle', {cx: SX + SW * .82, cy: SY + 60, r: 30}, sc), {fill: C.lamp});
  /* cube buildings: front, side, roof */
  [[.08, .5, 120, 150], [.27, .56, 100, 100], [.46, .5, 130, 175], [.68, .58, 96, 90]].forEach(([fx, fy, w, h]) => {
    const x = SX + SW * fx, y = SY + SH * fy + SH * .16, dx = 36, dy = 24;
    paint(el('path', {d: `M${x} ${y} h${w} v${-h} h${-w} z`}, sc), {fill: 'var(--p3-lo-a)'});
    paint(el('path', {d: `M${x + w} ${y} l${dx} ${-dy} v${-h} l${-dx} ${dy} z`}, sc), {fill: 'var(--p3-lo-c)'});
    paint(el('path', {d: `M${x} ${y - h} l${dx} ${-dy} h${w} l${-dx} ${dy} z`}, sc), {fill: 'var(--p3-lo-b)'});
  });
  paint(el('path', {d: `M${SX} ${SY + SH * .84} L${SX + SW * .3} ${SY + SH * .78} L${SX + SW * .7} ${SY + SH * .86} L${SX + SW} ${SY + SH * .8} V${SY + SH} H${SX} Z`}, sc), {fill: C.grass}).style.filter = 'brightness(.88)';
  const lamp = item({from: b + 6, to: b + 7, delay: 400, cls: 'fade'});
  paint(el('rect', {x: FX + FW / 2 - 80, y: FY + FH - 84, width: 160, height: 10, rx: 5}, lamp), {fill: C.render});
  const e1 = item({from: b + 6, to: b + 7, delay: 800, cls: 'slide-right'});
  text(e1, '簡單的畫面', {x: 1010, y: 250, size: 84, weight: 900, fill: C.ink, anchor: 'start'});
  const e2 = item({from: b + 6, to: b + 7, delay: 1200, cls: 'slide-right'});
  text(e2, '＋', {x: 1010, y: 390, size: 84, weight: 900, fill: C.render, anchor: 'start'});
  Kit2D.icon(e2, 'speaker', {x: 1170, y: 390, s: 2.6, color: C.sound, w: 3});
  text(e2, '聲音', {x: 1260, y: 390, size: 84, weight: 900, fill: C.ink, anchor: 'start'});
  paint(el('path', {d: 'M1010 480 H1500'}, e2), {stroke: C.line, w: 5});
  const e3 = item({from: b + 6, to: b + 7, delay: 1800, cls: 'stamp'});
  Kit2D.badge(e3, {x: 1050, y: 590, r: 44, kind: 'check'});
  text(e3, '很有幫助', {x: 1120, y: 590, size: 100, weight: 900, fill: C.safe, anchor: 'start'});

  /* ===================================================================================================================
     p3·7 (b+7)  three steps: pictures and models → VR (the middle step) → the real balcony; a marker walks 1 → 2
     =================================================================================================================== */
  const SXs = [300, 800, 1300], SY7 = 410;
  const s7 = item({from: b + 7, to: b + 8, cls: 'fade'});
  /* step 1: a photo and a small model */
  const s1 = item({from: b + 7, to: b + 8, delay: 150, cls: 'pop'});
  paint(el('rect', {x: SXs[0] - 120, y: SY7 - 120, width: 160, height: 130, rx: 14}, s1), {fill: C.paper, stroke: C.muted, w: 5});
  paint(el('path', {d: `M${SXs[0] - 106} ${SY7 + 2} l42 -52 l30 34 l22 -22 l32 40 z`}, s1), {fill: C.muted});
  paint(el('circle', {cx: SXs[0] - 28, cy: SY7 - 80, r: 12}, s1), {fill: C.lamp});
  Kit2D.icon(s1, 'ice', {x: SXs[0] + 76, y: SY7 + 10, s: 2.4, color: C.ink, w: 3});
  text(s1, '圖片和模型', {x: SXs[0], y: 590, size: 56, weight: 900, fill: C.ink});
  /* step 2: the headset, bigger and lit */
  const s2 = item({from: b + 7, to: b + 8, delay: 650, cls: 'pop'});
  paint(el('circle', {cx: SXs[1], cy: SY7 - 10, r: 150}, s2), {fill: C.render}).style.opacity = .14;
  paint(el('circle', {cx: SXs[1], cy: SY7 - 10, r: 150}, s2), {stroke: C.render, w: 5, dash: '10 14'});
  Kit2D.icon(s2, 'headset', {x: SXs[1], y: SY7 - 10, s: 5, color: C.render, w: 3});
  text(s2, 'VR', {x: SXs[1], y: 590, size: 90, weight: 900, fill: C.render});
  const s2t = item({from: b + 7, to: b + 8, delay: 1500, cls: 'stamp'});
  tag(s2t, '中間那一步', C.render, {x: SXs[1], y: 720, size: 56});
  /* step 3: the real balcony (flat clay) */
  const s3 = item({from: b + 7, to: b + 8, delay: 1000, cls: 'pop'});
  const bx = SXs[2];
  paint(el('rect', {x: bx - 130, y: SY7 - 130, width: 260, height: 150, rx: 10}, s3), {fill: C.sky});
  paint(el('circle', {cx: bx + 70, cy: SY7 - 85, r: 20}, s3), {fill: C.lamp});
  paint(el('rect', {x: bx - 150, y: SY7 + 10, width: 300, height: 22, rx: 6}, s3), {fill: C.concrete});
  paint(el('path', {d: `M${bx - 140} ${SY7 + 10} V${SY7 - 56} H${bx + 140} V${SY7 + 10}`}, s3), {stroke: C.concrete, w: 6});
  for (let i = 0; i < 6; i++) paint(el('path', {d: `M${bx - 112 + i * 45} ${SY7 + 10} V${SY7 - 56}`}, s3), {stroke: C.concrete, w: 5});
  text(s3, '真的去面對', {x: bx, y: 590, size: 56, weight: 900, fill: C.ink});
  /* arrows between the steps */
  const ar = item({from: b + 7, to: b + 8, delay: 900, cls: 'fade'});
  arrow(ar, 480, SY7 - 10, 620, SY7 - 10, C.muted, 6); arrow(ar, 980, SY7 - 10, 1120, SY7 - 10, C.muted, 6);
  const ch7 = item({from: b + 7, to: b + 8, delay: 1000, cls: 'fade'});
  Kit2D.term(ch7, {en: 'simulacra', mark: 16, zh: '仿製品', x: SXs[0], y: 680, size: 42});
  /* the walking marker (a round token with footprints) glides from step 1 to step 2 */
  const mk = item({from: b + 7, to: b + 8, delay: 300, cls: 'fade'});
  const mkG = el('g', {}, mk);
  paint(el('circle', {cx: 0, cy: 0, r: 40}, mkG), {fill: C.safe});
  Kit2D.icon(mkG, 'footprint', {x: 0, y: 0, s: 1.2, color: C.onHl, w: 4});
  timeline(b + 7, 2600, t => {
    const u = sm((t - 500) / 1700);
    mkG.setAttribute('transform', `translate(${lerp(SXs[0], SXs[1], u)} ${190 - 30 * Math.sin(u * Math.PI)})`);
  });

  /* ===================================================================================================================
     p3·8 (b+8)  a darker tone: PTSD (a vignette that stays, a little lighter, through the veteran beats)
     =================================================================================================================== */
  const vg = el('radialGradient', {id: 'p3Vig', cx: .5, cy: .5, r: .75}, defs);
  [[0, 0], [.45, 0], [1, .85]].forEach(([o, a]) => { const s = el('stop', {offset: o}, vg); s.style.stopColor = '#05061F'; s.style.stopOpacity = a; });
  const vgI = item({from: b + 8, to: b + 12, top: true, cls: 'fade', op: {[b + 9]: .7, [b + 10]: .7, [b + 11]: .9}});
  paint(el('rect', {x: -10, y: -10, width: 1620, height: 920}, vgI), {fill: 'url(#p3Vig)'});
  const p8 = item({from: b + 8, to: b + 9, top: true, delay: 500, cls: 'stamp'});
  text(p8, 'PTSD', {x: 800, y: 340, size: 260, weight: 900, fill: C.ink, font: 'en'});
  const p8b = item({from: b + 8, to: b + 9, top: true, delay: 1100, cls: 'slide-up'});
  text(p8b, '創傷後壓力症候群', {x: 800, y: 560, size: 92, weight: 900, fill: C.ink});
  const p8c = item({from: b + 8, to: b + 9, top: true, delay: 1700, cls: 'fade'});
  termTail(p8c, {en: 'post-traumatic', mark: 14, tail: ' stress disorder', x: 320, y: 720, size: 56});

  /* ===================================================================================================================
     p3·9–12 (b+9 … b+12)  one clinic model: a veteran on the sofa with jagged shards → clinic chair + wireframe street → safe dome
     =================================================================================================================== */
  const DVT = {yaw: .5, pitch: .26, dist: 7.4, tx: -.8, ty: 1.2, room: 0, hs: 0, city: 0, orbit: 0, shards: 1, dome: 0};
  const NSH = 12;
  view3d(Object.assign({}, FULL, {from: b + 9, to: b + 13, op: {[b + 11]: .28},
    model: v => M.stage(v, {
      fov: 30, rig: {area: 9, target: [-1, 0, -1], key: [3, 8, 5]},
      defaults: DVT, tween: {dur: {room: 1.3, hs: 1, city: 1.8, orbit: 2.4, shards: 1.3, dome: 1.8}, ease: {orbit: 'linear'}},
      build(S) {
        const mt = S.mats;
        S.add(M.gridFloor(mt, {size: 30, step: 1, fade: 12, opacity: .5}));
        M.mesh(M.UNIT.cyl, mt.m('cloth-f', {shade: 1.5}), S.scene, {p: [0, .02, 0], s: [2.5, .04, 2.5], cast: false, receive: true});
        M.shadowCatcher(S.scene, 14, .3);
        S.kid = M.person(mt, {cap: true, capColor: 'cloth-f', shirt: '#6B7596', pants: 'concrete', skin: 'skin-2', hairStyle: 'short'}); S.add(S.kid.group);
        S.kid.group.position.set(0, .04, -.02);
        /* sofa */
        S.sofa = new T.Group(); S.add(S.sofa);
        const sofa = mt.m('#B07A5E'), sofa2 = mt.m('#B07A5E', {shade: .85});
        M.rbox(sofa2, S.sofa, 2.1, .3, .95, .08, [0, .19, -.12]);
        M.rbox(sofa, S.sofa, 1.7, .14, .8, .06, [0, .38, -.06]);
        M.rbox(sofa2, S.sofa, 2.1, .7, .22, .08, [0, .62, -.55], [-.1, 0, 0]);
        [-1, 1].forEach(s => M.rbox(sofa2, S.sofa, .22, .5, .95, .08, [s * .98, .38, -.12]));
        /* clinic chair */
        S.chair = new T.Group(); S.add(S.chair);
        const cw = mt.m('cloth-e'), cg = mt.m('concrete', {shade: .8}), ca = mt.m('safe', {shade: .9});
        M.mesh(M.UNIT.cyl, cg, S.chair, {p: [0, .03, 0], s: [.55, .06, .55]});
        M.mesh(M.UNIT.cyl, cg, S.chair, {p: [0, .2, -.05], s: [.1, .3, .1]});
        M.rbox(cw, S.chair, .95, .14, .9, .06, [0, .36, -.04]);
        M.rbox(cw, S.chair, .95, 1.0, .16, .07, [0, .9, -.5], [-.12, 0, 0]);
        M.rbox(cw, S.chair, .5, .26, .14, .06, [0, 1.52, -.57], [-.12, 0, 0]);
        M.rbox(ca, S.chair, .5, .06, .02, .01, [0, 1.0, -.41], [-.12, 0, 0]);
        [-1, 1].forEach(s => { M.rbox(cw, S.chair, .12, .1, .75, .04, [s * .56, .62, -.02]); M.rbox(cg, S.chair, .08, .26, .08, .03, [s * .56, .5, -.3]); });
        /* shards */
        const sa = mt.m('#C58E7E', {flatShading: true, transparent: true}), sb = mt.m('#8F8BA8', {flatShading: true, transparent: true});
        S.shardM = [sa, sb];
        S.shards = [];
        const og = new T.OctahedronGeometry(1, 0);
        for (let i = 0; i < NSH; i++) S.shards.push(M.mesh(og, i % 2 ? sa : sb, S.scene, {cast: false}));
        /* the wireframe street */
        S.city = new T.Group(); S.add(S.city);
        const lm = mt.line('render', {transparent: true}); S.cityM = lm;
        const pos = [];
        const seg2 = (a, c) => { pos.push(a[0], a[1], a[2], c[0], c[1], c[2]); };
        const block = (x, z, w, d, h) => {
          const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
          const P = [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], [x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1]];
          [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(([i, j]) => seg2(P[i], P[j]));
          for (let y = 1; y < h - .3; y += 1) { seg2([x0, y, z0], [x1, y, z0]); seg2([x1, y, z0], [x1, y, z1]); seg2([x1, y, z1], [x0, y, z1]); seg2([x0, y, z1], [x0, y, z0]); }
        };
        let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
        for (let z = 1.5; z > -13; z -= 2.4) block(-4.6 - R() * .5, z, 2.8, 2.1, 3 + R() * 5);
        for (let z = 1.5; z > -13; z -= 2.4) block(-7.6 - R(), z, 2.8, 2.1, 4 + R() * 6);
        for (let z = -1.8; z > -13; z -= 2.4) block(4.6 + R() * .5, z, 2.8, 2.1, 3 + R() * 5);
        for (let x = -5; x < 8; x += 2.8) block(x, -13.5, 2.5, 2.2, 5 + R() * 5);
        /* road edges and dashes */
        for (let z = 2.5; z > -13; z -= 1.3) seg2([0, .01, z], [0, .01, z - .7]);
        [-3.2, 3.2].forEach(x => seg2([x, .01, 3], [x, .01, -13]));
        const cg2 = new T.BufferGeometry(); cg2.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        S.city.add(new T.LineSegments(cg2, lm));
        /* the safe dome */
        S.dome = new T.Group(); S.add(S.dome);
        const dg = new T.SphereGeometry(2.2, 22, 12, 0, TAU, 0, Math.PI / 2);
        S.domeFill = mt.basic('safe', {transparent: true, opacity: .13, side: T.DoubleSide, depthWrite: false});
        S.domeLine = mt.line('safe', {transparent: true});
        M.mesh(dg, S.domeFill, S.dome, {cast: false});
        S.dome.add(new T.LineSegments(new T.EdgesGeometry(dg, 5), S.domeLine));
        M.mesh(M.UNIT.cyl, mt.basic('safe', {transparent: true, opacity: .0}), S.dome, {cast: false}).visible = false;
      },
      update(p, S) {
        const room = sm(p.room);
        S.sofa.visible = room < .98; S.sofa.scale.setScalar(Math.max(.001, 1 - room));
        S.chair.visible = room > .02; S.chair.scale.setScalar(Math.max(.001, room));
        S.kid.set({sit: 1, headset: p.hs, smile: lerp(-.5, -.1, sm(p.dome)) + .6 * sm(p.dome), headPitch: .1});
        S.kid.group.position.y = lerp(.04, .04, room);
        const ct = sm(p.city);
        S.city.visible = ct > .01; S.city.scale.y = Math.max(.001, ct); S.cityM.opacity = ct * .6;
        const sh = p.shards;
        S.shardM[0].opacity = S.shardM[1].opacity = clamp(.2 + sh * .8);
        for (let i = 0; i < NSH; i++) {
          const a = i / NSH * TAU + p.orbit * TAU, r = .72 + .16 * (i % 3), y = 1.05 + .42 * Math.sin(i * 2.3) + .1;
          const m = S.shards[i];
          m.visible = sh > .02;
          m.position.set(Math.cos(a) * r, y, Math.sin(a) * r * .9);
          m.rotation.set(i * .7 + a, i * 1.3, i * .4 - a * .5);
          const k = Math.max(.001, sh);
          m.scale.set(.05 * k * (1 + (i % 3) * .3), .2 * k * (1 + (i % 4) * .22), .035 * k);
        }
        const dm = sm(p.dome);
        S.dome.visible = dm > .01; S.dome.position.y = (1 - dm) * 3.6; S.dome.scale.setScalar(lerp(1.35, 1, dm));
        S.domeFill.opacity = .13 * dm; S.domeLine.opacity = dm;
      }
    }),
    at: k => {
      if (k < b + 9) return M.params(DVT, {orbit: 0});
      if (k === b + 9) return M.params(DVT, {orbit: 1});
      if (k < b + 12) return M.params(DVT, {orbit: 1, room: 1, hs: 1, city: 1, $delay: {hs: .7, city: 1.1}});
      return M.params(DVT, {orbit: 1, room: 1, hs: 1, city: 1, shards: .2, dome: 1, $delay: {shards: .6}});
    }}));
  /* b+9: veterans, the images they cannot forget */
  const v9 = item({from: b + 9, to: b + 10, top: true, delay: 900, cls: 'fade'});
  termTail(v9, {en: 'veterans', mark: 15, zh: '退伍軍人', x: 110, y: 130, size: 60});
  const v9b = item({from: b + 9, to: b + 10, top: true, delay: 1500, cls: 'slide-right'});
  tag(v9b, '忘不了那些畫面', C.body, {x: 340, y: 800, size: 54});
  /* b+10: the Navy study */
  const v10 = item({from: b + 10, to: b + 11, top: true, delay: 1700, cls: 'slide-right'});
  tag(v10, '美國海軍研究', C.ink, {x: 300, y: 130, size: 62});
  const v10b = item({from: b + 10, to: b + 11, top: true, delay: 2100, cls: 'slide-right'});
  tag(v10b, '城市戰鬥模擬', C.render, {x: 300, y: 250, size: 62});
  /* b+11: the counter-intuitive question */
  const v11 = item({from: b + 11, to: b + 12, top: true, delay: 300, cls: 'stamp'});
  text(v11, '再看一次 ＝ 更痛苦', {x: 760, y: 400, size: 140, weight: 900, fill: C.ink});
  text(v11, '？', {x: 1450, y: 400, size: 220, weight: 900, fill: C.body});
  const v11b = item({from: b + 11, to: b + 12, top: true, delay: 1100, cls: 'fade'});
  Kit2D.term(v11b, {en: 'counterintuitive', mark: 'f', zh: '與直覺相反', x: 800, y: 640, size: 66});
  /* b+12: the safe virtual world */
  const v12 = item({from: b + 12, to: b + 13, top: true, delay: 1800, cls: 'stamp'});
  Kit2D.badge(v12, {x: 140, y: 140, r: 38, kind: 'check'});
  tag(v12, '安全的虛擬世界', C.safe, {x: 480, y: 140, size: 62});

  /* ===================================================================================================================
     p3·13 (b+13) Cut: the brain turns into view and the limbic region glows; a stress gauge eases down
     =================================================================================================================== */
  const brainView = view3d({x: 30, y: 60, w: 900, h: 780, from: b + 13, to: b + 14,
    model: v => M.prop(v, 'brain', {}),
    at: k => k < b + 13 ? M.params('brain', {spin: 1.3, limbic: 0, dist: 3.7, ty: .05}) : M.params('brain', {spin: 0, limbic: 1, dist: 3.7, ty: .05, $dur: {spin: 1.6, limbic: 1.2}, $delay: {limbic: 1.3}}),
    ease: {spin: 'inOut'}});
  const b13 = item({from: b + 13, to: b + 14, top: true, delay: 1900, cls: 'fade'});
  const lbl = label3d(b13, '管情緒', C.body, 52);
  brainView.cfg.overlay = v => { const a = Kit3D.stagePoint(v, 'limbic'); lbl(a.x, a.y, 150, 200); };
  const b13t = item({from: b + 13, to: b + 14, top: true, delay: 900, cls: 'slide-up'});
  termTail(b13t, {en: 'limbic', mark: 17, tail: ' system', zh: '邊緣系統', x: 110, y: 790, size: 54});
  /* gauge */
  const GX = 1230, GY = 600, GR = 230;
  const gg = item({from: b + 13, to: b + 14, top: true, delay: 600, cls: 'fade'});
  const arc = (a0, a1) => { const p = a => [GX + Math.cos(Math.PI + a) * GR, GY + Math.sin(Math.PI + a) * GR]; const s = p(a0), e = p(a1); return `M${s[0]} ${s[1]} A${GR} ${GR} 0 0 1 ${e[0]} ${e[1]}`; };
  [[0, .34, C.safe], [.36, .64, C.muted], [.66, 1, C.body]].forEach(([u0, u1, c]) => { const pth = paint(el('path', {d: arc(u0 * Math.PI, u1 * Math.PI)}, gg), {stroke: c, w: 44}); pth.style.strokeLinecap = 'butt'; });
  const needle = el('g', {}, gg);
  paint(el('path', {d: `M${-14} 0 L0 ${-GR + 30} L14 0 Z`}, needle), {fill: C.ink});
  paint(el('circle', {cx: GX, cy: GY, r: 30}, gg), {fill: C.ink});
  paint(el('circle', {cx: GX, cy: GY, r: 12}, gg), {fill: C.bg});
  text(gg, '壓力反應', {x: GX, y: GY + 110, size: 66, weight: 900, fill: C.ink});
  timeline(b + 13, 2900, t => {
    const u = sm((t - 900) / 1700), ang = lerp(62, -38, u);
    needle.setAttribute('transform', `translate(${GX} ${GY}) rotate(${ang})`);
  });

  /* ===================================================================================================================
     p3·14 (b+14)  desensitization: four exposures of the same blob, and one reaction wave whose bumps shrink
     =================================================================================================================== */
  const WB = 410, cxs = [330, 640, 950, 1260], amps = [210, 140, 82, 38];
  const w14 = item({from: b + 14, to: b + 15, cls: 'fade'});
  paint(el('path', {d: `M120 ${WB} H1480`}, w14), {stroke: C.line, w: 4, dash: '6 12'});
  let d14 = `M120 ${WB}`;
  cxs.forEach((cx, i) => { const A = amps[i]; d14 += ` L${cx - 130} ${WB} C${cx - 60} ${WB} ${cx - 70} ${WB - A} ${cx} ${WB - A} S${cx + 60} ${WB} ${cx + 130} ${WB}`; });
  d14 += ` L1480 ${WB}`;
  const wv = draw(w14, d14, C.body, 8, 500); wv.style.transition = 'stroke-dashoffset 2s ease';
  cxs.forEach((cx, i) => {
    const g = item({from: b + 14, to: b + 15, delay: 250 + i * 520, cls: 'pop'});
    svgBlob(g, cx, 640, 74 - i * 5);
    paint(el('path', {d: `M${cx} ${WB + 40} V${540}`}, g), {stroke: C.line, w: 3, dash: '3 10'});
  });
  const t14 = item({from: b + 14, to: b + 15, delay: 2000, cls: 'fade'});
  Kit2D.term(t14, {en: 'desensitization', mark: 18, zh: '脫敏', x: 800, y: 130, size: 72});
  const t14b = item({from: b + 14, to: b + 15, delay: 2200, cls: 'fade'});
  text(t14b, '一次比一次小', {x: 1150, y: 790, size: 54, weight: 900, fill: C.safe});

  /* ===================================================================================================================
     p3·15 (b+15)  a clinic door with a plus sign; a huge crate stencilled 「戰場」 slides at it and jams
     =================================================================================================================== */
  const DCR = {yaw: .5, pitch: .17, dist: 12.5, tx: .5, ty: 1.5, slide: 0};
  view3d(Object.assign({}, FULL, {from: b + 15, to: b + 16,
    model: v => M.stage(v, {
      fov: 30, rig: {area: 8, target: [0, 1, 2], key: [4, 8, 7]},
      defaults: DCR, tween: {dur: {slide: 1.6}, ease: {slide: 'out'}},
      build(S) {
        const mt = S.mats;
        doorWall(S, S.scene, {w: 8});
        const dark = mt.m('visor'); M.mesh(M.UNIT.box, dark, S.scene, {p: [0, 1.1, -.7], s: [1.1, 2.2, .3], cast: false});
        const sign = new T.Group(); S.add(sign); sign.position.set(0, 2.95, .2);
        M.rbox(mt.m('cloth-e'), sign, .78, .78, .08, .06, [0, 0, 0]);
        const pm = mt.basic('safe'); M.rbox(pm, sign, .5, .14, .05, .02, [0, 0, .06]); M.rbox(pm, sign, .14, .5, .05, .02, [0, 0, .06]);
        /* the crate */
        S.crate = new T.Group(); S.add(S.crate);
        const wd = mt.m('#B98558'), wd2 = mt.m('#8A5F3C');
        const CW = 2.0, CH = 2.5, CD = 1.8;
        M.rbox(wd, S.crate, CW, CH, CD, .06, [0, CH / 2, 0]);
        [-1, 1].forEach(sx => [-1, 1].forEach(sz => M.rbox(wd2, S.crate, .18, CH + .04, .18, .03, [sx * (CW / 2 - .02), CH / 2, sz * (CD / 2 - .02)])));
        [.25, CH - .25].forEach(y => { M.rbox(wd2, S.crate, CW + .04, .16, CD + .04, .03, [0, y, 0]); });
        
        const lab = M.label(mt, '戰場', {width: 1.55, size: 150, weight: 900, color: '#2B2230', font: 'NotoTC'});
        lab.position.set(0, CH * .56, CD / 2 + .045); S.crate.add(lab);
        const lab2 = M.label(mt, '戰場', {width: 1.4, size: 150, weight: 900, color: '#2B2230', font: 'NotoTC'});
        lab2.position.set(CW / 2 + .045, CH * .56, 0); lab2.rotation.y = Math.PI / 2; S.crate.add(lab2);
        M.shadowCatcher(S.scene, 20, .22);
      },
      update(p, S) {
        const e = p.slide;
        S.crate.position.set(lerp(2.2, .6, e), 0, lerp(11, .55, e));
        S.crate.rotation.set(0, lerp(.35, -.07, e), lerp(0, -.06, sm((e - .8) / .2)));
      }
    }),
    at: k => M.params(DCR, {slide: k >= b + 15 ? 1 : 0, $delay: {slide: .6}})}));
  const x15 = item({from: b + 15, to: b + 16, top: true, delay: 1800, cls: 'stamp'});
  cross(x15, 170, 100, 100, C.body, 16);
  text(x15, '沒辦法控制', {x: 250, y: 105, size: 90, weight: 900, fill: C.body, anchor: 'start'});

  /* ===================================================================================================================
     p3·16 (b+16)  an intensity dial turns up, then down; the stop button freezes and dims the small VR scene
     =================================================================================================================== */
  const DX = 440, DY = 470, DR = 215;
  const d16 = item({from: b + 16, to: b + 17, cls: 'fade'});
  paint(el('circle', {cx: DX, cy: DY, r: DR + 40}, d16), {fill: C.paper, stroke: C.line, w: 5});
  /* ticks (no digits) in safe → body */
  for (let i = 0; i <= 18; i++) {
    const a = (-135 + i * 15) * Math.PI / 180, u = i / 18, c = u < .5 ? C.safe : C.body, r1 = DR + 22, r2 = DR + (i % 3 === 0 ? 2 : 10);
    paint(el('path', {d: `M${DX + Math.sin(a) * r1} ${DY - Math.cos(a) * r1} L${DX + Math.sin(a) * r2} ${DY - Math.cos(a) * r2}`}, d16), {stroke: c, w: i % 3 === 0 ? 8 : 5});
  }
  paint(el('circle', {cx: DX, cy: DY, r: DR - 40}, d16), {fill: C.bg, stroke: C.ink, w: 6});
  const knob = el('g', {}, d16);
  paint(el('path', {d: `M0 ${-DR + 52} V${-DR + 140}`}, knob), {stroke: C.render, w: 14});
  paint(el('circle', {cx: 0, cy: 0, r: 22}, knob), {fill: C.ink});
  text(d16, '強度', {x: DX, y: 790, size: 100, weight: 900, fill: C.ink});
  /* the small VR scene */
  const SCX = 1130, SCY = 300, SCW = 560, SCH = 330;
  const mini = item({from: b + 16, to: b + 17, cls: 'fade', delay: 200});
  const miniG = el('g', {}, mini);
  paint(el('rect', {x: SCX - SCW / 2, y: SCY - SCH / 2, width: SCW, height: SCH, rx: 30}, miniG), {fill: C.visor, stroke: C.line, w: 5});
  for (let i = 0; i < 6; i++) paint(el('path', {d: `M${SCX - SCW / 2 + 20} ${SCY + 30 + i * 22} H${SCX + SCW / 2 - 20}`}, miniG), {stroke: C.render, w: 2}).style.opacity = .5;
  for (let i = -4; i <= 4; i++) paint(el('path', {d: `M${SCX + i * 20} ${SCY + 30} L${SCX + i * 62} ${SCY + SCH / 2 - 8}`}, miniG), {stroke: C.render, w: 2}).style.opacity = .5;
  const sh16 = [[-170, -40, 1], [-40, -70, 1.15], [110, -30, .9], [180, 40, .8]].map(([dx, dy, sc]) => {
    const g = el('g', {}, miniG);
    paint(el('path', {d: 'M0 -46 L20 12 L-6 34 L-24 -4 Z'}, g), {fill: 'var(--p3-shard-a)'});
    return {g, dx, dy, sc};
  });
  const pauseG = el('g', {}, miniG);
  paint(el('rect', {x: SCX - 26, y: SCY - 44, width: 18, height: 70, rx: 5}, pauseG), {fill: C.ink}); paint(el('rect', {x: SCX + 8, y: SCY - 44, width: 18, height: 70, rx: 5}, pauseG), {fill: C.ink});
  const scene16 = el('g', {}, miniG);   /* (kept empty: the dimming veil) */
  const veil = paint(el('rect', {x: SCX - SCW / 2, y: SCY - SCH / 2, width: SCW, height: SCH, rx: 30}, scene16), {fill: C.bg});
  const btn = item({from: b + 16, to: b + 17, cls: 'fade', delay: 400});
  const BX = 1130, BY = 690;
  paint(el('circle', {cx: BX, cy: BY, r: 118}, btn), {fill: C.paper, stroke: C.line, w: 5});
  const btnG = el('g', {}, btn);
  const btnC = paint(el('circle', {cx: 0, cy: 0, r: 92}, btnG), {fill: C.body});
  text(btnG, '停', {x: 0, y: 6, size: 112, weight: 900, fill: '#FFF4E2'});
  timeline(b + 16, 3000, t => {
    const up = sm(t / 1000), dn = sm((t - 1000) / 900);
    const ang = lerp(-100, 100, up) + (100 - -25) * -dn;   /* up to +100, then down to -25 */
    knob.setAttribute('transform', `translate(${DX} ${DY}) rotate(${ang})`);
    const press = sm((t - 2000) / 160) - sm((t - 2200) / 220);
    btnG.setAttribute('transform', `translate(${BX} ${BY}) scale(${1 - .12 * press})`);
    const stopped = t >= 2000, frozen = stopped ? Math.max(0, Math.min(ang, 100)) : ang;
    const inten = clamp((frozen + 100) / 200);
    sh16.forEach((s, i) => { const k = (.35 + inten * 1.05) * s.sc; s.g.setAttribute('transform', `translate(${SCX + s.dx} ${SCY + s.dy}) scale(${k}) rotate(${i * 25 - 20})`); });
    veil.style.opacity = .62 * sm((t - 2150) / 500);
    pauseG.style.opacity = sm((t - 2300) / 400);
    btnC.style.fill = t >= 2000 ? C.body : C.body;
  });

  /* ===================================================================================================================
     p3·17 (b+17)  three safe badges: controllable, repeatable, safe
     =================================================================================================================== */
  const BDG = [['可以控制', 'dial'], ['可以重複', 'loop-arrows'], ['很安全', 'shield']];
  BDG.forEach(([lab, ic], i) => {
    const cx = 300 + i * 500, g = item({from: b + 17, to: b + 18, delay: 300 + i * 650, cls: 'pop'});
    paint(el('rect', {x: cx - 200, y: 210, width: 400, height: 480, rx: 34}, g), {fill: C.paper, stroke: C.safe, w: 6});
    Kit2D.icon(g, ic, {x: cx, y: 400, s: 3, color: C.safe, w: 3});
    text(g, lab, {x: cx, y: 600, size: 66, weight: 900, fill: C.ink});
    Kit2D.badge(g, {x: cx + 170, y: 240, r: 42, kind: 'check'});
  });

  /* ===================================================================================================================
     p3·18 (b+18)  the gym: light first, then heavier plates, one pair at a time
     =================================================================================================================== */
  const DBB = {yaw: .45, pitch: .16, dist: 6.2, tx: 0, ty: 1.1, plates: 0};
  const PLR = [.2, .27, .34], PLC = ['cloth-c', 'cloth-b', 'cloth-a'], PLT = [.05, .07, .09];
  view3d(Object.assign({}, FULL, {from: b + 18, to: b + 19,
    model: v => M.stage(v, {
      fov: 30, rig: {area: 6, target: [0, 1, 0], key: [3, 7, 5]},
      defaults: DBB, tween: {dur: {plates: 3.0}, ease: {plates: 'linear'}},
      build(S) {
        const mt = S.mats;
        M.rbox(mt.m('headset', {shade: 1.3}), S.scene, 4.2, .08, 2.8, .04, [0, .04, 0]).receiveShadow = true;
        S.kid = M.person(mt, {shirt: 'cloth-d', hairStyle: 'short'}); S.add(S.kid.group);
        S.kid.group.position.y = .08;
        S.bar = new T.Group(); S.add(S.bar);
        const steel = mt.m('steel', {metalness: .1, roughness: .5});
        M.mesh(M.UNIT.cyl, steel, S.bar, {s: [.028, 2.4, .028], r: [0, 0, Math.PI / 2]});
        S.plates = [];
        for (let i = 0; i < 3; i++) {
          const pm = mt.m(PLC[i]), pair = [-1, 1].map(s => {
            const m = M.mesh(M.UNIT.cyl, pm, S.bar, {s: [PLR[i], PLT[i], PLR[i]], r: [0, 0, Math.PI / 2]});
            m.userData.x = s * (.82 + i * .11); return m;
          });
          S.plates.push(pair);
        }
        [-1, 1].forEach(s => M.mesh(M.UNIT.cyl, steel, S.bar, {p: [s * 1.08, 0, 0], s: [.06, .12, .06], r: [0, 0, Math.PI / 2]}));
        M.shadowCatcher(S.scene, 12, .25);
      },
      update(p, S) {
        const pl = p.plates;
        S.kid.set({armL: 3, armR: 3, smile: lerp(.7, -.05, clamp(pl / 3)), lean: -.04 * clamp(pl / 3)});
        S.scene.updateMatrixWorld(true);
        S.kid.anchor('handL', _a); S.kid.anchor('handR', _c);
        S.bar.position.set((_a.x + _c.x) / 2, (_a.y + _c.y) / 2, (_a.z + _c.z) / 2);
        S.plates.forEach((pair, i) => { const k = sm(pl - i); pair.forEach(m => { m.visible = k > .01; m.position.x = m.userData.x + (1 - k) * Math.sign(m.userData.x) * .5; m.scale.set(PLR[i] * k, PLT[i], PLR[i] * k); }); });
      }
    }),
    at: k => M.params(DBB, {plates: k >= b + 18 ? 3 : 0})}));
  const _a = new T.Vector3(), _c = new T.Vector3();
  const g18 = item({from: b + 18, to: b + 19, top: true, delay: 1300, cls: 'slide-up'});
  tag(g18, '先從輕的開始，再慢慢加重', C.safe, {x: 800, y: 140, size: 62});

  /* ===================================================================================================================
     p3·19–21 (b+19 … b+21)  the textbook key point, Part 3
     =================================================================================================================== */
  KeyPoint.page({lead: b + 19, beats: [b + 20, b + 21], kp: 2});
});
