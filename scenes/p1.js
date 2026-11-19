'use strict';
/* Part 1 · 什麼是虛擬實境（12 個 beat）
   p1·0  heading (Home.header)            p1·1  computer-made world (draws out of a monitor, renders in)   p1·2  headset person taps a cube
   p1·3  「覺得」                          p1·4  not a flat screen: eye / ear / body believe                p1·5  three face-down cards
   p1·6  卡 1：兩台攝影機、左右眼畫面      p1·7  兩個畫面合成一個、有遠有近                                 p1·8  卡 2：耳機與聲音圈
   p1·9  腳步聲、回頭                      p1·10 卡 3：手握控制器、力回饋                                   p1·11 醫療／遊戲 */
section('p1', NOTES_BY_SECTION.p1, (b) => {
  const K = Kit3D, T = THREE, UNIT = K.UNIT, V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const clamp = (v, a = 0, c = 1) => Math.min(c, Math.max(a, v));
  const sm = K.smooth, lerp = (a, c, t) => a + (c - a) * t;
  const FULL = {x: 0, y: 0, w: 1600, h: 900};
  const SENSE = [C.sight, C.sound, C.body], SENSE_ICON = ['eye', 'ear', 'hand'], SENSE_NAME = ['第一', '第二', '第三'];

  /* the rounded, outlined "screen" look of the stereo viewports */
  const st = document.createElement('style');
  st.textContent = '.p1vp{border-radius:34px;overflow:hidden;background:var(--sky);box-shadow:0 0 0 5px var(--render),7px 9px 0 5px rgba(8,9,30,.45)}';
  document.head.appendChild(st);

  /* ===================================================================================================
     p1·0  heading
     =================================================================================================== */
  Home.header(b, 1, '什麼是虛擬實境？', 'virtual reality (VR)');

  /* ===================================================================================================
     3D model 1 — the computer-made world (p1·1 .. p1·2)
     =================================================================================================== */
  const SCREEN = V3(-3.95, 1.25, .45);
  const worldModel = v => K.stage(v, {
    fov: 30, rig: {area: 12, target: [0, 0, 0], key: [-4, 10, 8], map: 2048, far: 44},
    defaults: {yaw: .2, pitch: .42, dist: 14.5, tx: .45, ty: 1.05, tz: 0, grow: 0, real: 0, person: 0, headset: 0, arm: 0, tap: 0},
    tween: {dur: {grow: 1.6, real: 1.3, person: .7, headset: .9, arm: .8, tap: 1.2}, delay: {real: 1.5, headset: .5, arm: .8, tap: 1.4},
      ease: {grow: 'linear'}},
    build(S) {
      const M = S.mats;
      /* --- the (real, clay) desktop computer --- */
      const comp = new T.Group(); comp.position.set(-4.7, 0, .2); comp.rotation.y = .95; S.add(comp);
      const wood = M.m('wood'), dark = M.m('headset'), light = M.m('cloth-e');
      K.rbox(wood, comp, 2.5, .12, 1.3, .05, [0, .72, 0]);
      [[-1.1, -.5], [1.1, -.5], [-1.1, .5], [1.1, .5]].forEach(([x, z]) => K.mesh(UNIT.cylLo, wood, comp, {p: [x, .33, z], s: [.07, .66, .07]}));
      K.rbox(light, comp, 1.65, 1.08, .14, .06, [0, 1.46, -.05]);
      K.rbox(dark, comp, 1.5, .92, .04, .04, [0, 1.46, .03]);
      K.mesh(UNIT.cylLo, light, comp, {p: [0, .92, -.05], s: [.1, .32, .1]});
      K.rbox(light, comp, .66, .06, .34, .03, [0, .83, -.05]);
      K.rbox(light, comp, 1.1, .05, .36, .025, [-.15, .79, .4]);
      K.rbox(light, comp, .5, 1.0, .82, .06, [1.55, 1.3, -.15]);                 /* tower on the desk's far side */
      const scr = K.mesh(UNIT.plane, M.basic('render', {transparent: true, opacity: .85, toneMapped: false}), comp, {p: [0, 1.46, .056], s: [1.38, .8, 1], cast: false});
      K.mesh(UNIT.plane, M.glow('render', {opacity: .16}), comp, {p: [0, 1.46, .062], s: [1.7, 1.1, 1], cast: false});
      /* --- the virtual landscape: every object lives in a pivot, so it can fly out of the screen --- */
      const land = new T.Group(); S.add(land);
      const pivots = [];
      const addPivot = (x, y, z, th) => { const g = new T.Group(); g.position.set(x, y, z); land.add(g); pivots.push({g, fin: V3(x, y, z), th}); return g; };
      const leaf = M.m('grass', {flatShading: true, shade: .9}), trunk = M.m('wood');
      const cone6 = new T.ConeGeometry(1, 1, 6), cone4 = new T.ConeGeometry(1, 1, 4);
      const tree = (x, z, s, th) => {
        const pv = addPivot(x, 0, z, th), g = new T.Group(); g.scale.setScalar(s); pv.add(g);
        K.mesh(UNIT.cylLo, trunk, g, {p: [0, .3, 0], s: [.13, .6, .13]});
        K.mesh(cone6, leaf, g, {p: [0, .95, 0], s: [.62, 1.0, .62]});
        K.mesh(cone6, leaf, g, {p: [0, 1.55, 0], s: [.46, .85, .46]});
        return pv;
      };
      tree(-1.9, -1.1, 1.15, .22); tree(.2, -2.0, .95, .42); tree(4.1, -.3, 1.2, .6);
      const hp = addPivot(1.6, 0, -1.0, .5), hg = new T.Group(); hg.scale.setScalar(1.35); hp.add(hg);
      K.rbox(M.m('cloth-e'), hg, 1.0, .62, .8, .04, [0, .31, 0]);
      K.mesh(cone4, M.m('cloth-a', {flatShading: true}), hg, {p: [0, .88, 0], s: [.88, .5, .88], r: [0, Math.PI / 4, 0]});
      K.rbox(M.m('wood'), hg, .2, .34, .04, .02, [.1, .17, .41]);
      const sun = addPivot(3.3, 3.5, -2.6, .75);
      K.mesh(UNIT.cyl, M.m('lamp'), sun, {s: [.75, .08, .75], r: [Math.PI / 2, 0, 0], cast: false});
      const slab = new T.Group(); slab.position.set(-3.4, 0, 0); land.add(slab);
      K.mesh(UNIT.box, M.m('grass', {shade: .95}), slab, {p: [4.2, -.14, 0], s: [8.4, .24, 5.4], receive: true});
      const ri = S.renderIn(land, {threshold: 35});
      S.screen = SCREEN;
      /* the floor grid (virtual), faded out when the world is solid */
      const grid = K.gridFloor(M, {size: 12, step: .6, fade: 7}); grid.position.set(.8, .004, 0); S.add(grid);
      /* --- the person and the cube --- */
      const pg = new T.Group(); pg.position.set(2.7, 0, 1.55); S.add(pg);
      const pr = K.person(M, {}); pg.add(pr.group);
      const cube = new T.Group(); cube.position.set(2.2, 1.18, 2.4); S.add(cube);
      K.mesh(K.roundBox(.34, .34, .34, .07), M.m('render', {emissive: 'render', emissiveIntensity: .25}), cube, {});
      K.mesh(UNIT.sphere, M.glow('render', {opacity: .13}), cube, {s: [.46, .46, .46], cast: false});
      K.shadowCatcher(S.scene, 22);
      S.anchors.cube = cube; S.anchors.head = (i, out) => pr.anchor('top', out); S.anchors.cubeTop = (i, out) => cube.getWorldPosition(out).add(V3(0, .3, 0));
      S.pr = pr; S.pg = pg; S.cube = cube; S.ri = ri; S.pivots = pivots; S.slab = slab; S.grid = grid; S.scr = scr;
    },
    update(p, S) {
      const g = clamp(p.grow);
      S.pivots.forEach(q => {
        const e = sm(clamp((g - q.th * .55) / .45));
        q.g.visible = e > .004; q.g.scale.setScalar(Math.max(.001, e));
        q.g.position.lerpVectors(S.screen, q.fin, e);
      });
      const es = sm(clamp(g / .55));
      S.slab.visible = es > .004; S.slab.scale.set(Math.max(.001, es), 1, 1);
      S.ri.set(p.real);
      S.grid.visible = g > .01; S.grid.material.opacity = sm(clamp(g * 1.4)) * (1 - sm(clamp((p.real - .35) / .55)));
      S.scr.material.opacity = .55 + .35 * (1 - clamp(g * 1.2));
      const pv = sm(clamp(p.person));
      S.pg.visible = pv > .01; S.pg.scale.setScalar(Math.max(.001, pv));
      S.pr.set({headset: p.headset, armR: p.arm, armL: 0, smile: .7});
      S.cube.visible = pv > .01; S.cube.scale.setScalar(Math.max(.001, pv));
      S.cube.position.y = 1.18 + Math.sin(Math.PI * p.tap) * .5;
      S.cube.rotation.y = p.tap * Math.PI * 2;
    }
  });
  const world = view3d(Object.assign({}, FULL, {from: b + 1, to: b + 3, model: worldModel,
    at: k => k <= b + 1 ? K.params(worldDef(), k < b + 1 ? {} : {grow: 1, real: 1})
      : K.params(worldDef(), {grow: 1, real: 1, person: 1, headset: 1, arm: 1, tap: 1})}));
  function worldDef() { return {yaw: .2, pitch: .42, dist: 14.5, tx: .45, ty: 1.05, tz: 0, grow: 0, real: 0, person: 0, headset: 0, arm: 0, tap: 0}; }

  /* p1·1 tag */
  const t1 = item({from: b + 1, to: b + 2, top: true, delay: 2500, cls: 'slide-right'});
  tag(t1, '電腦做出來的世界', C.render, {x: 560, y: 130, size: 48});
  /* p1·2 tags follow the cube and the head */
  const t2a = item({from: b + 2, to: b + 3, top: true, delay: 1700, cls: 'fade'}), t2b = item({from: b + 2, to: b + 3, top: true, delay: 2100, cls: 'fade'});
  const upCube = label3d(t2a, '互動', C.render, 46), upHead = label3d(t2b, '覺得自己在裡面', C.safe, 44);
  world.cfg.overlay = v => {
    const c = Kit3D.stagePoint(v, 'cubeTop'), h = Kit3D.stagePoint(v, 'head');
    upCube(c.x, c.y, 1300, 150); upHead(h.x, h.y - 10, 640, 150);
  };

  /* ===================================================================================================
     p1·3  「覺得」
     =================================================================================================== */
  const j = item({from: b + 3, to: b + 4, cls: 'fade'});
  const sw = paint(el('rect', {x: 800 - 270, y: 430 - 128, width: 540, height: 250, rx: 14, class: 'swipe'}, j), {fill: C.hl});
  sw.style.transitionDelay = '350ms';
  text(j, '覺得', {x: 800, y: 436, size: 220, weight: 900, fill: C.onHl});
  const jt = item({from: b + 3, to: b + 4, delay: 900, cls: 'slide-up'});
  tag(jt, '重點', C.render, {x: 800, y: 235, size: 40});

  /* ===================================================================================================
     p1·4  not a flat screen: eyes, ears, body
     =================================================================================================== */
  const flat = item({from: b + 4, to: b + 5, cls: 'fade'});
  Kit2D.icon(flat, 'tv', {x: 330, y: 380, s: 3.6, color: C.muted});
  const xs = item({from: b + 4, to: b + 5, delay: 500, cls: 'stamp'});
  paint(el('path', {d: 'M215 270 L445 500 M445 270 L215 500'}, xs), {stroke: C.body, w: 16});
  text(flat, '≠ 看一個畫面', {x: 330, y: 620, size: 50, weight: 700, fill: C.muted});

  const ICX = [790, 1060, 1330], ICY = 380, CARDX = [360, 800, 1240];
  /* the cards of p1·5 are created before the icons, so the icons fall on top of them */
  const cardItems = [0, 1, 2].map(k => {
    const exp = k === 0;
    const g = item({x: CARDX[k], y: 520, from: b + 5, to: exp ? b + 7 : b + 6, delay: k * 140, cls: 'fade',
      pos: exp ? {[b + 6]: [800, 430, 3.0]} : null, op: exp ? {[b + 6]: 0} : null});
    paint(el('rect', {x: -170 + 8, y: -210 + 10, width: 340, height: 420, rx: 30}, g), {fill: C.line});
    paint(el('rect', {x: -170, y: -210, width: 340, height: 420, rx: 30}, g), {fill: C.paper, stroke: SENSE[k], w: 4});
    text(g, SENSE_NAME[k], {x: 0, y: 0, size: 88, weight: 900, fill: C.ink});
    text(g, '？', {x: 0, y: 118, size: 110, weight: 900, fill: C.render});
    return g;
  });
  [0, 1, 2].forEach(k => {
    const ig = item({x: ICX[k], y: ICY, from: b + 4, to: b + 6, delay: 500 + k * 550, cls: 'stamp', pos: {[b + 5]: [CARDX[k], 400, .78]}});
    ig.parentNode.style.transitionDelay = (k * 170) + 'ms';
    Kit2D.icon(ig, SENSE_ICON[k], {x: 0, y: 0, s: 3.4, color: SENSE[k], w: 5});
    const lb = item({from: b + 4, to: b + 5, delay: 700 + k * 550, cls: 'fade'});
    text(lb, ['眼睛', '耳朵', '身體'][k], {x: ICX[k], y: 525, size: 48, weight: 700, fill: SENSE[k]});
  });
  const br = item({from: b + 4, to: b + 5, delay: 2000, cls: 'fade'});
  draw(br, 'M700 600 V628 H1420 V600', C.ink, 5, 0);
  draw(br, 'M1060 628 V652', C.ink, 5, 0);
  text(br, '都相信是真的', {x: 1060, y: 716, size: 66, weight: 900, fill: C.ink});

  /* p1·5 title */
  const ti = item({from: b + 5, to: b + 6, delay: 150, cls: 'slide-up'});
  text(ti, '怎麼騙你？', {x: 800, y: 130, size: 104, weight: 900, fill: C.ink});

  /* the three small chips (cards 1–3) that stay on top of the stage while the cards are played */
  const chipRow = item({from: b + 6, to: b + 12, cls: 'fade'});
  const drawChip = (g, k, active) => {
    const x = 160 + k * 190, y = 62, col = SENSE[k];
    paint(el('rect', {x: x - 84, y: y - 32, width: 168, height: 64, rx: 32}, g), {fill: active ? col : C.paper, stroke: active ? col : C.line, w: 3});
    Kit2D.icon(g, SENSE_ICON[k], {x: x - 48, y, s: .62, color: active ? C.onHl : C.muted, w: 3});
    text(g, SENSE_NAME[k], {x: x + 20, y, size: 32, weight: 700, fill: active ? C.onHl : C.muted});
  };
  [0, 1, 2].forEach(k => drawChip(chipRow, k, false));
  [[0, b + 6, b + 8], [1, b + 8, b + 10], [2, b + 10, b + 12]].forEach(([k, f, t]) => drawChip(item({from: f, to: t, cls: 'fade'}), k, true));

  /* ===================================================================================================
     3D model 2 — one little world seen by two cameras (p1·6 .. p1·7)
     =================================================================================================== */
  const stereoModel = v => K.stage(v, {
    fov: 34, rig: {area: 13, target: [0, 0, -2], key: [-4, 10, 8], map: 1024, far: 50},
    defaults: {eye: 0, sep: .62, sway: 0},
    tween: {dur: {sway: 2.4}},
    camera(p, S, vv) {
      const c = S.camera;
      c.aspect = vv.cfg.w / vv.cfg.h; c.fov = 42; c.near = .1; c.far = 80;
      c.position.set(p.eye * p.sep + p.sway * 1.3, 1.75, 8.6 - p.sway * 1.6);
      c.lookAt(0, 1.0, -1.5); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    },
    build(S) {
      const M = S.mats;
      K.mesh(UNIT.box, M.m('grass', {shade: .95}), S.scene, {p: [0, -.2, -4], s: [26, .4, 34], receive: true});
      const leaf = M.m('grass', {flatShading: true, shade: .78}), trunk = M.m('wood'), cone6 = new T.ConeGeometry(1, 1, 6), cone5 = new T.ConeGeometry(1, 1, 5);
      const tg = new T.Group(); tg.position.set(-1.35, 0, 2.7); tg.scale.setScalar(1.5); S.add(tg);
      K.mesh(UNIT.cylLo, trunk, tg, {p: [0, .35, 0], s: [.16, .7, .16]});
      K.mesh(cone6, leaf, tg, {p: [0, 1.1, 0], s: [.7, 1.1, .7]});
      K.mesh(cone6, leaf, tg, {p: [0, 1.8, 0], s: [.52, .95, .52]});
      const hg = new T.Group(); hg.position.set(1.2, 0, -1.4); hg.scale.setScalar(1.55); hg.rotation.y = -.35; S.add(hg);
      K.rbox(M.m('cloth-e'), hg, 1.0, .64, .8, .04, [0, .32, 0]);
      K.mesh(new T.ConeGeometry(1, 1, 4), M.m('cloth-a', {flatShading: true}), hg, {p: [0, .92, 0], s: [.88, .5, .88], r: [0, Math.PI / 4, 0]});
      K.rbox(M.m('wood'), hg, .2, .36, .04, .02, [.1, .18, .41]);
      K.rbox(M.m('glass'), hg, .2, .2, .04, .02, [-.26, .38, .41]);
      const mg = new T.Group(); mg.position.set(-1.8, 0, -11); S.add(mg);
      K.mesh(cone5, M.m('concrete', {flatShading: true, shade: .78}), mg, {p: [0, 2.6, 0], s: [4.8, 5.2, 4.8]});
      K.mesh(cone5, M.m('cloth-e', {flatShading: true}), mg, {p: [0, 4.6, 0], s: [1.55, 1.6, 1.55]});
      const m2 = new T.Group(); m2.position.set(4.6, 0, -9.5); S.add(m2);
      K.mesh(cone5, M.m('concrete', {flatShading: true, shade: .66}), m2, {p: [0, 1.5, 0], s: [3.4, 3.0, 3.4]});
      const mk = (o, x, y, z) => { o.position.set(x, y, z); S.scene.add(o); return o; };
      S.anchors.near = mk(new T.Object3D(), -1.35, 3.1, 2.7);
      S.anchors.nearBase = mk(new T.Object3D(), -1.35, .2, 2.7);
      S.anchors.mid = mk(new T.Object3D(), 1.2, 1.5, -1.4);
      S.anchors.far = mk(new T.Object3D(), -1.8, 5.1, -11);
    }
  });
  const VP_W = 600, VP_H = 530, VP_Y = 135;
  const stereoDef = {eye: 0, sep: .62, sway: 0};
  const stereoView = (x, eye, from, to, extra) => view3d(Object.assign({x, y: VP_Y, w: VP_W, h: VP_H, from, to, model: stereoModel,
    at: k => K.params(stereoDef, {eye})}, extra || {}));
  const vL = stereoView(170, -1, b + 6, b + 8, {op: {[b + 7]: 0}}), vR = stereoView(830, 1, b + 6, b + 8, {op: {[b + 7]: 0}});
  const MW = 940, MH = 560, MX = 330, MY = 120;
  const vM = view3d({x: MX, y: MY, w: MW, h: MH, from: b + 7, to: b + 8, model: stereoModel,
    at: k => K.params(stereoDef, {eye: 0, sway: k >= b + 7 ? 1 : 0}), dur: {sway: 2.4}, delay: {sway: .5}});
  [vL, vR, vM].forEach(v => v.d.classList.add('p1vp'));
  vM.d.style.transitionDelay = '.35s';
  /* the two viewports slide together on p1·7 (CSS transition on the view's own transform), then the merged one fades in */
  beatHooks.push(bt => {
    const m = bt >= b + 7;
    vL.d.style.transform = m ? 'translateX(330px)' : '';
    vR.d.style.transform = m ? 'translateX(-330px)' : '';
  });

  /* p1·6: eyes + labels under each viewport, term at the top */
  const eyeL = item({x: 390, y: 775, from: b + 6, to: b + 8, delay: 500, cls: 'stamp', pos: {[b + 7]: [570, 775, 1]}});
  const eyeR = item({x: 1050, y: 775, from: b + 6, to: b + 8, delay: 700, cls: 'stamp', pos: {[b + 7]: [810, 775, 1]}});
  Kit2D.icon(eyeL, 'eye', {s: 1.7, color: C.sight}); Kit2D.icon(eyeR, 'eye', {s: 1.7, color: C.sight});
  const eyeLab = item({from: b + 6, to: b + 7, delay: 800, cls: 'fade'});
  text(eyeLab, '左眼', {x: 525, y: 775, size: 52, weight: 700, fill: C.sight}); text(eyeLab, '右眼', {x: 1185, y: 775, size: 52, weight: 700, fill: C.sight});
  const trm = item({from: b + 6, to: b + 7, top: true, delay: 1700, cls: 'fade'});
  Kit2D.term(trm, {en: 'stereoscopic', mark: 1, zh: '立體顯示器', x: 1050, y: 62, size: 44});
  /* dashed guide: the near tree is in a different place in the two views */
  const gd = item({from: b + 6, to: b + 7, top: true, delay: 1600, cls: 'fade'});
  const gl1 = paint(el('path', {}, gd), {stroke: C.ink, w: 3, dash: '10 9'}), gl2 = paint(el('path', {}, gd), {stroke: C.ink, w: 3, dash: '10 9'});
  const dotL = paint(el('circle', {r: 9}, gd), {fill: C.body}), dotR = paint(el('circle', {r: 9}, gd), {fill: C.body});
  const shiftA = paint(el('path', {}, gd), {stroke: C.body, w: 5});
  let xTreeL = 0, yTreeL = 0, xTreeR = 0, yTreeR = 0;
  const guideUpdate = () => {
    if (!xTreeL || !xTreeR) return;
    const gx2 = xTreeL + 660;
    gl1.setAttribute('d', `M${xTreeL} ${VP_Y + 20} V${VP_Y + VP_H - 20}`);
    gl2.setAttribute('d', `M${gx2} ${VP_Y + 20} V${VP_Y + VP_H - 20}`);
    dotL.setAttribute('cx', xTreeL); dotL.setAttribute('cy', yTreeL);
    dotR.setAttribute('cx', xTreeR); dotR.setAttribute('cy', yTreeR);
    const a = gx2, c2 = xTreeR, d = Math.sign(c2 - a) || -1;
    shiftA.setAttribute('d', `M${a} ${yTreeR - 36} H${c2 - d * 4} M${c2 - d * 26} ${yTreeR - 36 - 14} L${c2 - d * 4} ${yTreeR - 36} L${c2 - d * 26} ${yTreeR - 36 + 14}`);
  };
  vL.cfg.overlay = v => { const p = Kit3D.stagePoint(v, 'near'); xTreeL = p.x; yTreeL = p.y; guideUpdate(); };
  vR.cfg.overlay = v => { const p = Kit3D.stagePoint(v, 'near'); xTreeR = p.x; yTreeR = p.y; guideUpdate(); };

  /* p1·7: eye + eye → brain, labels 近 / 遠, tag 3D 世界 */
  const plus = item({from: b + 7, to: b + 8, delay: 550, cls: 'stamp'});
  text(plus, '＋', {x: 690, y: 775, size: 84, weight: 900, fill: C.ink});
  const arr = item({from: b + 7, to: b + 8, delay: 800, cls: 'fade'});
  arrow(arr, 880, 775, 960, 775, C.ink, 6);
  const brn = item({x: 1050, y: 775, from: b + 7, to: b + 8, delay: 1050, cls: 'stamp'});
  Kit2D.icon(brn, 'brain', {s: 1.9, color: C.render});
  const d3 = item({from: b + 7, to: b + 8, top: true, delay: 1500, cls: 'slide-right'});
  tag(d3, '3D 世界', C.render, {x: 1050, y: 62, size: 46});
  const nf = item({from: b + 7, to: b + 8, top: true, delay: 1900, cls: 'fade'});
  const upNear = label3d(nf, '近', C.body, 60), upFar = label3d(nf, '遠', C.sight, 60);
  vM.cfg.overlay = v => {
    const a = Kit3D.stagePoint(v, 'nearBase'), c = Kit3D.stagePoint(v, 'far');
    upNear(a.x, a.y - 20, 640, 600); upFar(c.x, c.y + 20, 1100, 230);
  };

  /* ===================================================================================================
     3D model 3 — a big clay head with headphones (p1·8 .. p1·9)
     =================================================================================================== */
  const HEAD_Y = 2.65, TURN = 150 * Math.PI / 180, BODY_RY = Math.PI + .15;
  const headModel = v => K.stage(v, {
    fov: 30, rig: {area: 10, target: [0, 0, 2], key: [-4, 10, 8], map: 1024, far: 40},
    defaults: {yaw: .5, pitch: .36, dist: 14.5, tx: .2, ty: 1.1, tz: 2.3, snd: 0, fp: 0, turn: 0, wide: 0},
    tween: {dur: {snd: 1.1, fp: 1.8, turn: 1.15, wide: .6}, ease: {fp: 'linear'}},
    build(S) {
      const M = S.mats, skin = M.m('skin-1'), skin2 = M.m('skin-2');
      K.mesh(UNIT.cyl, M.m('concrete', {shade: .6}), S.scene, {p: [0, -.09, 2.2], s: [9.5, .18, 9.5], receive: true});
      const fig = new T.Group(); fig.rotation.y = BODY_RY; S.add(fig);
      K.mesh(K.capsule(.5, .5), M.m('cloth-b'), fig, {p: [0, 1.0, 0], s: [1.2, 1, .88]});
      [-1, 1].forEach(sx => {
        K.mesh(K.capsule(.2, .1), M.m('cloth-f', {shade: 1.45}), fig, {p: [sx * .3, .32, 0]});
        K.mesh(K.capsule(.16, .55), M.m('cloth-b'), fig, {p: [sx * .76, 1.1, 0], r: [0, 0, sx * .22]});
      });
      K.mesh(UNIT.cylLo, skin2, fig, {p: [0, 1.85, 0], s: [.3, .34, .3]});
      const headG = new T.Group(); headG.position.y = HEAD_Y; fig.add(headG);
      K.mesh(UNIT.sphere, skin, headG, {s: [1, 1.02, 1]});
      K.mesh(UNIT.sphere, M.m('hair'), headG, {p: [0, .09, -.13], s: [1.06, 1.07, 1.05]});
      [-1, 1].forEach(sx => K.mesh(UNIT.sphere, skin2, headG, {p: [sx * .98, -.03, 0], s: [.1, .2, .17]}));
      K.mesh(UNIT.sphere, skin2, headG, {p: [0, -.08, .99], s: [.13, .12, .12]});
      /* eyes (they grow when the head turns: eyes wide) */
      const white = M.m('cloth-e'), pupil = M.m('hair');
      const eyes = [-1, 1].map(sx => {
        const e = new T.Group(); e.position.set(sx * .37, .14, .9); e.rotation.y = sx * .38; headG.add(e);
        const w = K.mesh(UNIT.sphere, white, e, {s: [.16, .17, .09], cast: false}), pp = K.mesh(UNIT.sphere, pupil, e, {p: [0, 0, .07], s: [.075, .085, .04], cast: false});
        const brow = K.mesh(K.capsule(.025, .17, 6), pupil, headG, {p: [sx * .38, .43, .86], r: [0, 0, Math.PI / 2 + sx * -.08], cast: false});
        return {e, w, pp, brow, sx};
      });
      const mouth = K.mesh(UNIT.sphere, M.m('hair'), headG, {p: [0, -.4, .93], s: [.2, .04, .07], cast: false});
      /* headphones: band, cups with a --sound face */
      K.mesh(new T.TorusGeometry(1.2, .075, 8, 32, Math.PI), M.m('headset'), headG, {p: [0, .02, 0]});
      const sndBasic = M.basic('sound', {toneMapped: false});
      [-1, 1].forEach(sx => {
        K.mesh(UNIT.cyl, M.m('headset'), headG, {p: [sx * 1.22, 0, 0], s: [.5, .22, .5], r: [0, 0, Math.PI / 2]});
        K.mesh(UNIT.cyl, M.m('foam'), headG, {p: [sx * 1.1, 0, 0], s: [.42, .09, .42], r: [0, 0, Math.PI / 2]});
        K.mesh(UNIT.cyl, sndBasic, headG, {p: [sx * 1.345, 0, 0], s: [.3, .03, .3], r: [0, 0, Math.PI / 2], cast: false});
      });
      /* sound rings out of the cups */
      const ringGeo = new T.TorusGeometry(1, .05, 6, 40), rings = [];
      [-1, 1].forEach(sx => [0, 1, 2].forEach(i => {
        const mat = M.basic('sound', {transparent: true, opacity: 0, depthWrite: false, toneMapped: false});
        const r = K.mesh(ringGeo, mat, headG, {p: [sx * (1.5 + i * .26), 0, 0], r: [0, Math.PI / 2, 0], cast: false}); r.visible = false;
        rings.push({r, mat, i});
      }));
      /* footprints: clay prints with a sound ring each, approaching from behind (the camera side) */
      const printM = M.m('cloth-f', {shade: 1.25}), prints = [];
      const ringMat = () => M.basic('sound', {transparent: true, opacity: .95, depthWrite: false, toneMapped: false});
      for (let i = 0; i < 6; i++) {
        const sx = i % 2 ? 1 : -1, pg = new T.Group(); pg.position.set(sx * .55, .02, 6.1 - i * .85); pg.rotation.y = Math.PI + sx * .08; S.add(pg);
        const inner = new T.Group(); pg.add(inner);
        K.mesh(UNIT.sphere, printM, inner, {p: [0, 0, .14], s: [.17, .035, .3], cast: false});
        K.mesh(UNIT.sphere, printM, inner, {p: [0, 0, -.2], s: [.14, .035, .15], cast: false});
        [-.09, 0, .09].forEach((x, ti) => K.mesh(UNIT.sphere, printM, inner, {p: [x, 0, .5 - Math.abs(x) * .5], s: [.04, .03, .05], cast: false}));
        const rg = K.mesh(new T.TorusGeometry(1, .035, 6, 40), ringMat(), pg, {p: [0, .01, .1], r: [Math.PI / 2, 0, 0], cast: false});
        prints.push({pg, inner, rg});
      }
      S.rings = rings; S.prints = prints; S.headG = headG; S.eyes = eyes; S.mouth = mouth;
      S.anchors.head = (i, out) => headG.getWorldPosition(out);
      S.anchors.cup = (i, out) => headG.localToWorld(out.set(i ? 1.4 : -1.4, 0, 0));
    },
    update(p, S) {
      S.headG.rotation.y = -TURN * p.turn;
      const w = sm(clamp(p.wide));
      S.eyes.forEach(q => { q.w.scale.set(.16 * (1 + .42 * w), .17 * (1 + .55 * w), .09); q.pp.scale.set(.075 * (1 - .15 * w), .085 * (1 - .15 * w), .04); q.brow.position.y = .43 + .1 * w; });
      S.mouth.scale.set(.2 - .06 * w, .04 + .11 * w, .07);
      S.rings.forEach(q => {
        const e = sm(clamp(p.snd * 1.9 - q.i * .45)), rad = .5 + q.i * .3;
        q.r.visible = e > .01; q.r.scale.set(rad * e, rad * e, rad * e); q.mat.opacity = e * (.95 - q.i * .22);
      });
      S.prints.forEach((q, i) => {
        const e = sm(clamp(p.fp - i)), r = clamp((p.fp - i) * 1.2);
        q.pg.visible = e > .01; q.inner.scale.setScalar(Math.max(.001, e));
        q.rg.visible = r > .01; q.rg.scale.setScalar(Math.max(.001, .72 * sm(r))); q.rg.material.opacity = .95 * (1 - .35 * sm(r));
      });
    }
  });
  const headDef = {yaw: .5, pitch: .36, dist: 14.5, tx: .2, ty: 1.1, tz: 2.3, snd: 0, fp: 0, turn: 0, wide: 0};
  const headView = view3d(Object.assign({}, FULL, {from: b + 8, to: b + 10, model: headModel,
    at: k => k <= b + 8 ? K.params(headDef, k < b + 8 ? {} : {snd: 1})
      : K.params(headDef, {snd: 1, fp: 6, turn: 1, wide: 1, $delay: {turn: 1.55, wide: 1.9}})}));
  const spk = item({from: b + 8, to: b + 10, delay: 600, cls: 'stamp'});
  Kit2D.icon(spk, 'speaker', {x: 1330, y: 300, s: 3.2, color: C.sound, w: 5});
  const lk = item({from: b + 9, to: b + 10, top: true, delay: 2500, cls: 'stamp'});
  tag(lk, '回頭看', C.sound, {x: 1290, y: 520, size: 56});
  void headView;

  /* ===================================================================================================
     3D model 4 — a hand with a controller touches a wireframe ball (p1·10 .. p1·11)
     =================================================================================================== */
  const BX = 1.3, BR = .8, HAND_S = 5;
  const handModel = v => K.stage(v, {
    fov: 30, rig: {area: 7, target: [-.3, 0, 0], key: [-3, 8, 7], map: 1024, far: 30},
    defaults: {yaw: -.55, pitch: .22, dist: 4.6, tx: -.2, ty: -.05, tz: 0, reach: 0, rip: 0, rum: 0, bump: 0},
    tween: {dur: {reach: 1.1, rip: .8, rum: 1.0, bump: .9}, ease: {rum: 'linear'}},
    build(S) {
      const M = S.mats;
      const pivot = new T.Group(); pivot.position.set(-3.4, .15, 0); S.add(pivot);
      const hd = K.hand(M, {controller: true, scale: HAND_S, curl: .6});
      hd.set({curl: .6});
      hd.group.rotation.set(0, 0, -Math.PI / 2); pivot.add(hd.group);
      /* the forearm and sleeve (local frame of the hand group: fingers +y, so the arm continues along -y) */
      const skin = M.m('skin-1');
      K.mesh(UNIT.cylLo, skin, hd.group, {p: [0, -.09, 0], s: [.043, .14, .043]});
      K.mesh(UNIT.cylLo, M.m('cloth-a'), hd.group, {p: [0, -.17, 0], s: [.05, .05, .05]});
      /* the wireframe ball */
      const ballG = new T.Group(); ballG.position.set(BX, .15, 0); S.add(ballG);
      K.mesh(new T.IcosahedronGeometry(BR, 2), M.wire('render', {toneMapped: false}), ballG, {cast: false});
      K.mesh(UNIT.sphere, M.glow('render', {opacity: .1}), ballG, {s: [BR * .98, BR * .98, BR * .98], cast: false});
      /* ripple rings on the ball's surface, centred where the controller touches it */
      const rGeo = new T.TorusGeometry(1, .03, 6, 44), ripples = [.2, .42, .64].map((r, i) => {
        const mat = M.basic('body', {transparent: true, opacity: 0, depthWrite: false, toneMapped: false});
        const m = K.mesh(rGeo, mat, S.scene, {r: [0, Math.PI / 2, 0], cast: false}); m.visible = false; return {m, mat, r, i};
      });
      S.pivot = pivot; S.hd = hd; S.ballG = ballG; S.ripples = ripples;
      S.anchors.ctrl = (i, out) => hd.controller.localToWorld(out.set(0, .17, .07));
      S.anchors.contact = (i, out) => out.set(BX - BR - .02, .15, 0);
      S.anchors.ball = (i, out) => ballG.getWorldPosition(out);
      S.anchors.hand = (i, out) => hd.anchor('palm', out);
    },
    update(p, S) {
      const sq = Math.sin(Math.PI * clamp(p.bump)), rum = clamp(p.rum);
      const shake = Math.sin(rum * Math.PI * 18) * .05 * (1 - rum) * clamp(p.rip * 3);
      S.pivot.position.set(lerp(-3.4, -.65, p.reach) + .22 * sq - .02 * Math.abs(shake) / .05 * 0, .15 + shake, 0);
      S.hd.set({curl: .6});
      S.ballG.scale.set(1 - .1 * sq, 1 + .05 * sq, 1 + .05 * sq);
      S.ripples.forEach(q => {
        const e = sm(clamp(p.rip * 1.8 - q.i * .45)), r = q.r * e;
        q.m.visible = e > .01; q.m.scale.setScalar(Math.max(.001, r));
        q.m.position.set(BX - Math.sqrt(Math.max(0, BR * BR - r * r)) - .01, .15, 0);
        q.mat.opacity = e * (.95 - q.i * .2);
      });
    }
  });
  const handDef = {yaw: -.55, pitch: .22, dist: 4.6, tx: -.2, ty: -.05, tz: 0, reach: 0, rip: 0, rum: 0, bump: 0};
  const handView = view3d(Object.assign({}, FULL, {from: b + 10, to: b + 12, model: handModel,
    at: k => k < b + 10 ? K.params(handDef, {})
      : K.params(handDef, {reach: 1, rip: 1, rum: 1, bump: 1, $delay: {rip: 1.0, rum: 1.0, bump: 1.65}})}));
  const ff = item({from: b + 10, to: b + 12, top: true, delay: 300, cls: 'fade'});
  Kit2D.term(ff, {en: 'force feedback', plain: true, zh: '力回饋', x: 1050, y: 62, size: 44});
  const shk = item({from: b + 10, to: b + 12, top: true, delay: 1500, cls: 'fade'});
  const upShake = label3d(shk, '震動', C.body, 50);
  const tick = [-1, 1].map(d => { const g = el('g', {}, shk); Kit2D.tremor(g, {n: 3, dir: d, s: 1.1}); return {g, d}; });
  const blk = item({from: b + 10, to: b + 12, top: true, delay: 2400, cls: 'stamp'});
  const blkG = el('g', {}, blk);
  arrow(blkG, 150, 0, -10, 0, C.body, 10);
  tag(blkG, '擋住', C.body, {x: 70, y: -64, size: 54});
  handView.cfg.overlay = v => {
    const c = Kit3D.stagePoint(v, 'ctrl'), k = Kit3D.stagePoint(v, 'contact');
    upShake(c.x, c.y - 10, 560, 190);
    tick.forEach(t => t.g.setAttribute('transform', `translate(${c.x - 10 + t.d * 72} ${c.y + 36})`));
    blkG.setAttribute('transform', `translate(${k.x + 40} ${k.y + 150})`);
  };

  /* p1·11: two tiles slide in under the hand */
  const tiles = [[480, '醫療'], [1120, '遊戲']].map(([x, label], i) => {
    const g = item({x, y: 745, from: b + 11, to: b + 12, delay: i * 300, cls: 'slide-up'});
    paint(el('rect', {x: -230 + 7, y: -84 + 9, width: 460, height: 168, rx: 28}, g), {fill: C.line});
    paint(el('rect', {x: -230, y: -84, width: 460, height: 168, rx: 28}, g), {fill: C.paper, stroke: i ? C.render : C.safe, w: 4});
    if (!i) { Kit2D.icon(g, 'heart-plus', {x: -140, y: 0, s: 2.6, color: C.safe, w: 4}); Kit2D.icon(g, 'scalpel', {x: -88, y: 14, s: 1.9, color: C.ink, w: 4}); }
    else Kit2D.icon(g, 'controller', {x: -125, y: 0, s: 2.8, color: C.render, w: 4});
    text(g, label, {x: 90, y: 0, size: 76, weight: 900, fill: C.ink});
    return g;
  });
  void tiles;
});
