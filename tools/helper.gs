/* 高榮企業工會 · 「工會小幫手」側邊視窗（把使用者當小白：一步一步、按鈕帶路、不用切來切去）
   會在試算表右邊開一個視窗，隨著你切換分頁，自動提示「現在這一頁要做什麼」。 */

var 小幫手_網站_ = "https://kvgheu512-oss.github.io/union-guide/";

function onOpen() {
  var ui = SpreadsheetApp.getUi();
  ui.createMenu("🧾 工會小幫手")
    .addItem("📖 開啟小幫手（一步一步教你）", "開啟小幫手")
    .addSeparator()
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

function 小幫手_目前分頁() { return SpreadsheetApp.getActiveSheet().getName(); }

function 小幫手_前往(name, a1) {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(name);
  if (!sh) return "找不到分頁「" + name + "」（可能還沒建立）";
  ss.setActiveSheet(sh); sh.getRange(a1 || "A1").activate(); return "ok";
}

/* 只清掉「範例」那幾列的資料（不刪列，所以不會弄壞公式）。 */
function 小幫手_清範例() {
  var ss = SpreadsheetApp.getActive(), n = 0;
  function sweep(name, markCol, firstCol, lastCol, uncheckCols) {
    var sh = ss.getSheetByName(name); if (!sh) return;
    var last = Math.min(sh.getLastRow(), 5000); if (last < 2) return;
    var marks = sh.getRange(2, markCol, last - 1, 1).getValues();
    var firsts = sh.getRange(2, firstCol, last - 1, 1).getValues();
    for (var i = 0; i < marks.length; i++) {
      if (String(marks[i][0]).indexOf("範例") >= 0 || String(firsts[i][0]).indexOf("範例") === 0) {
        sh.getRange(i + 2, firstCol, 1, lastCol - firstCol + 1).clearContent(); n++;
        (uncheckCols || []).forEach(function (c) { sh.getRange(i + 2, c).setValue(false); });
      }
    }
  }
  sweep("會員主檔", 11, 1, 9);          // 備註(K) 或 員編(A) 含「範例」→ 清 A~I
  sweep("繳費明細", 13, 3, 13);          // 備註(M) 或 員編(C) → 清 C~M 與 A、B
  var d = ss.getSheetByName("繳費明細");
  if (d) { var last = Math.min(d.getLastRow(), 5000); if (last >= 2) { var m = d.getRange(2, 1, last - 1, 13).getValues(); for (var i = 0; i < m.length; i++) { if (String(m[i][12]).indexOf("範例") >= 0 || String(m[i][2]).indexOf("範例") === 0) d.getRange(i + 2, 1, 1, 13).clearContent(); } } }
  sweep("收支日記簿", 19, 1, 19, [15, 16, 17]);
  return n;
}
function 清除範例資料() {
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
    var r = col(sh, 1, 9).filter(function (x) { return filled(x[0]) || filled(x[1]); });
    add(r.length > 0, "目前有 " + r.length + " 位會員。");
    var noName = r.filter(function (x) { return !filled(x[1]); }).length, noId = r.filter(function (x) { return !filled(x[0]); }).length;
    add(noName === 0, noName ? "有 " + noName + " 列「沒有姓名」，請補上。" : "每位都有姓名。");
    add(noId === 0, noId ? "有 " + noId + " 列「沒有員編」，請補上（同名的人靠員編分辨）。" : "每位都有員編。");
    var seen = {}, dup = []; r.forEach(function (x) { var k = String(x[0]).trim(); if (!k) return; if (seen[k]) dup.push(k); seen[k] = 1; });
    add(dup.length === 0, dup.length ? "員編重複：" + dup.slice(0, 5).join("、") + "。同一個員編不該出現兩次。" : "沒有重複的員編。");
    var bad = r.filter(function (x) { return filled(x[5]) && !(x[5] instanceof Date); }).length;
    add(bad === 0, bad ? "有 " + bad + " 列的「入會日期」不是日期格式（應像 2026-11-05）。" : "入會日期格式正常。");
  } else if (name === "繳費明細") {
    var ids = {}; col(ss.getSheetByName("會員主檔") || sh, 1).forEach(function (x) { ids[String(x[0]).trim()] = 1; });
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
  <h1>🧾 工會小幫手</h1>
  <div class="now" id="now">載入中…</div>
  <div id="cards"></div>
  <div class="res" id="res"></div>
  <script>
  var SITE="${小幫手_網站_}";
  var CARDS=[
   {id:"首次",sheet:"使用說明",title:"👋 第一次用，先看這裡",goto:["使用說明","A1"],body:
    '<p>這份表格<b>不需要懂 Excel</b>。你只會用到三個動作：<b>複製、貼上、按小幫手的按鈕</b>。</p><p>最下面有<b>分頁標籤</b>（會員主檔、繳費明細…），點它就能切換。</p><p>顏色意思：<span class="kw">🟡 黃＝等你處理</span>　<span class="kw">🔴 紅＝有問題</span>　<span class="kw">🟢 綠＝正常</span></p><div class="tip">做錯了不用怕：按鍵盤 <b>Ctrl+Z</b>（Mac 是 ⌘+Z）可以退回上一步。</div><p>建議順序：<b>① 會員 → ② 繳費 → ③ 銀行入帳 → ④ 其他收支 → ⑤ 看結果</b>。</p>'},
   {id:"會員",sheet:"會員主檔",title:"① 匯入會員（會員主檔）",goto:["會員主檔","A2"],web:[["📋 開啟網站「會員名冊」",SITE+"roster.html"]],body:
    '<ol><li>按下面<b>橘色按鈕</b>，開啟「會員名冊」網頁。</li><li>在網頁上按「<b>📋 複製成收費管理表（會員主檔）</b>」，看到「已複製」就好。</li><li>回到這裡，按「<b>🧹 清掉範例資料</b>」。</li><li>按「<b>👉 帶我去這個分頁</b>」，它會自動選好 <span class="kw">A2</span> 那一格（左上角下面一格）。</li><li>按鍵盤 <b>Ctrl+V</b> 貼上。手機：長按 → 貼上。</li><li>按「<b>🔍 檢查這一頁</b>」，看有沒有 ⚠️。</li></ol><div class="tip">沒有網站名冊？可以在「收款匯入」網頁貼你們現有的繳費表，按「複製成會員主檔」。</div>'},
   {id:"繳費",sheet:"繳費明細",title:"② 匯入繳費（繳費明細）",goto:["繳費明細","A1"],web:[["📋 開啟網站「收款匯入」",SITE+"pay-import.html"]],body:
    '<ol><li>按橘色按鈕，開啟「收款匯入」網頁。</li><li>把<b>你們現有的繳費表</b>（含最上面那一列標題）整張複製，貼到網頁第 1 步的框，按「<b>讀取</b>」→「<b>開始判讀</b>」。</li><li>看表格：<b>綠色</b>沒問題、<b>黃色</b>看一下、<b>紅色</b>要自己確認。</li><li>按「<b>📋 複製成標準長表</b>」。</li><li>回到這裡，按「🧹 清掉範例資料」，再按「👉 帶我去」（會選好 <span class="kw">A1</span>），然後 <b>Ctrl+V</b> 貼上。</li><li>按「🔍 檢查這一頁」。</li></ol><div class="tip">一個人會被拆成好幾列：入會費一列、每個年度的會費各一列。這是正常的，方便之後統計。</div>'},
   {id:"銀行",sheet:"銀行入帳",title:"③ 匯入郵局入帳（銀行入帳）",goto:["銀行入帳","A2"],web:[["📋 開啟網站「收款匯入」",SITE+"pay-import.html"]],body:
    '<ol><li>按橘色按鈕開啟「收款匯入」（已經判讀過繳費表的話，就在同一頁）。</li><li>往下找到「<b>③-b 對照郵局入帳明細</b>」：把郵局的入帳明細<b>貼進去</b>，或按「選擇檔案」上傳郵局下載的檔案。按「讀取入帳明細」。</li><li>檢查「是誰匯的」，按「<b>✅ 套用對應結果</b>」。</li><li>按「<b>📋 複製成銀行入帳</b>」。</li><li>回到這裡，按「👉 帶我去」（會選好 <span class="kw">A2</span>），<b>Ctrl+V</b> 貼上。</li><li>看右邊「<b>對帳結果</b>」：✅ 相符　⚠ 有差額　❌ 找不到對應。</li></ol><div class="tip">❌ 不一定是錯：可能是現金繳的，或還沒匯入繳費明細。按「檢查這一頁」會告訴你怎麼辦。</div>'},
   {id:"日記",sheet:"收支日記簿",title:"④ 記其他收入與支出（收支日記簿）",goto:["收支日記簿","A2"],web:[["📋 開啟網站「收款匯入」",SITE+"pay-import.html"]],body:
    '<ol><li>在「收款匯入」網頁，郵局明細讀入後，按「<b>📋 複製成收支日記簿草稿</b>」。</li><li>回到這裡，按「🧹 清掉範例資料」，再「👉 帶我去」（選好 <span class="kw">A2</span>），<b>Ctrl+V</b> 貼上。</li><li>每一列只要補兩樣：<b>會計科目</b>（點那一格，右邊有小箭頭，選一個）和<b>憑證</b>（類別、編號）。</li><li>提款的支出，請<b>勾選「理事長蓋章」「會計出納蓋章」</b>（要真的蓋過章才勾）。</li><li>最右邊「法遵檢核」欄有字就是有問題，照字面補齊。</li></ol><div class="tip">不知道選哪個科目？問會計或理事長。<b>不要亂選</b>，這會影響年度決算。</div>'},
   {id:"對帳",sheet:"對帳檢查",title:"⑤ 看對帳結果（對帳檢查）",goto:["對帳檢查","A1"],body:
    '<p>這一頁<b>不用輸入</b>，全部自動算。</p><ol><li>看「數量」那一欄。</li><li><b>全部是 0</b> ＝ 沒問題 🟢。</li><li>不是 0 ＝ 有 🔴，看右邊「怎麼處理」。</li></ol><div class="tip">每次匯入完資料，來看一眼就好。</div>'},
   {id:"統計",sheet:"統計",title:"⑥ 看統計（統計）",goto:["統計","A1"],body:'<p>也<b>不用輸入</b>。這一頁會自動列出：各年度、每月、各單位應收多少。要印出來給人看，直接用瀏覽器列印。</p>'},
   {id:"月報",sheet:"會計月報",title:"⑦ 會計月報（每月一次）",goto:["會計月報","B2"],body:
    '<ol><li>在黃色格子輸入月份，例如 <span class="kw">2026-11</span>。</li><li>看本月與累計的收入、支出。</li><li>在「<b>存摺餘額＋庫存現金</b>」那一格，填你<b>實際</b>看到的金額。</li><li>下面「差異」不是 0，就要查原因。</li><li>印出來，三個人簽名（總務、監事、理事長）。</li></ol>'},
   {id:"查帳",sheet:"監事查帳",title:"⑧ 監事查帳",goto:["監事查帳","A1"],body:
    '<p><b>監事專用。</b>不用經手錢，只負責檢查。</p><ol><li>看「自動檢查結果」那一欄，系統已經幫你算好數字。</li><li>每一項，在「結果」選：<b>正常／待改善／異常</b>。</li><li>填「查核日期」與「監事簽名」。</li><li>每月做完，到下面「每月稽核簽核」登記一列。</li></ol><div class="tip">發現不對勁，<b>不要在群組公開講</b>，先私下請總務書面說明。</div>'},
   {id:"年底",sheet:"設定",title:"⑨ 每月、年底要做的事",goto:["設定","A1"],body:
    '<p><b>每月：</b></p><ol><li>匯入新的繳費與郵局入帳（①~④）。</li><li>看「對帳檢查」是否都是 0。</li><li>做會計月報，監事查帳簽核。</li></ol><p><b>年底：</b></p><ol><li>把這份檔案「檔案 → 建立副本」另存封存（保存 10 年）。</li><li>新年度另開新檔，在「設定」填<b>年初結存</b>與<b>上年度預收會費</b>。</li></ol><div class="tip">備份：選單「🧾 工會小幫手 → 💾 安裝每月自動備份」，只要做一次。</div>'},
   {id:"問題",sheet:"",title:"❓ 常見問題",goto:null,body:
    '<p><b>貼上後日期變成怪怪的數字？</b><br>先 Ctrl+Z 退回，確認貼的位置是對的（A1 或 A2），再貼一次。</p><p><b>貼到錯的地方？</b><br>馬上按 Ctrl+Z。</p><p><b>出現紅色是什麼意思？</b><br>那一格有問題，按「🔍 檢查這一頁」會用白話告訴你。</p><p><b>按鈕沒反應？</b><br>第一次用要「授權」，按允許即可；還是不行，重新整理網頁。</p><p><b>我怕把表弄壞？</b><br>公式都在灰色或有顏色的欄位，<b>只貼在說明指定的位置</b>就不會壞。真的壞了，檔案有「版本記錄」可以還原。</p>'}
  ];
  var cur="";
  function el(id){return document.getElementById(id);}
  function render(){
   var h="";
   CARDS.forEach(function(c,i){
    var isHl=(c.sheet&&c.sheet===cur);
    h+='<div class="card'+(isHl?' hl open':'')+'" id="c'+i+'"><h2 onclick="tg('+i+')">'+c.title+'</h2><div class="body">'+c.body;
    (c.web||[]).forEach(function(w){h+='<a class="btn web" href="'+w[1]+'">'+w[0]+'</a>';});
    if(c.goto){h+='<button class="go" onclick="go(\\''+c.goto[0]+'\\',\\''+c.goto[1]+'\\')">👉 帶我去這個分頁</button>';}
    if(["會員主檔","繳費明細","收支日記簿"].indexOf(c.sheet)>=0){h+='<button class="clr" onclick="clr()">🧹 清掉範例資料</button>';}
    if(["會員主檔","繳費明細","銀行入帳","收支日記簿","對帳檢查"].indexOf(c.sheet)>=0){h+='<button class="chk" onclick="chk()">🔍 檢查這一頁</button>';}
    h+='</div></div>';
   });
   el("cards").innerHTML=h;
   var hl=document.querySelector(".card.hl"); if(hl&&hl.scrollIntoView){hl.scrollIntoView({block:"start"});}
  }
  function tg(i){var c=el("c"+i); c.classList.toggle("open");}
  function go(s,a){google.script.run.withSuccessHandler(function(r){if(r!=="ok"){alert(r);}}).小幫手_前往(s,a);}
  function clr(){if(!confirm("要清掉「範例」那幾列資料嗎？（真實資料不會被動到）"))return; google.script.run.withSuccessHandler(function(n){alert(n>0?"✅ 已清掉範例資料。":"沒有找到範例資料（可能已經清過）。");}).小幫手_清範例();}
  function chk(){el("res").innerHTML="檢查中…"; google.script.run.withSuccessHandler(function(r){var h='<h2 style="font-size:14px">🔍 檢查結果</h2>'; r.forEach(function(x){h+='<div class="'+(x.ok?'ok':'bad')+'">'+(x.ok?'✅ ':'⚠️ ')+x.text+'</div>';}); el("res").innerHTML=h; el("res").scrollIntoView();}).小幫手_檢查();}
  function upd(name){
   if(name!==cur){cur=name; var c=CARDS.filter(function(x){return x.sheet===name;})[0]; el("now").innerHTML="你現在在：<b>"+name+"</b>"+(c?"<br>👇 下面已經幫你展開這一頁要做的事":"<br>（這一頁沒有特別要做的，點下面任一標題看說明）"); render();}
  }
  function poll(){google.script.run.withSuccessHandler(upd).小幫手_目前分頁();}
  poll(); setInterval(poll,2500);
  </script></body></html>`;
}
