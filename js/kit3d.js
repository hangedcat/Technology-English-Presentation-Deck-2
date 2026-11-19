'use strict';
/* =====================================================================
   Kit3D — the 3D kit of the VR deck (three.js).  One global: Kit3D.  Documented in docs/KIT.md.
   Real things are soft matte clay; virtual things are luminous --render wireframe; Kit3D.renderIn turns one into the other.
   Everything is a pure function of the numeric params (no clocks), so back / still / idle all behave.
   World units are metres.  Figures stand on y = 0 and face +z in their own frame.
   ===================================================================== */
const Kit3D = (() => {
  const T = THREE;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sm = t => t * t * (3 - 2 * t);
  const TAU = Math.PI * 2;
  const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const Y = V3(0, 1, 0);

  /* ================= shape helpers ================= */
  const geoCache = new Map();
  const cached = (key, make) => { let g = geoCache.get(key); if (!g) { g = make(); geoCache.set(key, g); } return g; };
  /* roundBox(w, h, d, r, seg = 3): a box with rounded edges (same idea as three's RoundedBoxGeometry, which is not in the min build) */
  function roundBox(w, h, d, r = .05, seg = 3) {
    return cached(`rb${w}|${h}|${d}|${r}|${seg}`, () => {
      r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
      const N = seg * 2 + 1, g = new T.BoxGeometry(1, 1, 1, N, N, N);
      const pos = g.attributes.position, nor = g.attributes.normal, half = .5 / N;
      const box = V3(w / 2 - r, h / 2 - r, d / 2 - r), p = V3(), n = V3();
      for (let i = 0; i < pos.count; i++) {
        p.fromBufferAttribute(pos, i);
        n.set(p.x - Math.sign(p.x) * half, p.y - Math.sign(p.y) * half, p.z - Math.sign(p.z) * half).normalize();
        pos.setXYZ(i, Math.sign(p.x) * box.x + n.x * r, Math.sign(p.y) * box.y + n.y * r, Math.sign(p.z) * box.z + n.z * r);
        nor.setXYZ(i, n.x, n.y, n.z);
      }
      return g;
    });
  }
  /* capsule(r, len): total length len + 2r, axis y */
  const capsule = (r, len, rad = 12) => cached(`cap${r}|${len}|${rad}`, () => new T.CapsuleGeometry(r, Math.max(0.0001, len), 5, rad));
  /* lathe(profile [[radius, y], …], seg = 24) */
  const lathe = (pts, seg = 24) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg);
  const UNIT = {
    sphere: new T.SphereGeometry(1, 24, 16), sphereLo: new T.SphereGeometry(1, 14, 10), cyl: new T.CylinderGeometry(1, 1, 1, 24),
    cylLo: new T.CylinderGeometry(1, 1, 1, 12), box: new T.BoxGeometry(1, 1, 1), cone: new T.ConeGeometry(1, 1, 16), plane: new T.PlaneGeometry(1, 1)
  };
  /* mesh(geo, mat, parent, {p, s, r, cast, receive}) */
  function mesh(geo, mat, parent, {p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], cast = true, receive = false} = {}) {
    const m = new T.Mesh(geo, mat);
    m.position.set(p[0], p[1], p[2]); m.scale.set(s[0], s[1], s[2]); m.rotation.set(r[0], r[1], r[2]);
    m.castShadow = cast; m.receiveShadow = receive;
    if (parent) parent.add(m);
    return m;
  }
  const ball = (mat, parent, r, p = [0, 0, 0], s = [1, 1, 1], cast = true) => mesh(UNIT.sphere, mat, parent, {p, s: [r * s[0], r * s[1], r * s[2]], cast});
  const rbox = (mat, parent, w, h, d, r, p = [0, 0, 0], rot = [0, 0, 0], cast = true) => mesh(roundBox(w, h, d, r), mat, parent, {p, r: rot, cast});
  /* limb(a, b, r): a unit cylinder mesh stretched between two points (call placeLimb again to move it) */
  function placeLimb(cyl, a, b, r) {
    const d = b.clone().sub(a), len = Math.max(1e-4, d.length());
    cyl.position.copy(a).addScaledVector(d, .5);
    cyl.scale.set(r, len, r);
    cyl.quaternion.setFromUnitVectors(Y, d.normalize());
  }
  /* two-bone IK: elbow position for shoulder S, hand H, bone lengths L1 L2, bend towards `pole` */
  function ik(S, H, L1, L2, pole) {
    const d = H.clone().sub(S), dist = clamp(d.length(), .05, (L1 + L2) * .995), dir = d.normalize();
    const a = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const perp = pole.clone().addScaledVector(dir, -pole.dot(dir));
    if (perp.lengthSq() < 1e-6) perp.set(0, -1, 0); perp.normalize();
    return S.clone().addScaledVector(dir, a).addScaledVector(perp, h);
  }

  /* ================= materials: every colour comes from a CSS token; recolor() re-reads them (theme switch) ================= */
  /* roles: a token name ('skin-1', 'render', 'cloth-a', 'concrete' …) or '#rrggbb'; o.shade multiplies the colour (0.8 = darker) */
  function makeMats(pal) {
    const list = [], hooks = [];
    const col = (role, p, shade) => { const c = role[0] === '#' ? new T.Color(role) : (p[role] || new T.Color(0xff00ff)).clone(); if (shade != null && shade !== 1) c.multiplyScalar(shade); return c; };
    const mats = {
      pal,
      /* soft matte clay */
      m(role, o = {}) {
        const {emissive, emissiveIntensity = 1, shade, ...rest} = o;
        const mat = new T.MeshStandardMaterial(Object.assign({roughness: .86, metalness: 0}, rest));
        mat.color.copy(col(role, pal, shade));
        if (emissive) mat.emissive.copy(col(emissive, pal));
        mat.emissiveIntensity = emissiveIntensity;
        list.push({mat, role, emissive, shade});
        return mat;
      },
      /* glossy plastic / glass */
      gloss(role, o = {}) { return mats.m(role, Object.assign({roughness: .18, metalness: .15}, o)); },
      /* unlit colour (glow, panels, scan lines) */
      basic(role, o = {}) {
        const {shade, ...rest} = o;
        const mat = new T.MeshBasicMaterial(rest); mat.color.copy(col(role, pal, shade)); list.push({mat, role, shade}); return mat;
      },
      glow(role, o = {}) { return mats.basic(role, Object.assign({transparent: true, blending: T.AdditiveBlending, depthWrite: false}, o)); },
      /* wireframe of a mesh (all triangle edges) */
      wire(role, o = {}) { return mats.basic(role, Object.assign({wireframe: true}, o)); },
      /* line material for LineSegments / EdgesGeometry */
      line(role, o = {}) {
        const {shade, ...rest} = o;
        const mat = new T.LineBasicMaterial(rest); mat.color.copy(col(role, pal, shade)); list.push({mat, role, shade}); return mat;
      },
      light(l, role) { l.color.copy(col(role, pal)); list.push({l, role}); return l; },
      /* col('render') → THREE.Color of the CURRENT theme */
      color(role, shade) { return col(role, mats.pal, shade); },
      /* run fn(pal) now and after every theme switch (canvas textures redraw here) */
      hook(fn) { hooks.push(fn); fn(mats.pal); return fn; },
      recolor(p) {
        mats.pal = p;
        for (const e of list) {
          if (e.l) { e.l.color.copy(col(e.role, p)); continue; }
          e.mat.color.copy(col(e.role, p, e.shade));
          if (e.emissive) e.mat.emissive.copy(col(e.emissive, p));
        }
        for (const h of hooks) h(p);
      }
    };
    return mats;
  }

  /* ================= canvas textures (3D text, panel faces, the visor city) ================= */
  /* canvasTexture(mats, w, h, draw(ctx, w, h, pal)) → {tex, redraw()}; redrawn after every theme switch.  Fonts are loaded before models are built. */
  function canvasTexture(mats, w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const ctx = c.getContext('2d');
    const redraw = () => { ctx.clearRect(0, 0, w, h); draw(ctx, w, h, mats.pal); tex.needsUpdate = true; };
    mats.hook(redraw);
    return {tex, canvas: c, redraw};
  }
  const css = (c, a = 1) => `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`;
  /* toCss(THREE.Color) → '#rrggbb' in sRGB (THREE.Color is linear inside) */
  const hex = c => '#' + c.getHexString();
  /* labelTexture(mats, text, {font, weight, size, color, bg, pad, radius, align, w, h, lines}) → {tex, aspect, redraw, setText(str)}
     3D text for anything: a plane with this texture.  size = px of the canvas (a 2.4 m wide label ≈ 1024 px). */
  function labelTexture(mats, text, o = {}) {
    const st = {text, aspect: 1};
    const font = o.font || 'NotoTC', weight = o.weight || 700, size = o.size || 96, pad = o.pad != null ? o.pad : 28;
    const measure = document.createElement('canvas').getContext('2d');
    const lines = () => String(st.text).split('\n');
    const dims = () => {
      measure.font = `${o.italic ? 'italic ' : ''}${weight} ${size}px ${font === 'Pixel' ? 'Pixel' : font}, NotoTC, sans-serif`;
      const ws = lines().map(l => measure.measureText(l).width);
      return {w: o.w || Math.ceil(Math.max(...ws) + pad * 2), h: o.h || Math.ceil(lines().length * size * 1.25 + pad * 2)};
    };
    let d = dims();
    const T0 = canvasTexture(mats, d.w, d.h, (ctx, w, h, pal) => {
      const dd = dims();
      if (o.bg) { ctx.fillStyle = typeof o.bg === 'string' && o.bg[0] !== '#' && pal[o.bg] ? hex(pal[o.bg]) : o.bg; const r = o.radius || 0; ctx.beginPath(); ctx.roundRect(0, 0, w, h, r); ctx.fill(); }
      ctx.font = `${o.italic ? 'italic ' : ''}${weight} ${size}px ${font}, NotoTC, sans-serif`;
      ctx.textBaseline = 'middle'; ctx.textAlign = o.align || 'center';
      const cc = o.color || 'ink'; ctx.fillStyle = cc[0] === '#' || cc[0] === 'r' ? cc : hex(pal[cc] || new T.Color(0xffffff));
      const ls = lines();
      ls.forEach((l, i) => ctx.fillText(l, (o.align === 'left' ? pad : o.align === 'right' ? w - pad : w / 2), h / 2 + (i - (ls.length - 1) / 2) * size * 1.25));
    });
    st.aspect = d.w / d.h;
    return {tex: T0.tex, get aspect() { return st.aspect; }, redraw: T0.redraw, canvas: T0.canvas,
      setText(str) { st.text = str; const nd = dims(); T0.canvas.width = nd.w; T0.canvas.height = nd.h; st.aspect = nd.w / nd.h; T0.redraw(); }};
  }
  /* label(mats, text, {width (world units), …labelTexture opts}) → a Mesh (plane) with the text; .setText(str) */
  function label(mats, text, o = {}) {
    const lt = labelTexture(mats, text, o);
    const mat = new T.MeshBasicMaterial({map: lt.tex, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false});
    const m = new T.Mesh(UNIT.plane, mat);
    const apply = () => m.scale.set(o.width || 1, (o.width || 1) / lt.aspect, 1);
    apply(); m.setText = s => { lt.setText(s); apply(); };
    m.userData.lt = lt;
    return m;
  }

  /* ================= light rig ================= */
  /* rig(scene, mats, {shadow, key: [x,y,z], area: half-size of the shadow box, fill}) → {hemi, key, fill, apply(pal), setKey(k)} */
  function rig(scene, mats, o = {}) {
    const hemi = new T.HemisphereLight(0xffffff, 0xffffff, 1);
    const key = new T.DirectionalLight(0xffffff, 2);
    const kp = o.key || [3.5, 7, 4.5]; key.position.set(...kp);
    key.castShadow = o.shadow !== false;
    const A = o.area || 6;
    Object.assign(key.shadow.camera, {left: -A, right: A, top: A, bottom: -A, near: .5, far: o.far || 30});
    key.shadow.mapSize.set(o.map || 1024, o.map || 1024); key.shadow.bias = -.0005; key.shadow.normalBias = .02; key.shadow.radius = 4;
    const fill = new T.DirectionalLight(0xffffff, .5); fill.position.set(-5, 3, 4);
    const rim = new T.DirectionalLight(0xffffff, 1); rim.position.set(-4, 5, -6);
    key.target.position.set(...(o.target || [0, 0, 0]));
    scene.add(hemi, key, key.target, fill, rim);
    const r = {hemi, key, fill, rim,
      apply(pal) {
        const d = pal.dark;
        hemi.color.copy(d ? new T.Color(0xcfd4ff) : new T.Color(0xffffff)); hemi.groundColor.copy(d ? pal.line : pal.concrete);
        hemi.intensity = d ? .85 : 1.05;
        key.color.copy(d ? new T.Color(0xfff1dc) : new T.Color(0xfff6e8)); key.intensity = d ? 2.1 : 2.3;
        fill.color.copy(d ? pal.glass : pal.sky); fill.intensity = d ? .55 : .5;
        rim.color.copy(d ? new T.Color(0xb9c2ff) : new T.Color(0xffffff)); rim.intensity = d ? 1.5 : .5;
      }};
    r.apply(mats.pal);
    mats.hook(p => r.apply(p));
    return r;
  }
  /* a floor that only shows shadows (the stage background stays visible) */
  function shadowCatcher(parent, size = 14, opacity = .28) {
    const m = new T.Mesh(UNIT.plane, new T.ShadowMaterial({opacity, color: 0x05061f, depthWrite: false}));
    m.rotation.x = -Math.PI / 2; m.scale.set(size, size, 1); m.receiveShadow = true; parent.add(m); return m;
  }
  /* gridFloor(mats, {size, step, fade, color}) → LineSegments: a --render grid on y = 0 whose lines fade out with distance from the centre */
  function gridFloor(mats, o = {}) {
    const size = o.size || 24, step = o.step || 1, fade = o.fade || size * .5, role = o.color || 'render';
    const pos = [], alpha = [], n = Math.round(size / step), half = size / 2;
    const add = (x1, z1, x2, z2) => {
      const N = 8;
      for (let i = 0; i < N; i++) {
        const a = [lerp(x1, x2, i / N), lerp(z1, z2, i / N)], b = [lerp(x1, x2, (i + 1) / N), lerp(z1, z2, (i + 1) / N)];
        pos.push(a[0], 0, a[1], b[0], 0, b[1]);
        for (const q of [a, b]) alpha.push(Math.pow(clamp(1 - Math.hypot(q[0], q[1]) / fade), 1.4));
      }
    };
    for (let i = 0; i <= n; i++) { const t = -half + i * step; add(t, -half, t, half); add(-half, t, half, t); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    const color = new T.Float32BufferAttribute(alpha.length * 4, 4); g.setAttribute('color', color);
    const mat = new T.LineBasicMaterial({vertexColors: true, transparent: true, depthWrite: false, toneMapped: false});
    const paint = pal => { const c = mats.color(role); for (let i = 0; i < alpha.length; i++) color.setXYZW(i, c.r, c.g, c.b, alpha[i] * (o.opacity != null ? o.opacity : 1)); color.needsUpdate = true; };
    mats.hook(paint);
    const m = new T.LineSegments(g, mat); m.frustumCulled = false; m.renderOrder = -1;
    return m;
  }

  /* ================= the signature motif: renderIn =================
     renderIn(group, {mats, normal: Vector3 (sweep direction, default up), range: [lo, hi] (extent of the group along `normal`),
                      threshold: edge angle in degrees (default 12), band: half-thickness of the scan band, color: token, bandOpacity})
       → {set(real), refresh(), solid: Plane, wire: Plane}
     Every Mesh under `group` gets a sibling set of --render edge lines.  A clipping plane sweeps along `normal`: on one side of it
     the clay is solid, on the other only the edge lines show, with a thin bright band at the boundary.  real = 0 → all wireframe,
     real = 1 → all solid (the lines are hidden: the final state is a plain clay render).  Cheap: no extra passes.
     The materials of the group are modified in place (clipping + DoubleSide), so do not share them with objects outside the group.
     Static meshes only; call refresh() if the group moved/changed size after the call.  A mesh with userData.noRenderIn is skipped. */
  const edgeCache = new WeakMap();
  function edgesOf(geo, th) {
    let m = edgeCache.get(geo); if (!m) { m = {}; edgeCache.set(geo, m); }
    return m[th] || (m[th] = new T.EdgesGeometry(geo, th));
  }
  function instanceEdges(im, th) {
    const base = edgesOf(im.geometry, th).attributes.position, out = [], mtx = new T.Matrix4(), a = V3();
    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, mtx);
      for (let k = 0; k < base.count; k++) { a.fromBufferAttribute(base, k).applyMatrix4(mtx); out.push(a.x, a.y, a.z); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(out, 3)); return g;
  }
  function renderIn(group, o = {}) {
    const mats = o.mats || group.userData.mats;
    if (!mats) throw new Error('Kit3D.renderIn needs {mats} (S.mats of your stage), or use S.renderIn(group, opts)');
    const n = (o.normal ? o.normal.clone() : V3(0, 1, 0)).normalize();
    const th = o.threshold != null ? o.threshold : 12;
    const solid = new T.Plane(n.clone().negate(), 0), wire = new T.Plane(n.clone(), 0);
    const lineMat = mats.line(o.color || 'render', {clippingPlanes: [wire], toneMapped: false});
    const done = new Set(), lines = [];
    group.traverse(m => {
      if (!m.isMesh || m.userData.noRenderIn || m.userData.isScanBand) return;
      for (const mat of (Array.isArray(m.material) ? m.material : [m.material])) {
        if (done.has(mat)) continue; done.add(mat);
        mat.clippingPlanes = [solid]; mat.clipShadows = true; mat.side = T.DoubleSide; mat.needsUpdate = true;
      }
      const g = m.isInstancedMesh ? instanceEdges(m, th) : edgesOf(m.geometry, th);
      const ls = new T.LineSegments(g, lineMat); ls.userData.noRenderIn = true; ls.frustumCulled = false; ls.renderOrder = 1;
      m.add(ls); lines.push(ls);
    });
    /* the scan band */
    const bandMat = mats.glow(o.color || 'render', {opacity: o.bandOpacity != null ? o.bandOpacity : .2, side: T.DoubleSide, toneMapped: false});
    const band = new T.Mesh(UNIT.plane, bandMat); band.userData.isScanBand = true; band.userData.noRenderIn = true; band.renderOrder = 2; band.frustumCulled = false;
    const rim = new T.LineSegments(new T.EdgesGeometry(UNIT.plane), mats.line(o.color || 'render', {toneMapped: false})); rim.userData.noRenderIn = true; rim.renderOrder = 2;
    band.add(rim);
    group.add(band);
    let lo = 0, hi = 1, ctr = V3(), ctrLocal = V3(), size = 1, real = -1;
    const refresh = () => {
      group.updateMatrixWorld(true);
      const was = band.visible; band.visible = false; lines.forEach(l => { l.visible = false; });
      const bb = new T.Box3().setFromObject(group); lines.forEach(l => { l.visible = true; }); band.visible = was;
      ctr = bb.getCenter(V3()); ctrLocal = group.worldToLocal(ctr.clone()); const sz = bb.getSize(V3()); size = (Math.abs(n.y) > .7 ? Math.max(sz.x, sz.z) : Math.max(sz.x, sz.y, sz.z)) * (o.bandSize || 1.12);
      if (o.range) { lo = o.range[0]; hi = o.range[1]; }
      else { const c = [bb.min.x, bb.max.x], d = [bb.min.y, bb.max.y], e = [bb.min.z, bb.max.z]; lo = 1e9; hi = -1e9;
        for (const x of c) for (const y of d) for (const z of e) { const s = x * n.x + y * n.y + z * n.z; lo = Math.min(lo, s); hi = Math.max(hi, s); } }
    };
    refresh();
    const api = {solid, wire, band, refresh,
      set(r) {
        r = clamp(r); if (r === real) return; real = r;
        const pad = (o.band || (hi - lo) * .02) + .01, s = lerp(lo - pad, hi + pad, r);
        solid.constant = s; wire.constant = -s;
        const inside = r > .0005 && r < .9995;
        band.visible = inside; lines.forEach(l => { l.visible = r < .9995; });
        if (inside) {
          /* the band lives in world space even if the group is moved / scaled (uniform scale assumed) */
          group.updateWorldMatrix(true, false);
          const wc = group.localToWorld(ctrLocal.clone()), ws = group.getWorldScale(V3()).x || 1, gq = group.getWorldQuaternion(new T.Quaternion());
          const wp = wc.clone().addScaledVector(n, s - wc.dot(n));
          band.position.copy(group.worldToLocal(wp));
          band.quaternion.copy(gq.invert().multiply(new T.Quaternion().setFromUnitVectors(V3(0, 0, 1), n)));
          band.scale.set(size / ws, size / ws, 1);
        }
      }};
    api.set(o.real != null ? o.real : 1);
    return api;
  }

  /* ================= a person (clay figure) =================
     person(mats, {skin, hair, shirt, pants, shoes, kid, cap, capColor, hairStyle: 'short'|'long'|'bun'|'none', glasses, scale, waveArm: 'R'|'L'})
       → {group, set(params), anchor(name, out), hands: {L, R}, height}
     params (all numbers; defaults in Kit3D.params('person')):
       headset 0..1 (the headset slides onto the face), shake 0..1 (ONE damped tremble: 0 → 1 ends at rest), walk N (N whole strides cycles, ends
       neutral), run N (same, bigger), headTurn rad (+ = looks to its left), headPitch rad (+ = looks down), armL / armR pose 0..5
       (0 side, 1 reach forward, 2 raise, 3 barbell at chest, 4 hand placed on a shoulder, 5 overhead wide; fractions blend), sit 0..1 (hips at 0.45 m,
       thighs forward), smile -1..1, wave 0..1 (ONE wave of the waveArm, ends at rest), lean rad (torso pitch).
     The figure's LEFT is +x (it faces +z).  hands.L / hands.R are Object3D markers that follow the hands: parent props to them. */
  const POSES = [   /* hand target in torso space for the figure's LEFT arm (mirror x for the right); pole = elbow direction */
    {t: [.25, -.46, .03], pole: [.15, -.3, -.8]},        /* 0 side */
    {t: [.16, -.04, .53], pole: [.35, -1, 0]},           /* 1 reach forward */
    {t: [.19, .52, .1], pole: [.9, .1, -.5]},            /* 2 raise */
    {t: [.29, -.10, .28], pole: [.25, -1, -.15]},        /* 3 barbell at chest */
    {t: [.37, -.43, .24], pole: [.5, -.6, -.7]},         /* 4 hand on a shoulder (beside / in front) */
    {t: [.30, .5, .03], pole: [.8, 0, -.5]}              /* 5 overhead, wide grip */
  ];
  const DEF_PERSON = {headset: 0, shake: 0, walk: 0, run: 0, headTurn: 0, headPitch: 0, armL: 0, armR: 0, sit: 0, smile: .2, wave: 0, lean: 0};
  function person(mats, o = {}) {
    const kid = !!o.kid, S = (o.scale || 1) * (kid ? .66 : 1), HS = kid ? 1.15 : 1, m = mats.m;
    const skin = m(o.skin || 'skin-1'), shirt = m(o.shirt || 'cloth-a'), pants = m(o.pants || 'cloth-f', {shade: 1.45}), shoe = m(o.shoes || 'headset'),
      hairM = m(o.hair || 'hair'), dark = m('hair'), capM = m(o.capColor || 'cloth-c'), cheekM = m('cloth-a', {transparent: true, opacity: .35});
    const group = new T.Group(), root = new T.Group(); group.add(root);
    group.scale.setScalar(S);
    const L1 = .3, L2 = .28, HIP = .65, SHY = .4, PK = .8;                      /* thigh, shin, standing hip height */
    root.position.y = HIP;
    /* pelvis and torso */
    ball(pants, root, 1, [0, -.01, 0], [.21, .13, .17]);
    const torso = new T.Group(); root.add(torso);
    mesh(capsule(.2, .14, 16), shirt, torso, {p: [0, .2, 0], s: [1.14, 1, .92]});
    /* legs */
    const legs = [1, -1].map(sx => {
      const hip = new T.Group(); hip.position.set(sx * .1, -.02, 0); root.add(hip);
      mesh(capsule(.09, L1 - .16, 10), pants, hip, {p: [0, -L1 / 2, 0]});
      const knee = new T.Group(); knee.position.y = -L1; hip.add(knee);
      mesh(capsule(.078, L2 - .14, 10), pants, knee, {p: [0, -L2 / 2, 0]});
      const ankle = new T.Group(); ankle.position.y = -L2; knee.add(ankle);
      rbox(shoe, ankle, .14, .09, .27, .042, [0, -.045, .06]);
      return {hip, knee, ankle, sx};
    });
    /* neck, head */
    const R = .25 * HS;
    mesh(UNIT.cylLo, skin, torso, {p: [0, SHY + .08, 0], s: [.085, .1, .085]});
    const headG = new T.Group(); headG.position.set(0, SHY + .06 + R * .82, 0); torso.add(headG);
    ball(skin, headG, R, [0, 0, 0], [1, 1.02, 1]);
    ball(skin, headG, R * .13, [-R * .97, -R * .05, 0], [.5, 1, 1]); ball(skin, headG, R * .13, [R * .97, -R * .05, 0], [.5, 1, 1]);
    ball(skin, headG, R * .1, [0, -R * .12, R * .98], [1, .85, .85]);
    const face = new T.Group(); headG.add(face);
    const eyes = [-1, 1].map(sx => ball(dark, face, R * .125, [sx * R * .36, R * .1, R * .9], [1, 1.2, .5], false));
    [-1, 1].forEach(sx => { const c = ball(cheekM, face, R * .17, [sx * R * .6, -R * .22, R * .76], [1, .75, .4], false); c.lookAt(c.position.clone().multiplyScalar(3)); });
    if (o.glasses) { for (const sx of [-1, 1]) mesh(new T.TorusGeometry(R * .22, R * .03, 8, 20), dark, face, {p: [sx * R * .38, R * .12, R * .93], cast: false}); mesh(UNIT.box, dark, face, {p: [0, R * .14, R * .97], s: [R * .2, R * .03, R * .03], cast: false}); }
    let mouth = null, mouthKey = null;
    const setMouth = sml => {
      const key = Math.round(sml * 30); if (key === mouthKey) return; mouthKey = key;
      if (mouth) { face.remove(mouth); mouth.geometry.dispose(); }
      const pts = [], w = R * .22, base = -R * .36, amt = sml * R * .12;
      for (let i = 0; i <= 10; i++) {
        const x = -w + 2 * w * i / 10, y = base - amt * (1 - Math.pow(x / w, 2)), z = Math.sqrt(Math.max(.01, R * R - x * x - y * y)) + R * .012;
        pts.push(V3(x, y, z));
      }
      mouth = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 12, R * (.034 + .014 * Math.max(0, sml)), 6, false), dark); face.add(mouth);
    };
    setMouth(.2);
    /* hair / cap */
    const cap = (th, r = 1.04, rotX = -.4, mat = hairM) => { const c = new T.Mesh(new T.SphereGeometry(R * r, 24, 14, 0, TAU, 0, th), mat); c.rotation.x = rotX; c.castShadow = true; headG.add(c); return c; };
    const hs = o.cap ? 'cap' : (o.hairStyle || 'short');
    if (hs === 'short') { cap(1.42, 1.045, -.5); ball(hairM, headG, R * .45, [R * .2, R * .9, R * .3], [1, .4, .7]); }
    else if (hs === 'long') { cap(1.6, 1.05, -.45); ball(hairM, headG, R, [0, -R * .2, -R * .3], [1.04, 1.05, .86]); }
    else if (hs === 'bun') { cap(1.45, 1.045, -.5); ball(hairM, headG, R * .36, [0, R * 1.05, -R * .25]); }
    if (o.cap) {
      cap(1.5, 1.07, -.22, capM);
      rbox(capM, headG, R * 1.05, R * .09, R * .78, R * .04, [0, R * .5, R * 1.1], [.14, 0, 0]);
      ball(hairM, headG, R * .55, [0, -R * .18, -R * .78], [1.0, .65, .5]);
    }
    /* headset (Kit3D.headset, scaled to this head), slides onto the face with the `headset` param */
    const hset = headset(mats, {mount: 'head'});
    hset.group.scale.setScalar(R / .2); headG.add(hset.group);
    /* arms (IK in torso space) */
    const A1 = .22, A2 = .2, arms = {};
    for (const [k, sx] of [['L', 1], ['R', -1]]) {
      const a = {sx, sh: V3(sx * .23, SHY, 0), up: mesh(UNIT.cylLo, shirt, torso), fo: mesh(UNIT.cylLo, skin, torso),
        shoulder: ball(shirt, torso, .075, [sx * .23, SHY, 0]), elbow: ball(skin, torso, .062), hand: ball(skin, torso, .075), mark: new T.Object3D()};
      torso.add(a.mark); arms[k] = a;
    }
    const mix = (a, b, f) => a.map((v, i) => lerp(v, b[i], f));
    const handTarget = (idx, sx) => {
      idx = clamp(idx, 0, POSES.length - 1); const i0 = Math.floor(idx), f = idx - i0, i1 = Math.min(POSES.length - 1, i0 + 1);
      const t = mix(POSES[i0].t, POSES[i1].t, f), p = mix(POSES[i0].pole, POSES[i1].pole, f);
      return {t: V3((t[0] - .02) * PK * sx + .02 * sx, t[1] * PK + SHY, t[2] * PK), pole: V3(p[0] * sx, p[1], p[2])};
    };
    const tmpV = V3();
    function setArm(k, idx, extra) {
      const a = arms[k], ht = handTarget(idx, a.sx);
      if (extra) { ht.t.x += extra.x * a.sx; ht.t.y += extra.y; ht.t.z += extra.z; }
      const elbow = ik(a.sh, ht.t, A1, A2, ht.pole);
      const hand = a.sh.clone().add(ht.t.clone().sub(a.sh).clampLength(0, (A1 + A2) * .995));
      placeLimb(a.up, a.sh, elbow, .07); placeLimb(a.fo, elbow, hand, .06);
      a.elbow.position.copy(elbow); a.hand.position.copy(hand); a.mark.position.copy(hand);
    }
    const P = Object.assign({}, DEF_PERSON);
    const api = {group, root, torso, headG, hands: {L: arms.L.mark, R: arms.R.mark}, headset: hset, height: 1.6 * S, R, legs, params: P,
      set(p) {
        Object.assign(P, p);
        const sit = clamp(P.sit), gait = P.walk + P.run, runK = gait > 0 ? P.run / gait : 0, ph = TAU * gait;
        const sn = Math.sin(ph), shake = (() => { const s = clamp(P.shake); return Math.sin(TAU * 9 * s) * Math.pow(1 - s, 1.3) * clamp(s * 9); })();
        const A = lerp(.46, .85, runK), K = lerp(.75, 1.4, runK), bob = lerp(.014, .05, runK) * (1 - Math.cos(2 * ph)) * .5 * (gait ? 1 : 0);
        root.position.y = HIP - L1 * sit + bob;
        root.position.x = shake * .012;
        root.rotation.x = 0;
        torso.rotation.x = P.lean + runK * .12 * sn * sn * (gait ? 1 : 0) + sit * -.08;
        torso.rotation.z = shake * .03;
        legs.forEach((lg, i) => {
          const s = i ? -1 : 1, ang = A * Math.sin(ph + (i ? Math.PI : 0)), forward = -ang;
          const back = Math.max(0, -Math.sin(ph + (i ? Math.PI : 0)));
          lg.hip.rotation.x = lerp(forward, -Math.PI / 2 + .03, sit) + shake * .14 * s;
          lg.knee.rotation.x = lerp(K * back, Math.PI / 2 - .03, sit) + Math.abs(shake) * .3 + (gait ? 0 : 0);
          lg.hip.rotation.z = sit * -lg.sx * .06;
          lg.ankle.rotation.x = -(lg.hip.rotation.x + lg.knee.rotation.x) * (sit ? 1 : .55);
        });
        headG.rotation.y = P.headTurn; headG.rotation.x = P.headPitch + shake * .02;
        /* arms: pose + gait swing + tremble + wave */
        for (const k of ['L', 'R']) {
          const s = k === 'L' ? 1 : -1, pose = k === 'L' ? P.armL : P.armR;
          let ex = {x: shake * .012 * s, y: shake * .01, z: s * A * .26 * sn * (gait ? 1 : 0)};
          let idx = pose;
          ex.y += runK * .08 * Math.abs(sn);
          if (gait && pose < 1) { ex.z *= 1.4; }
          setArm(k, idx, ex);
        }
        if (P.wave > 0 && P.wave < 1) {
          const w = P.wave, e = Math.sin(Math.PI * w), k = o.waveArm || 'R', a = arms[k], sx = a.sx;
          const target = V3(sx * (.46 + .08 * Math.sin(TAU * 3 * w) * e), SHY + .30, .12);   /* hand out beside the head, not on it */
          const elbow = ik(a.sh, target, A1, A2, V3(sx * .9, -.2, -.3));
          const cur = a.hand.position.clone().lerp(target, e), el = a.elbow.position.clone().lerp(elbow, e);
          placeLimb(a.up, a.sh, el, .07); placeLimb(a.fo, el, cur, .06); a.elbow.position.copy(el); a.hand.position.copy(cur); a.mark.position.copy(cur);
        }
        setMouth(clamp(P.smile, -1, 1));
        const hv = clamp(P.headset);
        hset.group.visible = hv > .002;
        hset.group.position.set(0, (1 - sm(hv)) * R * 2.2, (1 - sm(hv)) * R * 1.8); hset.group.rotation.x = -(1 - sm(hv)) * .9;
        eyes.forEach(e => { e.visible = hv < .95; });
      },
      anchor(name, out = V3()) {
        group.updateWorldMatrix(true, true);
        const loc = {head: () => headG.localToWorld(out.set(0, 0, 0)), top: () => headG.localToWorld(out.set(0, R * 1.3, 0)),
          eyes: () => headG.localToWorld(out.set(0, R * .12, R * .95)), chest: () => torso.localToWorld(out.set(0, .2, 0)),
          feet: () => group.localToWorld(out.set(0, 0, 0)), handL: () => arms.L.mark.getWorldPosition(out), handR: () => arms.R.mark.getWorldPosition(out),
          kneeL: () => legs[0].knee.getWorldPosition(out), kneeR: () => legs[1].knee.getWorldPosition(out),
          ankleL: () => legs[0].ankle.getWorldPosition(out), ankleR: () => legs[1].ankle.getWorldPosition(out), mouth: () => headG.localToWorld(out.set(0, -R * .36, R)),
          back: () => headG.localToWorld(out.set(0, 0, -R * 1.1)), hip: () => root.getWorldPosition(out)};
        return (loc[name] || loc.head)();
      }};
    api.set({});
    return api;
  }

  /* ================= the headset =================
     headset(mats, {mount: 'center'|'head', visorTexture, scale}) → {group, set({glow}), setVisorTexture(tex)}
     ONE original HMD design used everywhere: a soft rounded front shell, a dark glossy visor with two sensor dots and a lamp strip,
     a face foam, side arms, a back strap and a top strap.  It faces +z.  mount 'center' (default): the origin is the middle of the shell,
     the foam and straps sit behind it.  mount 'head': the origin is the centre of a head of radius 0.2 (what person() uses).
     glow 0..1: the visor lights up from the inside in --render. */
  function headset(mats, o = {}) {
    const group = new T.Group(), body = new T.Group(); group.add(body);
    body.position.z = o.mount === 'head' ? 0 : -.205;
    const shellM = mats.m('headset', {roughness: .55, shade: 1.9}), visorM = mats.gloss('visor', {emissive: 'render', emissiveIntensity: 0, roughness: .12, metalness: .35}),
      foamM = mats.m('foam', {roughness: .95}), strapM = mats.m('foam', {roughness: .9, shade: 1.15}), ledM = mats.basic('render', {toneMapped: false}),
      ringM = mats.m('headset', {shade: 2.6, roughness: .5});
    rbox(shellM, body, .56, .29, .22, .1, [0, .015, .205]);
    rbox(ringM, body, .5, .024, .205, .01, [0, .152, .206]);                    /* a thin top lip: reads as a visor hood */
    const visor = rbox(visorM, body, .47, .205, .05, .058, [0, .0, .322]);
    rbox(foamM, body, .46, .22, .08, .055, [0, -.005, .075]);                  /* face foam */
    [-1, 1].forEach(sx => {
      mesh(UNIT.cylLo, mats.gloss('visor'), body, {p: [sx * .205, .075, .345], s: [.016, .012, .016], r: [Math.PI / 2, 0, 0], cast: false});
      rbox(shellM, body, .03, .09, .3, .012, [sx * .272, .01, .05]);          /* side arm */
    });
    mesh(UNIT.box, ledM, body, {p: [0, -.088, .349], s: [.16, .008, .006], cast: false});
    /* straps: back (a flat band round the back of the head) and top */
    mesh(new T.TorusGeometry(.2, .02, 8, 28, Math.PI), strapM, body, {p: [0, .01, 0], s: [1.04, 1, 2.8], r: [-Math.PI / 2, 0, 0]});
    mesh(new T.TorusGeometry(.215, .018, 8, 28, Math.PI), strapM, body, {p: [0, .03, 0], s: [1, 1, 2.2], r: [0, Math.PI / 2, 0]});
    rbox(shellM, body, .13, .1, .06, .025, [0, .0, -.225]);                    /* back dial */
    /* visor picture (optional): a plane just in front of the glass */
    let pic = null;
    const setVisorTexture = tex => {
      if (!pic) { pic = new T.Mesh(UNIT.plane, new T.MeshBasicMaterial({transparent: true, toneMapped: false, depthWrite: false})); pic.userData.noRenderIn = false; pic.scale.set(.462, .2, 1); pic.position.set(0, 0, .3485); body.add(pic); }
      pic.material.map = tex; pic.material.needsUpdate = true;
    };
    if (o.visorTexture) setVisorTexture(o.visorTexture);
    const api = {group, body, visor, set(p = {}) { visorM.emissiveIntensity = clamp(p.glow || 0) * .16; ledM.opacity = .35 + .65 * clamp(p.glow != null ? p.glow : .5); ledM.transparent = true; }, setVisorTexture};
    api.set({glow: o.glow || 0});
    if (o.scale) group.scale.setScalar(o.scale);
    return api;
  }
  /* cityTexture(mats, {w, h}) → {tex}: a tiny wireframe skyline on a dark glass, for the visor (redrawn on theme change) */
  function cityTexture(mats, o = {}) {
    const w = o.w || 512, h = o.h || 208;
    return canvasTexture(mats, w, h, (ctx, W, H, pal) => {
      const c = hex(pal.render), g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0b0c22'); g.addColorStop(1, '#1b1f4a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(0, 0, W, H, 40); ctx.fill();
      ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.globalAlpha = .95;
      const hz = H * .62; ctx.beginPath(); ctx.moveTo(0, hz); ctx.lineTo(W, hz); ctx.stroke();
      let x = 22, k = 0; const hs = [.5, .3, .62, .4, .76, .34, .55, .26, .66, .42, .5, .3, .58, .36];
      while (x < W - 30) { const bw = 26 + (k * 17 % 22), bh = hs[k % hs.length] * hz * .95; ctx.strokeRect(x, hz - bh, bw, bh);
        for (let r = 1; r < 4; r++) { ctx.globalAlpha = .45; ctx.beginPath(); ctx.moveTo(x, hz - bh + r * bh / 4); ctx.lineTo(x + bw, hz - bh + r * bh / 4); ctx.stroke(); ctx.globalAlpha = .95; }
        x += bw + 10; k++; }
      ctx.globalAlpha = .55; ctx.lineWidth = 2;
      for (let i = -6; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 18, hz); ctx.lineTo(W / 2 + i * 120, H); ctx.stroke(); }
      for (let j = 1; j < 5; j++) { const yy = hz + (H - hz) * (j * j) / 25; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke(); }
      ctx.globalAlpha = 1;
    });
  }

  /* ================= a hand =================
     hand(mats, {glove, controller, side: 'R'|'L', skin, scale}) → {group, set({curl, pulse}), setCable(localPoint), anchor(name)}
     Local frame: the wrist is the origin, the fingers point +y, the palm faces +z (the forearm hangs down -y).  Rotate the group to aim it.
     curl 0..1 (open hand → fist; 0.6 wraps a controller).  glove: fabric glove with --render sensor strips and a cuff; setCable(p) draws
     the cable to a local point; pulse N (glides 0 → N) runs N bright pulses along the cable (hidden at rest).  controller: a generic VR controller in the fist. */
  function hand(mats, o = {}) {
    const side = o.side === 'L' ? -1 : 1, group = new T.Group();
    const skinM = mats.m(o.skin || 'skin-1'), fab = o.glove ? mats.m('cloth-e', {roughness: .95}) : skinM;
    const sensM = mats.basic('render', {toneMapped: false}), cuffM = mats.m('steel', {roughness: .5});
    mesh(UNIT.cylLo, o.glove ? mats.m('cloth-f') : skinM, group, {p: [0, -.09, 0], s: [.04, .18, .04]});
    if (o.glove) mesh(UNIT.cylLo, cuffM, group, {p: [0, -.01, 0], s: [.05, .05, .05]});
    rbox(fab, group, .088, .094, .036, .016, [0, .052, 0]);
    const fingers = [];
    const mk = (x, y, lens, r, rotZ = 0, rotY = 0) => {
      const j0 = new T.Group(); j0.position.set(x, y, 0); j0.rotation.z = rotZ; j0.rotation.y = rotY; group.add(j0);
      const joints = []; let parent = j0;
      lens.forEach((l, i) => {
        const j = i ? new T.Group() : j0; if (i) { j.position.y = lens[i - 1]; parent.add(j); parent = j; }
        mesh(capsule(r * (1 - i * .08), l - r * 1.6, 8), fab, j, {p: [0, l / 2, 0]});
        if (o.glove) mesh(UNIT.box, sensM, j, {p: [0, l / 2, -r * .98], s: [.0045, l * .8, .0045], cast: false});
        joints.push(j);
      });
      fingers.push(joints);
    };
    [[-.033, .0165, [.044, .033, .026]], [-.011, .017, [.05, .037, .028]], [.011, .017, [.047, .035, .027]], [.033, .0155, [.037, .028, .022]]]
      .forEach(([x, r, l]) => mk(x * side, .097, l, r));
    mk(-.048 * side, .03, [.04, .033], .0145, .75 * side, -.15 * side);
    let ctrl = null;
    if (o.controller) {
      ctrl = new T.Group(); group.add(ctrl);
      const cm = mats.m('headset', {roughness: .5}), led = mats.basic('render', {toneMapped: false});
      mesh(capsule(.024, .1, 10), cm, ctrl, {p: [0, .055, .038]});
      const ring = mesh(new T.TorusGeometry(.052, .011, 8, 20), cm, ctrl, {p: [0, .15, .07], r: [1.05, 0, 0]});
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; mesh(UNIT.sphereLo, led, ring, {p: [Math.cos(a) * .052, Math.sin(a) * .052, 0], s: [.007, .007, .007], cast: false}); }
    }
    /* cable + pulses */
    let cable = null, curve = null; const beads = [];
    const setCable = pt => {
      if (cable) { group.remove(cable); cable.geometry.dispose(); }
      const a = V3(0, -.05, -.015), b = pt.clone(), mid = a.clone().lerp(b, .5); mid.y -= .12; mid.z -= .05;
      curve = new T.CatmullRomCurve3([a, a.clone().add(V3(0, -.1, -.03)), mid, b]);
      cable = new T.Mesh(new T.TubeGeometry(curve, 28, .007, 6, false), mats.m('headset')); cable.castShadow = true; group.add(cable);
      if (!beads.length) for (let i = 0; i < 3; i++) { const bd = mesh(UNIT.sphereLo, mats.basic('render', {toneMapped: false}), group, {s: [.017, .017, .017], cast: false}); bd.visible = false; beads.push(bd); }
    };
    const api = {group, controller: ctrl,
      set(p = {}) {
        const c = clamp(p.curl || 0);
        fingers.forEach((js, fi) => js.forEach((j, i) => { j.rotation.x = fi === 4 ? c * [.55, .8][i] : c * [1.25, 1.45, 1.0][i]; }));
        if (curve && p.pulse != null) {
          const fr = p.pulse - Math.floor(p.pulse), on = p.pulse > 0 && fr > .001 && fr < .999;
          beads.forEach((bd, i) => { bd.visible = on; if (on) bd.position.copy(curve.getPoint(((fr + i / 3) % 1))); });
        }
      },
      setCable,
      anchor(name, out = V3()) { group.updateWorldMatrix(true, true); const l = {palm: [0, .05, .03], tip: [0, .2, 0], wrist: [0, 0, 0], grip: [0, .06, .04]}[name] || [0, .05, 0]; return group.localToWorld(out.set(l[0], l[1], l[2])); }};
    api.set({curl: o.curl || 0});
    if (o.scale) group.scale.setScalar(o.scale);
    return api;
  }

  /* ================= the brain =================
     brain(mats, {size}) → {group, set({limbic}), anchor(name)}
     A stylised matte brain (two folded hemispheres, a cerebellum and a stem) that faces +z with its left side towards +x.
     limbic 0..1 lights a glowing --body region low in the middle of the side (the limbic system), with a faint halo. */
  function brain(mats, o = {}) {
    const group = new T.Group(), s = o.size || 1;
    const cortex = mats.m('#ffffff', {roughness: .7, vertexColors: true}), under = mats.m('brain-2', {roughness: .8});
    const lim = mats.basic('body', {toneMapped: false, transparent: true, opacity: 0}), halo = mats.glow('body', {opacity: 0, toneMapped: false});
    const cA = mats.color('brain'), cB = mats.color('brain-2');
    /* gyri and sulci: warped sine stripes. Grooves are pushed in and painted in the darker brain tone (vertex colours), so the surface reads as a brain */
    const fold = (g, amp, k) => {
      const p = g.attributes.position, v = V3(), col = new Float32Array(p.count * 3), tmpC = new T.Color();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i); const d = v.clone().normalize();
        const w1 = Math.abs(Math.sin(5.2 * k * (d.x * .7 + d.y * .6) + 1.7 * Math.sin(4.1 * k * d.z + 2.2 * d.y)));
        const w2 = Math.abs(Math.sin(5.8 * k * (d.z * .8 - d.y * .5) + 1.5 * Math.sin(3.7 * k * d.x + 1.9 * d.z)));
        const gv = Math.min(w1, w2), groove = 1 - clamp((gv - .06) / .22);
        v.copy(d).multiplyScalar(1 + amp * (gv - .5) - amp * .6 * groove); p.setXYZ(i, v.x, v.y, v.z);
        tmpC.copy(cA).lerp(cB, groove * .95); col[i * 3] = tmpC.r; col[i * 3 + 1] = tmpC.g; col[i * 3 + 2] = tmpC.b;
      }
      g.setAttribute('color', new T.BufferAttribute(col, 3));
      g.computeVertexNormals();
      /* the icosahedron is not indexed: average the normals of coincident vertices so the folds are smooth, not faceted */
      const nr = g.attributes.normal, acc = new Map(), key = i => Math.round(p.getX(i) * 400) + ',' + Math.round(p.getY(i) * 400) + ',' + Math.round(p.getZ(i) * 400);
      for (let i = 0; i < p.count; i++) { const k2 = key(i); let a = acc.get(k2); if (!a) acc.set(k2, a = V3()); a.x += nr.getX(i); a.y += nr.getY(i); a.z += nr.getZ(i); }
      for (let i = 0; i < p.count; i++) { const a = acc.get(key(i)).clone().normalize(); nr.setXYZ(i, a.x, a.y, a.z); }
      return g;
    };
    const hemiG = fold(new T.IcosahedronGeometry(1, 5), .12, 1.0);
    [-1, 1].forEach(sx => mesh(hemiG, cortex, group, {p: [sx * .53 * s, .0, 0], s: [.56 * s, .62 * s, .82 * s]}));
    const cer = fold(new T.IcosahedronGeometry(1, 4), .08, 1.8);
    mesh(cer, under, group, {p: [0, -.36 * s, -.5 * s], s: [.5 * s, .27 * s, .3 * s]});
    mesh(capsule(.11 * s, .3 * s, 10), under, group, {p: [0, -.56 * s, -.18 * s], r: [-.35, 0, 0]});
    mesh(UNIT.sphere, under, group, {p: [0, .0, .02 * s], s: [.4 * s, .5 * s, .7 * s], cast: false});
    /* limbic glow: an almond-shaped patch on each side, low and in the middle */
    const patches = [-1, 1].map(sx => {
      const pt = mesh(UNIT.sphere, lim, group, {p: [sx * 1.04 * s, -.18 * s, .08 * s], s: [.045 * s, .17 * s, .27 * s], r: [0, 0, sx * -.18], cast: false});
      mesh(UNIT.sphere, halo, group, {p: [sx * 1.05 * s, -.18 * s, .08 * s], s: [.08 * s, .27 * s, .4 * s], cast: false});
      return pt;
    });
    const api = {group, set(p = {}) { const l = clamp(p.limbic || 0); lim.opacity = l; halo.opacity = l * .35; patches.forEach(q => { q.visible = l > .001; }); },
      anchor(name, out = V3()) { group.updateWorldMatrix(true, true); const l = {limbic: [1.12, -.18, .08], top: [0, .65, 0], center: [0, 0, 0], front: [0, 0, .85]}[name] || [0, 0, 0]; return group.localToWorld(out.set(l[0] * s, l[1] * s, l[2] * s)); }};
    api.set({limbic: o.limbic || 0});
    return api;
  }

  /* ================= camera + stage (the base of every model) ================= */
  const CAM = {yaw: 0, pitch: .5, dist: 10, tx: 0, ty: 1, tz: 0, fov: 30};
  /* orbit camera: looks at (tx, ty, tz) from distance `dist`; yaw / pitch in radians; fov = vertical field of view in degrees at 16:9.
     A narrower view automatically gets a wider lens so the same set always fits.  Dragging the view adds to yaw / pitch (v.orbit). */
  function placeCamera(cam, p, v, base) {
    const aspect = v.cfg.w / v.cfg.h, k = Math.max(1, (16 / 9) / aspect), f = p.fov || base || 30;
    cam.aspect = aspect; cam.fov = 2 * Math.atan(Math.tan(f * Math.PI / 360) * k) * 180 / Math.PI;
    const yaw = (p.yaw || 0) + v.orbit.yaw, pitch = clamp((p.pitch != null ? p.pitch : .5) + v.orbit.pitch, -1.45, 1.45), d = p.dist || 10;
    cam.position.set((p.tx || 0) + Math.sin(yaw) * Math.cos(pitch) * d, (p.ty || 0) + Math.sin(pitch) * d, (p.tz || 0) + Math.cos(yaw) * Math.cos(pitch) * d);
    cam.lookAt(p.tx || 0, p.ty || 0, p.tz || 0);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  }
  /* stage(v, {fov, near, far, fog: [near, far], rig: {…}|false, defaults, tween, build(S), update(p, S), camera(p, S, v), recolor(pal, S)})
       → model for view3d.  S = {T, v, scene, camera, mats, pal, rig, anchors, add(obj), renderIn(group, opts)}.
     Build your set in build(S) (make materials with S.mats), pose it in update(p, S) (p = the view's params with defaults filled in).
     S.anchors[name] = a THREE.Vector3 | Object3D | (i, out) => Vector3, for Kit3D.stagePoint / label3d. */
  function stage(v, cfg = {}) {
    const mats = makeMats(v.pal), scene = new T.Scene();
    const camera = new T.PerspectiveCamera(cfg.fov || 30, v.cfg.w / v.cfg.h, cfg.near || .1, cfg.far || 300);
    const S = {T, v, scene, camera, mats, pal: v.pal, anchors: {}, rig: null, fog: null,
      add: o => { scene.add(o); return o; }, renderIn: (g, opts) => renderIn(g, Object.assign({mats}, opts))};
    if (cfg.rig !== false) S.rig = rig(scene, mats, cfg.rig || {});
    if (cfg.fog) { scene.fog = S.fog = new T.Fog(0xffffff, cfg.fog[0], cfg.fog[1]); mats.hook(p => S.fog.color.copy(p.bg)); }
    S.anchor = (name, i = 0, out = V3()) => {
      const a = S.anchors[name];
      if (!a) return out.set(0, 0, 0);
      if (typeof a === 'function') return a(i, out);
      if (a.isObject3D) { a.updateWorldMatrix(true, false); return a.getWorldPosition(out); }
      return out.copy(a);
    };
    if (cfg.build) cfg.build(S);
    const def = Object.assign({}, CAM, cfg.defaults || {});
    return {camera, scene, S, tween: cfg.tween || {},
      update(p, vv) {
        p = Object.assign({}, def, p);
        if (cfg.camera) cfg.camera(p, S, vv || v); else placeCamera(camera, p, vv || v, cfg.fov);
        if (cfg.update) cfg.update(p, S, vv || v);
        scene.updateMatrixWorld(true);
        camera.updateMatrixWorld(true);
      },
      render(r) { r.render(scene, camera); },
      recolor(pal) { S.pal = pal; mats.recolor(pal); if (cfg.recolor) cfg.recolor(pal, S); },
      anchor: (name, i, out) => S.anchor(name, i, out)};
  }
  /* stagePoint(view, name, i = 0) → {x, y} in STAGE pixels of a named 3D anchor (use in cfg.overlay so labels follow camera moves) */
  function stagePoint(v, name, i = 0) {
    if (!v.model) return {x: v.cfg.x + v.cfg.w / 2, y: v.cfg.y + v.cfg.h / 2};
    const a = v.model.anchor(name, i, V3());
    return v.toStage(a.x, a.y, a.z);
  }

  /* params(kind, overrides) → a FULL params object (defaults filled in).  kind: 'person' | 'headset' | 'hand' | 'brain' | 'ledge' | 'home' | 'camera',
     or your own defaults object (Kit3D.params({real: 0, spin: 0}, {spin: 1}) ). at(beat) must always return full params. */
  const DEFAULTS = {
    camera: CAM,
    person: Object.assign({}, CAM, {yaw: .55, pitch: .16, dist: 4.0, ty: .8, fov: 30, px: 0, pz: 0, ry: 0, real: 1}, DEF_PERSON),
    headset: Object.assign({}, CAM, {yaw: .6, pitch: .22, dist: 2.3, ty: 0, fov: 30, real: 1, glow: .3, spin: 0, lift: 0}),
    hand: Object.assign({}, CAM, {yaw: .35, pitch: .1, dist: 1.1, ty: .1, fov: 30, curl: 0, pulse: 0, rx: 0, ry: 0, rz: 0}),
    brain: Object.assign({}, CAM, {yaw: -1.35, pitch: .12, dist: 4.2, ty: 0, fov: 30, limbic: 0, real: 1, spin: 0}),
    ledge: {cam: 0, yaw: 0, pitch: 0, zoom: 1, real: 1, classroom: 0, person: 0, headset: 1, shake: 0, smile: 0, armL: 0, armR: 0, headTurn: 0, headPitch: 0, run: 0, walk: 0},
    home: {cam: 0, show: 5, active: -1, figure: 1, flip0: 0, flip1: 0, flip2: 0, flip3: 0, flip4: 0, lit0: 0, lit1: 0, lit2: 0, lit3: 0, lit4: 0, yaw: 0, pitch: 0, dim: 0}
  };
  function params(kind, over = {}) {
    const base = typeof kind === 'string' ? DEFAULTS[kind] : kind;
    if (!base) throw new Error('Kit3D.params: unknown kind ' + kind);
    return Object.assign({}, base, over);
  }
  const TWEEN_PERSON = {dur: {walk: 2.4, run: 2.0, shake: 1.6, wave: 1.3, headset: 1.0, sit: .9}, ease: {walk: 'linear', run: 'linear', shake: 'linear', wave: 'linear'}};

  /* prop(v, kind, opts) → a model showing ONE kit object on a soft shadow floor.  kind: 'person' | 'headset' | 'hand' | 'brain'.
     opts go to the builder (person: {kid, cap, skin, shirt…}; hand: {glove, controller}; headset: {visorTexture}; brain: {}), plus
     {floor: true} for a --render grid, {renderIn: true} to enable the `real` param.  Params: Kit3D.params(kind, {…}). */
  function prop(v, kind, o = {}) {
    let obj = null, ri = null, spinner = null;
    return stage(v, {
      defaults: DEFAULTS[kind], tween: kind === 'person' ? TWEEN_PERSON : {dur: {pulse: 1.4, curl: .8}, ease: {pulse: 'linear'}},
      rig: {area: 4, target: [0, 0, 0]},
      build(S) {
        if (kind === 'person') { obj = person(S.mats, o); S.add(obj.group); shadowCatcher(S.scene, 12); S.anchors.head = (i, out) => obj.anchor('head', out); S.anchors.top = (i, out) => obj.anchor('top', out); S.anchors.hand = (i, out) => obj.anchor('handR', out); S.anchors.feet = (i, out) => obj.anchor('feet', out); S.anchors.knee = (i, out) => obj.anchor(i ? 'kneeR' : 'kneeL', out); }
        if (kind === 'headset') { const ct = o.visorTexture === false ? null : cityTexture(S.mats); obj = headset(S.mats, Object.assign({visorTexture: ct && ct.tex}, o)); spinner = new T.Group(); spinner.add(obj.group); S.add(spinner); S.anchors.visor = (i, out) => obj.group.localToWorld(out.set(0, 0, .35)); S.anchors.top = (i, out) => obj.group.localToWorld(out.set(0, .2, 0)); }
        if (kind === 'hand') { obj = hand(S.mats, o); spinner = new T.Group(); spinner.add(obj.group); S.add(spinner); if (o.glove) obj.setCable(V3(.35, -.45, -.1)); S.anchors.palm = (i, out) => obj.anchor('palm', out); S.anchors.tip = (i, out) => obj.anchor('tip', out); }
        if (kind === 'brain') { obj = brain(S.mats, o); spinner = new T.Group(); spinner.add(obj.group); S.add(spinner); S.anchors.limbic = (i, out) => obj.anchor('limbic', out); S.anchors.top = (i, out) => obj.anchor('top', out); }
        if (o.floor) { const g = gridFloor(S.mats, {size: 14, step: .5, fade: 6}); S.add(g); g.position.y = kind === 'person' ? 0 : -.6; }
        if (o.renderIn || kind === 'headset' || kind === 'brain') ri = S.renderIn(kind === 'person' ? obj.group : spinner, {normal: V3(0, 1, 0)});
      },
      update(p, S) {
        if (kind === 'person') { obj.set(p); obj.group.position.set(p.px, 0, p.pz); obj.group.rotation.y = p.ry; if (ri) ri.set(p.real); }
        else {
          spinner.rotation.y = p.spin || 0;
          if (kind === 'headset') { obj.set(p); spinner.position.y = p.lift || 0; }
          if (kind === 'hand') { obj.set(p); spinner.rotation.set(p.rx, p.ry, p.rz); }
          if (kind === 'brain') obj.set(p);
          if (ri) ri.set(p.real);
        }
      }
    });
  }

  /* ================= the tower plank (open, p3·4, end·6) =================
     ledge(v, {person: {…person opts}}) → model.   A narrow steel plank juts out of the roof of a 100-storey tower (x = 0 … 5, y = 0; the tower is at x < 0
     and its roof is y = 0; the street grid is 350 m below).  The person stands at the tip (x = 4.3) facing +x.  Its reality twin is a classroom
     floor with tape where the plank was.  Params (Kit3D.params('ledge', {…})):
       cam 0..2   camera preset, glides in between: 0 = first person at the plank looking down, 1 = side view of the person on the plank, 2 = wide
       yaw, pitch rad (added to the preset), zoom (distance multiplier)
       real 0..1  the world renders in: 0 = wireframe, 1 = solid (the sweep runs from the top down through the tower and city)
       classroom 0..1  an expanding ring wipes the tower and city away and reveals the classroom (floor, desks, board, tape strip)
       person 0..1  the clay person pops in at the tip (0 = hidden: use cam 0 for the first-person view); headset 0..1, shake 0..1 (one tremble),
       smile −1..1, armL / armR, headTurn, headPitch, walk, run  (the person params of Kit3D.person)
     anchors: tip, roof, base, head, top, feet, kneeL (i = 0), kneeR, handL, handR */
  const LEDGE_CAMS = [
    {pos: [3.0, 1.75, 0], look: [12.6, -5.2, 0], fov: 68},
    {pos: [6.2, 2.5, 8.6], look: [3.9, .5, 0], fov: 32},
    {pos: [19, 11, 27], look: [2.2, -7, 0], fov: 40}
  ];
  function ledge(v, opts = {}) {
    const H = 350, TIP = 5, PX = 4.25;
    let world, room, pGroup, ri, gridMat, ringMesh, personObj;
    const uRc = {value: 0}, uRw = {value: 0}, uCtr = {value: new T.Vector2(PX, 0)};
    /* patch a material so it is discarded (invert: false → outside radius uRc, true → inside radius uRw) in world xz around the person */
    const clipMat = (mat, uni, inside) => {
      mat.onBeforeCompile = sh => {
        sh.uniforms.uRad = uni; sh.uniforms.uCtr = uCtr;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
          .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wpos = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwpos = instanceMatrix * wpos;\n#endif\nvWp = (modelMatrix * wpos).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;\nuniform float uRad;\nuniform vec2 uCtr;')
          .replace('void main() {', 'void main() {\nfloat dd = distance(vWp.xz, uCtr);\nif (' + (inside ? 'dd < uRad' : 'dd > uRad') + ') discard;');
      };
      mat.customProgramCacheKey = () => inside ? 'ledgeIn' : 'ledgeOut';
      mat.needsUpdate = true; return mat;
    };
    return stage(v, {
      fov: 40, near: .08, far: 1100, fog: [25, 640], rig: {area: 9, target: [3, 0, 0], key: [-5, 12, 9], map: 1024, far: 40},
      defaults: DEFAULTS.ledge,
      tween: {dur: {real: 1.6, cam: 1.3, classroom: 1.5, shake: 1.8, person: .8, walk: 2.4, run: 2, headset: 1}, ease: {shake: 'linear', walk: 'linear', run: 'linear'}},
      build(S) {
        const mats = S.mats, M = mats.m;
        world = new T.Group(); S.add(world);
        /* tower: a box with window texture + one slab per floor (instanced) */
        const win = canvasTexture(mats, 128, 64, (ctx, w, h, pal) => {
          ctx.fillStyle = hex(pal.concrete); ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = hex(pal.glass); ctx.globalAlpha = .55; ctx.fillRect(8, 12, w - 16, h - 24); ctx.globalAlpha = 1;
          ctx.fillStyle = 'rgba(40,44,90,.35)'; ctx.fillRect(0, h - 6, w, 6);
        });
        win.tex.wrapS = win.tex.wrapT = T.RepeatWrapping; win.tex.repeat.set(7, 100); win.tex.anisotropy = 8;
        const towerM = M('concrete', {map: win.tex});
        const tower = mesh(UNIT.box, towerM, world, {p: [-9, -H / 2 - .4, 0], s: [18, H - .8, 14], cast: false});
        const slabs = new T.InstancedMesh(UNIT.box, M('steel-dark'), 100); slabs.castShadow = false;
        const mtx = new T.Matrix4();
        for (let i = 0; i < 100; i++) { mtx.compose(V3(-9, -3.5 * (i + 1) + .1, 0), new T.Quaternion(), V3(18.3, .22, 14.3)); slabs.setMatrixAt(i, mtx); }
        world.add(slabs);
        mesh(UNIT.box, M('concrete', {shade: .82}), world, {p: [-9, -.2, 0], s: [18.2, .4, 14.2], receive: true, cast: false});   /* roof deck */
        [[-4, -3.6, 1.6, 1.1, 1.4], [-12, 3.8, 2.2, 1.4, 1.8], [-7.5, 5.2, 1, .8, 1]].forEach(([x, z, w, h, d]) => mesh(UNIT.box, M('steel'), world, {p: [x, h / 2, z], s: [w, h, d]}));
        /* the plank */
        const steel = M('steel', {roughness: .45, metalness: .25});
        mesh(roundBox(TIP + .4, .1, .72, .03), steel, world, {p: [(TIP - .4) / 2 + .0, -.05, 0], receive: true});
        [.6, 1.8, 3.0, 4.2].forEach(x => mesh(UNIT.box, M('steel-dark'), world, {p: [x, -.18, 0], s: [.1, .16, .6]}));
        mesh(UNIT.box, M('tape'), world, {p: [TIP - .08, .002, 0], s: [.16, .006, .72], cast: false});
        /* the city: instanced blocks, cars, a street grid on the ground */
        let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        const blocks = []; const PITCH = 26, NB = 34;
        for (let i = -NB / 2; i < NB / 2; i++) for (let j = -NB / 2; j < NB / 2; j++) {
          const cx = i * PITCH + 13, cz = j * PITCH + 13, w = 16 + rnd() * 6, d = 16 + rnd() * 6;
          if (cx > -26 && cx < 14 && Math.abs(cz) < 20) continue;                        /* the tower's own footprint */
          const tall = rnd() < .06 ? 60 + rnd() * 200 : 0, h = tall || 8 + Math.pow(rnd(), 2.2) * 62;
          blocks.push([cx, cz, w, h, d]);
        }
        const city = new T.InstancedMesh(UNIT.box, M('cloth-e', {shade: .95}), blocks.length), tint = ['concrete', 'glass', 'steel', 'cloth-e', 'sky'];
        blocks.forEach((b, i) => { mtx.compose(V3(b[0], -H + b[3] / 2, b[1]), new T.Quaternion(), V3(b[2], b[3], b[4])); city.setMatrixAt(i, mtx); city.setColorAt(i, mats.color(tint[i % tint.length], .7 + .35 * ((i * 7) % 5) / 5)); });
        city.castShadow = false; world.add(city);
        mesh(UNIT.box, M('asphalt', {shade: .55}), world, {p: [0, -H - 1, 0], s: [PITCH * NB + 80, 2, PITCH * NB + 80], cast: false, receive: false});
        const cars = []; for (let i = 0; i < 260; i++) { const onX = rnd() < .5, a = (Math.floor(rnd() * NB) - NB / 2) * PITCH, b = (rnd() - .5) * PITCH * NB; cars.push(onX ? [b, a, 4.4, 2] : [a, b, 2, 4.4]); }
        const carM = M('cloth-e'), carMesh = new T.InstancedMesh(UNIT.box, carM, cars.length), cc = ['cloth-a', 'cloth-c', 'cloth-d', 'lamp', 'cloth-b'];
        cars.forEach((c, i) => { mtx.compose(V3(c[0], -H + 1, c[1]), new T.Quaternion(), V3(c[2], 1.8, c[3])); carMesh.setMatrixAt(i, mtx); carMesh.setColorAt(i, mats.color(cc[i % cc.length])); });
        carMesh.castShadow = false; world.add(carMesh);
        S.anchors.tip = V3(TIP, 0, 0); S.anchors.roof = V3(0, 0, 7); S.anchors.base = V3(0, -H, 7);
        ri = S.renderIn(world, {normal: V3(0, -1, 0), range: [0, H + 4], bandOpacity: .13, threshold: 20});
        /* street grid (always lines) */
        const grid = gridFloor(mats, {size: PITCH * NB, step: PITCH, fade: PITCH * NB * .55, opacity: .9}); grid.position.set(0, -H + .05, 0); world.add(grid); gridMat = grid.material;
        world.traverse(o => { if (o.material) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) clipMat(m, uRw, true); });
        /* the classroom */
        room = new T.Group(); S.add(room);
        const rm = (role, o2) => clipMat(M(role, o2), uRc, false);
        const tile = canvasTexture(mats, 128, 128, (ctx, w, h, pal) => { ctx.fillStyle = hex(pal['cloth-e']); ctx.fillRect(0, 0, w, h); ctx.fillStyle = hex(pal.concrete); ctx.globalAlpha = .5; ctx.fillRect(0, 0, w, 3); ctx.fillRect(0, 0, 3, h); ctx.globalAlpha = 1; });
        tile.tex.wrapS = tile.tex.wrapT = T.RepeatWrapping; tile.tex.repeat.set(70, 70);
        const floorM = clipMat(M('cloth-e', {map: tile.tex}), uRc, false);
        mesh(UNIT.plane, floorM, room, {p: [PX, .004, 0], s: [42, 42, 1], r: [-Math.PI / 2, 0, 0], receive: true, cast: false});
        const tapeM = rm('tape');
        mesh(UNIT.box, tapeM, room, {p: [(TIP - .4) / 2 + .02, .012, -.37], s: [TIP + .4, .008, .07], cast: false}); mesh(UNIT.box, tapeM, room, {p: [(TIP - .4) / 2 + .02, .012, .37], s: [TIP + .4, .008, .07], cast: false});
        mesh(UNIT.box, tapeM, room, {p: [TIP + .0, .012, 0], s: [.07, .008, .8], cast: false}); mesh(UNIT.box, tapeM, room, {p: [-.2, .012, 0], s: [.07, .008, .8], cast: false});
        /* back wall with a board and windows, desks and chairs */
        mesh(UNIT.box, rm('cloth-e', {shade: .96}), room, {p: [PX, 2.1, -9], s: [26, 4.2, .3], receive: true});
        mesh(UNIT.box, rm('board'), room, {p: [PX, 1.9, -8.8], s: [7.2, 1.9, .06], cast: false}); mesh(UNIT.box, rm('wood'), room, {p: [PX, .85, -8.8], s: [7.4, .08, .14], cast: false});
        [-9, -5.4, 5.4, 9].forEach(dx => mesh(UNIT.box, rm('sky', {emissive: 'sky', emissiveIntensity: .25}), room, {p: [PX + dx, 2.5, -8.84], s: [2.2, 1.7, .06], cast: false}));
        const woodM = rm('wood'), legM = rm('steel-dark'), seatM = rm('cloth-f');
        for (const [dz, xs] of [[-3.4, [0, 3.2, 6.4]], [-5.9, [-1.6, 1.6, 4.8, 8]]]) for (const dx of xs) {
          const g = new T.Group(); g.position.set(dx, 0, dz); room.add(g);
          rbox(woodM, g, 1.2, .06, .62, .02, [0, .76, 0]);
          [[-.55, -.26], [.55, -.26], [-.55, .26], [.55, .26]].forEach(([a, b]) => mesh(UNIT.cylLo, legM, g, {p: [a, .37, b], s: [.025, .74, .025]}));
          rbox(seatM, g, .46, .05, .46, .02, [0, .44, .72]); rbox(seatM, g, .46, .36, .05, .02, [0, .72, .95]);
          [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]].forEach(([a, b]) => mesh(UNIT.cylLo, legM, g, {p: [a, .21, .72 + b], s: [.02, .42, .02]}));
        }
        /* the wipe ring (a --render circle at the edge of the classroom) */
        const pts = []; for (let i = 0; i < 96; i++) { const a = i / 96 * TAU; pts.push(V3(Math.cos(a), 0, Math.sin(a))); }
        ringMesh = new T.LineLoop(new T.BufferGeometry().setFromPoints(pts), mats.line('render', {toneMapped: false})); ringMesh.position.set(PX, .03, 0); ringMesh.frustumCulled = false; S.add(ringMesh);
        /* the person at the tip */
        personObj = person(mats, Object.assign({}, opts.person)); pGroup = personObj.group; pGroup.position.set(PX, 0, 0); pGroup.rotation.y = Math.PI / 2; S.add(pGroup);
        pGroup.userData.s = pGroup.scale.x;
        S.anchors.head = (i, out) => personObj.anchor('head', out); S.anchors.top = (i, out) => personObj.anchor('top', out); S.anchors.feet = (i, out) => personObj.anchor('feet', out);
        S.anchors.kneeL = (i, out) => personObj.anchor('kneeL', out); S.anchors.kneeR = (i, out) => personObj.anchor('kneeR', out);
        S.anchors.knee = (i, out) => personObj.anchor(i ? 'kneeR' : 'kneeL', out); S.anchors.ankle = (i, out) => personObj.anchor(i ? 'ankleR' : 'ankleL', out);
        S.anchors.handL = (i, out) => personObj.anchor('handL', out); S.anchors.handR = (i, out) => personObj.anchor('handR', out);
        S.person = personObj;
      },
      camera(p, S, vv) {
        const f = clamp(p.cam, 0, LEDGE_CAMS.length - 1), i = Math.min(LEDGE_CAMS.length - 2, Math.floor(f)), t = sm(f - i), a = LEDGE_CAMS[i], b = LEDGE_CAMS[i + 1];
        const pos = V3(...a.pos).lerp(V3(...b.pos), t), look = V3(...a.look).lerp(V3(...b.look), t), fov = lerp(a.fov, b.fov, t);
        const off = pos.clone().sub(look); off.multiplyScalar(p.zoom || 1);
        const yaw = (p.yaw || 0) + vv.orbit.yaw, pit = (p.pitch || 0) + vv.orbit.pitch;
        off.applyAxisAngle(Y, yaw); const right = V3().crossVectors(off, Y).normalize(); off.applyAxisAngle(right, -pit);
        const cam = S.camera, aspect = vv.cfg.w / vv.cfg.h, k = Math.max(1, (16 / 9) / aspect);
        cam.aspect = aspect; cam.fov = 2 * Math.atan(Math.tan(fov * Math.PI / 360) * k) * 180 / Math.PI;
        cam.position.copy(look).add(off); cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      },
      update(p, S) {
        ri.set(p.real);
        const e = sm(clamp(p.classroom));
        uRc.value = 19 * e; uRw.value = 19 * e + 800 * Math.pow(e, 5);
        world.visible = e < .999; room.visible = e > .001;
        ringMesh.visible = e > .001 && e < .999; ringMesh.scale.set(uRc.value, 1, uRc.value);
        gridMat.opacity = .9 * (1 - .75 * clamp(p.real));
        const pv = sm(clamp(p.person)); pGroup.visible = pv > .01; pGroup.scale.setScalar(Math.max(.001, pGroup.userData.s * pv));
        personObj.set(p);
      }
    });
  }

  /* ================= the VR home =================
     home(v, {labels, icons, summaries, headsetFigure}) → model.  A dark void with a --render grid floor and five curved floating panels on an
     arc around a small clay figure seen from behind (wearing a headset).  It is the agenda (open·6), every part's header and the recap (end).
     labels / icons / summaries default to PARTS / PART_ICONS / PART_SUMMARIES of js/content.js.  Params (Kit3D.params('home', {…})):
       show 0..5     how many panels are visible (a fraction = the next one popping in; glide 0 → 5 for a staggered pop-in, ~0.45 s per panel)
       active −1..4  the panel that comes forward and lights (glides smoothly between panels; −1 = none)
       lit0..lit4    0..1 panels that stay lit without coming forward (the recap: "earlier panels stay lit but step back")
       flip0..flip4  0..1 the panel turns over to its one-line summary face
       cam 0..2      0 = the usual view from behind the figure, 1 = dolly in, 2 = high and wide;  yaw / pitch add to it;  figure 0..1 shows the figure
       dim 0..1      darkens the whole set (the grid and panels fade)
     anchors: panel (i = 0..4: the centre of the panel as it is now), figure, head */
  const HOME_CAMS = [{pos: [0, 3.5, 9.6], look: [0, 1.9, -8], fov: 34}, {pos: [0, 2.9, 6.2], look: [0, 2.7, -8], fov: 36}, {pos: [0, 9.5, 17], look: [0, 1.2, -7], fov: 44}];
  function home(v, opts = {}) {
    const RR = 10.5, A = .3, CY = 3.1, PW = 3.05, PH = 3.95, N = 5;
    const labels = opts.labels || (typeof PARTS !== 'undefined' ? PARTS : ['一', '二', '三', '四', '五']);
    const icons = opts.icons || (typeof PART_ICONS !== 'undefined' ? PART_ICONS : ['headset', 'tv', 'heart-plus', 'eye-ear', 'kid']);
    const sums = opts.summaries || (typeof PART_SUMMARIES !== 'undefined' ? PART_SUMMARIES : labels);
    let panels = [], fig = null, floor = null, glowPool = null, rings = null, stars = null, curved;
    /* a panel surface that curves towards the viewer (+z), centred on the origin: width w, height h, bending radius RR */
    curved = (w, h, seg = 14) => {
      const pos = [], uv = [], idx = [];
      for (let j = 0; j <= 1; j++) for (let i = 0; i <= seg; i++) {
        const t = (i / seg - .5) * w, th = t / RR;
        pos.push(RR * Math.sin(th), (j - .5) * h, RR * (1 - Math.cos(th))); uv.push(i / seg, j);
      }
      for (let i = 0; i < seg; i++) { const a = i, b = i + 1, c = i + seg + 1, d = i + seg + 2; idx.push(a, b, c, b, d, c); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
    };
    return stage(v, {
      fov: 34, near: .1, far: 200, rig: {area: 4, target: [0, 0, 0], key: [2, 8, 6]},
      defaults: DEFAULTS.home,
      tween: {dur: {show: 2.25, active: .9, cam: 1.6, flip0: .8, flip1: .8, flip2: .8, flip3: .8, flip4: .8}, ease: {show: 'linear'}},
      build(S) {
        const mats = S.mats;
        floor = gridFloor(mats, {size: 60, step: 1.5, fade: 22, opacity: .5}); S.add(floor); floor.userData.op0 = .5;
        const poolTex = canvasTexture(mats, 256, 256, (ctx, w, h, pal) => { const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); const c = hex(pal.render); g.addColorStop(0, c + '66'); g.addColorStop(1, c + '00'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); });
        glowPool = new T.Mesh(UNIT.plane, new T.MeshBasicMaterial({map: poolTex.tex, transparent: true, depthWrite: false, toneMapped: false})); glowPool.rotation.x = -Math.PI / 2; glowPool.scale.set(7, 7, 1); glowPool.position.y = .01; S.add(glowPool);
        const ringPts = r => { const a = []; for (let i = 0; i < 80; i++) a.push(V3(Math.cos(i / 80 * TAU) * r, .02, Math.sin(i / 80 * TAU) * r)); return a; };
        rings = [1.25, 2.3].map((r, i) => { const l = new T.LineLoop(new T.BufferGeometry().setFromPoints(ringPts(r)), mats.line('render', {transparent: true, opacity: i ? .3 : .75, toneMapped: false})); S.add(l); return l; });
        /* a sprinkle of far points: the void */
        let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, sp = [];
        for (let i = 0; i < 150; i++) { const a = rnd() * TAU, r = 20 + rnd() * 25; sp.push(Math.cos(a) * r, 2 + rnd() * 22, -Math.abs(Math.sin(a)) * r - 6); }
        const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
        stars = new T.Points(sg, new T.PointsMaterial({size: 2.4, sizeAttenuation: false, transparent: true, opacity: .5, depthWrite: false, toneMapped: false})); S.add(stars);
        mats.hook(p => { stars.material.color.copy(p.muted); });
        /* the figure, from behind */
        const figObj = person(mats, Object.assign({shirt: 'cloth-d', pants: 'cloth-f', skin: 'skin-2'}, opts.figure));
        fig = figObj; figObj.group.rotation.y = Math.PI; figObj.set({headset: 1, smile: .3}); figObj.group.userData.s = figObj.group.scale.x; S.add(figObj.group);
        S.anchors.figure = (i, out) => figObj.anchor('chest', out); S.anchors.head = (i, out) => figObj.anchor('head', out);
        /* panels */
        const geoF = curved(PW, PH), geoB = curved(PW + .22, PH + .22), geoG = curved(PW + .9, PH + .9);
        const faceDraw = (k, back) => (ctx, w, h, pal) => {
          const paper = hex(pal.paper), ink = hex(pal.ink), render = hex(pal.render), line = hex(pal.line);
          ctx.fillStyle = paper; ctx.globalAlpha = .95; ctx.beginPath(); ctx.roundRect(0, 0, w, h, 34); ctx.fill(); ctx.globalAlpha = 1;
          const lum = pal.render.r * .3 + pal.render.g * .59 + pal.render.b * .11, onR = lum > .45 ? '#1A1D47' : '#FFFFFF';
          ctx.fillStyle = render; ctx.beginPath(); ctx.arc(74, 76, 44, 0, TAU); ctx.fill();
          ctx.fillStyle = onR; ctx.font = '900 54px NotoTC, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(k + 1), 74, 80);
          if (!back) {
            if (typeof Kit2D !== 'undefined' && Kit2D.drawIcon) Kit2D.drawIcon(ctx, icons[k], w / 2, 292, 250, ink, pal);
            ctx.fillStyle = ink; let fs = 78; ctx.font = `700 ${fs}px NotoTC, sans-serif`;
            const txt = String(labels[k]); while (ctx.measureText(txt).width > w - 56 && fs > 40) { fs -= 2; ctx.font = `700 ${fs}px NotoTC, sans-serif`; }
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, w / 2, 556);
            ctx.fillStyle = line; ctx.fillRect(w / 2 - 40, 626, 80, 7);
          } else {
            ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            const txt = String(sums[k]); const parts = txt.split(/\n|(?<=[，、；])/);   /* break at \n and after commas */
            const lines = []; parts.forEach(pp => { let t2 = pp; while (t2.length > 6) { lines.push(t2.slice(0, 6)); t2 = t2.slice(6); } if (t2) lines.push(t2); });
            const fs = lines.length > 3 ? 68 : 80; ctx.font = `700 ${fs}px NotoTC, sans-serif`;
            lines.forEach((l, i) => ctx.fillText(l, w / 2, 350 + (i - (lines.length - 1) / 2) * fs * 1.3));
            ctx.strokeStyle = hex(pal.safe); ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(w / 2 - 36, 600); ctx.lineTo(w / 2 - 10, 628); ctx.lineTo(w / 2 + 40, 570); ctx.stroke();
          }
        };
        for (let k = 0; k < N; k++) {
          const phi = (k - 2) * A, g = new T.Group(); g.position.set(RR * Math.sin(phi), CY, -RR * Math.cos(phi)); g.rotation.y = -phi;
          const front = canvasTexture(mats, 560, 700, faceDraw(k, false)), backT = canvasTexture(mats, 560, 700, faceDraw(k, true));
          const faceM = new T.MeshBasicMaterial({map: front.tex, transparent: true, toneMapped: false, depthWrite: false, side: T.DoubleSide});
          const bezM = mats.basic('line', {side: T.DoubleSide}), glowM = mats.glow('render', {opacity: 0, side: T.DoubleSide, toneMapped: false});
          const face = new T.Mesh(geoF, faceM), bez = new T.Mesh(geoB, bezM), gl = new T.Mesh(geoG, glowM);
          face.position.z = .02; bez.position.z = 0; gl.position.z = -.05; face.renderOrder = 3; bez.renderOrder = 2; gl.renderOrder = 1;
          g.add(gl, bez, face); S.add(g);
          panels.push({g, face, faceM, bezM, glowM, front, back: backT, k, phi, base: g.position.clone(), isBack: false});
        }
        S.anchors.panel = (i, out) => panels[clamp(i | 0, 0, N - 1)].g.getWorldPosition(out);
      },
      camera(p, S, vv) {
        const f = clamp(p.cam, 0, HOME_CAMS.length - 1), i = Math.min(HOME_CAMS.length - 2, Math.floor(f)), t = sm(f - i), a = HOME_CAMS[i], b = HOME_CAMS[i + 1];
        const pos = V3(...a.pos).lerp(V3(...b.pos), t), look = V3(...a.look).lerp(V3(...b.look), t), fov = lerp(a.fov, b.fov, t);
        const yaw = (p.yaw || 0) + vv.orbit.yaw, pit = (p.pitch || 0) + vv.orbit.pitch;
        const off = pos.clone().sub(look); off.applyAxisAngle(Y, yaw); const right = V3().crossVectors(off, Y).normalize(); off.applyAxisAngle(right, -pit);
        const cam = S.camera, aspect = vv.cfg.w / vv.cfg.h, k = Math.max(1, (16 / 9) / aspect);
        cam.aspect = aspect; cam.fov = 2 * Math.atan(Math.tan(fov * Math.PI / 360) * k) * 180 / Math.PI;
        cam.position.copy(look).add(off); cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      },
      update(p, S) {
        const dim = 1 - .8 * clamp(p.dim);
        floor.material.opacity = dim; glowPool.material.opacity = dim; rings.forEach(r => { r.visible = dim > .3; });
        fig.group.visible = p.figure > .01; fig.group.scale.setScalar(Math.max(.001, fig.group.userData.s * sm(clamp(p.figure))));
        panels.forEach(pn => {
          const k = pn.k, ap = clamp(p.show - k), pop = ap <= 0 ? 0 : ap >= 1 ? 1 : (1 - Math.pow(1 - ap, 3) + Math.sin(ap * Math.PI) * .12);
          const act = clamp(1 - Math.abs(p.active - k)), lit = Math.max(act, clamp(p['lit' + k])), flip = clamp(p['flip' + k]);
          pn.g.visible = pop > .01;
          const fwd = 3.2 * act, dirv = V3(-Math.sin(pn.phi), 0, Math.cos(pn.phi));
          pn.g.position.copy(pn.base).addScaledVector(dirv, fwd); pn.g.position.y = CY + .25 * act - (1 - pop) * .8;
          const sc = (.55 + .45 * pop) * (1 + .1 * act);
          const fl = Math.abs(Math.cos(Math.PI * flip));
          pn.g.scale.set(sc * Math.max(.02, fl), sc, sc);
          const showBack = flip > .5; if (showBack !== pn.isBack) { pn.isBack = showBack; pn.faceM.map = (showBack ? pn.back : pn.front).tex; pn.faceM.needsUpdate = true; }
          pn.faceM.opacity = (.55 + .45 * Math.max(lit, .35 + .2 * (p.active < -.5 ? 1 : 0))) * pop * dim;
          pn.faceM.color.setScalar(.72 + .28 * Math.max(lit, p.active < -.5 ? .6 : 0));
          pn.bezM.color.copy(S.mats.color('line')).lerp(S.mats.color('render'), lit); pn.bezM.opacity = pop * dim; pn.bezM.transparent = true;
          pn.glowM.opacity = .1 * act * pop * dim;
        });
      }
    });
  }

  return {
    /* stage + params + camera */
    stage, params, placeCamera, prop, stagePoint, TWEEN_PERSON,
    /* builders (take mats) */
    person, headset, hand, brain, cityTexture, renderIn,
    /* models (take the view) */
    ledge, home,
    /* materials, textures, light */
    makeMats, canvasTexture, labelTexture, label, rig, shadowCatcher, gridFloor,
    /* shape helpers */
    roundBox, capsule, lathe, mesh, ball, rbox, placeLimb, ik, UNIT,
    /* numbers */
    clamp, lerp, smooth: sm, DEFAULTS, POSES, hex
  };
})();
