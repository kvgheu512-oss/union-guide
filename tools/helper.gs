/* 高榮企業工會 · 「工會小幫手」側邊視窗（把使用者當小白：一步一步、按鈕帶路、不用切來切去）
   會在試算表右邊開一個視窗，隨著你切換分頁，自動提示「現在這一頁要做什麼」。 */

var 程式版本_ = "2026121902";
var 小幫手_網站_ = "https://kvgheu512-oss.github.io/union-guide/";

function onOpen() {
  var ui = SpreadsheetApp.getUi();
  ui.createMenu("🧾 工會小幫手 v" + 程式版本_)
    .addItem("📖 開啟小幫手（一步一步教你）", "開啟小幫手")
    .addSeparator()
    .addItem("🆕 啟用欠繳催繳／退會結算", "啟用進階功能")
    .addItem("🏦 郵局明細轉入銀行入帳", "郵局明細轉入銀行入帳")
    .addItem("🔎 解析檢查（郵局暫存判讀對不對）", "解析檢查")
    .addItem("🧮 手動對帳→對帳解析（趕開收據用）", "對帳解析")
    .addItem("✅ 套用對帳解析（寫進繳費明細）", "套用對帳解析")
    .addItem("🔢 建立工會會員編號＋會員類別", "建立工會會員編號")
    .addItem("⚡ 銀行入帳 vs 手動對帳（一次對完）", "銀行對手動對帳")
    .addItem("✅ 對帳總覽（三重校對：手搓帳＋收據依據＋銀行＋會員，一鍵）", "三重校對")
    .addItem("🔎 雙重對帳（手動 vs 自動）", "雙重對帳")
    .addItem("🏦 對帳表 vs 銀行（逐人）", "對帳表對銀行逐人")
    .addItem("👥 對帳表 vs 有效會員名單", "對帳表對有效會員")
    .addItem("📌 記住對帳總覽認不出的入帳（填了員編的）", "記住對帳總覽員編")
    .addItem("📊 建立預算分頁（並在日記簿加「預算科目」欄）", "建立預算分頁")
    .addItem("🗓 校正繳費日期（預覽，不改資料）", "校正繳費日期預覽")
    .addItem("✅ 套用繳費日期校正", "套用繳費日期校正")
    .addItem("🧩 手動對帳→帳號對照建議", "帳號對照建議")
    .addItem("✅ 套用帳號對照建議", "套用帳號對照建議")
    .addItem("🔗 入帳對應（建議）", "入帳對應")
    .addItem("⚡ 一鍵確認可信的入帳", "一鍵確認可信入帳")
    .addItem("✅ 套用已確認的入帳對應", "入帳對應套用")
    .addItem("📧 檢查會員 Email（開收據前）", "Email檢查")
    .addItem("📧 Email 與原始名單比對（防貼錯）", "Email對照比對")
    .addItem("🧾 產生待開收據清單", "產生待開收據清單")
    .addItem("🎗 產生待開贊助收據清單（公職）", "產生待開贊助收據清單")
    .addItem("📝 收據編號回填", "收據編號回填")
    .addItem("📥 從「暫存」匯入繳費（●★8~12）", "匯入舊表繳費")
    .addItem("📋 建立「未入會名單」（招募用）", "建立未入會名單")
    .addItem("🔢 產生繳費代碼（會員編號）＋LINE通知", "產生繳費代碼")
    .addItem("📑 建立年度決算草稿（五張報表底稿）", "建立年度決算草稿")
    .addItem("🧹 清掉一次性分頁（Email檢查／比對／解析檢查…）", "清除一次性分頁")
    .addItem("🧹 清掉範例資料", "清除範例資料")
    .addItem("🔍 檢查目前這一頁", "檢查目前分頁")
    .addSeparator()
    .addItem("🔒 套用權限分工（會長／理事長用）", "套用權限")
    .addItem("💾 安裝每月自動備份", "安裝月結備份")
    .addToUi();
  try { 開啟小幫手(); } catch (e) {}
}

function 開啟小幫手() {
  var html = HtmlService.createHtmlOutput(小幫手HTML_()).setTitle("🧾 工會小幫手");
  SpreadsheetApp.getUi().showSidebar(html);
}

/* 唯讀判斷：登入者 Email 等於「設定」B9（監事）→ 視為唯讀；理事長（B10）與總務同權限可編輯。抓不到 Email 時視為可編輯（不誤擋）。 */
function 唯讀_() {
  try {
    var me = String(Session.getActiveUser().getEmail() || "").trim().toLowerCase(); if (!me) return false;
    var G = SpreadsheetApp.getActive().getSheetByName("設定"); if (!G) return false;
    var sup = String(G.getRange("B9").getValue()).trim().toLowerCase();
    return me === sup;
  } catch (e) { return false; }
}
function 僅限編輯者_() { if (唯讀_()) throw new Error("你的帳號是唯讀／稽核，這個動作只有總務可以做。"); }

function 小幫手_目前分頁() { return SpreadsheetApp.getActiveSheet().getName(); }

function 小幫手_前往(name, a1) {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(name);
  if (!sh) return "找不到分頁「" + name + "」（可能還沒建立）";
  ss.setActiveSheet(sh); sh.getRange(a1 || "A1").activate(); return "ok";
}

/* 只清掉「範例」那幾列的資料（不刪列，所以不會弄壞公式）。 */
function 小幫手_清範例() {
  僅限編輯者_();
  var ss = SpreadsheetApp.getActive(), n = 0;
  function sweep(name, markCol, firstCol, lastCol, uncheckCols, firstOnly) {
    var sh = ss.getSheetByName(name); if (!sh) return;
    var last = Math.min(sh.getLastRow(), 5000); if (last < 2) return;
    var marks = sh.getRange(2, markCol, last - 1, 1).getValues();
    var firsts = sh.getRange(2, firstCol, last - 1, 1).getValues();
    for (var i = 0; i < marks.length; i++) {
      if ((!firstOnly && String(marks[i][0]).indexOf("範例") >= 0) || String(firsts[i][0]).indexOf("範例") === 0) {
        sh.getRange(i + 2, firstCol, 1, lastCol - firstCol + 1).clearContent(); n++;
        (uncheckCols || []).forEach(function (c) { sh.getRange(i + 2, c).setValue(false); });
      }
    }
  }
  var mSh = ss.getSheetByName("會員主檔"), mo = mSh ? 會員偏移_(mSh) : 0;
  sweep("會員主檔", 11 + mo, 1 + mo, 9 + mo, null, true);  // 只認「員編」以「範例」開頭，避免備註欄殘留的「範例」字樣誤清真實會員          // 備註(K) 或 員編(A) 含「範例」→ 清 A~I
  sweep("繳費明細", 13, 3, 13);          // 備註(M) 或 員編(C) → 清 C~M 與 A、B
  var d = ss.getSheetByName("繳費明細");
  if (d) { var last = Math.min(d.getLastRow(), 5000); if (last >= 2) { var m = d.getRange(2, 1, last - 1, 13).getValues(); for (var i = 0; i < m.length; i++) { if (String(m[i][12]).indexOf("範例") >= 0 || String(m[i][2]).indexOf("範例") === 0) d.getRange(i + 2, 1, 1, 13).clearContent(); } } }
  sweep("收支日記簿", 19, 1, 19, [15, 16, 17]);
  return n;
}
function 清除範例資料() {
  if (唯讀_()) { SpreadsheetApp.getUi().alert("你的帳號是唯讀／稽核，這個動作只有總務可以做。"); return; }
  var n = 小幫手_清範例();
  SpreadsheetApp.getUi().alert(n > 0 ? "✅ 已清掉範例資料。現在可以貼上你們的真實資料了。" : "沒有找到範例資料（可能已經清過了）。");
}

/* 用白話檢查「目前這一頁」。回傳 [{ok:true/false, text:"…"}] */
function 小幫手_檢查() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getActiveSheet(), name = sh.getName(), out = [];
  function add(ok, t) { out.push({ ok: ok, text: t }); }
  function col(sheet, c, n) { var last = Math.min(sheet.getLastRow(), 5000); return last < 2 ? [] : sheet.getRange(2, c, last - 1, n || 1).getValues(); }
  function filled(v) { return String(v).trim() !== ""; }
  if (name === "會員主檔") {
    var mo = 會員偏移_(sh), r = col(sh, 1 + mo, 9).filter(function (x) { return filled(x[0]) || filled(x[1]); });
    add(r.length > 0, "目前有 " + r.length + " 位會員。");
    var noName = r.filter(function (x) { return !filled(x[1]); }).length, noId = r.filter(function (x) { return !filled(x[0]); }).length;
    add(noName === 0, noName ? "有 " + noName + " 列「沒有姓名」，請補上。" : "每位都有姓名。");
    add(noId === 0, noId ? "有 " + noId + " 列「沒有員編」，請補上（同名的人靠員編分辨）。" : "每位都有員編。");
    var seen = {}, dup = []; r.forEach(function (x) { var k = String(x[0]).trim(); if (!k) return; if (seen[k]) dup.push(k); seen[k] = 1; });
    add(dup.length === 0, dup.length ? "員編重複：" + dup.slice(0, 5).join("、") + "。同一個員編不該出現兩次。" : "沒有重複的員編。");
    var bad = r.filter(function (x) { return filled(x[5]) && !(x[5] instanceof Date); }).length;
    add(bad === 0, bad ? "有 " + bad + " 列的「入會日期」不是日期格式（應像 2026-11-05）。" : "入會日期格式正常。");
  } else if (name === "繳費明細") {
    var ids = {}; (function () { var M0 = ss.getSheetByName("會員主檔") || sh; return col(M0, 1 + 會員偏移_(M0)); })().forEach(function (x) { ids[String(x[0]).trim()] = 1; });
    var rows = col(sh, 1, 13).filter(function (x) { return filled(x[2]) || filled(x[3]); });
    add(rows.length > 0, "目前有 " + rows.length + " 列繳費項目。");
    var miss = rows.filter(function (x) { return filled(x[2]) && !ids[String(x[2]).trim()]; });
    add(miss.length === 0, miss.length ? "有 " + miss.length + " 列的員編不在「會員主檔」：" + miss.slice(0, 4).map(function (x) { return x[2]; }).join("、") + "…（那一格會標紅）。請先把這些人加進會員主檔。" : "所有員編都在會員主檔裡。");
    var noRef = rows.filter(function (x) { return !filled(x[0]) && String(x[9]) !== "現金"; }).length;
    add(noRef === 0, noRef ? "有 " + noRef + " 列「入帳核對碼」是空的（非現金的繳費都需要）。可回「收款匯入」頁，先貼郵局入帳明細再轉長表。" : "入帳核對碼都有。");
    var noAmt = rows.filter(function (x) { return !(Number(x[8]) > 0); }).length;
    add(noAmt === 0, noAmt ? "有 " + noAmt + " 列的「應收金額」不是數字。" : "應收金額都正常。");
    var noSt = rows.filter(function (x) { return !filled(x[11]); }).length;
    add(noSt === 0, noSt ? "有 " + noSt + " 列沒有選「狀態」。" : "狀態都有選。");
  } else if (name === "銀行入帳") {
    var b = col(sh, 1, 8).filter(function (x) { return filled(x[0]) || filled(x[1]); });
    add(b.length > 0, "目前有 " + b.length + " 筆入帳。");
    var ok = b.filter(function (x) { return String(x[7]).indexOf("相符") >= 0; }).length, diff = b.filter(function (x) { return String(x[7]).indexOf("差額") >= 0; }).length, none = b.filter(function (x) { return String(x[7]).indexOf("找不到") >= 0; }).length;
    add(true, "✅ 相符 " + ok + " 筆");
    add(diff === 0, diff ? "⚠ 有差額 " + diff + " 筆：多繳或少繳，請查是哪位會員。" : "沒有差額。");
    add(none === 0, none ? "❌ 找不到對應明細 " + none + " 筆：可能漏登、別人代匯，或核對碼不同。" : "每一筆入帳都找得到對應的繳費項目。");
    var badDate = b.filter(function (x) { return filled(x[0]) && !/^\d{3}\/\d{1,2}\/\d{1,2}$/.test(String(x[0]).trim()); }).length;
    add(badDate === 0, badDate ? "有 " + badDate + " 列「入帳日期」格式不是 115/11/05 這種樣子，核對碼會算錯。" : "入帳日期格式正常。");
  } else if (name === "收支日記簿") {
    var j = col(sh, 1, 21).filter(function (x) { return filled(x[0]); });
    add(j.length > 0, "目前有 " + j.length + " 筆帳。");
    var flag = j.filter(function (x) { return filled(x[20]); });
    add(flag.length === 0, flag.length ? "有 " + flag.length + " 筆有問題（最右邊「法遵檢核」欄有字，會標紅）。例如：" + String(flag[0][20]) : "每一筆都通過檢核。");
    var noSub = j.filter(function (x) { return !filled(x[4]); }).length;
    add(noSub === 0, noSub ? "有 " + noSub + " 筆還沒選「會計科目」。" : "會計科目都有選。");
  } else if (name === "對帳檢查") {
    var v = sh.getRange("B2:B8").getValues().map(function (x) { return Number(x[0]) || 0; }), sum = v.reduce(function (a, b2) { return a + b2; }, 0);
    add(sum === 0, sum === 0 ? "全部是 0，沒有異常。" : "共有 " + sum + " 項要處理，數字不是 0 的那幾列，看右邊「怎麼處理」。");
  } else {
    add(true, "這一頁不需要輸入，也沒有要檢查的東西。");
  }
  return out;
}
function 檢查目前分頁() {
  var r = 小幫手_檢查(), msg = r.map(function (x) { return (x.ok ? "✅ " : "⚠️ ") + x.text; }).join("\n");
  SpreadsheetApp.getUi().alert("檢查「" + SpreadsheetApp.getActiveSheet().getName() + "」\n\n" + msg);
}

function 小幫手HTML_() {
  return `<!DOCTYPE html><html><head><base target="_blank"><meta charset="utf-8"><style>
  body{font-family:'Noto Sans TC','Microsoft JhengHei',Arial,sans-serif;font-size:14px;line-height:1.7;margin:0;padding:10px;color:#1a1a1a;background:#f4f6fa}
  h1{font-size:16px;margin:0 0 6px}
  #top{position:sticky;top:0;z-index:5;background:#f4f6fa;padding-bottom:4px}
  .now{background:#1A3A6B;color:#fff;border-radius:10px;padding:8px 10px;margin-bottom:8px;font-size:13px}
  .card{background:#fff;border:1px solid #d8e0ec;border-radius:12px;padding:9px 10px;margin-bottom:8px}
  .card.hl{border:2px solid #B7860B;background:#FFFCF0}
  .card h2{font-size:14.5px;margin:0 0 4px;cursor:pointer}
  .card .body{display:none}
  .card.open .body,.card.hl .body{display:block}
  ol{margin:.3rem 0 .3rem 1.2rem;padding:0}
  li{margin:.25rem 0}
  button,a.btn{display:block;width:100%;box-sizing:border-box;text-align:center;border:0;border-radius:9px;padding:8px;margin:5px 0;font-size:14px;font-weight:700;cursor:pointer;text-decoration:none}
  .go{background:#1A7A4A;color:#fff}.web{background:#B7860B;color:#fff}.chk{background:#1A3A6B;color:#fff}.clr{background:#eee;color:#333}
  .tip{background:#FFF6DD;border-radius:8px;padding:5px 8px;font-size:12.5px;color:#5C4000;margin:5px 0}
  .res div{padding:4px 6px;margin:3px 0;border-radius:6px;font-size:13px}.ok{background:#EAF6EE}.bad{background:#FDECEA}
  .kw{background:#eef;padding:0 4px;border-radius:4px;font-weight:700}
  </style></head><body>
  <div id="top"><h1>🧾 工會小幫手 <span style="font-size:12px;color:#888;font-weight:400">版本 ${程式版本_}</span></h1>
  <div class="now" id="now">載入中…</div>
  <div id="stat"></div></div>
  <div id="cards"></div>
  <div class="res" id="res"></div>
  <script>
  var SITE="${小幫手_網站_}";
  var CARDS=[
   {id:"首次",sheet:"使用說明",title:"👋 第一次用（先看這個）",goto:["使用說明","A1"],body:
    '<p><b>重點：郵局的檔案，不會直接貼進這張表。</b></p><div class="tip" style="font-size:14px"><b>中間要經過「網站」轉換：</b><br>① 郵局檔案／明細<br>　↓ 丟進<b>網站</b>「收款匯入」<br>② 網站自動判讀、整理<br>　↓ 按網站的<b>「複製」按鈕</b><br>③ 貼進<b>這張表</b></div><p>所以貼進表格的，是<b>網站幫你整理好的內容</b>，不是郵局原始檔。</p><p>核對碼、金額、年度，網站都會自動算好，你不用打。</p><p>只會用到 3 個動作：<b>複製、貼上、按按鈕</b>。<br>做錯了？按 <b>Ctrl+Z</b> 退回。</p><p>順序：<b>①會員 → ②繳費 → ③銀行 → ④支出</b></p><p>🟡黃＝待處理　🔴紅＝有問題　🟢綠＝正常</p>'},
   {id:"會員",sheet:"會員主檔",title:"① 會員名單",goto:["會員主檔","A2"],web:[["① 開網站「會員名冊」",SITE+"roster.html"]],body:
    '<ol><li>按下面橘色按鈕開網站</li><li>網站按「<b>複製成收費管理表（會員主檔）</b>」</li><li>回這裡按「<b>清掉範例資料</b>」</li><li>按「<b>帶我去</b>」</li><li>按 <b>Ctrl+V</b> 貼上（手機：長按→貼上）</li><li>按「<b>檢查這一頁</b>」</li></ol><div class="tip">有人退會？狀態改成「<b>出會</b>」就好，其他自動處理。</div>'},
   {id:"繳費",sheet:"繳費明細",title:"② 繳費紀錄（含開收據）",goto:["繳費明細","A1"],web:[["① 開網站「收款匯入」",SITE+"pay-import.html"]],body:
    '<div class="tip">貼進表格的是<b>網站複製出來的</b>，不是郵局原始檔。<br><b>收據請在網站開，不是在這張表開。</b></div><ol><li>按橘色按鈕開網站</li><li>把繳費表貼進網站，按「<b>讀取</b>」再「<b>開始判讀</b>」</li><li>（要開收據）按「<b>送到收據頁</b>」，在收據頁批次開立</li><li>開完回「收款匯入」頁，按「<b>複製成標準長表</b>」</li><li>回這裡按「<b>清掉範例資料</b>」</li><li>按「<b>帶我去</b>」，再 <b>Ctrl+V</b> 貼上</li><li>看「收據編號」欄有沒有填；沒有的話，用收據頁「複製姓名→收據編號」補</li><li>按「<b>檢查這一頁</b>」</li></ol><div class="tip">一個人會變好幾列，正常。</div>'},
   {id:"銀行",sheet:"銀行入帳",title:"③ 郵局入帳",goto:["銀行入帳","A2"],web:[["① 開網站「收款匯入」",SITE+"pay-import.html"]],body:
    '<div class="tip">郵局檔案先丟進<b>網站</b>，再按網站的複製鈕；不是直接貼郵局檔案。</div><ol><li>按橘色按鈕開網站</li><li>找到「<b>③-b 對照郵局入帳明細</b>」，把郵局明細貼進去，按「<b>讀取入帳明細</b>」</li><li>按「<b>套用對應結果</b>」</li><li>按「<b>複製成銀行入帳</b>」</li><li>回這裡按「<b>帶我去</b>」</li><li>按 <b>Ctrl+V</b> 貼上</li></ol><div class="tip">右邊會自動出現 ✅相符 ⚠差額 ❌找不到。</div>'},
   {id:"日記",sheet:"收支日記簿",title:"④ 支出與其他收入",goto:["收支日記簿","A2"],web:[["① 開網站「收款匯入」",SITE+"pay-import.html"]],body:
    '<ol><li>按橘色按鈕開網站</li><li>郵局明細讀好後，按「<b>複製成收支日記簿草稿</b>」</li><li>回這裡按「<b>清掉範例資料</b>」</li><li>按「<b>帶我去</b>」</li><li>按 <b>Ctrl+V</b> 貼上</li><li>每列只補兩樣：<b>會計科目</b>（點格子選）、<b>憑證</b></li></ol><div class="tip">不知道選哪個科目，先空著，問理事長。</div>'},
   {id:"對帳",sheet:"對帳檢查",title:"⑤ 對帳檢查",goto:["對帳檢查","A1"],body:
    '<p>不用輸入，只要看。</p><p><b>數字都是 0</b> ＝ 沒問題 🟢<br>不是 0 ＝ 看右邊「怎麼處理」</p><p><b>每月底再看一次下面「每月總額對帳」：</b><br>郵局入帳合計 和 應收合計，<b>差額要是 0</b>。不是 0 就是有漏。</p>'},
   {id:"統計",sheet:"統計",title:"⑥ 統計",goto:["統計","A1"],body:'<p>不用輸入，只要看。這頁只算<b>會費</b>，不是全部收支。</p>'},
   {id:"月報",sheet:"會計月報",title:"⑦ 會計月報（每月一次）",goto:["會計月報","B2"],body:
    '<ol><li>黃色格子填月份，例：<b>2026-11</b></li><li>看收入、支出</li><li>填「存摺餘額＋現金」實際金額</li><li>「差異」不是 0 → 要查原因</li><li>印出來簽名</li></ol>'},
   {id:"查帳",sheet:"監事查帳",title:"⑧ 監事查帳",goto:["監事查帳","A1"],body:
    '<ol><li>看「自動檢查結果」</li><li>每項選：正常／待改善／異常</li><li>填日期與簽名</li></ol>'},
   {id:"年底",sheet:"設定",title:"⑨ 每月與年底",goto:["設定","A1"],body:
    '<p><b>每月：</b>做①～④ → 看⑤ → 看⑩催繳 → 做⑦月報</p><p><b>年底：</b>檔案→建立副本，存起來保存 10 年</p>'},
   {id:"欠繳",sheet:"欠繳催繳",title:"⑩ 催繳（全自動）",goto:["欠繳催繳","A6"],body:
    '<p>名單<b>自動產生</b>，不用輸入。</p><ol><li>「算到哪個月」黃色格，通常不用改</li><li>看名單：誰欠幾個月、入會費有沒有收</li><li>按下面「<b>取得催繳訊息</b>」，複製</li><li>用 LINE <b>私訊</b>給對方</li></ol><div class="tip">⚠ 不要貼群組，有個人資料。<br>對方說已繳？到「銀行入帳」查有沒有那筆。</div>'},
   {id:"退會",sheet:"退會結算",title:"⑪ 退會（全自動）",goto:["退會結算","A5"],body:
    '<ol><li>到「<b>會員主檔</b>」，找到那個人</li><li>「狀態」改成<b>出會</b></li><li>「退會日期」會<b>自動填今天</b>（要改日期可以手改）</li><li>回這頁，看「<b>多繳月數</b>」</li></ol><div class="tip">要不要退費、退多少，依章程與入退會辦法，<b>由理事會決定</b>。退完，把「繳費明細」該筆狀態改成「已退費」。</div>'},
   {id:"未入會",sheet:"未入會名單",title:"⑫ 未入會名單（招募用）",goto:["未入會名單","A4"],body:
    '<p>舊表裡<b>有名字、但沒繳費</b>的人。他們還不是會員。</p><ol><li>第一次：按下面「<b>建立名單</b>」，貼舊表網址、分頁名稱</li><li>A5 如果是 #REF!，點它按「<b>允許存取</b>」</li><li>按「<b>取得邀請訊息</b>」，複製</li><li>用 LINE <b>私訊</b>，不要貼群組</li></ol><div class="tip">他們繳費入會後，舊表填上 ●★，名單會自動少一個人。</div>'},
   {id:"問題",sheet:"",title:"❓ 卡住了",goto:null,body:
    '<p><b>貼錯地方？</b>按 Ctrl+Z</p><p><b>紅色？</b>按「檢查這一頁」，它會說明</p><p><b>按鈕沒反應？</b>第一次要按「允許」；不行就重新整理</p>'}
  ];
  var cur="", RO=false;
  function el(id){return document.getElementById(id);}
  function render(){
   var h="";
   CARDS.forEach(function(c,i){
    var isHl=(c.sheet&&c.sheet===cur);
    h+='<div class="card'+(isHl?' hl open':'')+'" id="c'+i+'"><h2 onclick="tg('+i+')">'+c.title+'</h2><div class="body">'+c.body;
    (c.web||[]).forEach(function(w){h+='<a class="btn web" href="'+w[1]+'">'+w[0]+'</a>';});
    if(c.goto){h+='<button class="go" onclick="go(\\''+c.goto[0]+'\\',\\''+c.goto[1]+'\\')">👉 帶我去這個分頁</button>';}
    if(c.sheet==="繳費明細"&&!RO){h+='<button class="go" style="background:#B7860B" onclick="imp()">📥 從「暫存」匯入繳費</button>';}
    if(c.sheet==="未入會名單"){h+=(RO?'':'<button class="go" style="background:#B7860B" onclick="mk()">🛠 建立名單</button>')+'<button class="web" style="background:#1A7A4A" onclick="inv()">📋 取得邀請訊息</button>';}
    if(c.sheet==="欠繳催繳"){h+='<button class="web" style="background:#B7860B" onclick="msgs()">📋 取得催繳訊息</button>';}
    if(!RO&&["會員主檔","繳費明細","收支日記簿"].indexOf(c.sheet)>=0){h+='<button class="clr" onclick="clr()">🧹 清掉範例資料</button>';}
    if(["會員主檔","繳費明細","銀行入帳","收支日記簿","對帳檢查"].indexOf(c.sheet)>=0){h+='<button class="chk" onclick="chk()">🔍 檢查這一頁</button>';}
    h+='</div></div>';
   });
   el("cards").innerHTML=h;
   var hl=document.querySelector(".card.hl"); if(hl&&hl.scrollIntoView){hl.scrollIntoView({block:"start"}); var tp=el("top"); if(tp){window.scrollBy(0,-(tp.offsetHeight+6));}}
  }
  function tg(i){var c=el("c"+i); c.classList.toggle("open");}
  function go(s,a){google.script.run.withSuccessHandler(function(r){if(r!=="ok"){alert(r);}}).小幫手_前往(s,a);}
  function clr(){if(!confirm("要清掉「範例」那幾列資料嗎？（真實資料不會被動到）"))return; google.script.run.withSuccessHandler(function(n){alert(n>0?"✅ 已清掉範例資料。":"沒有找到範例資料（可能已經清過）。");}).小幫手_清範例();}
  function imp(){google.script.run.withFailureHandler(function(e){alert('失敗：'+e.message);}).匯入舊表繳費();}
  function mk(){google.script.run.withFailureHandler(function(e){alert('失敗：'+e.message);}).建立未入會名單();}
  function inv(){google.script.run.withSuccessHandler(function(t){
    if(!t){el("res").innerHTML="<div class='bad'>還沒有名單。請先按「建立名單」，或等 A5 出現資料。</div>";return;}
    el("res").innerHTML='<h2 style="font-size:14px">📋 邀請訊息</h2><textarea id="mt" style="width:100%;height:220px">'+t.replace(/</g,"&lt;")+'</textarea><button class="go" onclick="cp()">複製全部</button><div class="tip">⚠ 用 LINE 私訊，每人貼自己那一則。</div>';el("res").scrollIntoView();}).小幫手_邀請文字();}
  function chk(){el("res").innerHTML="檢查中…"; google.script.run.withSuccessHandler(function(r){var h='<h2 style="font-size:14px">🔍 檢查結果</h2>'; r.forEach(function(x){h+='<div class="'+(x.ok?'ok':'bad')+'">'+(x.ok?'✅ ':'⚠️ ')+x.text+'</div>';}); el("res").innerHTML=h; el("res").scrollIntoView();}).小幫手_檢查();}
  function upd(name){
   if(name!==cur){cur=name; var c=CARDS.filter(function(x){return x.sheet===name;})[0]; el("now").innerHTML="你現在在：<b>"+name+"</b>"+(c?"<br>👇 下面已經幫你展開這一頁要做的事":"<br>（這一頁沒有特別要做的，點下面任一標題看說明）"); render();}
  }
  function stat(){google.script.run.withSuccessHandler(function(r){
    var h="", was=RO; RO=!!r.ro; if(was!==RO&&cur){render();}
    if(RO){h+='<div class="tip">👀 你的帳號是<b>唯讀／稽核</b>：看得到、可以檢查，但不能改資料。</div>';}
    if(!RO&&!r.extras){h+='<div class="card" style="border:2px solid #B7860B"><b>🆕 新功能還沒啟用</b><br>欠繳催繳、退會結算、每月總額對帳<button class="go" onclick="en()">一鍵啟用（約 10 秒）</button></div>';}
    if(!RO&&(!r.backup||!r.log)){h+='<div class="card" style="border:2px solid #C0392B"><b>⚠️ 自動備份／異動紀錄還沒裝</b><br>資料誤刪就找不回來。<button class="go" onclick="bk()">一鍵安裝（只做一次）</button></div>';}
    el("stat").innerHTML=h;}).小幫手_狀態();}
  function en(){el("stat").innerHTML="啟用中，請稍候…";google.script.run.withSuccessHandler(function(){alert("✅ 已啟用。看「欠繳催繳」「退會結算」分頁。");stat();}).withFailureHandler(function(e){alert("失敗："+e.message);stat();}).小幫手_啟用進階();}
  function bk(){el("stat").innerHTML="安裝中，請稍候…";google.script.run.withSuccessHandler(function(){alert("✅ 已安裝。每月 1 日自動備份到雲端硬碟「工會帳務備份」，剛剛也先備份了一份。");stat();}).withFailureHandler(function(e){alert("失敗："+e.message);stat();}).小幫手_裝備份();}
  function msgs(){google.script.run.withSuccessHandler(function(t){
    if(!t){el("res").innerHTML="<div class='ok'>目前沒有需要催繳的人 🎉</div>";return;}
    el("res").innerHTML='<h2 style="font-size:14px">📋 催繳訊息</h2><textarea id="mt" style="width:100%;height:220px">'+t.replace(/</g,"&lt;")+'</textarea><button class="go" onclick="cp()">複製全部</button><div class="tip">⚠ 用 LINE 私訊，每人貼自己那一則。</div>';el("res").scrollIntoView();}).小幫手_催繳文字();}
  function cp(){var t=el("mt");t.select();try{document.execCommand("copy");alert("已複製");}catch(e){alert("請手動選取複製");}}
  function poll(){google.script.run.withSuccessHandler(upd).小幫手_目前分頁();}
  stat(); poll(); setInterval(poll,2500);
  </script></body></html>`;
}
