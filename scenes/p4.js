'use strict';
/* Part 4 · VR 能騙過哪些感官（beat 70–90，共 21 個）
   感官架（sense rack）貫穿全段：p4·1 五個圖示 → p4·2 空的量表 → p4·3 視覺聽覺滿 → p4·6 嗅覺 → p4·9 觸覺味覺 → p4·17 只做四種。
   3D：頭戴裝置內部（鏡片由馬賽克變清晰）、頭與 3D 立體聲球、氣味機器、三種氣味膠囊、腦在雲上、超音波進腦、天秤、線框蛋糕。 */
section('p4', NOTES_BY_SECTION.p4, (b) => {
  const T = THREE;
  const FULL = {x: 0, y: 0, w: 1600, h: 900};
  const clamp = (v, a = 0, c = 1) => Math.min(c, Math.max(a, v));
  const lerp = (a, c, t) => a + (c - a) * t;
  const sm = t => t * t * (3 - 2 * t);
  const frac = x => x - Math.floor(x);
  const {mesh, ball, rbox, roundBox, UNIT} = Kit3D;
  const hexOf = c => '#' + c.getHexString();

  /* ============ p4·0 (b): heading ============ */
  Home.header(b, 4, 'VR 能騙過哪些感官？', null);

  /* ============ the sense rack (backbone) ============ */
  const NAMES = ['sight', 'sound', 'smell', 'touch', 'taste'];
  const SX = {sight: 240, sound: 520, smell: 800, touch: 1080, taste: 1360};
  const SCOL = {sight: C.sight, sound: C.sound, smell: C.smell, touch: C.body, taste: C.taste};
  const IY = 300, MY = 530, VY = 600;
  const meterAt = (g, n, filled, delay, step = 110) => Kit2D.meter(g, {n: 5, filled, color: SCOL[n], x: SX[n] - 110, y: MY, w: 220, h: 26, gap: 8, step, delay});
  const ASK = {q: true};
  /* a returning rack: state[n] = {f: filled segments, v: verdict, vc: verdict colour, q: '？', ok: check badge, dim} */
  function rack(from, to, st, o = {}) {
    const cls = o.cls || 'fade';
    const ic = item({from, to, cls});
    NAMES.forEach(n => Kit2D.sense(ic, n, {x: SX[n], y: IY, dim: !!st[n].dim}));
    const mt = item({from, to, cls: 'fade'});
    NAMES.forEach((n, i) => meterAt(mt, n, st[n].f || 0, 300 + i * 130, 100));
    const vt = item({from, to, cls: 'slide-up', delay: 800});
    NAMES.forEach(n => {
      const s = st[n];
      if (s.q) text(vt, '？', {x: SX[n], y: VY, size: 64, weight: 900, fill: C.muted});
      else if (s.ok) Kit2D.badge(vt, {x: SX[n], y: VY, r: 30, kind: 'check'});
      if (s.v) text(vt, s.v, {x: SX[n], y: VY + (s.ok ? 62 : 0), size: s.vs || 38, weight: 700, fill: s.vc || C.ink});
    });
    return {ic, mt, vt};
  }

  /* ============ p4·1 (b+1): the rack — five big icons pop in, one by one ============ */
  NAMES.forEach((n, i) => {
    const g = item({from: b + 1, to: b + 4, delay: i * 260});
    Kit2D.sense(g, n, {x: SX[n], y: IY});
  });

  /* ============ p4·2 (b+2): empty meters and a 「？」 under each ============ */
  const trk = item({from: b + 2, to: b + 4, cls: 'fade'});
  NAMES.forEach(n => meterAt(trk, n, 0, 0));
  NAMES.forEach((n, i) => {
    const g = item({from: b + 2, to: n === 'sight' || n === 'sound' ? b + 3 : b + 4, delay: 350 + i * 170});
    text(g, '？', {x: SX[n], y: VY, size: 64, weight: 900, fill: C.muted});
  });

  /* ============ p4·3 (b+3): sight and sound fill up — 「幾乎完美」 + a star ============ */
  ['sight', 'sound'].forEach((n, i) => {
    const f = item({from: b + 3, to: b + 4, cls: 'fade'});
    meterAt(f, n, 5, 200 + i * 650, 130);
    const v = item({from: b + 3, to: b + 4, delay: 1300 + i * 500, cls: 'slide-up'});
    text(v, '幾乎完美', {x: SX[n], y: VY, size: 38, weight: 700, fill: C.ink});
    const s = item({from: b + 3, to: b + 4, delay: 1500 + i * 500, cls: 'stamp'});
    Kit2D.icon(s, 'star', {x: SX[n], y: VY + 66, s: 1.25, color: C.hl, w: 3});
  });

  /* ============ p4·4 (b+4): the inside of the headset — two lenses, blocky pixels turn sharp ============ */
  const DEF_A = {yaw: 0, pitch: 0, dist: 3, tx: 0, ty: 0, tz: 0, fov: 30, res: 1};
  view3d(Object.assign({}, FULL, {from: b + 4, to: b + 5,
    model: v => Kit3D.stage(v, {
      rig: {area: 4}, defaults: DEF_A,
      tween: {dur: {res: 2.1, dist: 1.6}, delay: {res: .5}, ease: {res: 'linear'}},
      build(S) {
        const M = S.mats, g = new T.Group(); S.add(g);
        rbox(M.m('headset', {roughness: .7, shade: .8}), g, 2.3, 1.15, .12, .1, [0, 0, 0]);
        const foam = M.m('foam', {roughness: .95}), shell = M.m('headset', {shade: 1.9, roughness: .55});
        rbox(foam, g, 2.62, .17, .34, .07, [0, .66, .1]); rbox(foam, g, 2.62, .17, .34, .07, [0, -.66, .1]);
        rbox(foam, g, .17, 1.5, .34, .07, [-1.3, 0, .1]); rbox(foam, g, .17, 1.5, .34, .07, [1.3, 0, .1]);
        rbox(foam, g, .44, .34, .3, .1, [0, -.5, .08]);
        [-1, 1].forEach(sx => { rbox(shell, g, .62, .3, .26, .1, [sx * 1.72, 0, -.05]); rbox(shell, g, .62, .3, .26, .1, [sx * 1.72, .5, -.05]); });
        const rimM = M.m('headset', {shade: 2.4, roughness: .45}), rimG = new T.TorusGeometry(.47, .045, 8, 32), lensG = new T.CircleGeometry(.46, 40);
        /* the scene seen through the lens, drawn on a unit square: `detail` adds the fine things only the sharp picture has */
        const world = (ctx, w, h, pal, detail) => {
          ctx.save(); ctx.scale(w / 100, h / 100);
          const grd = ctx.createLinearGradient(0, 0, 0, 62); grd.addColorStop(0, hexOf(pal.sky)); grd.addColorStop(1, '#ffffff');
          ctx.fillStyle = grd; ctx.fillRect(0, 0, 100, 100);
          ctx.fillStyle = hexOf(pal.lamp); ctx.beginPath(); ctx.arc(76, 24, 10, 0, 7); ctx.fill();
          if (detail) { ctx.fillStyle = '#ffffff'; [[20, 18, 7], [28, 16, 9], [36, 19, 6], [58, 30, 5], [64, 29, 7]].forEach(c => { ctx.beginPath(); ctx.arc(c[0], c[1], c[2], 0, 7); ctx.fill(); }); }
          ctx.fillStyle = hexOf(pal.grass); ctx.globalAlpha = .75; ctx.beginPath(); ctx.ellipse(28, 66, 52, 16, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(82, 68, 40, 14, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
          ctx.fillStyle = hexOf(pal.grass); ctx.fillRect(0, 70, 100, 30);
          ctx.fillStyle = hexOf(pal.concrete); ctx.beginPath(); ctx.moveTo(44, 100); ctx.lineTo(56, 100); ctx.lineTo(53, 71); ctx.lineTo(47, 71); ctx.fill();
          ctx.fillStyle = hexOf(pal['cloth-e']); ctx.fillRect(14, 50, 24, 20);
          ctx.fillStyle = hexOf(pal['cloth-a']); ctx.beginPath(); ctx.moveTo(11, 51); ctx.lineTo(26, 36); ctx.lineTo(41, 51); ctx.fill();
          ctx.fillStyle = hexOf(pal.wood); ctx.fillRect(66, 52, 5, 22);
          ctx.fillStyle = hexOf(pal['cloth-b']); ctx.beginPath(); ctx.arc(68.5, 46, 15, 0, 7); ctx.fill();
          if (detail) {
            ctx.fillStyle = hexOf(pal.glass); ctx.fillRect(18, 56, 6, 6); ctx.fillRect(28, 56, 6, 6);
            ctx.fillStyle = hexOf(pal.wood); ctx.fillRect(23, 62, 6, 8);
            ctx.strokeStyle = hexOf(pal.grass); ctx.lineWidth = .6;
            for (let i = 0; i < 40; i++) { const x = (i * 37) % 100, y = 74 + (i * 53) % 26; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 1, y - 3); ctx.stroke(); }
            ctx.fillStyle = hexOf(pal['cloth-c']); [[60, 44], [74, 42], [70, 52]].forEach(c => { ctx.beginPath(); ctx.arc(c[0], c[1], 2, 0, 7); ctx.fill(); });
          }
          ctx.restore();
        };
        const lv = [[14, false, 1], [52, false, 1], [512, true, 1]].map(([res, det], i) => {
          const ct = Kit3D.canvasTexture(M, res, res, (c, w, h, pal) => world(c, w, h, pal, det));
          if (res < 100) { ct.tex.magFilter = T.NearestFilter; ct.tex.minFilter = T.NearestFilter; ct.tex.generateMipmaps = false; }
          return ct;
        });
        S.lens = [];
        [-1, 1].forEach(sx => {
          mesh(rimG, rimM, g, {p: [sx * .62, 0, .07], cast: false});
          lv.forEach((ct, i) => {
            const mat = new T.MeshBasicMaterial({map: ct.tex, transparent: true, toneMapped: false, depthWrite: false});
            mesh(lensG, mat, g, {p: [sx * .62, 0, .075 + i * .002], cast: false}); S.lens.push({mat, i});
          });
        });
      },
      update(p, S) { for (const l of S.lens) l.mat.opacity = l.i === 0 ? 1 : l.i === 1 ? clamp(p.res * 2) : clamp(p.res * 2 - 1); }
    }),
    at: k => k < b + 4 ? Kit3D.params(DEF_A, {dist: 1.5, res: 0}) : Kit3D.params(DEF_A, {dist: 3, res: 1})}));
  const h4 = item({from: b + 4, to: b + 5, top: true, delay: 600, cls: 'fade'});
  Kit2D.term(h4, {en: 'head-mounted display (HMD)', zh: '頭戴顯示器', mark: 'e', x: 800, y: 82, size: 42});
  const h4b = item({from: b + 4, to: b + 5, top: true, delay: 2000, cls: 'slide-up'});
  tag(h4b, '跟真的差不多', C.sight, {x: 800, y: 828, size: 54});

  /* ============ p4·5 (b+5): a head with headphones inside a wireframe sphere, six sound sources ============ */
  const DEF_B = {yaw: .45, pitch: .3, dist: 9.2, tx: 0, ty: 0, tz: 0, fov: 30, h: 0, v: 0, pulseH: 0, pulseV: 0};
  const soundView = view3d(Object.assign({}, FULL, {from: b + 5, to: b + 6,
    model: v => Kit3D.stage(v, {
      rig: {area: 5}, defaults: DEF_B,
      tween: {dur: {h: .8, v: .8, pulseH: 1.6, pulseV: 1.4}, delay: {v: 1.5, pulseV: 1.5}, ease: {pulseH: 'linear', pulseV: 'linear'}},
      build(S) {
        const M = S.mats, R = 2.0;
        const head = new T.Group(); S.add(head); head.position.y = -.05;
        const skin = M.m('skin-1');
        ball(skin, head, .6);
        mesh(new T.SphereGeometry(.64, 16, 10, 0, Math.PI * 2, 0, Math.PI * .5), M.m('hair'), head, {p: [0, .04, -.05], r: [-.28, 0, 0]});
        ball(skin, head, .09, [0, -.04, .6]);
        [-1, 1].forEach(sx => { ball(M.m('#1b1830'), head, .05, [sx * .2, .08, .56], [1, 1, .6], false); ball(skin, head, .1, [sx * .6, 0, 0], [.6, 1, 1]); });
        const hp = M.m('sound', {roughness: .6}), band = M.m('cloth-f', {roughness: .6});
        mesh(new T.TorusGeometry(.72, .045, 8, 28, Math.PI), band, head, {p: [0, 0, 0]});
        [-1, 1].forEach(sx => mesh(UNIT.cyl, hp, head, {p: [sx * .72, 0, 0], s: [.26, .17, .26], r: [0, 0, Math.PI / 2]}));
        mesh(new T.IcosahedronGeometry(R, 2), M.wire('render', {transparent: true, opacity: .42}), S.scene, {cast: false});
        const ringG = new T.TorusGeometry(1, .022, 6, 36), POS = [[0, 0, R], [0, 0, -R], [R, 0, 0], [-R, 0, 0], [0, R, 0], [0, -R, 0]];
        S.src = POS.map((q, i) => {
          const g = new T.Group(); g.position.set(q[0], q[1], q[2]); S.scene.add(g); g.lookAt(0, 0, 0);
          const hi = i > 3;
          ball(M.basic(hi ? 'ink' : 'sound', {toneMapped: false}), g, hi ? .17 : .12, [0, 0, 0], [1, 1, 1], false);
          ball(M.glow(hi ? 'sound' : 'sound', {opacity: hi ? .55 : .3}), g, hi ? .34 : .22, [0, 0, 0], [1, 1, 1], false);
          const rings = [0, 1].map(() => { const rm = M.basic('sound', {transparent: true, toneMapped: false, depthWrite: false}); const r = mesh(ringG, rm, g, {cast: false}); return {r, rm}; });
          return {g, rings, hi};
        });
        S.anchors.up = S.src[4].g; S.anchors.down = S.src[5].g;
      },
      update(p, S) {
        S.src.forEach((s, i) => {
          const hi = s.hi, vis = sm(clamp(hi ? p.v : p.h)), ph = hi ? p.pulseV : p.pulseH;
          s.g.scale.setScalar(Math.max(.0001, vis));
          const f = frac(ph);
          s.rings.forEach((rg, j) => {
            const u = clamp(f * 1.5 - j * .35), rr = .18 + u * (hi ? .85 : .6);
            rg.r.scale.setScalar(rr); rg.rm.opacity = Math.sin(Math.PI * u) * .9;
          });
        });
      }
    }),
    at: k => k < b + 5 ? Kit3D.params(DEF_B, {}) : Kit3D.params(DEF_B, {h: 1, v: 1, pulseH: 3, pulseV: 3})}));
  const t5 = item({from: b + 5, to: b + 6, top: true, delay: 1900, cls: 'fade'});
  const upTag = label3d(t5, '頭上', C.sound, 44), dnTag = label3d(t5, '腳下', C.sound, 44);
  soundView.cfg.overlay = v => {
    const u = Kit3D.stagePoint(v, 'up'), d = Kit3D.stagePoint(v, 'down');
    upTag(u.x, u.y, u.x + 230, u.y - 10); dnTag(d.x, d.y, d.x + 230, d.y + 8);
  };
  const c5 = item({from: b + 5, to: b + 6, top: true, delay: 300, cls: 'slide-right'});
  tag(c5, '3D 立體聲', C.sound, {x: 300, y: 130, size: 54});
  const c5b = item({from: b + 5, to: b + 6, top: true, delay: 700, cls: 'fade'});
  Kit2D.term(c5b, {en: 'aural', zh: '聽覺的', mark: 10, x: 110, y: 230, size: 42, anchor: 'start'});

  /* ============ p4·6 (b+6): the rack again — smell fills 2 of 5; a veteran with a nozzle by the nose ============ */
  const S6 = {sight: {f: 5, v: '幾乎完美'}, sound: {f: 5, v: '幾乎完美'}, smell: {f: 2, v: '有人在做', vc: C.smell}, touch: ASK, taste: ASK};
  rack(b + 6, b + 7, S6);
  const vet = item({from: b + 6, to: b + 7, delay: 1100, cls: 'slide-up'});
  const VX = 800, VFY = 880, VH = 190;
  Kit2D.picto(vet, {x: VX, y: VFY, h: VH, kind: 'adult', color: C.ink, headset: true});
  const noz = item({from: b + 6, to: b + 7, delay: 1500, cls: 'fade'});
  paint(el('path', {d: `M${VX + 18} ${VFY - 120}C${VX + 90} ${VFY - 112} ${VX + 104} ${VFY - 70} ${VX + 170} ${VFY - 60}`}, noz), {stroke: C.muted, w: 6});
  paint(el('rect', {x: VX + 160, y: VFY - 86, width: 54, height: 40, rx: 10}, noz), {fill: C.paper, stroke: C.muted, w: 4});
  paint(el('rect', {x: VX + 6, y: VFY - 130, width: 22, height: 12, rx: 4}, noz), {fill: C.muted});
  const wisps = item({from: b + 6, to: b + 7, delay: 1900, cls: 'fade'});
  [[0, 0], [-26, 8], [24, 10]].forEach(([dx, dy], i) => draw(wisps, `M${VX + 4 + dx} ${VFY - 140 + dy}c-10 -12 10 -20 0 -32s10 -18 3 -28`, C.smell, 5, i * 160));
  const vtag = item({from: b + 6, to: b + 7, delay: 2100, cls: 'fade'});
  tag(vtag, '退伍軍人', C.muted, {x: 570, y: 790, size: 40});

  /* ============ p4·7 (b+7): the scent machine — capsules slide in, coin stacks grow ============ */
  const DEF_C = {yaw: -.4, pitch: .28, dist: 7.4, tx: 0, ty: 1.0, tz: 0, fov: 30, load: 0};
  const machView = view3d(Object.assign({}, FULL, {from: b + 7, to: b + 8,
    model: v => Kit3D.stage(v, {
      rig: {area: 5}, defaults: DEF_C, tween: {dur: {load: 2.4}, ease: {load: 'linear'}},
      build(S) {
        const M = S.mats, g = new T.Group(); S.add(g);
        Kit3D.shadowCatcher(S.scene, 14);
        rbox(M.m('cloth-f', {shade: 1.1}), g, 3.7, .22, 1.6, .08, [0, .11, 0]);
        rbox(M.m('cloth-e'), g, 3.4, 1.5, 1.3, .14, [0, 1.0, 0]);
        rbox(M.m('cloth-d', {shade: .9}), g, 1.1, .5, 1.0, .1, [1.05, 1.99, -.05]);
        mesh(UNIT.cyl, M.m('cloth-f'), g, {p: [1.2, 2.45, .1], s: [.09, .5, .09]});
        mesh(UNIT.cyl, M.m('cloth-f'), g, {p: [1.2, 2.7, .28], s: [.09, .5, .09], r: [Math.PI / 2, 0, 0]});
        mesh(UNIT.cone, M.m('cloth-a'), g, {p: [1.2, 2.7, .63], s: [.15, .24, .15], r: [Math.PI / 2, 0, 0]});
        rbox(M.m('visor', {roughness: .7}), g, 3.0, .86, .1, .05, [0, 1.12, .68]);
        const dark = M.m('#05061f', {roughness: .9}), caps = ['cloth-a', 'cloth-b', 'cloth-c', 'cloth-d'], XS = [-1.05, -.35, .35, 1.05];
        const capG = Kit3D.capsule(.1, .28), coinG = new T.CylinderGeometry(.2, .2, .07, 20), coinM = M.m('cloth-c', {roughness: .5}), coinM2 = M.m('lamp', {roughness: .5});
        S.cap = []; S.coins = [];
        XS.forEach((x, i) => {
          rbox(dark, g, .46, .46, .06, .06, [x, 1.12, .72]);
          S.cap.push(mesh(capG, M.m(caps[i]), g, {p: [x, 1.12, 2.5], r: [Math.PI / 2, 0, 0]}));
          const st = [];
          for (let k = 0; k < 7; k++) st.push(mesh(coinG, k % 2 ? coinM2 : coinM, g, {p: [x, .045 + k * .075 + .22, 1.5], cast: true}));
          S.coins.push(st);
        });
        const a1 = new T.Object3D(); a1.position.set(-.35, 1.2, 1.5); S.scene.add(a1); S.anchors.capsule = a1;
        const a2 = new T.Object3D(); a2.position.set(1.05, .6, 1.5); S.scene.add(a2); S.anchors.coins = a2;
      },
      update(p, S) {
        S.cap.forEach((c, i) => { const t = clamp(p.load - i); c.visible = t > .001; c.position.z = lerp(2.6, .96, 1 - Math.pow(1 - t, 3)); });
        S.coins.forEach((st, i) => { const n = 7 * clamp(p.load - i - .4, 0, 1); st.forEach((m, k) => { const u = clamp(n - k); m.visible = u > .001; m.scale.set(1, Math.max(.01, u), 1); m.position.y = .22 + .075 * k + .0375 * u; }); });
      }
    }),
    at: k => k < b + 7 ? Kit3D.params(DEF_C, {}) : Kit3D.params(DEF_C, {load: 4})}));
  const m7 = item({from: b + 7, to: b + 8, top: true, delay: 2300, cls: 'fade'});
  const capTag = label3d(m7, '專用的小膠囊', C.ink, 46), expTag = label3d(m7, '很貴', C.body, 64);
  machView.cfg.overlay = v => {
    const a = Kit3D.stagePoint(v, 'capsule'), c = Kit3D.stagePoint(v, 'coins');
    capTag(a.x, a.y, 800, 230); expTag(c.x, c.y, c.x + 150, c.y + 90);
  };
  const m7c = item({from: b + 7, to: b + 8, top: true, delay: 300, cls: 'slide-right'});
  Kit2D.term(m7c, {en: 'capsule', zh: '小膠囊', mark: 21, x: 110, y: 110, size: 42, anchor: 'start'});
  const m7d = item({from: b + 7, to: b + 8, top: true, delay: 700, cls: 'slide-right'});
  Kit2D.term(m7d, {en: 'odor', zh: '氣味', mark: 20, x: 110, y: 200, size: 42, anchor: 'start'});

  /* ============ p4·8 (b+8): three strong scents — capsule, icon, a dense scent cloud ============ */
  const DEF_D = {yaw: 0, pitch: .12, dist: 8, tx: 0, ty: 1.75, tz: 0, fov: 30, come: 0, puff: 0};
  const CX = [-2.5, 0, 2.5], CAPCOL = ['concrete', 'cloth-c', 'cloth-a'];
  view3d(Object.assign({}, FULL, {from: b + 8, to: b + 9,
    model: v => Kit3D.stage(v, {
      rig: {area: 6}, defaults: DEF_D, tween: {dur: {come: 1.3, puff: 1.6}, delay: {puff: .9}},
      build(S) {
        const M = S.mats; Kit3D.shadowCatcher(S.scene, 14);
        S.cp = CX.map((x, i) => {
          const g = new T.Group(); S.scene.add(g);
          mesh(Kit3D.capsule(.42, .75), M.m(CAPCOL[i]), g, {p: [0, .8, 0]});
          mesh(UNIT.cyl, M.m('cloth-e'), g, {p: [0, .8, 0], s: [.435, .22, .435]});
          mesh(UNIT.cyl, M.m('cloth-f', {shade: 1.6}), g, {p: [0, 1.72, 0], s: [.14, .16, .14]});
          const cm = M.m('smell', {roughness: 1, shade: i === 0 ? .55 : i === 1 ? 1.1 : .85, transparent: true, opacity: .93});
          const puffs = [[0, 0, 0, .5], [-.45, .25, .1, .38], [.45, .3, -.1, .4], [-.2, .62, .1, .36], [.28, .72, 0, .34], [0, 1.05, 0, .3]].map(q => ({m: ball(cm, g, q[3], [0, 0, 0], [1, 1, 1], false), q}));
          return {g, puffs};
        });
      },
      update(p, S) {
        S.cp.forEach((c, i) => {
          const t = sm(clamp(p.come));
          c.g.position.set(CX[i] * (.55 + .45 * t), 0, lerp(-5, 0, t)); c.g.scale.setScalar(lerp(.55, 1, t));
          c.puffs.forEach((pf, j) => {
            const u = sm(clamp(p.puff * 1.5 - j * .12));
            pf.m.visible = u > .001; pf.m.scale.setScalar(Math.max(.001, pf.q[3] * u * .72)); pf.m.position.set(pf.q[0] * .75, 2.05 + pf.q[1] * .8 + (1 - u) * -.3, pf.q[2]);
          });
        });
      }
    }),
    at: k => k < b + 8 ? Kit3D.params(DEF_D, {}) : Kit3D.params(DEF_D, {come: 1, puff: 1})}));
  [['tyre', '燒焦的橡膠', null], ['spark', '火藥', {en: 'cordite', zh: '無煙火藥', mark: 22}], ['fuel-can', '汽油', {en: 'gasoline fume', zh: '油氣', mark: 'g'}]].forEach(([ic, zh, chip], i) => {
    const cx = [320, 800, 1280][i];
    const g = item({from: b + 8, to: b + 9, top: true, delay: 900 + i * 280, cls: 'slide-up'});
    Kit2D.icon(g, ic, {x: cx - 130, y: 92, s: 1.6, color: C.smell, w: 3.4});
    text(g, zh, {x: cx - 70, y: 92, size: 50, weight: 700, fill: C.ink, anchor: 'start'});
    if (chip) { const cg = item({from: b + 8, to: b + 9, top: true, delay: 1700 + i * 200, cls: 'fade'}); Kit2D.term(cg, Object.assign({x: cx, y: 862, size: 36}, chip)); }
  });

  /* ============ p4·9 (b+9): the rack again — touch 1, taste 0, 「最難」; the force-feedback hand ============ */
  const S9 = {sight: {f: 5, v: '幾乎完美'}, sound: {f: 5, v: '幾乎完美'}, smell: {f: 2, v: '很貴', vc: C.smell},
    touch: {f: 1, v: '最難', vc: C.body, vs: 46}, taste: {f: 0, v: '最難', vc: C.body, vs: 46}};
  rack(b + 9, b + 10, S9);
  const DEF_E = {yaw: .35, pitch: .1, dist: .62, tx: 0, ty: .1, tz: 0, fov: 30, curl: 0, pulse: 0, rx: 0, ry: 0, rz: 0};
  view3d({x: 830, y: 630, w: 500, h: 281, from: b + 9, to: b + 10,
    model: v => Kit3D.prop(v, 'hand', {glove: true}),
    at: k => k < b + 9 ? Kit3D.params('hand', DEF_E) : Kit3D.params('hand', Object.assign({}, DEF_E, {curl: .45, pulse: 2, $delay: {pulse: .6}})),
    dur: {pulse: 1.6}, ease: {pulse: 'linear'}});
  const f1 = item({from: b + 9, to: b + 10, delay: 1700, cls: 'slide-right'});
  Kit2D.badge(f1, {x: 560, y: 770, r: 26, kind: 'check'}); text(f1, '震動', {x: 606, y: 770, size: 52, weight: 700, fill: C.ink, anchor: 'start'});
  const f2 = item({from: b + 9, to: b + 10, delay: 2200, cls: 'slide-left'});
  Kit2D.badge(f2, {x: 1360, y: 770, r: 26, kind: 'check'}); text(f2, '擋住', {x: 1406, y: 770, size: 52, weight: 700, fill: C.ink, anchor: 'start'});

  /* ============ p4·10–11 (b+10, b+11): five greyed tiles → arrows into the brain; the brain rests on a dream cloud ============ */
  const DEF_F = {yaw: 0, pitch: .12, dist: 7.4, tx: -1.3, ty: .35, tz: 0, fov: 30, cloud: 0, bub: 0};
  view3d(Object.assign({}, FULL, {from: b + 10, to: b + 12,
    model: v => Kit3D.stage(v, {
      rig: {area: 6, target: [0, 0, 0]}, defaults: DEF_F, tween: {dur: {tx: 1.2, cloud: 1.2, bub: 1.2}, delay: {bub: 1.0}},
      build(S) {
        const M = S.mats; S.br = Kit3D.brain(M, {size: .95}); S.br.group.rotation.y = 1.35; S.add(S.br.group);
        const cl = new T.Group(); S.scene.add(cl); S.cloud = cl;
        const cm = M.m('cloth-e', {roughness: 1});
        [[0, -.1, 0, .85, .5], [-1.0, -.2, .1, .7, .42], [1.0, -.2, -.1, .72, .44], [-1.8, -.35, 0, .5, .32], [1.8, -.35, 0, .52, .33], [-.5, .15, .2, .55, .38], [.6, .12, -.1, .55, .38]]
          .forEach(q => ball(cm, cl, 1, [q[0], q[1], q[2]], [q[3], q[4], q[4] * 1.4]));
        cl.position.y = -1.0;
        const bm = M.wire('render', {transparent: true, opacity: .9}); S.bub = [[.9, .95, .6, .11], [1.3, 1.3, .6, .17], [1.9, 1.75, .5, .3]].map(q => ({m: mesh(new T.IcosahedronGeometry(1, 1), bm, S.scene, {p: [q[0], q[1], q[2]], s: [q[3], q[3], q[3]], cast: false}), q}));
      },
      update(p, S) {
        const c = sm(clamp(p.cloud));
        S.cloud.scale.setScalar(Math.max(.001, c)); S.cloud.visible = c > .001;
        S.br.group.position.y = .18 * c;
        S.bub.forEach((o, i) => { const u = sm(clamp(p.bub * 1.6 - i * .3)); o.m.visible = u > .001; o.m.scale.setScalar(Math.max(.001, o.q[3] * u)); });
      }
    }),
    at: k => k <= b + 10 ? Kit3D.params(DEF_F, {}) : Kit3D.params(DEF_F, {tx: 0, cloud: 1, bub: 1})}));
  const TILES = [['ice', '冷'], ['flame', '熱'], ['pillow', '軟'], ['stone', '硬'], ['tongue', '味道']];
  TILES.forEach(([ic, zh], i) => {
    const y = 175 + i * 135, g = item({from: b + 10, to: b + 11, delay: i * 230, cls: 'slide-right'});
    paint(el('rect', {x: 90, y: y - 55, width: 360, height: 110, rx: 18}, g), {fill: C.paper, stroke: C.line, w: 4});
    Kit2D.icon(g, ic, {x: 160, y, s: 1.55, color: C.muted, w: 3.4});
    text(g, zh, {x: 245, y, size: zh.length > 1 ? 52 : 64, weight: 900, fill: C.muted, anchor: 'start'});
    Kit2D.badge(g, {x: 412, y, r: 24, kind: 'cross'});
    const ar = item({from: b + 10, to: b + 11, delay: 1300 + i * 140, cls: 'fade'});
    arrow(ar, 480, y, 880, 480 + (y - 440) * .3, C.render, 4);
  });
  const need = item({from: b + 10, to: b + 11, delay: 2200, cls: 'slide-up'});
  text(need, '一定要直接控制大腦', {x: 1170, y: 810, size: 54, weight: 900, fill: C.render});
  const d11a = item({from: b + 11, to: b + 12, top: true, delay: 400, cls: 'slide-right'});
  Kit2D.term(d11a, {en: 'vivid', zh: '鮮明的', mark: 24, x: 110, y: 120, size: 42, anchor: 'start'});
  const d11b = item({from: b + 11, to: b + 12, top: true, delay: 750, cls: 'slide-right'});
  Kit2D.term(d11b, {en: 'realm', zh: '領域', mark: 23, x: 110, y: 205, size: 42, anchor: 'start'});
  const d11c = item({from: b + 11, to: b + 12, top: true, delay: 1700, cls: 'slide-up'});
  text(d11c, '像一場非常真實的夢', {x: 900, y: 110, size: 58, weight: 900, fill: C.render});
  const d11s = item({from: b + 11, to: b + 12, top: true, delay: 2200, cls: 'stamp'});
  Kit2D.stamp(d11s, '現在還沒有', {x: 1300, y: 640, size: 66, color: C.body, rot: -8});

  /* ============ p4·12 and p4·14: the patent (2D paper, 「2005」 and 「Sony」 as plain text) ============ */
  const patent = g => {
    paint(el('rect', {x: -330, y: -230, width: 660, height: 460, rx: 14}, g), {fill: C.page, stroke: C.line, w: 4});
    text(g, '專利 · Patent', {x: -296, y: -184, size: 52, weight: 900, fill: C.pageInk, anchor: 'start'});
    paint(el('path', {d: 'M-296 -142H296'}, g), {stroke: C.pageInk, w: 4});
    [[-100, 592], [-66, 520], [-32, 556]].forEach(([y, w]) => { const r = paint(el('rect', {x: -296, y: y - 7, width: w, height: 14, rx: 7}, g), {fill: C.pageMuted}); r.style.opacity = .4; });
    text(g, '2005', {x: -296, y: 62, size: 150, font: 'en', weight: 700, fill: C.pageInk, anchor: 'start'});
    text(g, 'Sony', {x: 56, y: 72, size: 88, font: 'en', weight: 600, fill: C.pageInk, anchor: 'start'});
  };
  const sealG = g => {
    paint(el('circle', {cx: 236, cy: 168, r: 50}, g), {fill: C.body});
    paint(el('circle', {cx: 236, cy: 168, r: 39}, g), {stroke: C.page, w: 3});
    Kit2D.icon(g, 'star', {x: 236, y: 168, s: .95, color: C.page, w: 3});
  };
  const p12 = item({from: b + 12, to: b + 13, x: 800, y: 450, s: 1.3, cls: 'slide-up'}); patent(p12);
  const p12s = item({from: b + 12, to: b + 13, x: 800, y: 450, s: 1.3, delay: 1300, cls: 'stamp'}); sealG(p12s);
  const p14 = item({from: b + 14, to: b + 15, x: 520, y: 450, s: 1.05, cls: 'fade'}); patent(p14);
  const p14s = item({from: b + 14, to: b + 15, x: 520, y: 450, s: 1.05, cls: 'fade'}); sealG(p14s);

  /* ============ p4·13 (b+13): a clay head in profile, ultrasound beamed into the brain ============ */
  const DEF_G = {yaw: 0, pitch: .04, dist: 6.6, tx: 0, ty: .15, tz: 0, fov: 30, wave: 0, show: 0};
  view3d(Object.assign({}, FULL, {from: b + 13, to: b + 14,
    model: v => Kit3D.stage(v, {
      rig: {area: 5}, defaults: DEF_G, tween: {dur: {wave: 2.4, show: .8}, delay: {wave: .5}, ease: {wave: 'linear'}},
      build(S) {
        const M = S.mats, head = new T.Group(); S.add(head);
        const skin = M.m('skin-1'), shell = M.m('skin-1', {transparent: true, opacity: .55, depthWrite: false});
        ball(shell, head, .95, [0, 0, 0], [1, 1, 1], false);
        ball(skin, head, .14, [.97, -.08, 0], [1, 1, 1]);
        ball(skin, head, .13, [-.12, -.08, .88], [.6, 1, .4]);
        ball(M.m('#1b1830'), head, .06, [.8, .2, .4], [.6, 1, 1], false);
        const br = Kit3D.brain(M, {size: .5}); br.group.rotation.y = Math.PI / 2; br.group.position.set(-.02, .1, 0); head.add(br.group);
        const E = new T.Vector3(-1.95, 1.4, 0), tgt = new T.Vector3(0, .1, 0), ang = Math.atan2(tgt.y - E.y, tgt.x - E.x), L = E.distanceTo(tgt);
        const em = new T.Group(); em.position.copy(E); em.rotation.z = ang; S.scene.add(em);
        rbox(M.m('cloth-f', {shade: 1.5}), em, .5, .34, .34, .08, [-.12, 0, 0]);
        mesh(UNIT.cyl, M.m('cloth-e'), em, {p: [.16, 0, 0], s: [.3, .1, .3], r: [0, 0, Math.PI / 2]});
        const arcG = new T.TorusGeometry(1, .013, 6, 28, Math.PI * .4);
        S.arcs = [0, 1, 2, 3, 4].map(i => { const rm = M.basic('render', {transparent: true, toneMapped: false, depthWrite: false}); const w = new T.Group(); w.position.copy(E); em.parent.add(w); const m = mesh(arcG, rm, w, {r: [0, 0, ang - Math.PI * .2], cast: false}); return {w, m, rm}; });
        S.L = L;
      },
      update(p, S) {
        S.arcs.forEach((a, i) => {
          const t = frac(p.wave + i / 5), r = .25 + t * (S.L - .5);
          a.w.scale.setScalar(r); a.rm.opacity = sm(clamp(p.show)) * Math.sin(Math.PI * t) * .95;
        });
      }
    }),
    at: k => k < b + 13 ? Kit3D.params(DEF_G, {}) : Kit3D.params(DEF_G, {wave: 4, show: 1})}));
  const n13 = item({from: b + 13, to: b + 14, top: true, delay: 300, cls: 'slide-right'});
  Kit2D.term(n13, {en: 'non-invasive', zh: '非侵入式', mark: 25, x: 800, y: 845, size: 44});
  const sc = item({from: b + 13, to: b + 14, top: true, delay: 900, cls: 'stamp'});
  Kit2D.icon(sc, 'scalpel', {x: 300, y: 690, s: 2.4, color: C.muted, w: 3.4});
  cross(sc, 300, 690, 150, C.body, 10);
  text(item({from: b + 13, to: b + 14, top: true, delay: 1300, cls: 'slide-up'}), '不用開刀', {x: 300, y: 830, size: 56, weight: 900, fill: C.body});
  [-60, -30, 0, 30, 60].forEach((a, i) => {
    const r = a * Math.PI / 180, g = item({from: b + 13, to: b + 14, top: true, delay: 1500 + i * 220});
    Kit2D.sense(g, NAMES[i], {x: 800 + 410 * Math.cos(r), y: 470 + 345 * Math.sin(r), s: .6, labels: false});
  });

  /* ============ p4·14 (b+14): 「只是一個想法」 — the patent, a stamp, an unlit bulb ============ */
  const s14 = item({from: b + 14, to: b + 15, delay: 700, cls: 'stamp'});
  Kit2D.stamp(s14, '只是一個想法', {x: 640, y: 720, size: 66, color: C.body, rot: -8});
  const l14 = item({from: b + 14, to: b + 15, delay: 1300, cls: 'slide-left'});
  Kit2D.icon(l14, 'lightbulb', {x: 1210, y: 400, s: 7.2, color: C.muted, w: 2.2});
  const l14t = item({from: b + 14, to: b + 15, delay: 1900, cls: 'slide-up'});
  tag(l14t, '沒有做過實驗', C.ink, {x: 1210, y: 700, size: 52});

  /* ============ p4·15–18 (b+15 … b+19): the balance scale — 最酷 vs 最需要 ============ */
  const DEF_H = {yaw: 0, pitch: .18, dist: 9.0, tx: 0, ty: 1.0, tz: 0, fov: 30, tip: 0, drop: 0, cake: 0};
  const scaleView = view3d(Object.assign({}, FULL, {from: b + 15, to: b + 20, op: {[b + 15]: 1, [b + 17]: 0, [b + 18]: 1},
    model: v => Kit3D.stage(v, {
      rig: {area: 7}, defaults: DEF_H, tween: {dur: {tip: 1.5, drop: 2.1, cake: 1.1}, ease: {drop: 'linear'}},
      build(S) {
        const M = S.mats, root = new T.Group(); S.add(root); Kit3D.shadowCatcher(S.scene, 16);
        const wood = M.m('wood');
        rbox(wood, root, 2.4, .2, 1.4, .08, [0, .1, 0]);
        mesh(UNIT.cyl, wood, root, {p: [0, 1.15, 0], s: [.13, 2.0, .13]});
        ball(M.m('cloth-c'), root, .2, [0, 2.1, 0]);
        const beam = new T.Group(); beam.position.set(0, 2.1, 0); root.add(beam); S.beam = beam;
        rbox(M.m('wood', {shade: 1.2}), beam, 3.8, .14, .2, .06, [0, 0, 0]);
        const mkPan = (role) => {
          const g = new T.Group(); root.add(g);
          mesh(UNIT.cyl, M.m(role), g, {p: [0, .045, 0], s: [1.3, .09, 1.3]});
          mesh(new T.TorusGeometry(1.3, .05, 8, 36), M.m(role, {shade: 1.15}), g, {p: [0, .09, 0], r: [Math.PI / 2, 0, 0]});
          return g;
        };
        S.pan = [mkPan('cloth-c'), mkPan('cloth-b')];
        const chM = M.m('steel', {roughness: .5});
        S.chains = []; [0, 1].forEach(s => [0, 1, 2].forEach(k => S.chains.push({s, k, m: mesh(UNIT.cylLo, chM, root, {cast: false})})));
        S.v1 = new T.Vector3(); S.v2 = new T.Vector3(); S.up = new T.Vector3(0, 1, 0);
        /* tokens on the right pan: round discs standing up, with an icon on the face */
        const ICN = ['heart-plus', 'plane', 'gear'], discG = new T.CylinderGeometry(.3, .3, .1, 24), faceG = new T.CircleGeometry(.27, 24), discM = M.m('cloth-e');
        S.tok = ICN.map((ic, i) => {
          const g = new T.Group(); S.pan[1].add(g); g.position.x = (i - 1) * .85;
          mesh(discG, discM, g, {r: [Math.PI / 2, 0, 0]});
          const ct = Kit3D.canvasTexture(M, 128, 128, (c, w, h, pal) => { c.fillStyle = hexOf(pal['cloth-e']); c.fillRect(0, 0, w, h); Kit2D.drawIcon(c, ic, w / 2, h / 2, w * .72, hexOf(pal['cloth-f'])); });
          mesh(faceG, new T.MeshBasicMaterial({map: ct.tex, toneMapped: false}), g, {p: [0, 0, .056], cast: false});
          return g;
        });
        S.anchors.tok = (i, out) => S.tok[i].getWorldPosition(out);
        S.anchors.panL = (i, out) => S.pan[0].getWorldPosition(out);
        S.anchors.panR = (i, out) => S.pan[1].getWorldPosition(out);
        /* the wireframe layer cake with a cherry, on the left pan */
        const cake = new T.Group(); S.pan[0].add(cake); S.cake = cake;
        const wm = M.wire('render');
        [[.72, .3, .15], [.54, .3, .45], [.36, .28, .74]].forEach(([r, h, y]) => mesh(UNIT.cylLo, wm, cake, {p: [0, y, 0], s: [r, h, r], cast: false}));
        mesh(UNIT.sphereLo, M.wire('body'), cake, {p: [0, 1.02, 0], s: [.13, .13, .13], cast: false});
        mesh(UNIT.cylLo, M.wire('render'), cake, {p: [0, .9, 0], s: [.02, .12, .02], cast: false});
      },
      update(p, S) {
        const th = -.27 * p.tip, L = 1.8, c = Math.cos(th), s = Math.sin(th);
        S.beam.rotation.z = th;
        /* right end of the beam goes DOWN when tip > 0: end y = 2.1 + L * sin(th) with th < 0 */
        S.pan[1].position.set(L * c, 2.1 + L * s - 1.6, 0); S.pan[0].position.set(-L * c, 2.1 - L * s - 1.6, 0);
        S.chains.forEach(ch => {
          const pn = S.pan[ch.s], endY = pn.position.y + 1.6, a = [0, Math.PI, Math.PI / 2][ch.k];
          S.v1.set(pn.position.x, endY, 0); S.v2.set(pn.position.x + Math.cos(a) * 1.25, pn.position.y + .08, Math.sin(a) * 1.25 * (ch.k === 2 ? 1 : .0));
          const d = S.v2.sub(S.v1), len = d.length(), m = ch.m;
          m.position.copy(S.v1).addScaledVector(d, .5); m.scale.set(.022, len, .022); m.quaternion.setFromUnitVectors(S.up, d.normalize());
        });
        S.tok.forEach((g, i) => { const t = clamp(p.drop - i); g.visible = t > .001; g.position.y = lerp(3, .34, t * t); });
        const k = sm(clamp(p.cake)); S.cake.visible = k > .001; S.cake.scale.setScalar(Math.max(.001, k * 1.2)); S.cake.position.y = .09 + (1 - k) * 1.2;
      }
    }),
    at: k => {
      if (k < b + 15) return Kit3D.params(DEF_H, {});
      if (k === b + 15) return Kit3D.params(DEF_H, {tip: .75});
      if (k < b + 18) return Kit3D.params(DEF_H, {tip: 1, drop: 3});
      return Kit3D.params(DEF_H, {tip: 1, drop: 3, cake: 1});
    }}));
  const lab = item({from: b + 15, to: b + 20, top: true, delay: 900, cls: 'fade', op: {[b + 17]: 0, [b + 18]: 1}});
  const labL = el('g', {}, lab), labR = el('g', {}, lab);
  text(labL, '最酷', {x: 0, y: 0, size: 70, weight: 900, fill: C.ink});
  text(labR, '最需要', {x: 0, y: 0, size: 70, weight: 900, fill: C.safe});
  const tokTags = [['治療', 'heart-plus'], ['訓練', 'plane'], ['工程', 'gear']].map(([zh], i) => {
    const g = item({from: b + 16, to: b + 17, top: true, delay: 900 + i * 700, cls: 'slide-up'}), t = el('g', {}, g);
    tag(t, zh, C.safe, {x: 0, y: 0, size: 40}); return t;
  });
  const dev = item({from: b + 16, to: b + 17, top: true, delay: 2400, cls: 'fade'});
  text(dev, '技術往這裡發展', {x: 1330, y: 200, size: 48, weight: 900, fill: C.safe});
  curveArrow(dev, 1330, 245, 1420, 380, 1300, 520, C.safe, 5);
  const cakeT = item({from: b + 18, to: b + 20, top: true, delay: 800, cls: 'slide-up'});
  text(cakeT, '嚐虛擬的蛋糕？', {x: 800, y: 92, size: 70, weight: 900, fill: C.render});
  const wal = item({from: b + 18, to: b + 20, top: true, delay: 1500, cls: 'stamp'});
  Kit2D.icon(wal, 'wallet', {x: 260, y: 700, s: 2.8, color: C.muted, w: 3.4});
  const walT = item({from: b + 18, to: b + 20, top: true, delay: 1900, cls: 'slide-up'});
  tag(walT, '沒人買單', C.body, {x: 260, y: 830, size: 54});
  scaleView.cfg.overlay = v => {
    const l = Kit3D.stagePoint(v, 'panL'), r = Kit3D.stagePoint(v, 'panR');
    labL.setAttribute('transform', `translate(${l.x} ${l.y + 120})`); labR.setAttribute('transform', `translate(${r.x} ${r.y + 120})`);
    tokTags.forEach((g, i) => { const q = Kit3D.stagePoint(v, 'tok', i); g.setAttribute('transform', `translate(${q.x} ${q.y - 120 - (i === 1 ? 50 : 0)})`); });
  };

  /* ============ p4·17 (b+17): the rack — four checks, taste greys out ============ */
  const S17 = {sight: {f: 5, ok: true}, sound: {f: 5, ok: true}, smell: {f: 2, ok: true}, touch: {f: 1, ok: true},
    taste: {f: 0, dim: true, v: '不會想做', vc: C.muted, vs: 40}};
  rack(b + 17, b + 18, S17);
  const t17 = item({from: b + 17, to: b + 18, delay: 1900, cls: 'slide-up'});
  text(t17, '只做有人需要的', {x: 800, y: 800, size: 76, weight: 900, fill: C.ink});

  /* ============ p4·19–20 (b+19, b+20): the textbook page ============ */
  KeyPoint.page({lead: b + 19, beats: [b + 20], kp: 3});
});
