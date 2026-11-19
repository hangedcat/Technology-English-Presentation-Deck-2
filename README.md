# 虛擬實境 Virtual Reality｜第七組 · Unit 24 簡報

英文課的小組報告（中文口說）。一個點擊 = 一個 beat，共 124 個 beat。畫面是 16:9（1600 × 900）的 HTML 簡報，
用 three.js 做 3D，不需要網路，也不需要安裝任何東西。

## 怎麼開

直接用 Chrome 或 Edge 雙擊 `index.html` 就會開（`file://` 就能跑，沒有 CDN、沒有伺服器）。
第一次開會先載入字型，等一下下畫面就會出來。

## 按鍵

| 按鍵 | 功能 |
|---|---|
| → ／ 空白鍵 ／ Enter ／ 滑鼠左鍵 | 下一步 |
| ← ／ 滑鼠右鍵 | 上一步（會完整回到上一個畫面） |
| N | 顯示／隱藏講稿 |
| P | 開講者視窗（現在這句、下一句、計時、時鐘；兩個視窗的按鍵都能翻頁） |
| F | 全螢幕 |
| T | 夜晚／白天 切換（預設是夜晚，深群青色） |
| Home ／ End | 第一頁／最後一頁 |
| 網址後面加 `#數字` | 直接跳到那一步，例如 `index.html#48` |
| 網址加 `?still` | 每一步都直接顯示結束畫面、沒有動畫（截圖用） |

在 3D 畫面上按住滑鼠拖曳，可以轉動那個 3D 物件（換下一段就會歸位）。

## 要改什麼、去哪裡改

* **組員名單、報告人姓名、課本重點的句子、單字表**：改 `js/content.js`（裡面有中文說明）。
  * `MEMBERS`：組員 `[姓名, 學號]`。這份名單是從上一份簡報複製來的，**報告前請確認有沒有要改**。
  * `PRESENTER`：報告人姓名，寫在引號裡；留空就不顯示。
  * `KEYPOINTS`：每個部分最後那一頁「課本重點」的英文句子，以及要標記的字（綠色單字、螢光筆術語）和要加粗的片段。
    句子要和講稿 `docs/script.txt` 裡的引號句一模一樣。
  * `VOCAB` / `TERMS`：單字與術語（從 `docs/textbook.txt` 轉出來，已校對）。
  * `PARTS` / `PART_SUMMARIES`：五個部分的標題，和結語複習時翻過來的一句話。
  改完存檔，重新整理瀏覽器（F5）就會更新。
* **講稿（每個 beat 要講的話）**：講稿在 `docs/script.txt`，一行 = 按一下。`js/notes.js` 是**自動產生**的，不要手改。
  改完講稿後在這個資料夾執行：`python tools/make_notes.py`。
  每個部分的 beat 數 = 它的講稿行數，所以不要隨便增減行數（畫面是照 beat 排的）。
* **每一段的畫面**：`scenes/<段落>.js`（`title`、`open`、`p1`、`p1b`、`p2`、`p3`、`p4`、`p5`、`vocab`、`end`）。
  畫面用的零件（圖示、3D 人物、頭戴裝置、VR 首頁、課本頁）在 `docs/KIT.md`。

## 檢查

```
node tools/check.cjs                                  # 講稿、字型、beat 數、沒有網路請求、WebGL 數量（全部 124 步）
node tools/shot.cjs sheet docs/shots/x.jpg 0 1 2 3    # 截圖拼成一張
node tools/shot.cjs idle 0 1 2                        # 不按鍵時畫面不會自己動
node tools/shot.cjs walk 0 7                          # 一步一步按，每一步都要停下來；再按 ← 退回，畫面要一樣
```
（需要 Node.js 和 Chrome；截圖工具用 npx 快取裡的 puppeteer-core。）

## 資料夾

```
index.html            開這個
css/                  deck.css（顏色、字型、動畫）、panels.css（課本頁、單字板）
js/                   engine.js、three-view.js（共用一個 WebGL）、kit2d.js、kit3d.js、home.js、keypoint.js、content.js、notes.js
scenes/               每個段落的畫面
lib/three.min.js      three.js（本機副本）
assets/img/           簡報用的照片（Doctor Who、刀劍神域，只用在 p2）
assets/fonts/         Noto Sans TC、Noto Serif、Cubic 11（都是 SIL OFL，授權檔在同一個資料夾）
docs/                 BRIEF.md、STORYBOARD.md、script.txt、textbook.txt、KIT.md、shots/
tools/                check.cjs、shot.cjs、verify.cjs、gallery.html、make_notes.py、make_fonts.py
```

`docs/` 和 `tools/` 是開發用的檔案（講稿原稿、截圖、檢查工具），只留在這台電腦，`.gitignore` 不會把它們放上 GitHub。
GitHub 上只有簡報需要的檔案：`index.html`、`css/`、`js/`、`scenes/`、`lib/`、`assets/`（字型的授權檔要跟字型放在一起）。

## 字型

Noto Sans TC（`NotoTC`，中文）、Noto Serif（`SerifEN`，英文句子與音標；Source Serif 4 缺少部分音標字母，所以改用 Noto Serif）、
Cubic 11（`Pixel`，只用在頭盔裡的 HUD 小字）。已經切成子集：只留簡報用到的字，加上所有 Big5 常用字（第一級），
所以之後自己改字也夠用；真的有少見字會自動用系統的中文字型。重新切字型：`python -I tools/make_fonts.py <原始字型資料夾>`。
