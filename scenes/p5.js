'use strict';
/* Part 5 · 小朋友可以玩 VR 嗎？（18 個 beat，91–108）
   0 標題（VR 首頁第 5 格）→ 1 年齡限制 → 2–3 ① 想法與行為、特別真實 → 4–6 ② 內容與規範 → 7–12 ③ 分不清真假（客廳、草地、桌子、大人）
   → 13 VR 不可怕 → 14 像電視、手機 → 15–17 課本重點 */
section('p5', NOTES_BY_SECTION.p5, (b) => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (v, a = 0, c = 1) => Math.min(c, Math.max(a, v));
  const sm = t => t * t * (3 - 2 * t);
  const lerp = (a, c, t) => a + (c - a) * t;
  const FULL = {x: 0, y: 0, w: 1600, h: 900};
  const zhOf = row => String(row[4]).split('；')[0];

  /* ======================== p5·0 : the VR home, panel ⑤ ======================== */
  Home.header(b, 5, '小朋友可以玩 VR 嗎？', null);

  /* ======================== p5·1 : two headset boxes (12+ / 14+) and the height gate ======================== */
  const A = view3d(Object.assign({}, FULL, {from: b + 1, to: b + 2,
    model: v => Kit3D.stage(v, {
      fov: 30, defaults: {yaw: .26, pitch: .2, dist: 10, tx: .1, ty: 1.0, gate: 0},
      rig: {area: 6, target: [0, 0, 0]},
      tween: {dur: {gate: 1.0}},
      build(S) {
        const M = S.mats.m, K = Kit3D;
        Kit3D.shadowCatcher(S.scene, 16);
        S.hs = [];
        [[-3.25, 'cloth-d', '12+'], [-.95, 'cloth-c', '14+']].forEach(([x, role, txt], i) => {
          const g = new THREE.Group(); g.position.set(x, 0, 0); g.rotation.y = .1 - i * .06; S.add(g);
          K.rbox(M(role), g, 1.8, 1.2, .9, .07, [0, .6, 0]);
          K.rbox(M('cloth-e', {shade: .9}), g, 1.86, .1, .96, .04, [0, 1.15, 0]);          /* the lid */
          const lab = Kit3D.label(S.mats, txt, {width: 1.45, size: 300, weight: 900, color: 'visor', font: 'SerifEN'}); lab.position.set(0, .56, .46); g.add(lab);
          const hs = Kit3D.headset(S.mats, {mount: 'center', scale: .8}); hs.group.position.set(0, 1.62, .02); hs.group.rotation.y = 0; g.add(hs.group); hs.set({glow: .4});
        });
        /* height gate: two posts, a coral bar, tick marks */
        const gate = new THREE.Group(); gate.position.set(2.7, 0, 0); S.add(gate);
        const bar = M('body');
        K.rbox(M('concrete'), gate, .14, 2.0, .14, .04, [-1.0, 1.0, 0]);
        K.rbox(M('concrete'), gate, .14, 2.0, .14, .04, [1.0, 1.0, 0]);
        K.rbox(bar, gate, 2.14, .16, .12, .04, [0, 1.55, 0]);
        for (let i = 0; i < 6; i++) { const w = i % 2 ? .22 : .36; K.rbox(M('ink'), gate, w, .05, .06, .02, [-.93 + w / 2, .3 + i * .22, 0]); K.rbox(M('ink'), gate, w, .05, .06, .02, [.93 - w / 2, .3 + i * .22, 0]); }
        const kid = Kit3D.person(S.mats, {kid: true, shirt: 'cloth-c'});
        kid.group.position.set(2.7, 0, .15); S.add(kid.group); kid.set({smile: .5});
        S.kid = kid; S.gateG = gate;
        S.anchors.bar = () => V(2.7, 1.55, 0); S.anchors.box0 = () => V(-3.25, 1.5, 0); S.anchors.box1 = () => V(-.95, 1.5, 0);
        S.anchors.kid = (i, out) => kid.anchor('top', out);
      },
      update(p, S) { S.gateG.scale.y = .01 + .99 * p.gate; S.gateG.position.y = 0; }
    }),
    at: k => Kit3D.params({yaw: .26, pitch: .2, dist: 10, tx: .1, ty: 1.0, gate: k >= b + 1 ? 1 : 0, $delay: {gate: .5}})}));
  /* the age labels stand on the boxes themselves; the tags sit above */
  const a1 = item({from: b + 1, to: b + 2, top: true, delay: 900, cls: 'slide-up'});
  tag(a1, '年齡限制', C.body, {x: 1090, y: 150, size: 60});
  const a2 = item({from: b + 1, to: b + 2, top: true, delay: 1250, cls: 'slide-up'});
  tag(a2, '2016', C.muted, {x: 1090, y: 270, size: 52, font: 'en'});

  /* ======================== p5·2–3 : a kid and an adult in headsets; the screen grows around the kid ======================== */
  const B = view3d(Object.assign({}, FULL, {from: b + 2, to: b + 4,
    model: v => Kit3D.stage(v, {
      fov: 30, defaults: {yaw: 0, pitch: .12, dist: 5.6, tx: 0, ty: 1.0, kx: -1.5, ax: 1.5, adult: 1},
      rig: {area: 6, target: [0, 0, 0]},
      tween: {dur: {kx: 1.1, ax: 1.0, adult: .9}},
      build(S) {
        Kit3D.shadowCatcher(S.scene, 16);
        const kid = Kit3D.person(S.mats, {kid: true, shirt: 'cloth-c'}), adult = Kit3D.person(S.mats, {shirt: 'cloth-b'});
        S.add(kid.group); S.add(adult.group);
        kid.set({headset: 1, smile: .9}); adult.set({headset: 1, smile: .3});
        S.kid = kid; S.adult = adult;
        S.anchors.kidHead = (i, out) => kid.anchor('top', out); S.anchors.adultHead = (i, out) => adult.anchor('top', out);
      },
      update(p, S) {
        S.kid.group.position.set(p.kx, 0, 0);
        S.adult.group.position.set(p.ax, 0, 0); S.adult.group.scale.setScalar(Math.max(.001, p.adult)); S.adult.group.visible = p.adult > .02;
      }
    }),
    at: k => Kit3D.params({yaw: 0, pitch: .12, dist: 5.6, tx: 0, ty: 1.0, kx: k >= b + 3 ? 0 : -1.5, ax: k >= b + 3 ? 2.6 : 1.5, adult: k >= b + 3 ? 0 : 1}),
    ease: {}}));

  /* p5·2 : 「為什麼？」 + card ①, thought / action icons above the heads */
  const w1 = item({from: b + 2, to: b + 3, top: true, cls: 'slide-right'});
  text(w1, '為什麼？', {x: 110, y: 130, size: 100, weight: 900, anchor: 'start'});
  const w2 = item({from: b + 2, to: b + 3, top: true, delay: 600, cls: 'slide-right'});
  tag(w2, '① 想法和行為不同', C.ink, {x: 790, y: 138, size: 44});
  const kidIcons = item({from: b + 2, to: b + 3, top: true, delay: 1100, cls: 'fade'});
  const kg = el('g', {}, kidIcons);
  Kit2D.icon(kg, 'spark', {x: -86, y: 0, s: 2.6, color: C.hl, w: 3.5});
  Kit2D.icon(kg, 'star', {x: 0, y: -26, s: 2.6, color: C.hl, w: 3.5});
  Kit2D.icon(kg, 'footprint', {x: 86, y: 0, s: 2.6, color: C.hl, w: 3.5});
  const adultIcons = item({from: b + 2, to: b + 3, top: true, delay: 1450, cls: 'fade'});
  const ag = el('g', {}, adultIcons);
  Kit2D.icon(ag, 'lightbulb', {x: -40, y: 0, s: 1.5, color: C.muted, w: 3});
  Kit2D.icon(ag, 'footprint', {x: 40, y: 0, s: 1.5, color: C.muted, w: 3});
  const c1 = item({from: b + 2, to: b + 3, delay: 1800, cls: 'pop'});
  Kit2D.term(c1, {en: 'cognitive', zh: zhOf(VOCAB[27]), mark: 28, x: 400, y: 810, size: 44});
  const c2 = item({from: b + 2, to: b + 3, delay: 2050, cls: 'pop'});
  Kit2D.term(c2, {en: 'immersive technology', zh: TERMS[9][2], mark: 'j', x: 1130, y: 810, size: 44});
  B.cfg.overlay = v => {
    const k = Kit3D.stagePoint(v, 'kidHead'), a = Kit3D.stagePoint(v, 'adultHead');
    kg.setAttribute('transform', `translate(${k.x} ${k.y - 110})`);
    ag.setAttribute('transform', `translate(${a.x} ${a.y - 90})`);
  };

  /* p5·3 : the screen rectangle grows around the kid: a bright, friendly whale world */
  const scr = item({from: b + 3, to: b + 4, delay: 700, cls: 'pop'});
  const SX = 240, SY = 96, SW = 1120, SH = 560;
  paint(el('rect', {x: SX, y: SY, width: SW, height: SH, rx: 34}, scr), {fill: C.sky, stroke: C.render, w: 8});
  const wh = item({from: b + 3, to: b + 4, delay: 1300, cls: 'pop'});
  /* a big friendly whale floating on the left, bubbles on the right */
  const whale = el('g', {transform: 'translate(500 330)'}, wh);
  paint(el('path', {d: 'M-230 20 C-230 -120 -60 -170 90 -130 C210 -100 250 -20 300 -90 C330 -120 360 -130 380 -110 C380 -60 350 -20 330 10 C360 20 380 60 390 100 C350 110 320 90 290 60 C240 130 100 150 -40 140 C-170 130 -230 90 -230 20 Z'}, whale), {fill: C.clothD, stroke: C.ink, w: 5});
  paint(el('path', {d: 'M-215 55 C-120 120 60 130 220 85 C180 140 40 160 -60 148 C-150 140 -205 110 -215 55 Z'}, whale), {fill: C.clothE});
  paint(el('circle', {cx: -130, cy: -10, r: 15}, whale), {fill: C.visor});
  paint(el('circle', {cx: -125, cy: -15, r: 5}, whale), {fill: C.clothE});
  paint(el('path', {d: 'M-185 40 Q-150 70 -110 52'}, whale), {stroke: C.visor, w: 6});
  paint(el('path', {d: 'M-10 -150 C-10 -200 -40 -215 -70 -210 M-10 -150 C-10 -200 20 -215 50 -210'}, whale), {stroke: C.render, w: 7});
  const bubbles = item({from: b + 3, to: b + 4, delay: 1700, cls: 'pop'});
  [[1020, 250, 44], [1140, 190, 30], [1090, 380, 26], [1240, 330, 52], [900, 160, 20], [1210, 520, 34], [330, 560, 28], [420, 190, 22]].forEach(([x, y, r]) => {
    paint(el('circle', {cx: x, cy: y, r}, bubbles), {fill: C.clothE, stroke: C.render, w: 5}).style.fillOpacity = .55;
  });
  const t3 = item({from: b + 3, to: b + 4, top: true, delay: 2000, cls: 'slide-up'});
  tag(t3, '特別強烈、特別真實', C.render, {x: 800, y: 742, size: 58});
  const t3b = item({from: b + 3, to: b + 4, top: true, delay: 2300, cls: 'pop'});
  Kit2D.term(t3b, {en: 'vivid', zh: zhOf(VOCAB[23]), mark: 24, x: 800, y: 828, size: 44});

  /* ======================== p5·4 : card ②, pixelated content tiles ======================== */
  const h4 = item({from: b + 4, to: b + 5, cls: 'slide-right'});
  text(h4, '② 內容', {x: 110, y: 130, size: 100, weight: 900, anchor: 'start'});
  const mosaicCols = [[C.taste, C.smell, C.clothE, C.line], [C.body, C.sound, C.clothF, C.line], [C.concrete, C.muted, C.clothF, C.line]];
  const labels4 = ['色情', '暴力', null];
  [330, 800, 1270].forEach((cx, i) => {
    const tg = item({from: b + 4, to: b + 5, delay: 350 + i * 450, cls: 'pop'});
    const x0 = cx - 195, y0 = 230, cw = 30, nx = 13, ny = 11;
    paint(el('rect', {x: x0 - 8, y: y0 - 8, width: nx * cw + 16, height: ny * cw + 16, rx: 22}, tg), {fill: C.paper, stroke: C.line, w: 4});
    const clip = el('clipPath', {id: 'p5tile' + i}, defs); el('rect', {x: x0, y: y0, width: nx * cw, height: ny * cw, rx: 14}, clip);
    const mg = el('g', {'clip-path': `url(#p5tile${i})`}, tg);
    for (let yy = 0; yy < ny; yy++) for (let xx = 0; xx < nx; xx++) {
      const r = paint(el('rect', {x: x0 + xx * cw, y: y0 + yy * cw, width: cw + .5, height: cw + .5}, mg), {fill: mosaicCols[i][Math.floor(rnd() * 4)]});
      r.style.opacity = .55 + rnd() * .4;
    }
    paint(el('circle', {cx, cy: y0 + ny * cw / 2, r: 64}, tg), {fill: C.bg, stroke: C.body, w: 6});
    Kit2D.icon(tg, 'warning', {x: cx, y: y0 + ny * cw / 2 + 2, s: 2.1, color: C.body, w: 4});
    if (labels4[i]) text(tg, labels4[i], {x: cx, y: y0 + ny * cw + 80, size: 80, weight: 900, fill: C.body});
  });

  /* ======================== p5·5 : game → thoughts → behaviour, with 「可能」 ======================== */
  const f1 = item({from: b + 5, to: b + 6, cls: 'fade'});
  const N5 = [[330, 'tv', '電玩暴力'], [800, 'brain', '想法'], [1270, 'adult', '行為']];
  N5.forEach(([cx, ic, lab], i) => {
    const g = item({from: b + 5, to: b + 6, delay: i * 650, cls: 'pop'});
    paint(el('circle', {cx, cy: 340, r: 150}, g), {fill: C.paper, stroke: C.line, w: 4});
    if (ic === 'adult') Kit2D.picto(g, {x: cx, y: 430, h: 240, color: C.ink});
    else Kit2D.icon(g, ic, {x: cx, y: 340, s: 5, color: ic === 'tv' ? C.body : C.render, w: 4});
    if (ic === 'brain') { [[cx + 120, 190, 14], [cx + 160, 150, 20], [cx + 215, 100, 28]].forEach(([x, y, r]) => paint(el('circle', {cx: x, cy: y, r}, g), {fill: C.paper, stroke: C.render, w: 4})); }
    text(g, lab, {x: cx, y: 560, size: 64, weight: 900, fill: ic === 'tv' ? C.body : C.ink});
  });
  [[480, 640], [950, 1120]].forEach(([x1, x2], i) => {
    const g = item({from: b + 5, to: b + 6, delay: 950 + i * 650, cls: 'fade'});
    draw(g, `M${x1} 340 L${x2} 340`, C.body, 8, 0);
    paint(el('path', {d: `M${x2 - 30} 310 L${x2} 340 L${x2 - 30} 370`}, g), {stroke: C.body, w: 8});
    const mk = el('g', {}, g);
    tag(mk, '可能', C.body, {x: (x1 + x2) / 2, y: 290, size: 40});
  });
  const t5 = item({from: b + 5, to: b + 6, delay: 2300, cls: 'pop'});
  Kit2D.term(t5, {en: 'media violence', zh: TERMS[8][2], mark: 'i', x: 800, y: 760, size: 52});

  /* ======================== p5·6 : the rulebook shield protects the kid ======================== */
  const s6 = item({from: b + 6, to: b + 7, cls: 'pop'});
  const SHX = 800, SHY = 290;
  paint(el('path', {d: `M${SHX} ${SHY - 170} C${SHX + 90} ${SHY - 130} ${SHX + 150} ${SHY - 128} ${SHX + 190} ${SHY - 125} C${SHX + 190} ${SHY + 40} ${SHX + 120} ${SHY + 130} ${SHX} ${SHY + 190} C${SHX - 120} ${SHY + 130} ${SHX - 190} ${SHY + 40} ${SHX - 190} ${SHY - 125} C${SHX - 150} ${SHY - 128} ${SHX - 90} ${SHY - 130} ${SHX} ${SHY - 170} Z`}, s6), {fill: C.paper, stroke: C.safe, w: 10});
  [[-90, -70, 150], [-90, -10, 130], [-90, 50, 100]].forEach(([dx, dy, ln]) => paint(el('path', {d: `M${SHX + dx} ${SHY + dy} L${SHX + dx + ln} ${SHY + dy}`}, s6), {stroke: C.muted, w: 10}));
  const s6b = item({from: b + 6, to: b + 7, delay: 800, cls: 'stamp'});
  Kit2D.badge(s6b, {x: SHX + 135, y: SHY + 120, r: 44, kind: 'check', color: C.safe});
  const s6c = item({from: b + 6, to: b + 7, delay: 1300, cls: 'slide-up'});
  Kit2D.picto(s6c, {x: SHX, y: 740, h: 190, kind: 'kid', color: C.ink});
  paint(el('path', {d: `M${SHX - 150} 560 Q${SHX} 600 ${SHX + 150} 560`}, s6c), {stroke: C.safe, w: 6, dash: '2 16'});
  const s6d = item({from: b + 6, to: b + 7, delay: 1800, cls: 'pop'});
  Kit2D.term(s6d, {en: 'code of ethical conduct', zh: '倫理行為規範', mark: 'h', x: 800, y: 835, size: 46});
  const s6e = item({from: b + 6, to: b + 7, delay: 1500, cls: 'slide-right'});
  tag(s6e, '特別是未成年', C.safe, {x: 1250, y: 320, size: 48});

  /* ======================== p5·7 : card ③, 「真的」 and 「假的」 shuffle ======================== */
  const h7 = item({from: b + 7, to: b + 8, cls: 'slide-right'});
  text(h7, '③ 分不清楚', {x: 110, y: 130, size: 100, weight: 900, anchor: 'start'});
  const k7 = item({from: b + 7, to: b + 8, delay: 300, cls: 'pop'});
  Kit2D.picto(k7, {x: 800, y: 720, h: 330, kind: 'kid', color: C.ink, headset: false});
  const q7 = item({from: b + 7, to: b + 8, delay: 900, cls: 'stamp'});
  text(q7, '？', {x: 800, y: 270, size: 190, weight: 900, fill: C.sound});
  const cardsHost = item({from: b + 7, to: b + 8, delay: 500, cls: 'fade'});
  const mkCard = (word, color) => {
    const g = el('g', {}, cardsHost);
    paint(el('rect', {x: -190, y: -250, width: 380, height: 500, rx: 30}, g), {fill: C.paper, stroke: color, w: 8});
    text(g, word, {x: 0, y: 0, size: 150, weight: 900, fill: color});
    return g;
  };
  const cReal = mkCard('真的', C.ink), cFake = mkCard('假的', C.render);
  const CY = 480, CXL = 380, CXR = 1220;
  const setCards = u => {
    const e = sm(clamp(u)), arc = Math.sin(e * Math.PI) * 90;
    cReal.setAttribute('transform', `translate(${lerp(CXL, CXR, e)} ${CY - arc}) rotate(${Math.sin(e * Math.PI) * -8})`);
    cFake.setAttribute('transform', `translate(${lerp(CXR, CXL, e)} ${CY + arc}) rotate(${Math.sin(e * Math.PI) * 8})`);
  };
  setCards(1);
  let cardsRaf = 0;
  beatHooks.push((bt, pb, dir, still) => {
    cancelAnimationFrame(cardsRaf);
    if (bt !== b + 7 || still || STILL || dir <= 0) { setCards(bt === b + 7 || bt > b + 7 ? 1 : 0); return; }
    setCards(0);
    const t0 = performance.now();
    const step = now => { const u = clamp((now - t0 - 900) / 1500); setCards(u); if (u < 1) cardsRaf = requestAnimationFrame(step); };
    cardsRaf = requestAnimationFrame(step);
  });

  /* ======================== p5·8–12 : the living room, the meadow, the table, the adult ======================== */
  const WORLD = {yaw: .42, pitch: .3, dist: 9.2, tx: .3, ty: .7, tz: -.4};
  const worldParams = (o) => Kit3D.params(Object.assign({}, WORLD, {real: 0, gT: 0, gW: 0, gS: 0, run: 0, smile: .15, aw: 0, aa: 0, adultOn: 0}, o));
  const worldModel = v => Kit3D.stage(v, {
    fov: 30, defaults: Object.assign({}, WORLD, {real: 0, gT: 0, gW: 0, gS: 0, run: 0, smile: .15, aw: 0, aa: 0, adultOn: 0}),
    rig: {area: 9, target: [0, 0, -.5], key: [-4, 11, 7], map: 1024, far: 40},
    tween: {dur: {real: 1.9, gT: .7, gW: .7, gS: .7, run: 2.0, aw: 2.0, aa: .7, smile: .5}, ease: {run: 'linear', aw: 'linear'}},
    build(S) {
      const K = Kit3D, M = S.mats.m, T3 = THREE, mats = S.mats;
      /* ---- the room (rendered as solid clay; every solid material can fade) ---- */
      const room = new T3.Group(); S.add(room);
      const fade = [];
      const mk = (role, o) => { const m = M(role, Object.assign({transparent: true}, o)); fade.push(m); return m; };
      const lineMats = [], fillMats = [];
      /* a part = a group of boxes that can fade to a dashed ghost outline */
      const part = () => {
        const P = {g: new T3.Group(), solids: [], mats: [], ghost: [], line: null, fill: null, o: 0};
        room.add(P.g);
        P.line = new T3.LineDashedMaterial({color: 0xffffff, dashSize: .13, gapSize: .09, transparent: true, opacity: 0, depthWrite: false});
        mats.hook(() => P.line.color.copy(mats.color('render')));
        P.fill = mats.basic('render', {transparent: true, opacity: 0, depthWrite: false});
        P.box = (role, w, h, d, p, r = .04, shade) => {
          const mt = mk(role, shade ? {shade} : {}); P.mats.push(mt);
          const m = K.mesh(K.roundBox(w, h, d, r), mt, P.g, {p, cast: true, receive: true}); P.solids.push(m);
          const eg = new T3.EdgesGeometry(new T3.BoxGeometry(w, h, d)), ls = new T3.LineSegments(eg, P.line); ls.position.set(p[0], p[1], p[2]); ls.computeLineDistances(); ls.visible = false; P.g.add(ls); P.ghost.push(ls);
          const f = new T3.Mesh(new T3.BoxGeometry(w, h, d), P.fill); f.position.set(p[0], p[1], p[2]); f.visible = false; P.g.add(f); P.ghost.push(f);
          return m;
        };
        return P;
      };
      /* floor and back wall with a picture */
      const floorP = part();
      floorP.box('wood', 10.4, .12, 7.4, [0, -.06, -.1], .03, 1.15);
      const wallP = part();
      wallP.box('cloth-e', 10.4, 2.9, .16, [0, 1.45, -3.3], .03, .95);
      wallP.box('wood', 1.5, 1.05, .08, [-.9, 1.7, -3.18], .04);
      wallP.box('sky', 1.2, .78, .05, [-.9, 1.7, -3.13], .02);
      wallP.box('grass', 1.2, .26, .05, [-.9, 1.45, -3.1], .02);
      wallP.box('sound', .22, .22, .05, [-.55, 1.95, -3.1], .09);
      const tableP = part();
      tableP.box('wood', 1.5, .1, .85, [.3, .42, .95], .04);
      [[-.4, -.3], [-.4, .3], [1.0, -.3], [1.0, .3]].forEach(([dx, dz]) => tableP.box('wood', .1, .38, .1, [dx, .19, .95 + dz], .02, .8));
      const stairsP = part();
      for (let i = 0; i < 5; i++) stairsP.box('concrete', .62, .3 * (i + 1), 1.15, [2.35 + i * .62, .15 * (i + 1), -2.55], .03, 1 - i * .02);
      /* the sofa never ghosts */
      const sofaP = part();
      sofaP.box('cloth-c', 2.5, .46, 1.0, [-2.5, .25, -2.5], .12);
      sofaP.box('cloth-c', 2.5, .75, .3, [-2.5, .7, -2.9], .12, .92);
      sofaP.box('cloth-c', .3, .7, 1.0, [-3.6, .5, -2.5], .1, .88);
      sofaP.box('cloth-c', .3, .7, 1.0, [-1.4, .5, -2.5], .1, .88);
      sofaP.box('cloth-d', .8, .12, .2, [-2.6, .62, -2.1], .06).rotation.z = .1;
      /* a rug: lets the table read as sitting in the room */
      const rugP = part(); rugP.box('cloth-f', 3.0, .03, 2.0, [.3, .01, .95], .01, 1.5);
      const parts = [floorP, wallP, tableP, stairsP, sofaP, rugP];
      const solidMeshes = []; parts.forEach(P => P.solids.forEach(m => solidMeshes.push(m)));
      K.shadowCatcher(S.scene, 20);

      /* ---- the meadow (wireframe → solid by renderIn, sweeping from the back towards the viewer) ---- */
      const meadow = new T3.Group(); S.add(meadow);
      K.rbox(M('grass'), meadow, 12.4, .3, 12.4, .05, [0, -.2, -.4]);
      K.rbox(M('sky'), meadow, 13, 6, .2, .04, [0, 2.9, -6.7]);
      K.mesh(K.UNIT.sphere, M('grass', {shade: .8}), meadow, {p: [-3.6, -.6, -5.4], s: [3.6, 1.6, 1.3]});
      K.mesh(K.UNIT.sphere, M('grass', {shade: .92}), meadow, {p: [3.0, -.5, -5.0], s: [3.0, 1.2, 1.2]});
      K.mesh(K.UNIT.sphere, M('sound', {emissive: 'sound', emissiveIntensity: .6}), meadow, {p: [3.6, 4.2, -6.4], s: [.8, .8, .8], cast: false});
      [[-3.0, 4.3, .8], [-2.2, 4.1, .6], [-3.7, 4.0, .55], [.8, 3.7, .7], [1.5, 3.55, .5]].forEach(([x, y, r]) => K.mesh(K.UNIT.sphereLo, M('cloth-e'), meadow, {p: [x, y, -6.4], s: [r * 1.4, r * .8, r * .5], cast: false}));
      const rn = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
      const flowers = [['cloth-a', 0], ['cloth-c', 1], ['#E58CD0', 2]].map(([role]) => { const im = new T3.InstancedMesh(K.UNIT.sphereLo, M(role), 12); meadow.add(im); return im; });
      const stems = new T3.InstancedMesh(K.UNIT.cylLo, M('grass', {shade: .6}), 36); meadow.add(stems);
      const mt = new T3.Matrix4(), q0 = new T3.Quaternion(), sc = new T3.Vector3();
      for (let i = 0; i < 36; i++) {
        let x, z; do { x = (rn() - .5) * 10.5; z = (rn() - .5) * 9 - 1.2; } while (Math.abs(x) < 1.3 && z > -.9 && z < 1.4);
        const h = .25 + rn() * .15;
        mt.compose(V(x, h / 2, z), q0, sc.set(.02, h, .02)); stems.setMatrixAt(i, mt);
        mt.compose(V(x, h + .02, z), q0, sc.set(.1, .07, .1)); flowers[i % 3].setMatrixAt(Math.floor(i / 3), mt);
      }
      /* the butterfly */
      const bf = new T3.Group(); bf.position.set(1.7, 1.35, .8); bf.rotation.y = -.6; meadow.add(bf);
      K.mesh(K.UNIT.cylLo, M('hair'), bf, {s: [.03, .28, .03], r: [Math.PI / 2, 0, 0], cast: false});
      [-1, 1].forEach(sx => { const w = K.mesh(K.UNIT.sphereLo, M('#FF92BE'), bf, {p: [sx * .17, .02, 0], s: [.2, .02, .16], r: [0, 0, sx * .5], cast: false}); w.rotation.z = sx * .45; });
      const ri = S.renderIn(meadow, {normal: V(0, 0, 1), threshold: 40});

      /* ---- the kid, and the adult who steps in ---- */
      const kid = K.person(mats, {kid: true, shirt: 'cloth-c'}), adult = K.person(mats, {shirt: 'cloth-b'});
      S.add(kid.group); S.add(adult.group);
      S.kid = kid; S.adult = adult; S.ri = ri; S.meadow = meadow; S.parts = parts; S.fade = fade; S.solids = solidMeshes; S.tp = {headset: 1, run: 0, smile: 0}; S.ap = {walk: 0, armR: 0, lean: 0, smile: .4};
      S.anchors.head = (i, out) => kid.anchor('top', out);
      S.anchors.feet = (i, out) => kid.anchor('feet', out);
      S.anchors.chest = (i, out) => kid.anchor('chest', out);
      S.anchors.table = () => V(.3, .5, .95); S.anchors.wall = () => V(-3.6, 1.6, -3.2); S.anchors.stairs = () => V(3.3, 1.2, -2.4);
      S.anchors.adultHead = (i, out) => adult.anchor('top', out);
      S.anchors.tableTop = () => V(.3, .7, .95);
    },
    update(p, S) {
      const roomA = 1 - sm(clamp((p.real - .08) / .5));
      const g = [0, 0, p.gT, p.gS, 0, 0];     /* floor, wall, table, stairs, sofa, rug (the wall takes gW below) */
      g[1] = p.gW;
      S.parts.forEach((P, i) => {
        const gh = g[i], op = (1 - gh) * roomA;
        P.g.visible = roomA > .01;
        P.mats.forEach(m => { m.opacity = op; m.depthWrite = op > .98; });
        P.line.opacity = gh * .95 * roomA; P.fill.opacity = gh * .16 * roomA;
        const gv = gh > .01 && roomA > .01;
        P.ghost.forEach(o => { o.visible = gv; });
        P.solids.forEach(m => { m.visible = op > .02; m.castShadow = gh < .5; });
      });
      S.meadow.visible = p.real > .001; S.ri.set(p.real);
      /* the kid: run N cycles = N * .45 m forward */
      const kz = -1.15 + p.run * .45;
      S.kid.group.position.set(0, 0, kz);
      S.tp.run = p.run; S.tp.smile = p.smile; S.kid.set(S.tp);
      /* the adult steps in from behind on the right, then rests a hand on the kid's shoulder */
      const ad = S.adult, a = p.adultOn > .5;
      ad.group.visible = a && p.aw > .02;
      if (ad.group.visible) {
        const t = clamp(p.aw / 2), tx = .6, tz = kz - .5;
        ad.group.position.set(lerp(1.7, tx, sm(t)), 0, lerp(-2.3, tz, sm(t)));
        ad.group.rotation.y = lerp(-.45, -.55, sm(t));
        S.ap.walk = p.aw; S.ap.armR = p.aa; S.ap.lean = .35 * p.aa; ad.set(S.ap);
      }
    }
  });
  const WP = o => worldParams(o);
  /* beats 8..10 : one full-stage view */
  const W = view3d(Object.assign({}, FULL, {from: b + 8, to: b + 11, model: worldModel,
    at: k => k <= b + 8 ? WP({}) :
         k === b + 9 ? WP({gT: 1, gW: 1, gS: 1, $delay: {gW: .7, gS: 1.4}}) :
         WP({gT: 1, gW: 1, gS: 1, real: 1, run: 3, smile: 1, $delay: {smile: .8}})}));

  /* p5·8 : thought bubble and body tag */
  const bub = item({from: b + 8, to: b + 9, top: true, delay: 700, cls: 'pop'});
  const bubG = el('g', {}, bub);
  Kit2D.bubble(bubG, {x: 0, y: 0, w: 330, h: 110, text: '這是假的', size: 54, kind: 'thought', tail: 'down', stroke: C.render, color: C.render, weight: 900});
  const bod = item({from: b + 8, to: b + 9, top: true, delay: 1300, cls: 'fade'});
  const bodTag = label3d(bod, '身體在真實世界', C.body, 42);
  /* p5·9 : the ghost tags */
  const g1 = item({from: b + 9, to: b + 10, top: true, delay: 500, cls: 'fade'}), upT = label3d(g1, '桌子', C.render, 46);
  const g2 = item({from: b + 9, to: b + 10, top: true, delay: 1200, cls: 'fade'}), upW = label3d(g2, '牆壁', C.render, 46);
  const g3 = item({from: b + 9, to: b + 10, top: true, delay: 1900, cls: 'fade'}), upS = label3d(g3, '樓梯', C.render, 46);
  const all9 = item({from: b + 9, to: b + 10, top: true, delay: 2300, cls: 'stamp'});
  tag(all9, '全部都看不到', C.body, {x: 800, y: 120, size: 84});
  W.cfg.overlay = v => {
    const h = Kit3D.stagePoint(v, 'head'), f = Kit3D.stagePoint(v, 'feet');
    bubG.setAttribute('transform', `translate(${h.x - 250} ${h.y - 130})`);
    bodTag(f.x + 20, f.y - 30, f.x + 400, f.y + 40);
    const t = Kit3D.stagePoint(v, 'table'), w = Kit3D.stagePoint(v, 'wall'), s = Kit3D.stagePoint(v, 'stairs');
    upT(t.x, t.y, t.x - 20, t.y + 150); upW(w.x, w.y, w.x + 10, w.y + 90); upS(s.x, s.y, s.x + 60, s.y - 150);
  };

  /* beats 11..12 : split screen. Left = what he sees (the meadow), right = the real world. */
  const ZM = {dist: 6.4, tx: .25, ty: .65, tz: -.1};
  const SPLIT = (side) => view3d({x: side * 800, y: 0, w: 800, h: 900, from: b + 11, to: b + 13, model: worldModel,
    at: k => side === 0 ? WP(Object.assign({real: 1, gT: 1, gW: 1, gS: 1, run: 3, smile: 1}, ZM))
                       : (k >= b + 12 ? WP(Object.assign({run: 3, smile: 1, adultOn: 1, aw: 2, aa: 1, $delay: {aa: 2.0}}, ZM)) : WP(Object.assign({run: 3, smile: 1, adultOn: 1, aw: 0, aa: 0}, ZM)))});
  const VL = SPLIT(0), VR = SPLIT(1);
  /* the VR view's width is 800 px, so the model fits itself with a wider lens; frame the kid on the right side a bit larger */
  const divider = item({from: b + 11, to: b + 13, top: true, cls: 'fade'});
  paint(el('path', {d: 'M800 70 L800 830'}, divider), {stroke: C.ink, w: 6, dash: '2 18'});
  const lh = item({from: b + 11, to: b + 13, top: true, delay: 300, cls: 'slide-right'});
  tag(lh, '他看到的', C.render, {x: 400, y: 100, size: 58});
  const rh = item({from: b + 11, to: b + 13, top: true, delay: 600, cls: 'slide-left'});
  tag(rh, '真實世界', C.body, {x: 1200, y: 100, size: 58});
  const ringBody = item({from: b + 11, to: b + 12, top: true, delay: 1300, cls: 'pop'});
  const rbG = el('g', {}, ringBody);
  paint(el('ellipse', {cx: 0, cy: 0, rx: 150, ry: 72}, rbG), {stroke: C.body, w: 7, dash: '14 10'});
  Kit2D.icon(rbG, 'warning', {x: 0, y: -108, s: 1.7, color: C.body, w: 4});
  const warnTag = item({from: b + 11, to: b + 12, top: true, delay: 1700, cls: 'stamp'});
  const wtG = el('g', {}, warnTag); tag(wtG, '小心！', C.body, {x: 0, y: 0, size: 56});
  const ringSafe = item({from: b + 12, to: b + 13, top: true, delay: 200, cls: 'fade'});
  const rsG = el('g', {}, ringSafe);
  paint(el('ellipse', {cx: 0, cy: 0, rx: 150, ry: 72}, rsG), {stroke: C.safe, w: 7, dash: '14 10'});
  Kit2D.badge(rsG, {x: 0, y: -108, r: 30, kind: 'check', color: C.safe});
  const safeTag = item({from: b + 12, to: b + 13, top: true, delay: 2300, cls: 'stamp'});
  const stG = el('g', {}, safeTag); tag(stG, '旁邊有大人', C.safe, {x: 0, y: 0, size: 56});
  VR.cfg.overlay = v => {
    const t = Kit3D.stagePoint(v, 'tableTop');
    rbG.setAttribute('transform', `translate(${t.x} ${t.y})`); rsG.setAttribute('transform', `translate(${t.x} ${t.y})`);
    wtG.setAttribute('transform', `translate(${t.x} ${t.y + 130})`);
    const a = Kit3D.stagePoint(v, 'adultHead');
    stG.setAttribute('transform', `translate(${Math.min(1420, a.x + 40)} ${Math.min(800, Math.max(640, a.y - 140))})`);
  };

  /* ======================== p5·13 : three learning tiles render in ======================== */
  const D = view3d(Object.assign({}, FULL, {from: b + 13, to: b + 14,
    model: v => Kit3D.stage(v, {
      fov: 30, defaults: {yaw: 0, pitch: .06, dist: 17, tx: 0, ty: 0, real: 0},
      rig: {area: 9, target: [0, 0, 0], key: [-3, 8, 10]},
      tween: {dur: {real: 2.2}},
      build(S) {
        const K = Kit3D, M = S.mats.m, T3 = THREE, mats = S.mats;
        const all = new T3.Group(); S.add(all);
        const tile = (x, bgRole) => {
          const g = new T3.Group(); g.position.set(x, 0, 0); all.add(g);
          K.rbox(M('paper', {shade: 1.0}), g, 3.5, 3.5, .24, .16, [0, 0, 0]);
          K.rbox(M(bgRole), g, 3.1, 3.1, .12, .1, [0, 0, .14]);
          return g;
        };
        /* space */
        const sp = tile(-4.1, 'visor');
        K.ball(M('cloth-a'), sp, .75, [-.15, -.1, .6]);
        const ring = K.mesh(new T3.TorusGeometry(1.1, .06, 6, 28), M('sound'), sp, {p: [-.15, -.1, .6], r: [1.25, .2, .3]});
        K.ball(M('cloth-e'), sp, .2, [.95, .95, .5]);
        [[-1.1, 1.2], [-.5, 1.3], [.5, -1.2], [1.2, -.7], [-1.2, -1.1], [.2, .95], [1.25, .2], [-1.25, .3]].forEach(([x, y]) => K.ball(M('cloth-e'), sp, .06, [x, y, .3]));
        /* under the sea */
        const sea = tile(0, 'sight', 1);
        sea.children[1].material.color.multiplyScalar(.55);
        const fish = (x, y, role, sc) => { const f = new T3.Group(); f.position.set(x, y, .5); f.scale.setScalar(sc); sea.add(f);
          K.ball(M(role), f, .5, [0, 0, 0], [1.25, .8, .5]); K.mesh(K.UNIT.cone, M(role, {shade: .85}), f, {p: [.72, 0, 0], s: [.4, .55, .2], r: [0, 0, -Math.PI / 2]});
          K.ball(M('visor'), f, .07, [-.4, .1, .2]); };
        fish(-.45, .55, 'sound', .8); fish(.55, -.1, 'cloth-a', .6);
        [[-1.0, -1.45, .5, 'cloth-a'], [-.3, -1.5, .75, '#E58CD0'], [.7, -1.5, .6, 'cloth-a'], [1.25, -1.5, .45, '#E58CD0']].forEach(([x, y, h, r]) => K.mesh(K.UNIT.cone, M(r), sea, {p: [x, y + h / 2, .45], s: [.22, h, .22]}));
        K.rbox(M('sound', {shade: .7}), sea, 3.1, .3, .4, .1, [0, -1.45, .35]);
        [[.9, .8, .08], [1.1, 1.1, .06], [-1.1, -.2, .07]].forEach(([x, y, r]) => K.ball(M('cloth-e'), sea, r, [x, y, .45]));
        /* volcano */
        const vo = tile(4.1, 'visor');
        K.mesh(new T3.CylinderGeometry(.35, 1.45, 1.8, 9), M('wood', {shade: .55}), vo, {p: [0, -.5, .5]});
        K.ball(M('body', {emissive: 'body', emissiveIntensity: .5}), vo, .38, [0, .42, .5], [1, .5, 1]);
        K.rbox(M('body'), vo, .12, .8, .1, .04, [-.1, -.1, 1.0], [0, 0, .25]);
        [[.2, 1.0, .3], [.5, 1.35, .22], [-.15, 1.65, .18]].forEach(([x, y, r]) => K.ball(M('concrete'), vo, r, [x, y, .5]));
        [[-1.1, 1.1], [1.0, 1.2]].forEach(([x, y]) => K.ball(M('cloth-e'), vo, .05, [x, y, .3]));
        S.all = all; S.ri = S.renderIn(all, {normal: V(1, 0, 0), threshold: 35, bandSize: 1.0});
        S.anchors.t0 = () => V(-4.1, -1.95, .2); S.anchors.t1 = () => V(0, -1.95, .2); S.anchors.t2 = () => V(4.1, -1.95, .2);
      },
      update(p, S) { S.ri.set(p.real); }
    }),
    at: k => Kit3D.params({yaw: 0, pitch: .06, dist: 17, tx: 0, ty: 0, real: k >= b + 13 ? 1 : 0})}));
  const l13 = item({from: b + 13, to: b + 14, top: true, delay: 600, cls: 'fade'});
  const lab13 = ['太空', '海底', '火山'].map(s => { const g = el('g', {}, l13); const t = text(g, s, {x: 0, y: 0, size: 64, weight: 900}); return g; });
  const t13 = item({from: b + 13, to: b + 14, top: true, delay: 1800, cls: 'slide-up'});
  tag(t13, '學到很多', C.safe, {x: 800, y: 130, size: 70});
  const c13 = item({from: b + 13, to: b + 14, top: true, delay: 2200, cls: 'pop'});
  Kit2D.term(c13, {en: 'multisensory experience', zh: TERMS[10][2], mark: 'k', x: 800, y: 830, size: 40});
  D.cfg.overlay = v => { for (let i = 0; i < 3; i++) { const p = Kit3D.stagePoint(v, 't' + i); lab13[i].setAttribute('transform', `translate(${p.x} ${p.y + 56})`); } };

  /* ======================== p5·14 : a shelf with a TV, a phone and a headset; an open hand beneath ======================== */
  const E = view3d(Object.assign({}, FULL, {from: b + 14, to: b + 15,
    model: v => Kit3D.stage(v, {
      fov: 30, defaults: {yaw: 0, pitch: .1, dist: 14, tx: 0, ty: .9, tv: 0, ph: 0, hs: 0, hand: 0},
      rig: {area: 8, target: [0, 0, 0], key: [-3, 9, 9]},
      tween: {dur: {tv: .6, ph: .6, hs: .6, hand: 1.0}},
      build(S) {
        const K = Kit3D, M = S.mats.m, T3 = THREE, mats = S.mats;
        K.rbox(M('wood'), S.scene, 8.4, .22, 1.7, .06, [0, 0, 0]);
        K.rbox(M('wood', {shade: .8}), S.scene, .22, 1.1, 1.5, .04, [-3.9, -.55, 0]);
        K.rbox(M('wood', {shade: .8}), S.scene, .22, 1.1, 1.5, .04, [3.9, -.55, 0]);
        S.tvG = new T3.Group(); S.tvG.position.set(-2.8, .11, 0); S.add(S.tvG);
        K.rbox(M('cloth-f'), S.tvG, 2.5, 1.6, .22, .1, [0, 1.15, 0]);
        K.rbox(M('visor', {roughness: .2}), S.tvG, 2.2, 1.3, .06, .06, [0, 1.15, .1]);
        K.rbox(M('cloth-f'), S.tvG, .5, .35, .3, .06, [0, .18, 0]);
        K.rbox(M('cloth-f'), S.tvG, 1.2, .1, .5, .04, [0, .05, 0]);
        S.phG = new T3.Group(); S.phG.position.set(0, .11, 0); S.add(S.phG);
        K.rbox(M('cloth-a'), S.phG, .95, 1.8, .14, .12, [0, 1.0, 0], [-.12, 0, 0]);
        K.rbox(M('visor', {roughness: .2}), S.phG, .8, 1.62, .05, .1, [0, 1.0, .06], [-.12, 0, 0]);
        K.rbox(M('cloth-f'), S.phG, .5, .1, .6, .04, [0, .05, -.1]);
        S.hsG = new T3.Group(); S.hsG.position.set(2.8, .11, 0); S.add(S.hsG);
        const hs = K.headset(mats, {mount: 'center', scale: 1}); hs.group.scale.setScalar(2.4); hs.group.position.set(0, .8, 0); S.hsG.add(hs.group); hs.set({glow: .35}); S.hs = hs;
        K.rbox(M('cloth-f'), S.hsG, .9, .1, .7, .04, [0, .05, 0]);
        const hand = K.hand(mats, {}); S.handG = new T3.Group(); S.add(S.handG); S.handG.add(hand.group); hand.group.scale.setScalar(6);
        hand.group.rotation.set(-Math.PI / 2 + .35, 0, 0); hand.set({curl: 0}); S.hand = hand;
        K.shadowCatcher(S.scene, 20).position.y = -1.7;
      },
      update(p, S) {
        const pop = (g, t) => { g.scale.setScalar(Math.max(.001, t)); g.visible = t > .02; };
        pop(S.tvG, p.tv); pop(S.phG, p.ph); pop(S.hsG, p.hs);
        S.handG.position.set(0, -2.6 + 1.3 * p.hand, .6); S.handG.visible = p.hand > .02;
      }
    }),
    at: k => k >= b + 14 ? Kit3D.params({yaw: 0, pitch: .1, dist: 14, tx: 0, ty: .9, tv: 1, ph: 1, hs: 1, hand: 1, $delay: {tv: .2, ph: .7, hs: 1.2, hand: 1.6}}) : Kit3D.params({yaw: 0, pitch: .1, dist: 14, tx: 0, ty: .9, tv: 0, ph: 0, hs: 0, hand: 0}),
    snap: []}));
  const e0 = item({from: b + 14, to: b + 15, top: true, delay: 1700, cls: 'slide-up'});
  text(e0, '問題不是科技本身', {x: 800, y: 130, size: 86, weight: 900});
  const e1 = item({from: b + 14, to: b + 15, top: true, delay: 2300, cls: 'slide-up'});
  text(e1, '而是我們怎麼用它', {x: 800, y: 240, size: 86, weight: 900, fill: C.safe});

  /* ======================== p5·15–17 : the textbook key point ======================== */
  KeyPoint.page({lead: b + 15, beats: [b + 16, b + 17], kp: 4});
});
