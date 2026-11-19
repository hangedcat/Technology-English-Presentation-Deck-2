'use strict';
/* 結語（12 個 beat）
   end·0–5  複習：VR 首頁，五片面板逐片翻到一句話摘要（Kit3D.home 直接驅動）
   end·6    回到一百層高的塔：腳發抖一次，教室從底下透出來（半渲染，掃描帶橫過畫面）
   end·7–10 安靜的結尾：燈暗、一圈暖光裡的頭戴裝置 → 空椅子與一團光點 → 光點連成線框人、渲染成暖黏土人、微笑揮手 → 鏡頭拉遠，左邊真實世界的門
   end·11   謝謝大家 */
section('end', NOTES_BY_SECTION.end, (b) => {
  const FULL = {x: 0, y: 0, w: 1600, h: 900};
  const PALE = 'var(--cloth-e)';                       /* text colour that stays light on the near-black stage in both themes */

  /* ============ end·0 – end·5 (b … b+5): the recap on the VR home ============ */
  const homeAt = k => {
    if (k < b) return Kit3D.params('home', {show: 0});
    const j = k - b;                                    /* 0 = none lit; j = 1..5 → panel j-1 flips */
    const o = {show: 5, active: j === 5 ? 4.5 : j - 1, $dur: {}, $delay: {}};
    for (let i = 0; i < j; i++) o['flip' + i] = 1;
    for (let i = 0; i < (j === 5 ? 5 : j - 1); i++) o['lit' + i] = 1;
    if (j > 0) { o.$dur['flip' + (j - 1)] = 1.1; o.$delay['flip' + (j - 1)] = .55; }
    return Kit3D.params('home', o);
  };
  view3d(Object.assign({}, FULL, {from: b, to: b + 6, model: v => Kit3D.home(v), at: homeAt}));
  const head0 = item({from: b, to: b + 1, top: true, delay: 350, cls: 'fade'});
  text(head0, '複習', {x: 800, y: 108, size: 92, weight: 900, fill: C.ink});

  /* ============ end·6 (b+6): the tower plank again, same side camera as open·2 ============ */
  const ledgeView = view3d(Object.assign({}, FULL, {from: b + 6, to: b + 7,
    model: v => Kit3D.ledge(v),
    at: k => k < b + 6
      ? Kit3D.params('ledge', {cam: 1, real: 0, classroom: 0, person: 1, headset: 1, smile: -.7})
      : Kit3D.params('ledge', {cam: 1, real: .5, classroom: .25, person: 1, headset: 1, smile: -.7, shake: 1,
          $dur: {real: 1.6, classroom: 1.6, shake: 1.7}, $delay: {classroom: .3, shake: 1.0}})}));
  const ticks = item({from: b + 6, to: b + 7, top: true, delay: 1300, cls: 'fade'});
  const tk = [[0, -1], [0, 1], [1, -1], [1, 1]].map(([leg, dir]) => { const g = el('g', {}, ticks); Kit2D.tremor(g, {n: 3, dir, s: 1.15}); return {g, leg, dir}; });
  ledgeView.cfg.overlay = v => {
    for (const t of tk) { const p = Kit3D.stagePoint(v, 'knee', t.leg); t.g.setAttribute('transform', `translate(${p.x + t.dir * 40} ${p.y + 34})`); }
  };
  const t6a = item({from: b + 6, to: b + 7, top: true, delay: 1500, cls: 'slide-right'});
  tag(t6a, '腳在發抖', C.body, {x: 300, y: 130, size: 56});
  const t6b = item({from: b + 6, to: b + 7, top: true, delay: 1900, cls: 'stamp'});
  Kit2D.badge(t6b, {x: 130, y: 250, r: 36, kind: 'check'});
  tag(t6b, '其實很安全', C.safe, {x: 400, y: 250, size: 56});

  /* ============ end·7 – end·10 (b+7 … b+10): the quiet ending, one custom 3D stage ============ */
  /* the stage goes near-black (an SVG rect under the 3D) */
  const night = item({from: b + 7, to: b + 11, cls: 'fade'});
  paint(el('rect', {x: -10, y: -10, width: 1620, height: 920}, night), {fill: C.visor});

  const HX = -1.6, FX = .4, CX = 1.55, DX = -4.8;         /* headset, figure, chair, doorway (world x) */
  const DEF = {yaw: 0, pitch: .3, dist: 3.4, tx: HX, ty: .3, tz: 0, dim: 0, chair: 0, cloud: 0, join: 0, real: 0, smile: .1, wave: 0, door: 0};
  const endView = view3d(Object.assign({}, FULL, {from: b + 7, to: b + 11,
    model: v => Kit3D.stage(v, {
      fov: 30, rig: false, fog: null, defaults: DEF,
      tween: {dur: {dim: 1.2, chair: 1.2, cloud: 1.4, join: .9, real: 1.2, smile: .6, wave: 1.1, door: 1.5, tx: 2.2, ty: 2.2, dist: 2.2, pitch: 2.2, yaw: 2.2},
              ease: {wave: 'linear'}},
      build(S) {
        const {T, mats, scene} = S, V = (x, y, z) => new T.Vector3(x, y, z);
        /* lights: almost none, one warm spot (the pool), a cool daylight point at the door */
        const hemi = new T.HemisphereLight(0xcfd4ff, 0x1a1d47, .03); scene.add(hemi);
        const spot = new T.SpotLight(0xffd49a, 0, 0, .5, 1, 2);
        spot.position.set(-.35, 5.6, 1.6); spot.target.position.set(-.35, 0, 0);
        spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -.0004; spot.shadow.normalBias = .02; spot.shadow.radius = 5;
        scene.add(spot, spot.target);
        mats.hook(() => spot.color.copy(mats.color('lamp')));
        const day = new T.PointLight(0xdfeaff, 0, 0, 2); day.position.set(DX + .3, 1.8, 1.0); scene.add(day);
        /* floor: dark clay that only the pool lights */
        const floor = new T.Mesh(new T.CircleGeometry(45, 48), mats.m('concrete', {shade: .55}));
        floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
        /* the headset waiting in the pool */
        const hs = Kit3D.headset(mats, {mount: 'center', visorTexture: false, scale: 1.45});
        hs.group.position.set(HX, .21, .15); hs.group.rotation.set(-.12, .55, 0);
        hs.group.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
        scene.add(hs.group);
        /* the empty chair */
        const chairMats = [mats.m('wood', {transparent: true}), mats.m('wood', {transparent: true, shade: .8})];
        const chair = new T.Group(); scene.add(chair);
        Kit3D.rbox(chairMats[0], chair, .56, .07, .54, .03, [0, .46, 0]);
        Kit3D.rbox(chairMats[0], chair, .56, .62, .06, .03, [0, .82, -.25]);
        [[-.23, -.22], [.23, -.22], [-.23, .22], [.23, .22]].forEach(([x, z]) => Kit3D.mesh(Kit3D.UNIT.cyl, chairMats[1], chair, {p: [x, .22, z], s: [.05, .44, .05], cast: true}));
        chair.position.set(CX, 0, .1); chair.rotation.y = -.55;
        chair.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
        /* the loved one: a warm clay person (the render-in payoff) + a cloud of points that gathers into it */
        const fig = Kit3D.person(mats, {skin: 'skin-1', shirt: '#C98A5E', pants: 'cloth-f', shoes: 'hair', hair: '#E9E5DE', hairStyle: 'short', waveArm: 'R'});
        fig.group.position.set(FX, 0, .25); fig.group.rotation.y = .3;
        fig.set({headset: 0, smile: .1}); scene.add(fig.group);
        scene.updateMatrixWorld(true);
        /* head and hair neither cast nor receive shadow, so the whole face stays lit */
        fig.group.traverse(m => {
          if (!m.isMesh) return;
          const hy = fig.group.worldToLocal(m.getWorldPosition(V(0, 0, 0))).y;
          const head = hy > 1.0; m.castShadow = !head; m.receiveShadow = !head;
        });
        const fill = new T.PointLight(0xffe0b8, 0, 0, 2); fill.position.set(FX + .5, 1.7, 2.6); scene.add(fill);
        /* sample surface points of the figure before the render-in adds its edge lines */
        const pool = [], vv = V(0, 0, 0);
        fig.group.traverse(m => {
          if (!m.isMesh || m.isInstancedMesh || !m.geometry.attributes.position) return;
          for (let o = m; o; o = o.parent) if (!o.visible) return;
          const a = m.geometry.attributes.position;
          for (let i = 0; i < a.count; i += 2) { vv.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); pool.push(vv.x, vv.y, vv.z); }
        });
        const N = 300, np = pool.length / 3, target = new Float32Array(N * 3), start = new Float32Array(N * 3), delay = new Float32Array(N), cur = new Float32Array(N * 3);
        for (let i = 0; i < N; i++) {
          const k = Math.floor(rnd() * np) * 3;
          target[i * 3] = pool[k]; target[i * 3 + 1] = pool[k + 1]; target[i * 3 + 2] = pool[k + 2];
          /* a loose cloud, slightly taller than wide, around where the person will stand */
          const u = rnd() * 2 - 1, w = rnd() * Math.PI * 2, r = Math.cbrt(rnd());
          const s = Math.sqrt(1 - u * u);
          start[i * 3] = FX + r * s * Math.cos(w) * 1.25; start[i * 3 + 1] = 1.0 + r * u * 1.05; start[i * 3 + 2] = .25 + r * s * Math.sin(w) * .8;
          delay[i] = rnd() * .35;
        }
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(cur, 3)); geo.boundingSphere = new T.Sphere(V(FX, 1, .25), 4);
        const sprite = Kit3D.canvasTexture(mats, 64, 64, (ctx, w, h) => {
          const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
          g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        });
        const ptsMat = new T.PointsMaterial({size: .13, map: sprite.tex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true, toneMapped: false, opacity: 0});
        mats.hook(() => ptsMat.color.copy(mats.color('lamp')));
        const pts = new T.Points(geo, ptsMat); pts.frustumCulled = false; scene.add(pts);
        const ri = S.renderIn(fig.group, {normal: V(0, 1, 0), threshold: 30});
        /* the doorway of daylight, far left */
        const doorG = new T.Group(); doorG.position.set(DX, 0, -1.2); scene.add(doorG);
        const frameM = mats.m('wood', {transparent: true, shade: 1.1});
        Kit3D.rbox(frameM, doorG, .16, 3.0, .22, .04, [-.95, 1.5, 0]);
        Kit3D.rbox(frameM, doorG, .16, 3.0, .22, .04, [.95, 1.5, 0]);
        Kit3D.rbox(frameM, doorG, 2.06, .16, .22, .04, [0, 2.98, 0]);
        const dtex = Kit3D.canvasTexture(mats, 32, 128, (ctx, w, h, pal) => {
          const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#' + mats.color('sky').getHexString());
          ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        });
        const glowM = mats.basic('sky', {transparent: true, toneMapped: false}); glowM.map = dtex.tex; glowM.color.set(0xffffff);
        const glow = new T.Mesh(Kit3D.UNIT.plane, glowM); glow.scale.set(1.74, 2.9, 1); glow.position.set(0, 1.45, 0); doorG.add(glow);
        const shaft = Kit3D.canvasTexture(mats, 64, 128, (ctx, w, h) => {
          const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        });
        const shaftM = new T.MeshBasicMaterial({map: shaft.tex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, opacity: 0});
        mats.hook(() => shaftM.color.copy(mats.color('sky')));
        const shaftMesh = new T.Mesh(Kit3D.UNIT.plane, shaftM); shaftMesh.rotation.x = -Math.PI / 2; shaftMesh.scale.set(1.7, 3.6, 1); shaftMesh.position.set(0, .015, 1.8); doorG.add(shaftMesh);
        S.anchors.doorBase = V(DX, 0, -.45); S.anchors.headset = V(HX, .3, .15); S.anchors.door = V(DX, 3.1, -1.2);
        Object.assign(S, {fill, hemi, spot, day, hs, chairMats, chair, fig, ri, geo, cur, start, target, delay, N, ptsMat, doorG, frameM, glowM, shaftM, last: -1});
      },
      update(p, S) {
        const ease = t => t * t * (3 - 2 * t), cl = (t, a = 0, c = 1) => Math.min(c, Math.max(a, t));
        S.spot.intensity = p.dim * 150; S.hemi.intensity = .03 + p.door * .22; S.day.intensity = p.door * 16;
        S.fill.intensity = 7 * p.join;
        S.hs.set({glow: .15 + .45 * p.dim}); S.hs.group.visible = p.dim > .01;
        S.chair.visible = p.chair > .01; S.chair.position.y = (1 - p.chair) * .12;
        S.chairMats[0].opacity = S.chairMats[1].opacity = p.chair;
        /* the cloud gathers into the figure; wire figure appears once the points are close */
        if (S.last !== p.join) {
          S.last = p.join;
          for (let i = 0; i < S.N; i++) {
            const t = ease(cl((p.join - S.delay[i]) / .65));
            for (let c = 0; c < 3; c++) { const j = i * 3 + c; S.cur[j] = S.start[j] + (S.target[j] - S.start[j]) * t; }
          }
          S.geo.attributes.position.needsUpdate = true;
        }
        S.ptsMat.opacity = p.cloud * (1 - ease(cl((p.join - .7) / .3))); S.ptsMat.visible = S.ptsMat.opacity > .003;
        S.fig.group.visible = p.join > .7;
        S.fig.set({smile: p.smile, wave: p.wave, headset: 0}); S.ri.set(p.real);
        S.doorG.visible = p.door > .01; S.doorG.scale.setScalar(.94 + .06 * p.door);
        S.frameM.opacity = p.door; S.glowM.opacity = p.door; S.shaftM.opacity = p.door * .42;
      }
    }),
    at: k => {
      if (k <= b + 6) return Kit3D.params(DEF);
      const near = {tx: HX, ty: .3, dist: 3.4, pitch: .3, yaw: .12};
      const room = {tx: -.25, ty: .85, dist: 6.4, pitch: .2, yaw: 0};
      if (k === b + 7) return Kit3D.params(DEF, Object.assign({dim: 1}, near, {$delay: {dim: .7}}));
      if (k === b + 8) return Kit3D.params(DEF, Object.assign({dim: 1, chair: 1, cloud: 1}, room, {$delay: {chair: .5, cloud: 1.0}}));
      if (k === b + 9) return Kit3D.params(DEF, Object.assign({dim: 1, chair: 1, cloud: 1, join: 1, real: 1, smile: 1, wave: .5}, room,
        {$delay: {real: .6, smile: 1.3, wave: 1.5}, $dur: {join: .8, real: 1.1, smile: .6, wave: 1.0}}));
      return Kit3D.params(DEF, {dim: 1, chair: 1, cloud: 1, join: 1, real: 1, smile: 1, wave: .5, door: 1, tx: -1.5, ty: 1.75, dist: 12.5, pitch: .1, yaw: 0,
        $delay: {door: 1.0}});
    }}));
  /* labels that follow the pull-back */
  const doorTag = item({from: b + 10, to: b + 11, top: true, delay: 1600, cls: 'fade'});
  const doorLab = el('g', {}, doorTag);
  tag(doorLab, '真實世界', C.ink, {x: 0, y: 0, size: 50});
  endView.cfg.overlay = v => { const p = Kit3D.stagePoint(v, 'doorBase'); doorLab.setAttribute('transform', `translate(${p.x} ${p.y + 70})`); };

  const think = item({from: b + 8, to: b + 9, top: true, delay: 1500, cls: 'fade'});
  text(think, '想一個人', {x: 800, y: 130, size: 84, weight: 900, fill: 'var(--lamp)'});
  const blur = item({from: b + 9, to: b + 10, top: true, delay: 2400, cls: 'fade'});
  text(blur, '分不出真假', {x: 800, y: 822, size: 46, weight: 500, fill: PALE}).setAttribute('fill-opacity', .65);
  const ask = item({from: b + 10, to: b + 11, top: true, delay: 600, cls: 'fade'});
  text(ask, '你，還想不想回來？', {x: 800, y: 150, size: 112, weight: 900, fill: PALE});

  /* ============ end·11 (b+11): thank you ============ */
  view3d({x: 700, y: 30, w: 880, h: 840, from: b + 11, to: b + 12,
    model: v => {
      let ri;
      return Kit3D.stage(v, {
        fov: 30, rig: {area: 3, target: [0, .4, 0], key: [3, 6, 5]},
        defaults: {yaw: .62, pitch: -.03, dist: 4.5, ty: 1.12, tx: 0, real: 1},
        build(S) {
          const city = Kit3D.cityTexture(S.mats);
          const hs = Kit3D.headset(S.mats, {visorTexture: city.tex, glow: .35});
          const holder = new S.T.Group(); holder.add(hs.group); holder.scale.setScalar(3.5); holder.position.set(0, 1.05, 0); S.add(holder);
          S.add(Kit3D.gridFloor(S.mats, {size: 22, step: .5, fade: 6.2}));
          Kit3D.shadowCatcher(S.scene, 8, .35);
          ri = S.renderIn(holder, {range: [1.05 - .5, 1.05 + .5], bandOpacity: .07, threshold: 40, bandSize: .78});
        },
        update(p) { ri.set(p.real); }
      });
    },
    at: () => Kit3D.params({real: 1})});
  const ty = item({from: b + 11, to: b + 12, cls: 'slide-up'});
  text(ty, '謝謝大家', {x: 112, y: 300, size: 190, weight: 900, fill: C.ink, anchor: 'start'});
  const qa = item({from: b + 11, to: b + 12, delay: 450, cls: 'slide-up'});
  text(qa, '歡迎提問 · Q&A', {x: 118, y: 440, size: 78, weight: 700, fill: C.render, anchor: 'start'});
  const ln = item({from: b + 11, to: b + 12, delay: 800, cls: 'fade'});
  paint(el('path', {d: 'M112 500H690'}, ln), {stroke: C.render, w: 6});
  paint(el('circle', {cx: 690, cy: 500, r: 11}, ln), {fill: C.render});
  const gm = item({from: b + 11, to: b + 12, delay: 1100, cls: 'fade'});
  text(gm, GROUP, {x: 112, y: 640, size: 52, weight: 900, fill: C.render, anchor: 'start'});
  MEMBERS.forEach(([name, id], i) => {   /* name with 學號 under it */
    const x = 112 + i * 200;
    text(gm, name, {x, y: 708, size: 38, weight: 700, fill: C.ink, anchor: 'start'});
    if (id) text(gm, id, {x, y: 748, size: 24, fill: C.muted, anchor: 'start', font: 'en', weight: 500});
  });
  Kit2D.sourceTag(gm, '資料來源：課本 Unit 24 · Virtual Reality', {x: 112, y: 826, anchor: 'start'});
});
