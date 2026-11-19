'use strict';
/* =====================================================================
   Home — scene-level helpers over Kit3D.home (the VR home).  One global: Home.  Documented in docs/KIT.md.
     Home.header(b, k, title, sub)  the header of part k (k = 1..5): the full-stage VR home with panel k lit, plus the SVG title 「Part k · title」
                                    and, if sub is given, a small tag under it.  Occupies beat b only.  Returns {view, title}.
     Home.agenda(b)                 open·6: the five panels pop in left to right, 0.45 s apart.  Occupies beat b only.  Returns {view}.
   The end section drives Kit3D.home directly (see KIT.md) for the recap.
   ===================================================================== */
const Home = (() => {
  const full = {x: 0, y: 0, w: 1600, h: 900};
  /* a title block at the top of the stage, drawn above the 3D */
  function heading(b, str, sub, size = 84, y = 92) {
    const g = item({from: b, to: b + 1, top: true, delay: 350, cls: 'fade'});
    text(g, str, {x: 800, y, size, weight: 900, fill: C.ink});
    if (sub) tag(g, sub, C.render, {x: 800, y: y + 70, size: 30});
    return g;
  }
  /* headers: the 3D sits a little lower and smaller than the full stage, so the panel that comes forward clears the title */
  const low = {x: 0, y: 96, w: 1600, h: 804};
  function header(b, k, title, sub) {
    const view = view3d(Object.assign({}, low, {from: b, to: b + 1,
      model: v => Kit3D.home(v),
      at: bt => Kit3D.params('home', {show: 5, active: bt >= b ? k - 1 : -1})}));
    const t = heading(b, `Part ${k} · ${title}`, sub, 76, 80);
    return {view, title: t};
  }
  function agenda(b) {
    const view = view3d(Object.assign({}, full, {from: b, to: b + 1,
      model: v => Kit3D.home(v),
      at: bt => Kit3D.params('home', {show: bt >= b ? 5 : 0})}));
    heading(b, '今天的五個部分', null, 72);
    return {view};
  }
  return {header, agenda};
})();
