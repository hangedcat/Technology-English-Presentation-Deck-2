'use strict';
/* 單字與術語（3 個 beat）：課本的單字表板（和 KeyPoint 同一張紙）。VOCAB / TERMS 在 js/content.js。
   第 1 個 beat：Vocabulary 1–16；第 2 個：Vocabulary 17–32；第 3 個：Terminology a–k（螢光筆 + 字母） */
section('vocab', NOTES_BY_SECTION.vocab, (b) => {
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const vocabRows = rows => rows.map(([n, w, ipa, pos, zh]) =>
    `<li><span class="n">${n}</span><div class="l1"><b>${esc(w)}</b><i>${esc(ipa)}</i></div><div class="l2"><em>${esc(pos)}</em>${esc(zh)}</div></li>`).join('');
  const termRows = rows => rows.map(([k, en, zh], i) =>
    `<li><span class="n">${k}</span><div class="l1"><b style="--md:${(.15 + i * .08).toFixed(2)}s">${esc(en)}</b></div><div class="l2">${esc(zh)}</div></li>`).join('');
  const half = (rows, a, c) => `<ol>${vocabRows(rows.slice(a, a + 8))}</ol><ol>${vocabRows(rows.slice(a + 8, c))}</ol>`;
  const d = document.createElement('div');
  d.className = 'vb';
  d.innerHTML =
    `<div class="vb-head"><h2 class="t0">Vocabulary <span>1–16</span></h2><small>${esc(UNIT)}</small></div>` +
    `<div class="vb-set s0">${half(VOCAB, 0, 16)}</div>` +
    `<div class="vb-set s1">${half(VOCAB, 16, 32)}</div>` +
    `<div class="vb-set terms s2"><ol>${termRows(TERMS.slice(0, 6))}</ol><ol>${termRows(TERMS.slice(6))}</ol></div>`;
  const heads = ['Vocabulary <span>1–16</span>', 'Vocabulary <span>17–32</span>', 'Terminology <span>a–k</span>'];
  const sets = [...d.querySelectorAll('.vb-set')], h2 = d.querySelector('h2');
  panel(d, beat => beat >= b && beat < b + 3, beat => {
    sets.forEach((s, i) => s.classList.toggle('on', beat === b + i));
    const k = Math.max(0, Math.min(2, beat - b)); if (beat >= b && h2.dataset.k !== String(k)) { h2.dataset.k = k; h2.innerHTML = heads[k]; }
  });
});
