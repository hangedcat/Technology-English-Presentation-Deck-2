'use strict';
/* 封面：左邊標題，右邊一副 VR 頭戴裝置浮在 --render 網格地板上，掃描線切過它的一半（下半實體、上半線框） */
section('title', NOTES_BY_SECTION.title, (b) => {
  /* ---- right half: the headset (3D) ---- */
  const view = view3d({x: 700, y: 30, w: 880, h: 840, from: b, to: b + 1,
    model: v => {
      let ri, hs, rig2;
      return Kit3D.stage(v, {
        fov: 30, rig: {area: 3, target: [0, .4, 0], key: [3, 6, 5]},
        defaults: {yaw: .62, pitch: -.03, dist: 4.5, ty: 1.12, tx: -.1, tx: .0},
        build(S) {
          const city = Kit3D.cityTexture(S.mats);
          hs = Kit3D.headset(S.mats, {visorTexture: city.tex, glow: .35});
          const holder = new S.T.Group(); holder.add(hs.group); holder.scale.setScalar(3.5); holder.position.set(0, 1.05, 0); S.add(holder);
          S.add(Kit3D.gridFloor(S.mats, {size: 22, step: .5, fade: 6.2}));
          Kit3D.shadowCatcher(S.scene, 8, .35);
          ri = S.renderIn(holder, {range: [1.05 - .5, 1.05 + .5], bandOpacity: .07, threshold: 40, bandSize: .78});
        },
        update(p) { ri.set(p.real); }
      });
    },
    at: () => Kit3D.params({real: .66})});

  /* ---- left column ---- */
  const g = item({from: b, to: b + 1, cls: 'fade'});
  text(g, UNIT.replace('Unit 24 · Virtual Reality', 'Unit 24 · English Presentation'), {x: 112, y: 206, size: 28, fill: C.muted, anchor: 'start', font: 'en', italic: true, weight: 500});
  text(g, '虛擬實境', {x: 100, y: 334, size: 172, weight: 900, fill: C.ink, anchor: 'start'});
  text(g, 'Virtual Reality', {x: 112, y: 500, size: 68, fill: C.ink, anchor: 'start', font: 'en', italic: true, weight: 500});
  /* the --render scan line under the headline */
  paint(el('path', {d: 'M112 556H690'}, g), {stroke: C.render, w: 6});
  paint(el('circle', {cx: 690, cy: 556, r: 11}, g), {fill: C.render});
  paint(el('path', {d: 'M112 556H300'}, g), {stroke: C.render, w: 14});
  /* bottom-left: group, members, date */
  text(g, GROUP, {x: 112, y: 680, size: 50, weight: 900, fill: C.render, anchor: 'start'});
  /* members: name with 學號 under it, one column each */
  MEMBERS.forEach(([name, id], i) => {
    const x = 112 + i * 190;
    text(g, name, {x, y: 748, size: 36, weight: 700, fill: C.ink, anchor: 'start'});
    if (id) text(g, id, {x, y: 786, size: 24, fill: C.muted, anchor: 'start', font: 'en', weight: 500});
  });
  const d = new Date();
  const day = `${d.getFullYear()} · ${String(d.getMonth() + 1).padStart(2, '0')} · ${String(d.getDate()).padStart(2, '0')}`;
  text(g, day + (PRESENTER ? '　｜　報告：' + PRESENTER : ''), {x: 112, y: 842, size: 26, fill: C.muted, anchor: 'start', font: 'en', weight: 500});
});
