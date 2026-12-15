/* 高榮企業工會 · 雲端共用取號服務（Google Apps Script）
   解決：靜態網站沒有後端，每台裝置各自存文號流水號，多人各自發文會撞號、
   別人也看不到別人發過什麼。這支程式讓所有幹部的裝置共用同一組計數器＋同一份發文簿。

   ── 部署步驟（一次性，約10分鐘，需要一個 Google 帳號）──
   1. 開一個新的 Google 試算表（Google Sheets），隨便命名，例如「工會公文發文簿」。
   2. 上方選單「擴充功能」→「Apps Script」，打開後把裡面預設的程式碼全部刪掉，貼上這支檔案全部內容。
   3. 左側「專案設定」（齒輪圖示）→「指令碼屬性」（Script Properties）→新增兩筆：
        SECRET_KEY   設一組你自訂的通行碼（例如一串英數字，越長越好，不要用「1234」這種）
        SEED_PREP    現在籌備期文號流水號的「下一個」號碼（例如你目前發到115002，這裡就填 3）
        SEED_MAIN    正式文號流水號的「下一個」號碼（還沒開始發正式文就填 1）
        SEED_RCPT    （選填）電子收據編號的「下一個」號碼，不填就從 1 開始；收據編號會變成 115-001、115-002…
      （這兩個 SEED 只在第一次「還沒有任何紀錄」時當起始值用，之後由試算表自己算，不用再改）
   4. 右上角「部署」→「新增部署作業」→類型選「網頁應用程式」：
        執行身份：我（你的帳號）
        誰可以存取：任何人
      按「部署」，會跳出一個網址（結尾是 /exec），複製起來。
   5. 這個網址加上 ?key=你剛設的SECRET_KEY，例如：
        https://script.google.com/macros/s/xxxxx/exec?key=你的通行碼
      把這整串網址貼到每一台要發文的裝置：org.html →「工會基本資料中心」→「雲端取號服務網址」欄位，存檔。
      每台裝置各貼一次（這欄不會被公開發布，只存在該裝置本機）。
   6. 貼好後 wenhao.html 上方會自動變成「☁️ 雲端共用取號已啟用」，所有人看到、取到的都是同一組號碼；
      發文紀錄也會自動寫進這份 Google 試算表，幹部要查誰發過什麼，直接打開這份表就看得到。

   ⚠️ SECRET_KEY 只能私下用 LINE 傳給要發文的幹部，不要公開貼在群組或網站上——這是唯一擋著外人亂發文/亂看紀錄的關卡。
*/

var SHEET_NAME = "發文簿";

function doGet(e) {
  var out;
  try {
    out = handle(e);
  } catch (err) {
    out = { ok: false, err: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function handle(e) {
  var p = (e && e.parameter) || {};
  var props = PropertiesService.getScriptProperties();
  var secret = props.getProperty("SECRET_KEY");
  if (!secret) return { ok: false, err: "尚未設定 SECRET_KEY（見檔案開頭部署步驟第3步）" };
  var action = p.action || "";
  if (action === "verify") return doVerify(props, p, secret);   // 公開查驗：不需要 key（但要對得上驗證碼）
  if (p.key !== secret) return { ok: false, err: "key 錯誤" };
  if (action === "peek") return doPeek(props);
  if (action === "next") return doNext(props, p);
  if (action === "log") return doLog(p);
  if (action === "rcheck") return doRCheck(p);
  if (action === "rregister") return doRRegister(props, p, secret);
  if (action === "rvoid") return doRVoid(p);
  return { ok: false, err: "未知的 action：" + action };
}

function getSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(["文號", "日期", "主旨", "序列"]);
  }
  return sh;
}

// 依序列（prep/main/rcpt）算「下一個」序號：試算表裡該序列已有幾筆紀錄＋起始值 SEED
// 收據（rcpt）有給 year 時「每個年度各自一條」：只算編號以「年度-」開頭的紀錄（116 年度從 116-001 起算）
function computeSeq(props, series, year) {
  var sh = getSheet();
  var last = sh.getLastRow();
  var count = 0, perYear = (series === "rcpt" && year);
  if (last > 1) {
    var vals = sh.getRange(2, 1, last - 1, 4).getValues(); // A欄=文號、D欄=序列
    for (var i = 0; i < vals.length; i++) {
      if (vals[i][3] !== series) continue;
      if (perYear && String(vals[i][0]).indexOf(year + "-") !== 0) continue;
      count++;
    }
  }
  var seedKey = series === "prep" ? "SEED_PREP" : (series === "rcpt" ? "SEED_RCPT" : "SEED_MAIN");
  var seed = parseInt(props.getProperty(seedKey), 10) || 1;
  if (perYear) {   // 起始值：該年度有自己的 SEED_RCPT_年度 就用；否則只有「該年度已經有紀錄」才沿用 SEED_RCPT（新年度從 1 起算）
    var ys = parseInt(props.getProperty("SEED_RCPT_" + year), 10);
    seed = ys || (count > 0 ? seed : 1);
  }
  return seed + count;
}

function doPeek(props) {
  return { ok: true, seqPrep: computeSeq(props, "prep"), seqMain: computeSeq(props, "main"), seqRcpt: computeSeq(props, "rcpt"), perYear: true };
}

function doNext(props, p) {
  var series = p.series === "prep" ? "prep" : (p.series === "rcpt" ? "rcpt" : "main");
  var word = p.word || "（字別）";
  var year = p.year || "";
  var subject = p.subject || "";

  var lock = LockService.getScriptLock();
  lock.waitLock(10000); // 最多等10秒，避免兩人同時取號時算錯
  try {
    var seq = computeSeq(props, series, year);
    var n = String(seq); while (n.length < 3) n = "0" + n;
    var no = (series === "rcpt") ? (year + "-" + n) : (word + "字第" + year + n + "號");   // 收據編號：115-001
    var date = Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM-dd");
    getSheet().appendRow([no, date, subject, series]);
    return { ok: true, no: no };
  } finally {
    lock.releaseLock();
  }
}

function doLog(p) {
  var limit = parseInt(p.limit, 10) || 50;
  var sh = getSheet();
  var last = sh.getLastRow();
  if (last <= 1) return { ok: true, rows: [] };
  var n = Math.min(limit, last - 1);
  var startRow = last - n + 1;
  var vals = sh.getRange(startRow, 1, n, 4).getValues();
  vals.reverse(); // 最新的排前面
  return { ok: true, rows: vals };
}

/* ───────── 電子收據：跨手機防重複＋公開查驗（11/28 新增）─────────
   「收據查驗」工作表只存：收據編號、日期、金額、驗證碼、核對碼雜湊(rh)、會員雜湊(mk)、年度、是否作廢。
   不存姓名、Email、銀行帳號。rh／mk 是網站在手機上用「取號網址裡的 key」算出的 HMAC 雜湊，這支程式也看不到原文。
   用途：①不同手機開收據時，仍然擋得住「同一筆入帳開兩張」（rh 重複）②提示「這位會員今年已有收據」③讓會員／第三方到 verify.html 輸入編號＋驗證碼查真偽。 */
var RCPT_SHEET = "收據查驗";
function getRSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(RCPT_SHEET);
  if (!sh) { sh = ss.insertSheet(RCPT_SHEET); sh.appendRow(["收據編號", "日期", "金額", "驗證碼", "核對碼雜湊", "會員雜湊", "年度", "作廢", "登記時間"]); }
  return sh;
}
function rRows() { var sh = getRSheet(), n = sh.getLastRow(); return n > 1 ? sh.getRange(2, 1, n - 1, 9).getValues() : []; }
function makeCode(secret, no, date, amt) {
  var sig = Utilities.computeHmacSha256Signature("V:" + no + "|" + date + "|" + amt, secret);
  var AL = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", bits = 0, val = 0, out = "";
  for (var i = 0; i < 5; i++) { val = (val << 8) | (sig[i] & 255); bits += 8; while (bits >= 5) { out += AL.charAt((val >> (bits - 5)) & 31); bits -= 5; } }
  return out.slice(0, 4) + "-" + out.slice(4, 8);
}
function doRCheck(p) {
  var rh = String(p.rh || ""), mk = String(p.mk || ""), yr = String(p.year || ""), refNo = "", prev = [];
  rRows().forEach(function (r) { if (r[7]) return; if (rh && r[4] === rh) refNo = String(r[0]); if (mk && r[5] === mk && String(r[6]) === yr) prev.push(String(r[0])); });
  return { ok: true, refNo: refNo, prev: prev };
}
function doRRegister(props, p, secret) {
  var no = String(p.no || ""), date = String(p.date || ""), amt = String(p.amt || ""), rh = String(p.rh || ""), mk = String(p.mk || ""), yr = String(p.year || "");
  if (!no || !date || !amt) return { ok: false, err: "缺少編號／日期／金額" };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var rows = rRows(), found = null;
    for (var i = 0; i < rows.length; i++) { if (String(rows[i][0]) === no) found = rows[i]; }
    if (found) return { ok: true, code: String(found[3]), again: true };                       // 同一個編號重送（例如補寄）：回原驗證碼
    for (var j = 0; j < rows.length; j++) { if (rh && rows[j][4] === rh && !rows[j][7]) return { ok: false, err: "dupRef", no: String(rows[j][0]) }; }
    var code = makeCode(secret, no, date, amt);
    getRSheet().appendRow([no, date, amt, code, rh, mk, yr, "", Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM-dd HH:mm:ss")]);
    return { ok: true, code: code };
  } finally { lock.releaseLock(); }
}
function doRVoid(p) {
  var no = String(p.no || ""), sh = getRSheet(), n = sh.getLastRow(); if (n < 2) return { ok: false, err: "找不到" };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try { var v = sh.getRange(2, 1, n - 1, 1).getValues(); for (var i = 0; i < v.length; i++) { if (String(v[i][0]) === no) { sh.getRange(i + 2, 8).setValue("作廢"); return { ok: true }; } } return { ok: false, err: "找不到" }; }
  finally { lock.releaseLock(); }
}
function doVerify(props, p, secret) {
  var day = Utilities.formatDate(new Date(), "Asia/Taipei", "yyyyMMdd"), k = "vf_" + day, c = parseInt(props.getProperty(k) || "0", 10);
  if (c > 3000) return { ok: false, err: "今天查驗次數過多，請明天再試" };
  props.setProperty(k, String(c + 1));
  var no = String(p.no || "").trim(), code = String(p.code || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, ""), rows = rRows();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0]) === no && String(rows[i][3]).replace(/-/g, "") === code && code.length === 8) return { ok: true, no: no, date: String(rows[i][1]), amt: Number(rows[i][2]), void: !!rows[i][7] };
  }
  return { ok: false, err: "查無相符的收據（編號或驗證碼不對）" };
}
