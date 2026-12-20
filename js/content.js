'use strict';
/* =====================================================================
   這裡是可以直接修改的文字內容（組別、組員、課本重點、單字）。
   改完存檔，重新整理瀏覽器（F5）就會更新。講稿不在這裡：講稿在 docs/script.txt，
   改完要執行 python tools/make_notes.py 才會更新 js/notes.js。
   ===================================================================== */
const GROUP = '第七組';
const UNIT = 'Unit 24 · Virtual Reality';
/* 報告人姓名：寫在引號裡，封面和結尾會顯示；留空就不顯示 */
const PRESENTER = '';
/* 組員：[姓名, 學號]。這份名單是從上一份簡報（CAD/CAE/CAM）複製來的，報告前請確認有沒有要改！ */
const MEMBERS = [['王豐盈', 'W1134171036'], ['黃俊瑋', 'W1134171034'], ['周俊良', 'W1134171022'], ['郭登揚', 'W1134171020']];

/* 五個部分：VR 首頁（議程、每一部分的標題、結語的複習）會用到。
   PARTS = 每一片的標題；PART_ICONS = 每一片的圖示（見 docs/KIT.md 的 Kit2D 圖示清單）；PART_SUMMARIES = 結語複習時翻過來的一句話。 */
const PARTS = ['什麼是 VR', '從科幻到真實', 'VR 幫人治病', '騙過哪些感官', '小朋友能玩嗎'];
const PART_ICONS = ['headset', 'tv', 'heart-plus', 'eye-ear', 'kid'];
const PART_SUMMARIES = ['電腦做的、可以互動', '從科幻\n到買得到', '克服害怕\n和創傷', '最會騙\n眼睛和耳朵', '小孩用\n要更小心'];   /* \n = 換行的位置 */

/* 課本重點（每個部分最後一頁「課本」）。
   segs = 課本的句子，一個元素 = 按一下（要和 docs/script.txt 裡的引號句一模一樣，只是去掉最外面的引號）；
   marks = 要標記的字：t = 句子裡的字（要完全一樣），m = 數字（單字，綠色 + 上標）或字母（術語，螢光筆 + 字母），要和課本最後的單字表一致；
   bold = 要加粗的片段；
   zh = 每一句的中文翻譯（並排顯示在右邊，一個元素對一個 segs），Part 1–4 取自課本的中文翻譯，Part 5 的課本翻譯沒有這段，是自己翻的。 */
const KEYPOINTS = [
  {part: 1, segs: [
        "Due to the restrictions in technologies, it is currently very difficult to construct a high-fidelity virtual reality environment.",
        "However, those restrictions will be removed in the long run as processor, imaging and data communication technologies become more powerful and cost-effective."
      ],
    zh: [
        "由於技術限制，目前還很難建構一個虛擬高傳真環境。",
        "然而，未來當處理器、影像及數據通訊技術功能變得強大又省錢後，這些限制終將被解除。"
      ],
    marks: [{t: 'high-fidelity', m: 'd'}], bold: ['processor, imaging and data communication', 'cost-effective']},
  {part: 2, segs: [
        "The VR research boom of the 1990s was motivated partially by the book Virtual Reality by Howard Rheingold. The book attempted to demystify the heretofore niche area, making it more accessible to less technical researchers and enthusiasts."
      ],
    zh: [
        "虛擬實境研究在 1990 年代澎湃發展，部分是歸功於 Howard Rheingold 所寫的虛擬實境一書，這本書嘗試將在此之前此領域利基處的神祕面紗除去，以讓較低技術層次研究人員與熱衷者能夠接觸到它。"
      ],
    marks: [{t: 'demystify', m: 6}, {t: 'heretofore', m: 7}, {t: 'niche', m: 8}, {t: 'enthusiasts', m: 9}], bold: ['the book Virtual Reality by Howard Rheingold']},
  {part: 3, segs: [
        "A recent research project is being conducted by the US Navy to use a much more complex simulation to immerse veterans suffering from PTSD in virtual environments of urban combat settings.",
        "Much as in the treatment of phobias, exposure to the subject of the trauma or fear seems to lead to desensitization and a significant reduction in symptoms."
      ],
    zh: [
        "美國海軍最近執行了一項研究計畫，使用較複雜的模擬，將有後創傷症候群的退伍軍人，置身於一虛擬的都市作戰場景。",
        "與治療恐懼症很像的是，把有創傷或恐懼的受測者暴露於虛擬實境中，有除去敏感性及顯著減輕症狀的效果。"
      ],
    marks: [{t: 'veterans', m: 15}, {t: 'phobias', m: 13}, {t: 'desensitization', m: 18}], bold: ['a significant reduction in symptoms']},
  {part: 4, segs: [
        "Due to the technical limitations, sight and sound are the only two senses that can be duplicated almost flawlessly today."
      ],
    zh: [
        "由於技術限制，現在影像及聲音是僅有二種可以幾乎完美複製的感覺。"
      ],
    marks: [{t: 'flawlessly', m: 19}], bold: ['sight and sound']},
  {part: 5, segs: [
        "Excessive usage of immersive technology that has very salient sensory features may compromise children's ability to maintain the rules of the physical world,",
        "particularly when wearing a VR headset that blocks out the location of objects in the physical world."
      ],
    zh: [
        "過度使用具有非常顯著感官特徵的沉浸式技術，可能會損害兒童維持物理世界規則的能力，",
        "尤其是在戴著會遮住物理世界中物體位置的 VR 頭戴裝置時。"
      ],
    marks: [{t: 'immersive technology', m: 'j'}, {t: 'headset', m: 26}], bold: ['blocks out the location of objects']}
];

/* 課本最後的單字表（從 docs/textbook.txt 轉出來，已校對）：VOCAB = [編號, 單字, 音標, 詞性, 中文]；TERMS = [字母, 術語, 中文] */
const VOCAB = [
  [1,"stereoscopic","[ˌstɛrɪəˈskɑpɪk]","adj","立體的"],
  [2,"artifact","[ˈɑrtɪˌfækt]","n","人工製品；人造品"],
  [3,"treadmill","[ˈtrɛdˌmɪl]","n","跑步機"],
  [4,"scenario","[sɪˈnɛrɪˌo]","n","情節、情境"],
  [5,"holo","[ˈhɑlə]","pref","表示「完全」"],
  [6,"demystify","[diˈmɪstɪfaɪ]","v","除去…中的神秘"],
  [7,"heretofore","[ˌhɪrtəˈfor]","adv","直到此時，在這以前"],
  [8,"niche","[nɪtʃ]","adj / n","合適的；利基"],
  [9,"enthusiast","[ɪnˈθjuzɪˌæst]","n","狂熱者"],
  [10,"aural","[ˈɔrəl]","adj","聽覺的"],
  [11,"therapeutic","[ˌθɛrəˈpjutɪk]","adj","治療的；有療效的"],
  [12,"therapy","[ˈθɛrəpɪ]","n","治療，療法"],
  [13,"phobia","[ˈfobɪə]","n","恐懼症"],
  [14,"traumatic","[trɔˈmætɪk]","adj / n","外傷的、創傷的；外傷藥"],
  [15,"veteran","[ˈvɛtərən]","n","退役軍人"],
  [16,"simulacrum","[ˌsɪmjəˈlekrəm]","n","幻影；假象"],
  [17,"limbic","[ˈlɪmbɪk]","adj","邊的（邊緣系統）"],
  [18,"desensitization","[diˌsɛnsətəˈzeʃən]","n","脫敏；脫敏療法"],
  [19,"flawlessly","[ˈflɔlɪslɪ]","adv","無瑕疵地"],
  [20,"odor","[ˈodɚ]","n","氣味"],
  [21,"capsule","[ˈkæpsl]","n","小容器、膠囊"],
  [22,"cordite","[ˈkɔrdaɪt]","n","無煙火藥"],
  [23,"realm","[rɛlm]","n","領域、範圍"],
  [24,"vivid","[ˈvɪvɪd]","adj","鮮明的、生動的"],
  [25,"non-invasive","[nɑnɪnˈvesɪv]","adj","非侵入性的"],
  [26,"headset","[ˈhɛdˌsɛt]","n","頭戴裝置，耳機"],
  [27,"literature","[ˈlɪtərətʃɚ]","n","文獻"],
  [28,"cognitive","[ˈkɑgnətɪv]","adj","認知的"],
  [29,"porn","[pɔrn]","n","色情描寫（pornography之通俗縮寫）"],
  [30,"arousal","[əˈraʊzl]","n","喚起、覺醒、激勵"],
  [31,"hostile","[ˈhɑstɪl]","adj","有敵意的、不友善的"],
  [32,"participant","[pɑrˈtɪsəpənt]","n","參與者"]
];
const TERMS = [
  ["a","multi-modal","多種型式的"],
  ["b","wired glove","線控手套"],
  ["c","omni-directional","全方位的"],
  ["d","high-fidelity","高傳真"],
  ["e","head mounted display (HMD)","頭戴顯示器"],
  ["f","counterintuitive","與直覺相反的"],
  ["g","gasoline fume","（汽）油氣"],
  ["h","code of ethical conduct","倫理行為規範（準則）"],
  ["i","media violence","媒體暴力"],
  ["j","immersive technology","沉浸式技術"],
  ["k","multisensory experience","多重感官經驗"]
];
