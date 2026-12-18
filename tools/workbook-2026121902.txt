/* 高榮企業工會 · 收費管理表「一鍵建立」（Google Apps Script）
   用法：sheets.new 開一份新試算表 →「擴充功能」→「Apps Script」→ 清空後貼上這支程式 →
        上方函式選「建立收費管理表」→ 按「執行」→ 第一次要授權（進階 → 前往 → 允許）→ 回到試算表就建好了。
   會建立 6 個分頁：使用說明、會員主檔、繳費明細、銀行入帳、對帳檢查、統計。 */

function 建立收費管理表() {
  if (!確認重建A_(["會員主檔", "繳費明細", "銀行入帳"])) return;
  var ss = SpreadsheetApp.getActive();
  ss.rename("工會收費管理表");
  var S = {};
  ["使用說明", "會員主檔", "繳費明細", "銀行入帳", "對帳檢查", "統計"].forEach(function (n) {
    var old = ss.getSheetByName(n); if (old) ss.deleteSheet(old);
    S[n] = ss.insertSheet(n);
  });
  var first = ss.getSheetByName("工作表1"); if (first) ss.deleteSheet(first);

  function head(sh, arr, widths) {
    var r = sh.getRange(1, 1, 1, arr.length); r.setValues([arr]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF").setHorizontalAlignment("center");
    sh.setFrozenRows(1);
    (widths || []).forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  }
  function dd(sh, a1, list) { sh.getRange(a1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(list, true).setAllowInvalid(false).build()); }

  // ───── 會員主檔 ─────
  var M = S["會員主檔"];
  head(M, ["員編", "姓名", "單位", "職稱", "Email", "入會日期", "狀態", "舊員編", "繳費代碼", "重名提示", "備註"], [90, 90, 120, 90, 190, 100, 80, 90, 80, 80, 160]);
  M.getRange("A:A").setNumberFormat("@"); M.getRange("H:H").setNumberFormat("@"); M.getRange("F2:F2000").setNumberFormat("yyyy-mm-dd");
  dd(M, "G2:G2000", ["在會", "申請中", "停權", "出會"]);
  M.getRange("J2").setFormula('=ARRAYFORMULA(IF(B2:B="","",IF(COUNTIF(B2:B,B2:B)>1,"⚠ 同名","")))');
  M.getRange("A2:K3").setValues([["範例001", "王小明", "洗腎室", "護理師", "", "2026-11-05", "在會", "", "0001", "", "範例，可刪"], ["範例002", "李小華", "內科", "護理師", "", "2026-11-06", "在會", "", "0002", "", "範例，可刪"]]);
  M.getRange("J2").setFormula('=ARRAYFORMULA(IF(B2:B="","",IF(COUNTIF(B2:B,B2:B)>1,"⚠ 同名","")))');
  M.getRange(1, 1, 2000, 11).createFilter();

  // ───── 繳費明細（一個項目一列）─────
  var D = S["繳費明細"];
  head(D, ["入帳核對碼", "繳費日期", "員編", "姓名", "單位", "項目", "年度", "月數", "應收金額", "繳費方式", "收據編號", "狀態", "備註", "繳費月份", "員編檢查", "收款年度"], [130, 95, 90, 90, 110, 90, 70, 60, 90, 90, 100, 90, 160, 85, 120, 80]);
  D.getRange("B2:B2000").setNumberFormat("yyyy-mm-dd"); D.getRange("C:C").setNumberFormat("@"); D.getRange("A:A").setNumberFormat("@");
  dd(D, "F2:F2000", ["入會費", "常年會費"]); dd(D, "J2:J2000", ["郵局轉帳", "無摺存款", "現金"]); dd(D, "L2:L2000", ["待核對", "已入帳", "已開收據", "作廢", "待退費", "已退費"]);
  D.getRange("G2:G2000").setDataValidation(SpreadsheetApp.newDataValidation().requireNumberBetween(2020, 2100).setAllowInvalid(false).build());
  D.getRange("H2:H2000").setDataValidation(SpreadsheetApp.newDataValidation().requireNumberBetween(1, 24).setAllowInvalid(true).build());
  D.getRange("N2").setFormula('=ARRAYFORMULA(IF(B2:B="","",TEXT(B2:B,"yyyy-mm")))');
  D.getRange("P2").setFormula('=ARRAYFORMULA(IF(B2:B="","",YEAR(B2:B)))');
  D.getRange("O2").setFormula('=ARRAYFORMULA(IF(C2:C="","",IF(COUNTIF(\'會員主檔\'!A:A,C2:C)=0,"⚠ 員編不在主檔","")))');
  D.getRange("A2:M4").setValues([
    ["20261105-12345", "2026-11-05", "範例001", "王小明", "洗腎室", "入會費", 2026, "", 1250, "郵局轉帳", "", "待核對", "範例，可刪"],
    ["20261105-12345", "2026-11-05", "範例001", "王小明", "洗腎室", "常年會費", 2026, 2, 500, "郵局轉帳", "", "待核對", "範例，可刪"],
    ["20261105-12345", "2026-11-05", "範例001", "王小明", "洗腎室", "常年會費", 2027, 12, 3000, "郵局轉帳", "", "待核對", "範例，可刪"]]);
  D.getRange(1, 1, 2000, 16).createFilter();
  var rules = [
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$L2="作廢"').setBackground("#E6E6E6").setFontColor("#888888").setRanges([D.getRange("A2:P2000")]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$L2="待核對"').setBackground("#FFF6DD").setRanges([D.getRange("L2:L2000")]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$L2="已開收據"').setBackground("#EAF6EE").setRanges([D.getRange("L2:L2000")]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$O2<>""').setBackground("#FDECEA").setRanges([D.getRange("C2:C2000"), D.getRange("O2:O2000")]).build()
  ];
  D.setConditionalFormatRules(rules);

  // ───── 銀行入帳 ─────
  var B = S["銀行入帳"];
  head(B, ["入帳日期", "金額", "匯款帳號後5碼", "摘要", "入帳核對碼", "已對應應收", "差額", "對帳結果"], [110, 90, 120, 160, 140, 100, 80, 160]);
  B.getRange("A:A").setNumberFormat("@"); B.getRange("C:C").setNumberFormat("@");
  B.getRange("E2").setFormula('=ARRAYFORMULA(IF(A2:A="","",IF(ISNUMBER(A2:A),TEXT(A2:A,"yyyymmdd"),(VALUE(LEFT(A2:A,3))+1911)&SUBSTITUTE(MID(A2:A,5,5),"/",""))&"-"&RIGHT(C2:C,5)))');
  B.getRange("F2").setFormula('=ARRAYFORMULA(IF(E2:E="","",SUMIF(\'繳費明細\'!A:A,E2:E,\'繳費明細\'!I:I)))');
  B.getRange("G2").setFormula('=ARRAYFORMULA(IF(E2:E="","",B2:B-F2:F))');
  B.getRange("H2").setFormula('=ARRAYFORMULA(IF(E2:E="","",IF(F2:F=0,"❌ 找不到對應明細",IF(G2:G=0,"✅ 相符","⚠ 差額 "&G2:G))))');
  B.getRange(1, 1, 2000, 8).createFilter();
  B.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenTextStartsWith("❌").setBackground("#FDECEA").setRanges([B.getRange("H2:H2000")]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextStartsWith("⚠").setBackground("#FFF6DD").setRanges([B.getRange("H2:H2000")]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextStartsWith("✅").setBackground("#EAF6EE").setRanges([B.getRange("H2:H2000")]).build()]);

  // ───── 對帳檢查 ─────
  var C = S["對帳檢查"];
  head(C, ["檢查項目", "數量", "怎麼處理"], [330, 80, 420]);
  C.getRange("A2:C8").setValues([
    ["繳費明細的員編不在「會員主檔」", "", "到會員主檔補這個人，或檢查員編有沒有打錯（該格會標紅）"],
    ["同一員編、同年度、同項目重複", "", "可能重複繳款或重複登錄，請查證"],
    ["繳費明細「待核對」的筆數", "", "對完銀行入帳後，改成「已入帳」"],
    ["非現金的明細，找不到對應銀行入帳", "", "還沒入帳？或核對碼打錯？"],
    ["銀行入帳找不到對應明細", "", "可能漏登、或別人代匯，請查證"],
    ["銀行入帳與應收金額有差額", "", "多繳或少繳，請處理（多繳→待退費）"],
    ["已開收據但沒有收據編號", "", "請補上收據編號"]]);
  C.getRange("B2").setFormula("=SUMPRODUCT(('繳費明細'!C2:C2000<>\"\")*(COUNTIF('會員主檔'!A2:A2000,'繳費明細'!C2:C2000)=0))");
  C.getRange("B3").setFormula("=SUMPRODUCT(('繳費明細'!C2:C2000<>\"\")*(COUNTIFS('繳費明細'!C2:C2000,'繳費明細'!C2:C2000,'繳費明細'!G2:G2000,'繳費明細'!G2:G2000,'繳費明細'!F2:F2000,'繳費明細'!F2:F2000)>1))");
  C.getRange("B4").setFormula("=COUNTIF('繳費明細'!L2:L2000,\"待核對\")");
  C.getRange("B5").setFormula("=SUMPRODUCT(('繳費明細'!A2:A2000<>\"\")*('繳費明細'!J2:J2000<>\"現金\")*('繳費明細'!L2:L2000<>\"作廢\")*(COUNTIF('銀行入帳'!E2:E2000,'繳費明細'!A2:A2000)=0))");
  C.getRange("B6").setFormula("=COUNTIF('銀行入帳'!H2:H2000,\"❌*\")");
  C.getRange("B7").setFormula("=COUNTIF('銀行入帳'!H2:H2000,\"⚠*\")");
  C.getRange("B8").setFormula("=COUNTIFS('繳費明細'!L2:L2000,\"已開收據\",'繳費明細'!K2:K2000,\"\")");
  C.getRange("B2:B8").setHorizontalAlignment("center").setFontWeight("bold");
  C.setConditionalFormatRules([SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThan(0).setBackground("#FDECEA").setRanges([C.getRange("B2:B8")]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenNumberEqualTo(0).setBackground("#EAF6EE").setRanges([C.getRange("B2:B8")]).build()]);

  // ───── 統計（自動樞紐）─────
  統計排版_(S["統計"]);

  // ───── 使用說明 ─────
  var U = S["使用說明"];
  U.setColumnWidth(1, 760);
  var lines = [
    "🧾 工會收費管理表（說明）",
    "👉 不會用 Excel 沒關係！上方選單「🧾 工會小幫手 → 📖 開啟小幫手」，右邊會開一個視窗，一步一步教你；看不到選單請重新整理網頁。",
    "",
    "◆ 年度怎麼看：繳費明細有兩個年度——「年度」＝這筆費用屬於哪一年（例如 2026 年收的 2027 年會費，年度是 2027）；「收款年度」＝實際收到錢是哪一年（會計年度用這個，曆年制）。統計分頁兩種都有。",
    "◆ 建議一個會計年度（曆年 1/1~12/31）一份檔案；年底決算後把該年度檔案另存封存，新年度另開新檔，年初結存與預收會費填在新檔「設定」。",
    "◆ 這份表的設計：一個繳費項目一列（入會費一列、2026 年會費一列、2027 年會費一列），方便樞紐分析、也方便程式對帳。",
    "",
    "【怎麼用】",
    "1. 會員主檔：一人一列。員編、姓名、單位、入會日期等。員編改了，舊的記在「舊員編」。",
    "2. 繳費明細：每筆繳費拆成項目列。可以手打，也可以到網站「收款匯入」頁貼上現有年度表後按「複製成標準長表」，再貼到這裡的 A1。",
    "   ‧ 同一次匯款的所有列，「入帳核對碼」要一樣（格式：年月日-帳號後5碼，例 20261105-12345）。",
    "   ‧ 員編沒在會員主檔會標紅。「狀態」用下拉選單。",
    "3. 銀行入帳：把郵局的入帳明細貼進來（入帳日期用 115/11/05 這種格式，金額、帳號後5碼）。「入帳核對碼」「對帳結果」會自動算出來：",
    "   ✅相符　⚠有差額　❌找不到對應明細。",
    "4. 對帳檢查：一眼看有幾件異常，數字不是 0 就要處理。",
    "5. 統計：自動出年度、單位、月份的統計。更細的用「插入 → 樞紐分析表」。",
    "",
    "【注意】",
    "‧ 帶「範例」的資料是示範，用之前請按選單「🧾 工會小幫手 → 🧹 清掉範例資料」。",
    "‧ 這份表含會員姓名、員編：只共用給需要的人（「共用」加帳號），不要開「知道連結的人都能看」。",
    "‧ 灰色表頭欄位名稱請不要改，統計與對帳公式依賴它們。"];
  U.getRange(1, 1, lines.length, 1).setValues(lines.map(function (x) { return [x]; })).setWrap(true);
  U.getRange("A1").setFontSize(16).setFontWeight("bold");

  加入簡易說明();
  ss.setActiveSheet(S["使用說明"]);
  SpreadsheetApp.getUi().alert("✅ 建好了！請先看「使用說明」分頁。\n範例資料用之前，請按選單「🧾 工會小幫手 → 🧹 清掉範例資料」。");
}

/* 安全檢查：如果這些分頁裡已經有真實資料，重建會把它們清掉，所以先問一次。 */
function 確認重建A_(names) {
  var ss = SpreadsheetApp.getActive(), n = 0;
  names.forEach(function (nm) { var s = ss.getSheetByName(nm); if (s && s.getLastRow() > 1) { var v = s.getRange(2, 1, Math.max(1, Math.min(s.getLastRow() - 1, 5000)), 1).getValues(); n += v.filter(function (r) { return String(r[0]).trim() !== "" && String(r[0]).indexOf("範例") < 0 && !/^(20261105|2026-11-05|2026-11-10)/.test(String(r[0])); }).length; } });
  if (n === 0) return true;
  var ui = SpreadsheetApp.getUi();
  return ui.alert("⚠️ 偵測到「" + names.join("、") + "」裡可能已有真實資料（約 " + n + " 筆）。\n重建會把這些分頁清空重來！\n\n確定要重建嗎？（建議先到「檔案 → 建立副本」備份）", ui.ButtonSet.YES_NO) === ui.Button.YES;
}

/* 統計分頁的版面（獨立成函式，方便只重做這一頁而不動其他資料） */
function 統計排版_(T) {
  T.clear(); T.setColumnWidth(1, 150); for (var c = 2; c <= 8; c++) T.setColumnWidth(c, 105);
  T.getRange("A1").setValue("📊 統計（自動計算，請不要手動修改）").setFontSize(15).setFontWeight("bold");
  T.getRange("A2").setValue("資料來源：「繳費明細」（不含作廢）。想要更細的分析：選「繳費明細」整張表 → 插入 → 樞紐分析表。").setFontColor("#666666");
  function sec(row, title, note, formula) {
    T.getRange(row, 1, 1, 6).setBackground("#EAF0FA");
    T.getRange(row, 1).setValue(title).setFontWeight("bold");
    if (note) T.getRange(row + 1, 1).setValue(note).setFontColor("#888888").setFontSize(9);
    T.getRange(row + 2, 1).setFormula(formula);
  }
  var Q = function (sel) { return "=IFERROR(QUERY('繳費明細'!A:P,\"" + sel + "\",1),\"（還沒有資料）\")"; };
  sec(4, "① 所屬年度 × 項目", "年度＝這筆費用屬於哪一年（2026 年收的 2027 年會費算 2027）", Q("select G, sum(I) where G is not null and L<>'作廢' group by G pivot F"));
  sec(12, "② 收款年度 × 項目", "收款年度＝實際收到錢的年度，會計年度（曆年制）用這個", Q("select P, sum(I) where P is not null and L<>'作廢' group by P pivot F"));
  sec(20, "③ 每月應收", "依繳費日期的月份", Q("select N, sum(I) where N<>'' and L<>'作廢' group by N order by N"));
  sec(40, "④ 單位 × 所屬年度", "各單位的應收金額（單位多時會往下長）", Q("select E, sum(I) where E<>'' and L<>'作廢' group by E pivot G"));
  T.getRange("B6:H80").setNumberFormat("#,##0");
}

/* 只重做「統計」分頁（不動其他分頁的資料）：版面亂了或想更新時執行這個。 */
function 重建統計分頁() {
  var ss = SpreadsheetApp.getActive(), old = ss.getSheetByName("統計"), idx = old ? old.getIndex() : ss.getNumSheets() + 1;
  if (old) ss.deleteSheet(old);
  var T = ss.insertSheet("統計", Math.max(0, idx - 1));
  統計排版_(T);
  SpreadsheetApp.getUi().alert("✅ 統計分頁已重建。");
}

/* 在各分頁右側加一塊「簡易說明」（不影響資料；可單獨執行）。 */
function 加入簡易說明() {
  var ss = SpreadsheetApp.getActive();
  function box(name, col, text, width) {
    var sh = ss.getSheetByName(name); if (!sh) return;
    sh.setColumnWidth(col, width || 380);
    var r = sh.getRange(2, col, 14, 1); r.breakApart(); r.merge();
    r.setValue(text).setWrap(true).setVerticalAlignment("top").setBackground("#FFFCF0").setFontColor("#5C4000").setFontSize(10);
    sh.getRange(1, col).setValue("📌 簡易說明").setFontWeight("bold").setBackground("#FFF6DD");
  }
  box("會員主檔", 13, "【怎麼匯入】\n① 網站「會員名冊」頁按「📋 複製成收費管理表（會員主檔）」\n② 回這裡，先刪掉「範例」兩列，點 A2 貼上\n③ 狀態用下拉選單；員編改了，舊的記在「舊員編」\n\n沒有網站名冊？也可以在「收款匯入」頁貼年度表，按「複製成會員主檔」。\n\n注意：J 欄「重名提示」是公式，不要貼到那裡。");
  box("繳費明細", 18, "【怎麼匯入】\n① 網站「收款匯入」頁貼上年度繳費表 → 判讀\n② 按「📋 複製成標準長表」\n③ 回這裡，先刪掉「範例」列，點 A1 貼上\n\n【手動新增】一個項目一列（入會費一列、每個年度的會費各一列）。同一次匯款的所有列，「入帳核對碼」要一樣。\n\n員編不在會員主檔會標紅；狀態用下拉選單。");
  box("銀行入帳", 10, "【怎麼匯入】\n① 網站「收款匯入」頁，貼上郵局入帳明細（文字或 CSV 檔）\n② 按「📋 複製成銀行入帳」\n③ 回這裡，點 A2 貼上\n\n右邊「入帳核對碼、已對應應收、差額、對帳結果」會自動算出，不用手填。\n✅相符　⚠有差額　❌找不到對應明細");
  box("對帳檢查", 5, "【這一頁不用輸入】\n全部自動計算。數字不是 0 就代表有異常，照右邊「怎麼處理」去查。\n\n建議每次匯入完資料就看一眼。", 360);
  var names = { "會員主檔": "一人一列。員編、姓名、單位等。", "繳費明細": "一個項目一列。", "銀行入帳": "郵局入帳明細。" };
  Object.keys(names).forEach(function (n) { var sh = ss.getSheetByName(n); if (sh) sh.getRange("A1").setNote(names[n] + " 右邊有簡易說明。"); });
}

/* ═══════════ 以下是查帳模組 ═══════════ */

/* 高榮企業工會 · 查帳模組（接在「工會收費管理表」後面用）
   依據：工會財務處理準則（第6、8~11、13、19~21、26~28、30 條）。
   ⚠️ 這是「記帳與查核輔助」，不是官方報表：法定決算報表格式由中央主管機關訂定（準則第 31 條），年度決算請依官方格式編製，必要時請會計師把關。
   用法：貼在原本程式碼最下面（或新增一個指令碼檔）→ 函式選「建立查帳模組」→ 執行 → 再執行一次「安裝異動紀錄」。 */

function 建立查帳模組() {
  if (!確認重建B_(["收支日記簿", "監事查帳"])) return;
  var ss = SpreadsheetApp.getActive();
  var names = ["設定", "科目表", "收支日記簿", "會計月報", "季公開揭示", "監事查帳", "異動紀錄", "查帳說明"], S = {};
  names.forEach(function (n) { var old = ss.getSheetByName(n); if (old) ss.deleteSheet(old); S[n] = ss.insertSheet(n); });

  function head(sh, arr, widths) {
    sh.getRange(1, 1, 1, arr.length).setValues([arr]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF").setHorizontalAlignment("center");
    sh.setFrozenRows(1); (widths || []).forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  }
  function dd(sh, a1, list) { sh.getRange(a1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(list, true).setAllowInvalid(false).build()); }

  // ───── 設定 ─────
  var G = S["設定"]; head(G, ["設定項目", "數值", "依據／說明"], [330, 130, 420]);
  G.getRange("A2:C5").setValues([
    ["年初現金及銀行存款結存（元）", 0, "上年度決算結餘（準則第 23 條：結餘作為以後年度財源，不得分配）"],
    ["零用金額度上限（元）", 100000, "準則第 19 條：零用金不得超過 10 萬"],
    ["日常開支單筆得以現金支付上限（元）", 10000, "準則第 19 條：每筆 1 萬元以下得由零用金現金支付"],
    ["事業費＋辦公費占總支出下限", 0.4, "準則第 21 條：不得少於總支出 40%"]]);
  G.getRange("B5").setNumberFormat("0%");
  G.getRange("A6:C6").setValues([["會計年度（西元，曆年制）", new Date().getFullYear(), "準則第 3 條：會計年度採曆年制（1/1~12/31）。日記簿日期不在這一年會被標示。"]]);
  G.getRange("A11:C11").setValues([["上年度預收會費轉入本年度收入（元）", 0, "上年度已收、屬於本年度的會費（上年度檔案「預收下年度會費」那個數字），年初結轉填入；會計月報會算進本年度會費收入"]]);
  G.getRange("A7:C10").setValues([["【權限分工】填入後執行「套用權限」", "", ""], ["總務 Email（可編輯日記簿、繳費明細等）", "", "經手錢與帳的人"], ["監事 Email（只可編輯「監事查帳」）", "", "稽核的人，不經手錢（制衡）"], ["理事長 Email（可編輯，與總務同權限）", "", "總務出缺期間由理事長貼上郵局明細、整理帳；異動紀錄會記是誰改的"]]);
  G.getRange("A7").setFontWeight("bold");

  // ───── 科目表 ─────
  var K = S["科目表"]; head(K, ["#", "會計科目", "大類", "說明"], [40, 140, 90, 360]);
  var inc = ["會費收入", "捐贈收入", "撥入經費", "補助款收入", "會員代辦收入", "代辦收入", "孳息收入", "服務收入", "銷售收入類", "其他收入"];
  var exp = ["人事費", "辦公費", "事業費", "雜項購置", "特別費", "退休撫恤費", "預備金", "其他支出"];
  var other = [["零用金", "資產類"], ["銀行存款", "資產類"], ["應收款", "資產類"], ["暫付款", "資產類"], ["預付費用", "資產類"], ["應付款", "負債類"], ["應付費用", "負債類"], ["暫收款", "負債類"], ["代收款項", "負債類"], ["預收款項", "負債類"], ["準備金", "淨值類"], ["累計餘絀", "淨值類"]];
  var rows = [], i = 1;
  inc.forEach(function (n) { rows.push([i++, n, "收入類", ""]); }); exp.forEach(function (n) { rows.push([i++, n, "支出類", ""]); }); other.forEach(function (o) { rows.push([i++, o[0], o[1], ""]); });
  K.getRange(2, 1, rows.length, 4).setValues(rows);
  K.getRange(rows.length + 3, 1).setValue("※ 科目依準則附表；完整細項以官方附表為準。需要新增科目請加在表尾（日記簿下拉會自動包含）。").setFontColor("#666666");

  // ───── 收支日記簿 ─────
  var J = S["收支日記簿"];
  head(J, ["日期", "傳票種類", "傳票號", "摘要", "會計科目", "大類（可空白）", "收入金額", "支出金額", "收付方式", "原始憑證類別", "憑證編號", "憑證附件連結", "經手人", "審核人", "理事長蓋章", "會計出納蓋章", "秘書長蓋章", "政府補助", "備註", "月份", "法遵檢核"], [95, 90, 80, 200, 110, 80, 95, 95, 90, 130, 110, 160, 80, 80, 80, 90, 80, 70, 140, 80, 260]);
  J.getRange("A2:A5000").setNumberFormat("yyyy-mm-dd"); J.getRange("G2:H5000").setNumberFormat("#,##0");
  dd(J, "B2:B5000", ["收入傳票", "支出傳票", "轉帳傳票"]);
  J.getRange("E2:E5000").setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(K.getRange("B2:B60"), true).setAllowInvalid(false).build());
  dd(J, "I2:I5000", ["銀行存款", "現金", "零用金", "轉帳"]);
  dd(J, "J2:J5000", ["收付移轉單據", "收據簿", "薪給單據", "出差旅費報告單", "存提款憑據", "發票契約定貨單", "財產毀損報廢表", "支出證明單", "依法令或決議之單據", "其他"]);
  dd(J, "R2:R5000", ["是", "否"]);
  J.getRange("G2:H5000").setDataValidation(SpreadsheetApp.newDataValidation().requireNumberGreaterThanOrEqualTo(0).setAllowInvalid(false).setHelpText("請輸入數字（元，不要加文字）").build());
  J.getRange("O2:Q5000").insertCheckboxes();
  J.getRange("T2").setFormula('=ARRAYFORMULA(IF(A2:A="","",TEXT(A2:A,"yyyy-mm")))');
  J.getRange("U2").setFormula('=ARRAYFORMULA(IF(A2:A="","",TRIM(IF(E2:E="","缺科目；","")&IF((H2:H>0)*(K2:K=""),"缺憑證（第10條）；","")&IF((G2:G>0)*(K2:K=""),"缺收據（第20條）；","")&IF(YEAR(A2:A)<>\'設定\'!$B$6,"日期不在本會計年度；","")&IF((H2:H>\'設定\'!$B$4)*((I2:I="現金")+(I2:I="零用金")>0),"現金單筆超過上限（第19條）；","")&IF((H2:H>0)*(I2:I="銀行存款")*(((O2:O<>TRUE)+(P2:P<>TRUE))>0),"提款缺共同蓋章（第20條）；",""))))');
  J.getRange("A2:S3").setValues([
    ["2026-11-05", "收入傳票", "收-001", "範例：入會費與會費收入（收據 115-001）", "會費收入", "", 4250, "", "銀行存款", "收據簿", "115-001", "", "範例", "", false, false, false, "否", "範例，可刪"],
    ["2026-11-10", "支出傳票", "支-001", "範例：辦公用品", "辦公費", "", "", 800, "零用金", "發票契約定貨單", "AB12345678", "", "範例", "", false, false, false, "否", "範例，可刪"]]);
  J.getRange("O2:Q3").insertCheckboxes();
  J.getRange(1, 1, 5000, 21).createFilter();
  J.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=LEN($U2)>0').setBackground("#FDECEA").setRanges([J.getRange("U2:U5000")]).build()
  ]);

  // ───── 會計月報 ─────
  var R = S["會計月報"];
  R.setColumnWidth(1, 300); R.setColumnWidth(2, 130); R.setColumnWidth(3, 160);
  R.getRange("A1").setValue("會計月報（準則第 6、13 條；監事稽核用）").setFontSize(15).setFontWeight("bold");
  R.getRange("A2").setValue("月份（格式 2026-11）"); R.getRange("B2").setNumberFormat("@").setValue(Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM")).setBackground("#FFF6DD").setFontWeight("bold");
  R.getRange("A4:C4").setValues([["會計科目", "本月", "年初至本月累計"]]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF");
  function line(row, name) {
    R.getRange(row, 1).setValue(name);
    R.getRange(row, 2).setFormula("=SUMIFS('收支日記簿'!$G$2:$G$5000,'收支日記簿'!$E$2:$E$5000,$A" + row + ",'收支日記簿'!$T$2:$T$5000,$B$2)-SUMIFS('收支日記簿'!$H$2:$H$5000,'收支日記簿'!$E$2:$E$5000,$A" + row + ",'收支日記簿'!$T$2:$T$5000,$B$2)");
    R.getRange(row, 3).setFormula("=SUMPRODUCT(('收支日記簿'!$E$2:$E$5000=$A" + row + ")*('收支日記簿'!$T$2:$T$5000<=$B$2)*(LEFT('收支日記簿'!$T$2:$T$5000,4)=LEFT($B$2,4))*(N(+'收支日記簿'!$G$2:$G$5000)-N(+'收支日記簿'!$H$2:$H$5000)))");
  }
  // 收入科目：收入金額−支出金額（沖銷更正）；支出科目另算
  R.getRange("A5").setValue("【收入類】").setFontWeight("bold");
  var FEE_M = "+IFERROR(SUMPRODUCT((('繳費明細'!$L$2:$L$5000=\"已入帳\")+('繳費明細'!$L$2:$L$5000=\"已開收據\"))*('繳費明細'!$N$2:$N$5000=$B$2)*('繳費明細'!$I$2:$I$5000)),0)";
  var FEE_Y = "+'設定'!$B$11+IFERROR(SUMPRODUCT((('繳費明細'!$L$2:$L$5000=\"已入帳\")+('繳費明細'!$L$2:$L$5000=\"已開收據\"))*('繳費明細'!$N$2:$N$5000<=$B$2)*(LEFT('繳費明細'!$N$2:$N$5000,4)=LEFT($B$2,4))*('繳費明細'!$I$2:$I$5000)),0)";
  inc.forEach(function (n, k) { var r = 6 + k; R.getRange(r, 1).setValue(n);
    R.getRange(r, 2).setFormula("=SUMPRODUCT(('收支日記簿'!$E$2:$E$5000=$A" + r + ")*('收支日記簿'!$T$2:$T$5000=$B$2)*('收支日記簿'!$G$2:$G$5000))" + (n === "會費收入" ? FEE_M : ""));
    R.getRange(r, 3).setFormula("=SUMPRODUCT(('收支日記簿'!$E$2:$E$5000=$A" + r + ")*('收支日記簿'!$T$2:$T$5000<=$B$2)*(LEFT('收支日記簿'!$T$2:$T$5000,4)=LEFT($B$2,4))*('收支日記簿'!$G$2:$G$5000))" + (n === "會費收入" ? FEE_Y : "")); });
  R.getRange("D6").setValue("← 會費收入已自動納入「繳費明細」狀態為「已入帳／已開收據」的金額，日記簿不要再重複記會費").setFontColor("#B7860B");
  R.getRange("A16").setValue("收入合計").setFontWeight("bold"); R.getRange("B16").setFormula("=SUM(B6:B15)"); R.getRange("C16").setFormula("=SUM(C6:C15)");
  R.getRange("A18").setValue("【支出類】").setFontWeight("bold");
  exp.forEach(function (n, k) { var r = 19 + k; R.getRange(r, 1).setValue(n);
    R.getRange(r, 2).setFormula("=SUMPRODUCT(('收支日記簿'!$E$2:$E$5000=$A" + r + ")*('收支日記簿'!$T$2:$T$5000=$B$2)*('收支日記簿'!$H$2:$H$5000))");
    R.getRange(r, 3).setFormula("=SUMPRODUCT(('收支日記簿'!$E$2:$E$5000=$A" + r + ")*('收支日記簿'!$T$2:$T$5000<=$B$2)*(LEFT('收支日記簿'!$T$2:$T$5000,4)=LEFT($B$2,4))*('收支日記簿'!$H$2:$H$5000))"); });
  R.getRange("A27").setValue("支出合計").setFontWeight("bold"); R.getRange("B27").setFormula("=SUM(B19:B26)"); R.getRange("C27").setFormula("=SUM(C19:C26)");
  R.getRange("A29").setValue("本期收支餘絀").setFontWeight("bold"); R.getRange("B29").setFormula("=B16-B27"); R.getRange("C29").setFormula("=C16-C27");
  R.getRange("A31").setValue("年初現金及銀行存款結存"); R.getRange("C31").setFormula("='設定'!B2");
  R.getRange("A32").setValue("理論期末結存（年初結存＋累計收入−累計支出）"); R.getRange("C32").setFormula("=C31+C16-C27");
  R.getRange("A33").setValue("實際：存摺餘額＋庫存現金（請填）"); R.getRange("C33").setBackground("#FFF6DD");
  R.getRange("A34").setValue("差異（實際−理論）").setFontWeight("bold"); R.getRange("C34").setFormula('=IF(C33="","（尚未填實際餘額）",C33-C32)');
  R.getRange("A36").setValue("事業費＋辦公費占總支出（準則第 21 條，累計）"); R.getRange("C36").setFormula('=IF(C27=0,"",(C20+C21)/C27)'); R.getRange("C36").setNumberFormat("0.0%");
  R.getRange("A37").setValue("是否達下限"); R.getRange("C37").setFormula('=IF(C36="","",IF(C36>=\'設定\'!B5,"✅ 達標","⚠ 低於下限"))');
  R.getRange("B6:C34").setNumberFormat("#,##0");
  R.getRange("A38").setValue("預收下年度會費（年終應調整為負債，準則第 4 條）"); R.getRange("C38").setFormula("=IFERROR(SUMPRODUCT(('繳費明細'!$F$2:$F$5000=\"常年會費\")*('繳費明細'!$G$2:$G$5000>VALUE(LEFT($B$2,4)))*(('繳費明細'!$L$2:$L$5000=\"已入帳\")+('繳費明細'!$L$2:$L$5000=\"已開收據\"))*('繳費明細'!$I$2:$I$5000)),0)");
  R.getRange("D38").setValue("← 例如 2026 年收到的 2027 年會費：不算 2026 收入，年終列「預收款項」（負債類，準則附表科目）").setFontColor("#B7860B");
  R.getRange("C38").setNumberFormat("#,##0");
  R.getRange("A40").setValue("編製：＿＿＿＿＿　　監事稽核：＿＿＿＿＿　　理事長：＿＿＿＿＿　　日期：＿＿＿＿＿").setFontColor("#666666");

  // ───── 季公開揭示 ─────
  var Q = S["季公開揭示"];
  Q.setColumnWidth(1, 220); Q.setColumnWidth(2, 140);
  Q.getRange("A1").setValue("季財務公開揭示（準則第 26 條）").setFontSize(15).setFontWeight("bold");
  Q.getRange("A2").setValue("年度（西元）"); Q.getRange("B2").setValue(new Date().getFullYear()).setBackground("#FFF6DD");
  Q.getRange("A3").setValue("季（1~4）"); Q.getRange("B3").setValue(Math.ceil((new Date().getMonth() + 1) / 3)).setBackground("#FFF6DD");
  Q.getRange("B3").setDataValidation(SpreadsheetApp.newDataValidation().requireNumberBetween(1, 4).setAllowInvalid(false).build());
  Q.getRange("A4").setValue("起訖月份"); Q.getRange("B4").setFormula('=B2&"-"&TEXT((B3-1)*3+1,"00")&" ～ "&B2&"-"&TEXT(B3*3,"00")');
  Q.getRange("A6:B6").setValues([["科目", "本季金額"]]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF");
  var qr = 7;
  function qline(name, col) { Q.getRange(qr, 1).setValue(name);
    Q.getRange(qr, 2).setFormula("=SUMPRODUCT(('收支日記簿'!$E$2:$E$5000=$A" + qr + ")*('收支日記簿'!$T$2:$T$5000>=$B$2&\"-\"&TEXT(($B$3-1)*3+1,\"00\"))*('收支日記簿'!$T$2:$T$5000<=$B$2&\"-\"&TEXT($B$3*3,\"00\"))*('收支日記簿'!$" + col + "$2:$" + col + "$5000))" + (name === "會費收入" ? "+IFERROR(SUMPRODUCT((('繳費明細'!$L$2:$L$5000=\"已入帳\")+('繳費明細'!$L$2:$L$5000=\"已開收據\"))*('繳費明細'!$N$2:$N$5000>=$B$2&\"-\"&TEXT(($B$3-1)*3+1,\"00\"))*('繳費明細'!$N$2:$N$5000<=$B$2&\"-\"&TEXT($B$3*3,\"00\"))*('繳費明細'!$I$2:$I$5000)),0)" : "")); qr++; }
  Q.getRange(qr, 1).setValue("【收入】").setFontWeight("bold"); qr++; var q1 = qr; inc.forEach(function (n) { qline(n, "G"); }); var q1e = qr - 1;
  Q.getRange(qr, 1).setValue("收入合計").setFontWeight("bold"); Q.getRange(qr, 2).setFormula("=SUM(B" + q1 + ":B" + q1e + ")"); var qIncTot = qr; qr += 2;
  Q.getRange(qr, 1).setValue("【支出】").setFontWeight("bold"); qr++; var q2 = qr; exp.forEach(function (n) { qline(n, "H"); }); var q2e = qr - 1;
  Q.getRange(qr, 1).setValue("支出合計").setFontWeight("bold"); Q.getRange(qr, 2).setFormula("=SUM(B" + q2 + ":B" + q2e + ")"); var qExpTot = qr; qr += 2;
  Q.getRange(qr, 1).setValue("本季收支餘絀").setFontWeight("bold"); Q.getRange(qr, 2).setFormula("=B" + qIncTot + "-B" + qExpTot);
  Q.getRange("B7:B" + qr).setNumberFormat("#,##0");
  Q.getRange(qr + 2, 1).setValue("本頁不含任何個人資料，可列印張貼或公告。").setFontColor("#666666");

  // ───── 監事查帳 ─────
  var A = S["監事查帳"];
  head(A, ["項次", "查核項目（準則第 30 條）", "自動檢查結果", "查核日期", "結果", "監事簽名", "備註"], [50, 230, 360, 100, 90, 100, 220]);
  var items = [
    [1, "會計憑證", "=\"缺憑證／缺收據筆數：\"&(COUNTIF('收支日記簿'!U2:U5000,\"*缺憑證*\")+COUNTIF('收支日記簿'!U2:U5000,\"*缺收據*\"))&\"；提款缺共同蓋章：\"&COUNTIF('收支日記簿'!U2:U5000,\"*缺共同蓋章*\")"],
    [2, "會計帳簿", "=\"缺會計科目筆數：\"&COUNTIF('收支日記簿'!U2:U5000,\"*缺科目*\")&\"；現金單筆超過上限：\"&COUNTIF('收支日記簿'!U2:U5000,\"*現金單筆*\")"],
    [3, "會計報告", "請檢視「會計月報」是否每月編製、簽核（章程：每月由理事會編製、監事稽核）"],
    [4, "預算決算", "對照年度預算與決算（準則第 12、13 條：決算於年度結束後 3 個月內編製，監事審核）"],
    [5, "財產保管", "核對財產清冊與實物（準則第 6 條財產清冊）"],
    [6, "各項資產負債淨值評核", "=\"存摺與帳面差異：\"&'會計月報'!C34&\"；事業費＋辦公費占比：\"&'會計月報'!C37"],
    [7, "會員申訴財務事項", "檢視申訴案件中涉及財務的部分"],
    [8, "政府補助經費事項", "=\"補助款筆數：\"&COUNTIF('收支日記簿'!R2:R5000,\"是\")&\"；補助收入合計：\"&TEXT(SUMIFS('收支日記簿'!G2:G5000,'收支日記簿'!R2:R5000,\"是\"),\"#,##0\")"],
    [9, "其他財務事項（含收費對帳）", "=IFERROR(\"收費對帳檢查異常合計：\"&SUM('對帳檢查'!B2:B8),\"（尚未建立收費管理表的對帳檢查）\")"]];
  items.forEach(function (it, k) { var r = 2 + k; A.getRange(r, 1).setValue(it[0]); A.getRange(r, 2).setValue(it[1]); if (String(it[2]).charAt(0) === "=") A.getRange(r, 3).setFormula(it[2]); else A.getRange(r, 3).setValue(it[2]); });
  dd(A, "E2:E10", ["正常", "待改善", "異常"]); A.getRange("D2:D10").setNumberFormat("yyyy-mm-dd"); A.getRange("C2:C10").setWrap(true);
  A.setConditionalFormatRules([SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo("異常").setBackground("#FDECEA").setRanges([A.getRange("E2:E10")]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo("待改善").setBackground("#FFF6DD").setRanges([A.getRange("E2:E10")]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo("正常").setBackground("#EAF6EE").setRanges([A.getRange("E2:E10")]).build()]);
  A.getRange("A13").setValue("每月稽核簽核與半年報告").setFontWeight("bold");
  A.getRange("A14:E14").setValues([["#", "月份／期間", "稽核日期", "結論", "監事簽名"]]).setFontWeight("bold").setBackground("#EAF0FA");
  dd(A, "D15:D40", ["正常", "有待改善事項", "有異常（已提理事會）"]); A.getRange("C15:C40").setNumberFormat("yyyy-mm-dd");
  A.getRange("A42").setValue("章程：每月由理事會編製會計月報並由監事稽核；監事至少每半年報告一次並稽核帳務。").setFontColor("#666666");

  // ───── 異動紀錄 ─────
  var L = S["異動紀錄"]; head(L, ["時間", "分頁", "儲存格／範圍", "舊值", "新值", "使用者"], [160, 120, 120, 200, 200, 200]);
  L.getRange("A1").setNote("由「安裝異動紀錄」建立的觸發器自動寫入；請勿手動修改。");

  // ───── 查帳說明 ─────
  var H = S["查帳說明"]; H.setColumnWidth(1, 780);
  var lines = [
    "🔍 查帳說明", "",
    "◆ 設計目標：讓監事好查、讓會員查得到、經得起主管機關查核（準則第 28~30 條）。", "",
    "【記帳（總務）】",
    "1. 每一筆收入、支出都寫進「收支日記簿」：日期、傳票種類與號碼、摘要、會計科目、金額、收付方式、原始憑證類別與編號。",
    "2. 憑證掃描檔放雲端硬碟，把連結貼在「憑證附件連結」。建議資料夾：年度／月份／傳票號＿摘要。",
    "3. 提用銀行存款的支出，必須勾「理事長蓋章」「會計出納蓋章」（準則第 20 條）；未設秘書長者「秘書長蓋章」可不勾。",
    "4. 最右邊「法遵檢核」欄有字就是有問題，會標紅：缺憑證、缺收據、現金單筆超過上限、提款缺共同蓋章、缺科目。",
    "",
    "【查帳（監事）】",
    "1. 「會計月報」輸入月份，自動出本月與累計的收入、支出、餘絀，並與存摺餘額核對差異。",
    "2. 「監事查帳」依準則第 30 條九項逐項查核，自動帶出檢查結果，監事填結果、日期、簽名。",
    "3. 每月做一次，並在表尾「每月稽核簽核」登記；至少每半年向理事會報告一次。",
    "",
    "【給會員與主管機關看】",
    "1. 「季公開揭示」選年度與季，自動出本季收支，無個資，可列印張貼（準則第 26 條：按季公開揭示）。",
    "2. 會員查核財務依工會法第 29 條；主管機關查核依準則第 29、30 條——被查時，給對方「日記簿＋憑證資料夾＋會計月報＋異動紀錄」。",
    "",
    "【保存年限（準則第 27 條）】會計簿籍與會計報告自決算程序終了日起至少 10 年；各種憑證至少 5 年。受政府補助者依政府規定。",
    "",
    "【會費怎麼記】會費收入由「繳費明細」自動帶入會計月報與季公開揭示（狀態為「已入帳」「已開收據」且非作廢），日記簿不要再手記會費，避免重複。其他收入與所有支出都記在日記簿。",
    "【一年一份檔案】曆年制：2026 年的帳放「2026 收費管理表」，決算後另存封存；2027 年另開新檔，把上年度「預收下年度會費」填進新檔「設定」第 11 列，年初結存填第 2 列。",
    "【預收會費】2026 年收到的 2027 年會費，依權責發生制（準則第 4 條）年終應列「預收會費」，不算 2026 收入；會計月報第 38 列會自動算出這個金額。",
    "【收據的法律地位】準則第 20 條要求收入有「正式收據存根或可資證明書表憑證」。電子收據圖是否等同「收據簿」存根，請向勞工局或會計師確認一次，並把確認結果存檔。",
    "【月結備份】執行「安裝月結備份」後，每月 1 日自動把整份表複製一份存到雲端硬碟「工會帳務備份」資料夾（證明當時的帳是這樣，也防誤刪）。",
    "【權限】在「設定」填總務、監事、理事長 Email，執行「套用權限」：總務可改帳、監事只能改「監事查帳」、理事長與總務同權限（可編輯帳務）。",
    "",
    "【異動紀錄】「安裝異動紀錄」後，繳費明細、銀行入帳、會員主檔、收支日記簿的修改都會留下「時間、分頁、儲存格、舊值、新值」。另外 Google 試算表的「檔案 → 版本記錄」也會留存修改者。",
    "",
    "【限制】",
    "‧ 這份表是記帳輔助，不是官方報表。年度決算的法定格式（資產負債表、收支餘絀表、現金流量表等，準則第 6 條）請依官方格式編製。",
    "‧ 年終要把平時的現金收付調整為權責發生制（準則第 4 條），這部分需要會計判斷。",
    "‧ 帶「範例」的資料用之前請刪掉。"];
  H.getRange(1, 1, lines.length, 1).setValues(lines.map(function (x) { return [x]; })).setWrap(true); H.getRange("A1").setFontSize(16).setFontWeight("bold");

  ss.setActiveSheet(S["查帳說明"]);
  SpreadsheetApp.getUi().alert("✅ 查帳模組建好了！\n請先看「查帳說明」分頁。\n接著請再執行一次「安裝異動紀錄」。");
}

/* 安裝異動紀錄：建立「儲存格被修改就寫一筆紀錄」的觸發器（只需要執行一次） */
function 安裝異動紀錄() {
  var ss = SpreadsheetApp.getActive();
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "logEdit") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("logEdit").forSpreadsheet(ss).onEdit().create();
  var L = ss.getSheetByName("異動紀錄");
  if (L) { var p = L.protect().setDescription("異動紀錄：只有擁有者可改"); try { var ed = p.getEditors(); p.removeEditors(ed.filter(function (u) { return u.getEmail() !== Session.getEffectiveUser().getEmail(); })); if (p.canDomainEdit()) p.setDomainEdit(false); } catch (e) {} }
  SpreadsheetApp.getUi().alert("✅ 已安裝。從現在起，修改會被記在「異動紀錄」分頁。");
}
function logEdit(e) {
  try {
    var sh = e.range.getSheet(), nm = sh.getName();
    if (["繳費明細", "銀行入帳", "會員主檔", "收支日記簿"].indexOf(nm) < 0) return;
    var L = e.source.getSheetByName("異動紀錄"); if (!L) return;
    var single = e.range.getNumRows() === 1 && e.range.getNumColumns() === 1, who = "";
    try { who = (e.user && e.user.getEmail && e.user.getEmail()) || Session.getActiveUser().getEmail() || ""; } catch (x) {}
    L.appendRow([Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM-dd HH:mm:ss"), nm, e.range.getA1Notation(), single ? (e.oldValue === undefined ? "" : String(e.oldValue)) : "（多格貼上／刪除）", single ? (e.value === undefined ? "" : String(e.value)) : "（多格）", who]);
  } catch (err) {}
}

/* 套用權限：總務可改帳、監事只改「監事查帳」、理事長與總務同權限；監事只讀帳、只改「監事查帳」（制衡：稽核的人不經手錢）。先在「設定」B8、B9、B10 填 Email。 */
function 套用權限() {
  var ss = SpreadsheetApp.getActive(), G = ss.getSheetByName("設定");
  var fin = String(G.getRange("B8").getValue()).trim(), sup = String(G.getRange("B9").getValue()).trim(), chair = String(G.getRange("B10").getValue()).trim();
  if (!fin || !sup) { SpreadsheetApp.getUi().alert("請先在「設定」分頁填總務與監事的 Email（B8、B9）。"); return; }
  var owner = Session.getEffectiveUser().getEmail();
  [fin, sup, chair].filter(Boolean).forEach(function (m) { try { ss.addEditor(m); } catch (e) {} });
  var financeSheets = ["會員主檔", "繳費明細", "銀行入帳", "收支日記簿", "會計月報", "季公開揭示", "年度決算草稿", "入帳對應", "帳號對照", "設定", "科目表"];
  function lock(name, allowed) {
    var sh = ss.getSheetByName(name); if (!sh) return;
    sh.getProtections(SpreadsheetApp.ProtectionType.SHEET).forEach(function (p) { p.remove(); });
    var p = sh.protect().setDescription("權限分工：" + name);
    p.removeEditors(p.getEditors().filter(function (u) { return u.getEmail() !== owner; }));
    allowed.forEach(function (m) { if (m && m !== owner) { try { p.addEditor(m); } catch (e) {} } });
    if (p.canDomainEdit()) p.setDomainEdit(false);
  }
  financeSheets.forEach(function (n) { lock(n, [fin, chair]); });
  lock("監事查帳", [sup]); lock("對帳檢查", []); lock("統計", []); lock("異動紀錄", []); lock("查帳說明", []); lock("使用說明", []);
  SpreadsheetApp.getUi().alert("✅ 已套用：\n總務與理事長可改帳；監事只能改「監事查帳」；異動紀錄僅擁有者可改。\n（擁有者永遠可編輯，請由會長或可信任的第二人持有擁有者帳號。）");
}

/* 月結備份：把整份表複製到雲端硬碟「工會帳務備份」資料夾（檔名帶日期）。可手動執行，也可用「安裝月結備份」每月 1 日自動執行。 */
function 月結備份() {
  var ss = SpreadsheetApp.getActive(), it = DriveApp.getFoldersByName("工會帳務備份"), folder = it.hasNext() ? it.next() : DriveApp.createFolder("工會帳務備份");
  var name = ss.getName() + "_備份_" + Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM-dd");
  var cp = DriveApp.getFileById(ss.getId()).makeCopy(name, folder);
  try { var G = ss.getSheetByName("設定"), chair = G ? String(G.getRange("B10").getValue()).trim() : ""; if (chair) cp.addViewer(chair); } catch (e) {}  // 備份副本也讓理事長可讀，避免只存在一個人的雲端
}
function 安裝月結備份() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "月結備份") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("月結備份").timeBased().onMonthDay(1).atHour(3).create();
  月結備份();
  SpreadsheetApp.getUi().alert("✅ 已安裝：每月 1 日凌晨自動備份到雲端硬碟「工會帳務備份」資料夾（剛剛也先備份了一份）。");
}

/* 安全檢查：如果這些分頁裡已經有真實資料，重建會把它們清掉，所以先問一次。 */
function 確認重建B_(names) {
  var ss = SpreadsheetApp.getActive(), n = 0;
  names.forEach(function (nm) { var s = ss.getSheetByName(nm); if (s && s.getLastRow() > 1) { var v = s.getRange(2, 1, Math.max(1, Math.min(s.getLastRow() - 1, 5000)), 1).getValues(); n += v.filter(function (r) { return String(r[0]).trim() !== "" && String(r[0]).indexOf("範例") < 0 && !/^(20261105|2026-11-05|2026-11-10)/.test(String(r[0])); }).length; } });
  if (n === 0) return true;
  var ui = SpreadsheetApp.getUi();
  return ui.alert("⚠️ 偵測到「" + names.join("、") + "」裡可能已有真實資料（約 " + n + " 筆）。\n重建會把這些分頁清空重來！\n\n確定要重建嗎？（建議先到「檔案 → 建立副本」備份）", ui.ButtonSet.YES_NO) === ui.Button.YES;
}

/* ═══ 年度決算草稿（準則第 6 條五張報表的「底稿」；只建立這一個分頁，不動其他分頁，可重複執行）═══
   ⚠️ 草稿不是官方報表：格式請以勞工局／主管機關提供為準，送件前請對方或會計師核對。
   資料來源：收支日記簿＋繳費明細（狀態「已入帳／已開收據」才算）＋設定（年度、年初結存、上年度預收會費）。 */
function 建立年度決算草稿() {
  僅限編輯者_();
  var ss = SpreadsheetApp.getActive();
  ["設定", "收支日記簿", "繳費明細"].forEach(function (n) { if (!ss.getSheetByName(n)) throw new Error("找不到分頁「" + n + "」，請先建立收費管理表與查帳模組。"); });
  var old = ss.getSheetByName("年度決算草稿"); if (old) ss.deleteSheet(old);   // 這個分頁全是公式，沒有手填資料，重建安全
  var D = ss.insertSheet("年度決算草稿");
  var YR = "TEXT('設定'!$B$6,\"0\")";
  var JT = "'收支日記簿'!$T$2:$T$5000", JE = "'收支日記簿'!$E$2:$E$5000", JG = "'收支日記簿'!$G$2:$G$5000", JH = "'收支日記簿'!$H$2:$H$5000";
  var OK = "(('繳費明細'!$L$2:$L$5000=\"已入帳\")+('繳費明細'!$L$2:$L$5000=\"已開收據\"))";
  var inc = ["會費收入", "捐贈收入", "撥入經費", "補助款收入", "會員代辦收入", "代辦收入", "孳息收入", "服務收入", "銷售收入類", "其他收入"];
  var exp = ["人事費", "辦公費", "事業費", "雜項購置", "特別費", "退休撫恤費", "預備金", "其他支出"];
  D.setColumnWidth(1, 330); D.setColumnWidth(2, 140); D.setColumnWidth(3, 380);
  function title(r, t) { D.getRange(r, 1, 1, 3).setValues([[t, "金額（元）", "說明"]]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF"); }
  D.getRange("A1").setFormula('="年度決算草稿　"&\'設定\'!B6&" 年度（1/1～12/31）"').setFontSize(15).setFontWeight("bold");
  D.getRange("A2").setValue("⚠️ 草稿／底稿，不是官方報表。送勞工局前請依其格式轉填，並請對方或會計師核對。").setFontColor("#B00020").setFontWeight("bold");

  // 一、收支餘絀表
  title(4, "一、收支餘絀表（準則第 6 條第 2 款）");
  var r = 5; D.getRange(r, 1).setValue("【收入】").setFontWeight("bold"); r++;
  var i1 = r;
  inc.forEach(function (n) {
    D.getRange(r, 1).setValue(n);
    var f = "SUMPRODUCT((" + JE + "=$A" + r + ")*(LEFT(" + JT + ",4)=" + YR + ")*(" + JG + "))";
    if (n === "會費收入") {
      f += "+'設定'!$B$11+IFERROR(SUMPRODUCT(" + OK + "*(LEFT('繳費明細'!$N$2:$N$5000,4)=" + YR + ")*('繳費明細'!$I$2:$I$5000)),0)-$B$%PRE%";
    }
    D.getRange(r, 2).setFormula("=" + f); r++;
  });
  var i2 = r - 1;
  D.getRange(r, 1).setValue("收入合計").setFontWeight("bold"); D.getRange(r, 2).setFormula("=SUM(B" + i1 + ":B" + i2 + ")"); var rIncTot = r; r += 2;
  D.getRange(r, 1).setValue("【支出】").setFontWeight("bold"); r++;
  var e1 = r;
  exp.forEach(function (n) { D.getRange(r, 1).setValue(n); D.getRange(r, 2).setFormula("=SUMPRODUCT((" + JE + "=$A" + r + ")*(LEFT(" + JT + ",4)=" + YR + ")*(" + JH + "))"); r++; });
  var e2 = r - 1;
  D.getRange(r, 1).setValue("支出合計").setFontWeight("bold"); D.getRange(r, 2).setFormula("=SUM(B" + e1 + ":B" + e2 + ")"); var rExpTot = r; r += 2;
  D.getRange(r, 1).setValue("本期餘絀").setFontWeight("bold"); D.getRange(r, 2).setFormula("=B" + rIncTot + "-B" + rExpTot); var rNet = r; r += 3;
  D.getRange(i1, 3).setValue("含繳費明細已入帳會費＋上年度預收轉入，再扣「預收下年度會費」（權責發生制，準則第 4 條）");

  // 二、資產負債表（簡化）
  title(r, "二、資產負債表（簡化版，準則第 6 條第 1 款）"); r++;
  var rPre = r + 3;   // 預收會費那一列（先算好位置供上面公式引用）
  var rA = r;
  D.getRange(r, 1).setValue("資產：現金及銀行存款（理論期末結存）"); D.getRange(r, 2).setFormula("='設定'!B2+B" + rIncTot + "+B" + rPre + "-'設定'!B11-B" + rExpTot);
  D.getRange(r, 3).setValue("年初結存＋全年收到的錢−全年支出；請與存摺＋庫存現金核對"); r++;
  D.getRange(r, 1).setValue("資產：應收款、預付費用、財產"); D.getRange(r, 2).setValue(0).setBackground("#FFF6DD"); D.getRange(r, 3).setValue("本表沒有資料來源，若有請自行填入（同時要調整淨值）"); r++;
  D.getRange(r, 1).setValue("資產合計").setFontWeight("bold"); D.getRange(r, 2).setFormula("=B" + rA + "+B" + (rA + 1)); var rAT = r; r++;
  D.getRange(r, 1).setValue("負債：預收款項（預收下年度會費）").setFontWeight("normal");
  if (r !== rPre) throw new Error("內部列號錯誤，請回報");
  D.getRange(r, 2).setFormula("=IFERROR(SUMPRODUCT(('繳費明細'!$F$2:$F$5000=\"常年會費\")*('繳費明細'!$G$2:$G$5000>'設定'!$B$6)*" + OK + "*(LEFT('繳費明細'!$N$2:$N$5000,4)=" + YR + ")*('繳費明細'!$I$2:$I$5000)),0)");
  D.getRange(r, 3).setValue("本年度收到、屬於以後年度的常年會費"); r++;
  D.getRange(r, 1).setValue("淨值：期末淨值"); D.getRange(r, 2).setFormula("=B" + rAT + "-B" + rPre); D.getRange(r, 3).setValue("＝資產合計−負債"); var rNV = r; r++;
  D.getRange(r, 1).setValue("檢核：負債＋淨值−資產（應為 0）").setFontWeight("bold"); D.getRange(r, 2).setFormula("=B" + rPre + "+B" + rNV + "-B" + rAT); D.getRange(r, 3).setValue("只檢查表內算式；真正的核對看下一行"); r++;
  D.getRange(r, 1).setValue("實際：存摺餘額＋庫存現金（請填）"); D.getRange(r, 2).setBackground("#FFF6DD"); r++;
  D.getRange(r, 1).setValue("差異（實際−理論，應為 0 或能說明）").setFontWeight("bold"); D.getRange(r, 2).setFormula('=IF(B' + (r - 1) + '="","（尚未填）",B' + (r - 1) + '-B' + rA + ')'); r += 3;

  // 三、現金流量表
  title(r, "三、現金流量表（簡化版，準則第 6 條第 3 款）"); r++;
  D.getRange(r, 1).setValue("年初現金及銀行存款"); D.getRange(r, 2).setFormula("='設定'!B2"); var c0 = r; r++;
  D.getRange(r, 1).setValue("加：本年度收到的現金（含預收會費）"); D.getRange(r, 2).setFormula("=B" + rIncTot + "+B" + rPre + "-'設定'!B11"); D.getRange(r, 3).setValue("不含上年度預收轉入（那筆去年已收）"); r++;
  D.getRange(r, 1).setValue("減：本年度支付的現金"); D.getRange(r, 2).setFormula("=B" + rExpTot); r++;
  D.getRange(r, 1).setValue("年底現金及銀行存款").setFontWeight("bold"); D.getRange(r, 2).setFormula("=SUM(B" + c0 + ":B" + (c0 + 1) + ")-B" + (c0 + 2)); r += 3;

  // 四、淨值變動表
  title(r, "四、淨值變動表（準則第 6 條第 4 款）"); r++;
  D.getRange(r, 1).setValue("年初淨值（年初結存−上年度預收會費）"); D.getRange(r, 2).setFormula("='設定'!B2-'設定'!B11"); var n0 = r; r++;
  D.getRange(r, 1).setValue("加：本期餘絀"); D.getRange(r, 2).setFormula("=B" + rNet); r++;
  D.getRange(r, 1).setValue("期末淨值").setFontWeight("bold"); D.getRange(r, 2).setFormula("=B" + n0 + "+B" + (n0 + 1)); r += 3;

  // 五、財產清冊
  title(r, "五、財產清冊（準則第 6 條第 5 款）"); r++;
  D.getRange(r, 1, 1, 3).setValues([["財產名稱／數量／購置日期／金額", "", "本表沒有財產資料，請手填；沒有財產請寫「無」"]]).setBackground("#FFF6DD"); r += 3;

  // 檢核
  D.getRange(r, 1, 1, 3).setValues([["送件前檢核", "數量", "說明"]]).setFontWeight("bold").setBackground("#B7860B").setFontColor("#FFFFFF"); r++;
  D.getRange(r, 1).setValue("日記簿「法遵檢核」有警告的筆數"); D.getRange(r, 2).setFormula("=COUNTIF('收支日記簿'!$U$2:$U$5000,\"?*\")"); D.getRange(r, 3).setValue("要先處理到 0（缺憑證、缺科目等）"); r++;
  D.getRange(r, 1).setValue("繳費明細仍是「待核對」的筆數"); D.getRange(r, 2).setFormula("=COUNTIF('繳費明細'!$L$2:$L$5000,\"待核對\")"); D.getRange(r, 3).setValue("這些錢不算收入；對上郵局明細、改「已入帳」才會進報表"); r++;
  D.getRange(r, 1).setValue("日記簿含「範例」字樣的筆數"); D.getRange(r, 2).setFormula("=COUNTIF('收支日記簿'!$S$2:$S$5000,\"*範例*\")"); D.getRange(r, 3).setValue("應為 0，否則範例資料會混進報表"); r += 2;
  D.getRange(r, 1).setValue("編製：＿＿＿＿＿　　監事稽核：＿＿＿＿＿　　理事長：＿＿＿＿＿　　日期：＿＿＿＿＿").setFontColor("#666666");

  // 把會費列公式裡的 %PRE% 換成實際預收會費那列
  var cf = D.getRange(i1, 2).getFormula().replace("%PRE%", String(rPre)); D.getRange(i1, 2).setFormula(cf);
  D.getRange("B5:B" + r).setNumberFormat("#,##0");
  ss.setActiveSheet(D);
  SpreadsheetApp.getUi().alert("✅ 已建立「年度決算草稿」。\n請先看最下面的「送件前檢核」，三項都處理好再列印。\n這是底稿，不是官方報表。");
}

/* ═══════════ 以下是進階功能（欠繳、退會、總額對帳、舊表匯入、未入會名單） ═══════════ */

/* 高榮企業工會 · 進階功能：①欠繳催繳 ②退會結算 ③每月總額對帳（存摺最後防線） ④備份狀態
   不會動到你已經貼好的資料：只「新增」分頁與欄位。可重複執行。 */

var 費_網站_ = "https://kvgheu512-oss.github.io/union-guide/pay.html";

/* 啟用（會員主檔加「退會日期」欄、建立「欠繳催繳」「退會結算」分頁、對帳檢查加「每月總額對帳」） */
function 建立進階功能_() {
  var ss = SpreadsheetApp.getActive();
  var M = ss.getSheetByName("會員主檔"), C = ss.getSheetByName("對帳檢查");
  if (!M) throw new Error("找不到「會員主檔」分頁，請先建立收費管理表");
  // ── 會員主檔：L 欄「退會日期」
  if (String(M.getRange("L1").getValue()) !== "退會日期") {
    M.getRange("L1").setValue("退會日期").setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF").setHorizontalAlignment("center");
    M.setColumnWidth(12, 100);
  }
  M.getRange("L2:L2000").setNumberFormat("yyyy-mm-dd");

  // ── 欠繳計算（隱藏的計算頁，一人一列，對應會員主檔同一列）
  var K = ss.getSheetByName("欠繳計算"); if (K) ss.deleteSheet(K);
  var P = ss.getSheetByName("欠繳催繳"); if (P) ss.deleteSheet(P);
  var Q = ss.getSheetByName("退會結算"); if (Q) ss.deleteSheet(Q);
  P = ss.insertSheet("欠繳催繳"); Q = ss.insertSheet("退會結算"); K = ss.insertSheet("欠繳計算");

  // 欠繳催繳：參數
  P.getRange("A1").setValue("📮 欠繳催繳名單（自動計算，不用輸入）").setFontSize(15).setFontWeight("bold");
  P.getRange("A2").setValue("算到哪個月（可改，例 2026-12）");
  P.getRange("B2").setNumberFormat("@").setValue(Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM")).setBackground("#FFF6DD").setFontWeight("bold");
  P.getRange("A3").setValue("每月會費（元）"); P.getRange("B3").setValue(250).setBackground("#FFF6DD");
  P.getRange("A4").setValue("說明：只列「在會」且（本年度會費繳得比應繳少，或入會費沒收到）的人。繳過的月數、入會費都是從「繳費明細」自動算。催繳訊息請用「私訊」，不要貼群組（含個人資料）。").setFontColor("#666666").setWrap(true);
  P.getRange("A6:G6").setValues([["員編", "姓名", "單位", "欠繳月數", "欠繳金額", "入會費", "催繳訊息（複製這格，私訊給對方）"]]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF");
  [90, 90, 110, 80, 90, 80, 520].forEach(function (w, i) { P.setColumnWidth(i + 1, w); });
  P.getRange("A2:A3").setFontWeight("bold"); P.setColumnWidth(1, 220);
  P.setFrozenRows(6);

  // 欠繳計算：公式（第 2~501 列，對應會員主檔第 2~501 列）
  var hdr = ["員編", "姓名", "單位", "狀態", "應繳月數", "已繳月數", "欠繳月數", "欠繳金額", "入會費已繳(1/0)", "催繳訊息", "退會日期", "多繳月數", "多繳金額"];
  K.getRange(1, 1, 1, hdr.length).setValues([hdr]).setFontWeight("bold");
  var Y = "VALUE(LEFT('欠繳催繳'!$B$2,4))", MO = "VALUE(RIGHT('欠繳催繳'!$B$2,2))", FEE = "'欠繳催繳'!$B$3";
  var f = {
    A: "=IF('會員主檔'!A2=\"\",\"\",'會員主檔'!A2)",
    B: "=IF(A2=\"\",\"\",'會員主檔'!B2)",
    C: "=IF(A2=\"\",\"\",'會員主檔'!C2)",
    D: "=IF(A2=\"\",\"\",'會員主檔'!G2)",
    E: "=IF(A2=\"\",\"\",LET(y," + Y + ",m," + MO + ",j,'會員主檔'!F2,l,'會員主檔'!L2,s,IF(j=\"\",1,IF(YEAR(j)<y,1,IF(YEAR(j)>y,13,MONTH(j)))),e,IF(l=\"\",m,IF(YEAR(l)<y,0,IF(YEAR(l)>y,m,MIN(m,MONTH(l))))),MAX(0,e-s+1)))",
    F: "=IF(A2=\"\",\"\",SUMIFS('繳費明細'!$H$2:$H$2000,'繳費明細'!$C$2:$C$2000,A2,'繳費明細'!$F$2:$F$2000,\"常年會費\",'繳費明細'!$G$2:$G$2000," + Y + ",'繳費明細'!$L$2:$L$2000,\"<>作廢\",'繳費明細'!$L$2:$L$2000,\"<>已退費\")+IF('會員主檔'!H2=\"\",0,SUMIFS('繳費明細'!$H$2:$H$2000,'繳費明細'!$C$2:$C$2000,'會員主檔'!H2,'繳費明細'!$F$2:$F$2000,\"常年會費\",'繳費明細'!$G$2:$G$2000," + Y + ",'繳費明細'!$L$2:$L$2000,\"<>作廢\",'繳費明細'!$L$2:$L$2000,\"<>已退費\")))",
    G: "=IF(A2=\"\",\"\",E2-F2)",
    H: "=IF(A2=\"\",\"\",IF(G2>0,G2*" + FEE + ",0))",
    I: "=IF(A2=\"\",\"\",IF(COUNTIFS('繳費明細'!$C$2:$C$2000,A2,'繳費明細'!$F$2:$F$2000,\"入會費\",'繳費明細'!$L$2:$L$2000,\"<>作廢\")>0,1,0))",
    J: "=IF(A2=\"\",\"\",IF(AND(D2=\"在會\",OR(G2>0,I2=0)),B2&\"您好，我是高榮企業工會總務。\"&IF(G2>0,\"依紀錄，您 \"&" + Y + "&\" 年會費到 \"&" + MO + "&\" 月，尚欠 \"&G2&\" 個月（\"&TEXT(H2,\"#,##0\")&\" 元）。\",\"\")&IF(I2=0,\"入會費 1,250 元尚未收到。\",\"\")&\"若已經繳款，請回覆匯款帳號後五碼，我們幫您核對；繳費方式：" + 費_網站_ + "。謝謝！\",\"\"))",
    K: "=IF(A2=\"\",\"\",IF('會員主檔'!L2=\"\",\"\",'會員主檔'!L2))",
    L: "=IF(A2=\"\",\"\",IF(D2=\"出會\",MAX(0,F2-E2),0))",
    M: "=IF(A2=\"\",\"\",L2*" + FEE + ")"
  };
  Object.keys(f).forEach(function (c) { K.getRange(c + "2").setFormula(f[c]); });
  K.getRange("A2:M2").copyTo(K.getRange("A3:M501"));
  K.getRange("K2:K501").setNumberFormat("yyyy-mm-dd");

  // 欠繳催繳：自動列出名單
  P.getRange("A7").setFormula("=IFERROR(QUERY('欠繳計算'!A2:J501,\"select A,B,C,G,H,I,J where D='在會' and (G>0 or I=0) order by G desc\",0),\"🎉 目前沒有人欠繳\")");
  P.getRange("F7:F500").setNumberFormat("0").setHorizontalAlignment("center");
  P.getRange("E7:E500").setNumberFormat("#,##0");
  P.getRange("G7:G500").setWrap(true);
  P.getRange("F6").setNote("1＝入會費已繳　0＝入會費沒收到");

  // 退會結算
  Q.getRange("A1").setValue("🚪 退會結算（自動計算）").setFontSize(15).setFontWeight("bold");
  Q.getRange("A2").setValue("做法：到「會員主檔」把狀態改成「出會」，「退會日期」會自動填今天（可改）。這頁就會列出他繳了幾個月、該繳幾個月、可能多繳幾個月。").setFontColor("#666666").setWrap(true);
  Q.getRange("A3").setValue("⚠ 是否退費、退多少，依《章程》與《會員入退會辦法》，由理事會決定；這裡只幫你算「多繳了幾個月」。退費後，把「繳費明細」該筆的狀態改成「已退費」。").setFontColor("#B7860B").setWrap(true);
  Q.getRange("A5:H5").setValues([["員編", "姓名", "單位", "退會日期", "已繳月數", "應繳月數（算到退會當月）", "多繳月數", "多繳金額（元）"]]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF");
  [90, 90, 110, 100, 90, 160, 90, 110].forEach(function (w, i) { Q.setColumnWidth(i + 1, w); });
  Q.setFrozenRows(5);
  Q.getRange("A6").setFormula("=IFERROR(QUERY('欠繳計算'!A2:M501,\"select A,B,C,K,F,E,L,M where D='出會' order by K desc\",0),\"目前沒有已退會的人\")");
  Q.getRange("D6:D500").setNumberFormat("yyyy-mm-dd");
  Q.getRange("H6:H500").setNumberFormat("#,##0");
  Q.setConditionalFormatRules([SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied("=AND($A6<>\"\",$G6>0)").setBackground("#FFF6DD").setRanges([Q.getRange("A6:H500")]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied("=AND($A6<>\"\",$D6=\"\")").setBackground("#FDECEA").setRanges([Q.getRange("A6:H500")]).build()]);

  // 欠繳計算：隱藏，排到最後
  K.setTabColor("#999999"); K.hideSheet();

  // ── 對帳檢查：每月總額對帳（存摺最後防線）
  if (C) {
    C.getRange("A10:C10").setValues([["【每月總額對帳】", "數字", "怎麼看"]]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF");
    C.getRange("A11").setValue("月份（可改，例 2026-11）");
    C.getRange("B11").setNumberFormat("@").setValue(Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM")).setBackground("#FFF6DD").setFontWeight("bold");
    C.getRange("A12").setValue("本月郵局入帳合計（銀行入帳分頁）");
    C.getRange("B12").setFormula("=SUMIFS('銀行入帳'!B2:B2000,'銀行入帳'!E2:E2000,SUBSTITUTE(B11,\"-\",\"\")&\"*\")");
    C.getRange("A13").setValue("本月繳費明細（非現金）應收合計");
    C.getRange("B13").setFormula("=SUMPRODUCT(('繳費明細'!N2:N2000=B11)*('繳費明細'!J2:J2000<>\"現金\")*('繳費明細'!L2:L2000<>\"作廢\")*('繳費明細'!I2:I2000))");
    C.getRange("A14").setValue("差額（入帳 − 應收）").setFontWeight("bold");
    C.getRange("B14").setFormula("=B12-B13");
    C.getRange("A15").setValue("本月現金收入（要存進郵局或登記零用金）");
    C.getRange("B15").setFormula("=SUMPRODUCT(('繳費明細'!N2:N2000=B11)*('繳費明細'!J2:J2000=\"現金\")*('繳費明細'!L2:L2000<>\"作廢\")*('繳費明細'!I2:I2000))");
    C.getRange("C12:C15").setValues([["郵局實際進來的錢（以匯入的入帳明細為準）"], ["登記要收的錢（不含現金）"], ["不是 0：可能漏匯入、漏登，或少收／多收。到「銀行入帳」看 ❌ ⚠ 的那幾筆"], ["現金不會出現在郵局入帳；請確認已存入，或記進收支日記簿"]]);
    C.getRange("B12:B15").setNumberFormat("#,##0").setHorizontalAlignment("center").setFontWeight("bold");
    C.setConditionalFormatRules(C.getConditionalFormatRules().concat([
      SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied("=$B$14<>0").setBackground("#FDECEA").setRanges([C.getRange("B14")]).build(),
      SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied("=$B$14=0").setBackground("#EAF6EE").setRanges([C.getRange("B14")]).build()]));
    C.getRange("C11").setValue("提醒：入帳月份看的是「入帳核對碼」前 6 碼（入帳日期）；繳費月份看的是「繳費日期」。跨月繳款可能對不上，下個月就會補平。").setFontColor("#666666");
  }
  return "ok";
}
function 啟用進階功能() {
  var ui = SpreadsheetApp.getUi();
  if (唯讀_()) { ui.alert("你的帳號是唯讀／稽核，這個動作只有總務可以做。"); return; }
  if (ui.alert("要啟用「欠繳催繳／退會結算／每月總額對帳」嗎？\n只會新增分頁與一個欄位，不會動你已貼的資料。", ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  建立進階功能_(); ui.alert("✅ 已啟用。請看「欠繳催繳」「退會結算」分頁，以及「對帳檢查」下方的「每月總額對帳」。");
}

/* 會員主檔的欄位位置：找抬頭「員編」在第幾欄。最左邊多插一欄（例如「序號」）也沒關係，程式會自動往右對齊。
   回傳偏移量：員編在 A 欄＝0，在 B 欄＝1。 */
function 會員偏移_(M) {
  try {
    var n = Math.min(Math.max(M.getLastColumn(), 1), 30), h = M.getRange(1, 1, 1, n).getValues()[0];
    for (var i = 0; i < h.length; i++) if (String(h[i]).replace(/\s/g, "") === "員編") return i;
  } catch (e) {}
  return 0;
}
function 欄字母_(n) { var s = ""; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }

/* 狀態改成「出會」時，自動填入退會日期（今天），不用再手打 */
function onEdit(e) {
  try {
    var r = e.range, sh = r.getSheet();
    if (sh.getName() !== "會員主檔" || r.getRow() < 2) return;
    var off = 會員偏移_(sh);
    if (r.getColumn() !== 7 + off) return;
    if (String(r.getValue()) === "出會" && String(sh.getRange(r.getRow(), 12 + off).getValue()) === "") sh.getRange(r.getRow(), 12 + off).setValue(new Date());
  } catch (err) {}
}

/* 小幫手用：備份與新功能狀態、一鍵安裝 */
function 小幫手_狀態() {
  var ss = SpreadsheetApp.getActive(), tr = ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); });
  return { backup: tr.indexOf("月結備份") >= 0, log: tr.indexOf("logEdit") >= 0, extras: !!ss.getSheetByName("欠繳催繳"), ro: 唯讀_() };
}
function 小幫手_裝備份() {
  僅限編輯者_();
  var tr = ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); });
  if (tr.indexOf("月結備份") < 0) ScriptApp.newTrigger("月結備份").timeBased().onMonthDay(1).atHour(3).create();
  if (tr.indexOf("logEdit") < 0) ScriptApp.newTrigger("logEdit").forSpreadsheet(SpreadsheetApp.getActive()).onEdit().create();
  月結備份(); return "ok";
}
function 小幫手_啟用進階() { 僅限編輯者_(); return 建立進階功能_(); }
function 小幫手_催繳文字() {
  var K = SpreadsheetApp.getActive().getSheetByName("欠繳計算"); if (!K) return "";
  var v = K.getRange(2, 10, 500, 1).getValues().map(function (r) { return String(r[0]); }).filter(function (x) { return x; });
  return v.join("\n\n──────\n\n");
}

/* ═══════════════ 從「暫存」匯入繳費（把舊表的 ●★8~12 轉成繳費明細，不經過網站） ═══════════════
   「暫存」A1 的公式要抓 7 欄（員編、姓名、單位、職稱、2026、2027、實收金額）。
   規則：● ＝ 入會費 1,250；★ ＝ 常年會費；有「8~12」＝ 8 月到 12 月共 5 個月，沒寫就算 12 個月。
   有 ● 又寫「8~12」→ 入會日期補 該年8月。狀態一律先放「待核對」（等你對完銀行入帳再改）。 */
function 解析舊表繳費_(txt, year) {
  var s = String(txt || "").trim(), out = { rows: [], joinMonth: 0, warn: "" };
  if (!s) return out;
  var hasJoin = s.indexOf("●") >= 0 || s.indexOf("•") >= 0 || s.indexOf("○") >= 0;
  var hasFee = s.indexOf("★") >= 0 || s.indexOf("☆") >= 0;
  var m = s.match(/(\d{1,2})\s*[~～〜\-–]\s*(\d{1,2})/), months = 12;
  if (m) { var a = parseInt(m[1], 10), b = parseInt(m[2], 10); if (a >= 1 && b <= 12 && b >= a) { months = b - a + 1; if (hasJoin) out.joinMonth = a; } }
  else if (hasFee && hasJoin) out.warn = "月數沒寫，暫以12個月，請確認";
  if (hasJoin) out.rows.push({ item: "入會費", year: year, months: "", amt: 1250 });
  if (hasFee) out.rows.push({ item: "常年會費", year: year, months: months, amt: months * 250 });
  return out;
}
function 匯入舊表繳費() {
  if (唯讀_()) { SpreadsheetApp.getUi().alert("你的帳號是唯讀／稽核，這個動作只有總務可以做。"); return; }
  var ss = SpreadsheetApp.getActive(), T = ss.getSheetByName("暫存"), D = ss.getSheetByName("繳費明細"), M = ss.getSheetByName("會員主檔"), ui = SpreadsheetApp.getUi();
  if (!T || !D || !M) { ui.alert("找不到「暫存」「繳費明細」或「會員主檔」分頁。"); return; }
  var vals = T.getRange(1, 1, Math.max(T.getLastRow(), 1), 7).getValues().filter(function (r) { return String(r[0]).trim() !== "" || String(r[1]).trim() !== ""; });
  if (!vals.length) { ui.alert("「暫存」沒有資料。請先確認 A1 的公式抓的是 7 欄（員編、姓名、單位、職稱、2026、2027、實收金額）。"); return; }
  var Y1 = 2026, Y2 = 2027, add = [], joins = {}, warns = 0, nJoin = 0, nFee = 0, people = 0;
  // 已有的紀錄不重複匯入
  var lastD = Math.min(D.getLastRow(), 5000), exist = {};
  if (lastD >= 2) D.getRange(2, 1, lastD - 1, 13).getValues().forEach(function (r) { if (String(r[2]).trim() && String(r[0]).indexOf("範例") < 0 && String(r[2]).indexOf("範例") < 0) exist[String(r[2]).trim() + "|" + r[5] + "|" + r[6]] = 1; });
  vals.forEach(function (r) {
    var emp = String(r[0]).trim(), nm = String(r[1]).trim(), unit = String(r[2]).trim(), note = String(r[6] || "").trim(), any = false;
    [[r[4], Y1], [r[5], Y2]].forEach(function (c) {
      var p = 解析舊表繳費_(c[0], c[1]);
      if (p.joinMonth && !joins[emp]) joins[emp] = c[1] + "-" + ("0" + p.joinMonth).slice(-2) + "-01";
      p.rows.forEach(function (x) {
        var key = emp + "|" + x.item + "|" + x.year; if (exist[key]) return; exist[key] = 1;
        var memo = [p.warn, note].filter(function (z) { return z; }).join("；"); if (p.warn) warns++;
        add.push(["EMP-" + emp, "", emp, nm, unit, x.item, x.year, x.months, x.amt, "郵局轉帳", "", "待核對", memo]);
        if (x.item === "入會費") nJoin++; else nFee++; any = true;
      });
    });
    if (any) people++;
  });
  if (!add.length) { ui.alert("沒有可新增的繳費紀錄（可能都已經匯入過了）。"); return; }
  var msg = "將新增 " + add.length + " 列繳費紀錄（" + people + " 位會員）：\n入會費 " + nJoin + " 筆、常年會費 " + nFee + " 筆。" + (warns ? "\n⚠ 有 " + warns + " 筆沒寫月數，暫以 12 個月，備註會標出來。" : "") + "\n\n狀態先放「待核對」，核對碼先用 EMP-員編。\n確定要匯入嗎？（做錯可按 Ctrl+Z，或用版本記錄還原）";
  if (ui.alert(msg, ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  小幫手_清範例();
  var last = Math.min(D.getLastRow(), 5000), start = 2;
  if (last >= 2) { var col = D.getRange(2, 1, last - 1, 13).getValues(); for (var i = col.length - 1; i >= 0; i--) { if (col[i].join("") !== "") { start = i + 3; break; } } }
  D.getRange(start, 1, add.length, 13).setValues(add);
  // 補入會日期（只補空白的）
  var lm = Math.min(M.getLastRow(), 5000), filled = 0;
  if (lm >= 2) {
    var mo = 會員偏移_(M), mv = M.getRange(2, 1 + mo, lm - 1, 6).getValues();
    mv.forEach(function (r, i) { var e = String(r[0]).trim(); if (e && joins[e] && String(r[5]).trim() === "") { M.getRange(i + 2, 6 + mo).setValue(joins[e]); filled++; } });
  }
  ui.alert("✅ 已匯入 " + add.length + " 列繳費紀錄，並補了 " + filled + " 位的入會日期。\n\n接著請到「繳費明細」看一眼，再按小幫手的「檢查這一頁」。");
}

/* ═══════════════ 未入會名單：舊表裡有名字、但 2026／2027 都沒填 ●★ 的人（招募用） ═══════════════ */
function 建立未入會名單() {
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi();
  if (唯讀_()) { ui.alert("你的帳號是唯讀／稽核，這個動作只有總務可以做。"); return; }
  var r1 = ui.prompt("未入會名單（1/2）", "請貼上「舊表（Google 版）」的網址：", ui.ButtonSet.OK_CANCEL);
  if (r1.getSelectedButton() !== ui.Button.OK) return;
  var m = String(r1.getResponseText()).match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (!m) { ui.alert("這看起來不是 Google 試算表網址（要有 /d/ 一大串英數字）。請重新操作。"); return; }
  var r2 = ui.prompt("未入會名單（2/2）", "舊表最下面的分頁名稱（例：工作表1）：", ui.ButtonSet.OK_CANCEL);
  if (r2.getSelectedButton() !== ui.Button.OK) return;
  var tab = String(r2.getResponseText()).trim() || "工作表1";
  var url = "https://docs.google.com/spreadsheets/d/" + m[1];
  var old = ss.getSheetByName("未入會名單"); if (old) ss.deleteSheet(old);
  var S = ss.insertSheet("未入會名單");
  S.getRange("A1").setValue("📋 未入會名單（自動，不用輸入）").setFontSize(15).setFontWeight("bold");
  S.getRange("A2").setFormula('="舊表裡有名字、但 2026／2027 都沒有 ● ★ 的人，共 "&COUNTA(B5:B)&" 位。這些人還不是會員，邀請訊息請私訊給對方，不要貼群組。"').setFontColor("#666666");
  S.getRange("A4:E4").setValues([["員編", "姓名", "單位", "職稱", "邀請訊息（複製這格，私訊給對方）"]]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF");
  [90, 90, 110, 90, 560].forEach(function (w, i) { S.setColumnWidth(i + 1, w); });
  S.setFrozenRows(4);
  var f = '=IFERROR(LET(d,IMPORTRANGE("' + url + '","\'' + tab.replace(/'/g, "''") + '\'!A2:G"),FILTER(CHOOSECOLS(d,3,4,2,1),(CHOOSECOLS(d,4)<>"")*(CHOOSECOLS(d,5)="")*(CHOOSECOLS(d,6)=""))),"（沒有符合的人，或還沒允許存取）")';
  S.getRange("A5").setFormula(f);
  S.getRange("E5").setFormula('=ARRAYFORMULA(IF(B5:B="","",B5:B&"您好，我是高榮企業工會總務。工會目前接受會員加入：入會費 1,250 元，常年會費每月 250 元。有意願的話，入會說明與申請方式請看：https://kvgheu512-oss.github.io/union-guide/ 。如果不需要，請直接忽略，謝謝！"))');
  S.getRange("E5:E500").setWrap(true);
  ss.setActiveSheet(S);
  ui.alert("✅ 已建立「未入會名單」。\n如果 A5 顯示 #REF!，點那一格，按「允許存取」。\n\n名單出來後，到小幫手按「取得邀請訊息」。");
}
function 小幫手_邀請文字() {
  var S = SpreadsheetApp.getActive().getSheetByName("未入會名單"); if (!S) return "";
  var n = Math.min(S.getLastRow(), 600); if (n < 5) return "";
  return S.getRange(5, 5, n - 4, 1).getValues().map(function (r) { return String(r[0]); }).filter(function (x) { return x; }).join("\n\n──────\n\n");
}

/* ═══ 郵局明細轉入銀行入帳 ═══
   用法：選單「郵局明細轉入銀行入帳」→ 第一次會建立「郵局暫存」分頁 → 把網路郵局下載的明細整份貼在 A1（不用整理）→ 再選一次選單。
   只挑「存款金額 > 0」的列；備註前面的 5 碼數字當「匯款帳號後5碼」；已轉過的不會重複（用 日期＋金額＋後5碼＋時間 判斷）。 */
function 半形_(s) { return String(s == null ? "" : s).replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }); }

function 解析郵局明細_(rows) {
  var hi = -1, ix = {};
  for (var i = 0; i < rows.length && hi < 0; i++) {
    var cells = rows[i].map(function (c) { return String(c == null ? "" : c).replace(/\s/g, ""); });
    if (cells.some(function (c) { return c.indexOf("存款金額") >= 0; })) {
      hi = i;
      cells.forEach(function (c, j) {
        if (c.indexOf("交易日期") >= 0) ix.date = j; else if (c === "摘要") ix.sum = j; else if (c.indexOf("存款金額") >= 0) ix.dep = j;
        else if (c === "備註") ix.memo = j; else if (c === "附言") ix.note = j;
      });
    }
  }
  if (hi < 0 || ix.date == null || ix.dep == null) return { error: "找不到抬頭列（要有「交易日期」「存款金額」）。請確認整份明細從 A1 貼起。" };
  function cell(row, k) { return k != null && row[k] != null ? 半形_(row[k]).trim() : ""; }
  var hdrLen = rows[hi].length, hasTimeCol = ix.date + 1 < hdrLen && String(rows[hi][ix.date + 1]).replace(/\s/g, "").indexOf("交易時間") >= 0;
  var lastKey = ["note", "memo", "dep", "sum", "date"].filter(function (k) { return ix[k] != null; }).map(function (k) { return ix[k]; });
  var tail = Math.max.apply(null, lastKey);
  var items = [], skipped = 0, noAcct = 0, ents = [];
  for (var r = hi + 1; r < rows.length; r++) {
    var row = rows[r].slice();
    // 貼上時若「日期 時間」被空格拆成兩格，欄位會整個往右偏：把它們併回一格
    if (!hasTimeCol && row[ix.date + 1] != null && /^\s*\d{1,2}:\d{2}(:\d{2})?\s*$/.test(String(row[ix.date + 1])) && !(Object.prototype.toString.call(row[ix.date]) === "[object Date]")) {
      row.splice(ix.date, 2, String(row[ix.date]).trim() + " " + String(row[ix.date + 1]).trim());
    }
    // 備註／附言裡有空格被拆成多格：最後一欄以後的內容併成一格
    if (ix.note != null && ix.note === tail && row.length > tail + 1) {
      row.splice(tail, row.length - tail, row.slice(tail).filter(function (x) { return x != null && String(x).trim() !== ""; }).join(" "));
    }
    var dv = row[ix.date];
    if (dv == null || String(dv).trim() === "") continue;
    var roc = "", tm = "", m;
    if (Object.prototype.toString.call(dv) === "[object Date]") {
      var y = dv.getFullYear(); if (y > 1911) y -= 1911;
      roc = y + "/" + ("0" + (dv.getMonth() + 1)).slice(-2) + "/" + ("0" + dv.getDate()).slice(-2);
      tm = ("0" + dv.getHours()).slice(-2) + ":" + ("0" + dv.getMinutes()).slice(-2) + ":" + ("0" + dv.getSeconds()).slice(-2);
    } else {
      var ds = 半形_(dv).trim();
      if ((m = ds.match(/^(\d{2,4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/))) {
        var yy = parseInt(m[1], 10); if (yy > 1911) yy -= 1911;
        roc = yy + "/" + ("0" + m[2]).slice(-2) + "/" + ("0" + m[3]).slice(-2);
      } else { continue; }
      if ((m = ds.match(/(\d{1,2}:\d{2}(?::\d{2})?)/))) tm = m[1];
      else if (hasTimeCol && (m = String(row[ix.date + 1]).match(/(\d{1,2}:\d{2}(?::\d{2})?)/))) tm = m[1];
    }
    var sum = cell(row, ix.sum), memo = cell(row, ix.memo), note = cell(row, ix.note);
    ents.push({ r: r, key: roc + "|" + tm, date: roc, time: tm, sum: sum, memo: memo, note: note,
                cont: sum.replace(/\s/g, "") === "續上一筆", amt: Number(cell(row, ix.dep).replace(/[,\s]/g, "")) });
  }
  // 「續上一筆」可能排在主列前面，也可能排在後面（不同下載方式順序不同）。
  // 所以不看前後位置，改看「同一個日期＋時間」：同一秒的補充列，歸給同一秒的那筆存款（同一秒有多筆時才取最近的一筆）。
  var mainsByKey = {};
  ents.forEach(function (e) {
    if (e.cont) return;
    if (!(e.amt > 0)) { skipped++; return; }          // 提款或 0 元：略過
    var it = { date: e.date, amt: e.amt, time: e.time, sum: e.sum, memos: [e.memo], notes: [e.note], row: e.r + 1, _r: e.r };
    items.push(it); (mainsByKey[e.key] = mainsByKey[e.key] || []).push(it);
  });
  ents.forEach(function (e) {
    if (!e.cont) return;
    var cands = mainsByKey[e.key]; if (!cands || !cands.length) return;
    var best = cands[0]; cands.forEach(function (c) { if (Math.abs(c._r - e.r) < Math.abs(best._r - e.r)) best = c; });
    best.memos.push(e.memo); best.notes.push(e.note);
  });
  items.forEach(function (it) {
    var acct = "", rest0 = it.memos[0].replace(/\d+-[A-Za-z]+\d+/g, " "), m0 = rest0.match(/\d{5,}/);
    if (/^\s*OF-/i.test(it.memos[0])) { acct = "現金"; rest0 = ""; }        // 櫃台存款／開戶的 OF-004174 是郵局櫃台代號，不是匯款人帳號
    else if (m0) { acct = m0[0].slice(-5); rest0 = rest0.replace(m0[0], "").replace(/\d{0,4}=+/g, ""); }
    else {                                                        // 第一列沒有帳號：從補充列找，但排除「822822-NETB0001」這類交易序號
      for (var k = 1; k < it.memos.length && !acct; k++) { var m1 = it.memos[k].replace(/\d+-[A-Za-z]+\d+/g, "").match(/\d{5,}/); if (m1) acct = m1[0].slice(-5); }
    }
    if (!acct) noAcct++;
    var parts = [it.sum, rest0].concat(it.memos.slice(1), it.notes).map(function (x) { return String(x || "").replace(/=+/g, "").trim(); })
      .filter(function (x, k, arr) { return x && !/^\d+-[A-Za-z]+\d+$/.test(x) && arr.indexOf(x) === k; });
    it.acct = acct; it.desc = parts.join(" ") + (it.time ? "｜" + it.time : "");
    delete it.memos; delete it.notes; delete it.sum; delete it._r;
  });
  return { items: items, skipped: skipped, noAcct: noAcct };
}

function 郵局明細轉入銀行入帳() {
  僅限編輯者_();
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), B = ss.getSheetByName("銀行入帳");
  if (!B) { ui.alert("找不到「銀行入帳」分頁，請先建立收費管理表。"); return; }
  var T = ss.getSheetByName("郵局暫存");
  if (!T) {
    T = ss.insertSheet("郵局暫存"); T.getRange("A1:L2000").setNumberFormat("@");
    ui.alert("已建立「郵局暫存」分頁。\n\n請把網路郵局下載的明細整份貼到這個分頁的 A1（Ctrl+A 全選明細→複製→到 A1 貼上，不用整理）。\n貼好後，再選一次這個選單。"); ss.setActiveSheet(T); return;
  }
  var lr = T.getLastRow(), lc = Math.max(T.getLastColumn(), 1);
  if (lr < 2) { ui.alert("「郵局暫存」是空的。請把明細整份貼到 A1，再選一次這個選單。"); ss.setActiveSheet(T); return; }
  var res = 解析郵局明細_(T.getRange(1, 1, lr, lc).getValues());
  if (res.error) { ui.alert("❌ " + res.error); return; }
  // 已存在的（日期＋金額＋後5碼＋時間）不重複轉
  var bl = B.getLastRow(), exist = {}, startRow = 2;
  if (bl >= 2) {
    var ev = B.getRange(2, 1, Math.min(bl - 1, 1999), 4).getValues();
    ev.forEach(function (r, k) {
      if (String(r[0]).trim() !== "") startRow = k + 3;
      var t = String(r[3]).match(/｜(\d{1,2}:\d{2}(?::\d{2})?)$/);
      exist[[String(r[0]).trim(), Number(r[1]), String(r[2]).trim(), t ? t[1] : ""].join("|")] = true;
    });
  }
  var fresh = [], dup = 0, sum = 0;
  res.items.forEach(function (it) {
    var key = [it.date, it.amt, it.acct, it.time].join("|");
    if (exist[key]) { dup++; return; } exist[key] = true; fresh.push(it); sum += it.amt;
  });
  if (!fresh.length) { ui.alert("沒有需要新增的入帳。\n（存款共 " + res.items.length + " 筆，其中 " + dup + " 筆之前已轉過；略過非存款列 " + res.skipped + " 筆）"); return; }
  var msg = "讀到存款 " + res.items.length + " 筆。\n新增 " + fresh.length + " 筆，合計 " + sum.toLocaleString() + " 元。\n已轉過而略過 " + dup + " 筆；非存款列略過 " + res.skipped + " 筆。";
  if (res.noAcct) msg += "\n⚠ 其中 " + res.noAcct + " 筆備註抓不到帳號後5碼（該列「匯款帳號後5碼」會空白，要手動補）。";
  msg += "\n\n請對一下合計金額是否合理（和郵局明細加總比對）。要寫入「銀行入帳」嗎？";
  if (ui.alert(msg, ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  var vals = fresh.map(function (it) { return [it.date, it.amt, it.acct, it.desc]; });
  B.getRange(startRow, 1, vals.length, 4).setNumberFormat("@").setValues(vals);
  B.getRange(startRow, 2, vals.length, 1).setNumberFormat("#,##0").setValues(vals.map(function (v) { return [v[1]]; }));
  ss.setActiveSheet(B); B.getRange(startRow, 1).activate();
  ui.alert("✅ 已寫入 " + vals.length + " 筆到「銀行入帳」。\n下一步：到「繳費明細」把對應那幾列的「入帳核對碼」改成「銀行入帳」E 欄的核對碼，狀態改「已入帳」，並填繳費日期。");
}

/* ═══ 入帳對應：把「銀行入帳」每一筆連到會員，並拆成入會費／常年會費寫進「繳費明細」═══
   流程：選單「🔗 入帳對應（建議）」→ 產生「入帳對應」分頁（只新增還沒處理過的入帳，已填的不會被洗掉）
        → 你檢查每列的員編／類型／優惠／入會月，「差額」是 0 才算對 → 把「狀態」改成「確認」
        → 選單「✅ 套用已確認的入帳對應」→ 才會寫進「繳費明細」（狀態「已入帳」，核對碼＝銀行入帳核對碼）。
   所有拆法都只是建議；沒改成「確認」的列，一個字都不會寫進繳費明細。 */
var 入會費_ = 1250, 入會費9折_ = 1125, 入會費8折_ = 1000, 月費_ = 250;   // 8折＝成立大會當天填單入會者（人工在「入會費優惠」選；程式不會自動猜，免得和一般金額混淆）

/* 依金額與入會月，列出可能的拆法。joinMonth 可為空（不知道入會月）。 */
function 入帳建議_(amt, joinMonth, isNewThisYear) {
  var res = [];
  if (isNewThisYear === false) { if (amt > 0 && amt % 月費_ === 0 && amt <= 月費_ * 24) res.push({ type: "僅常年會費", disc: "無", months: amt / 月費_ }); return res; }
  var ms = joinMonth ? [joinMonth] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  ["新會員含明年", "新會員只當年"].forEach(function (t) {
    ["無", "9折"].forEach(function (d) {
      ms.forEach(function (m) {
        var exp = (d === "9折" ? 入會費9折_ : 入會費_) + (13 - m) * 月費_ + (t === "新會員含明年" ? 12 * 月費_ : 0);
        if (exp === amt) res.push({ type: t, disc: d, m: m });
      });
    });
  });
  if (!res.length && joinMonth && amt > 0 && amt % 月費_ === 0 && amt <= 月費_ * 24) res.push({ type: "僅常年會費", disc: "無", months: amt / 月費_ });
  return res;
}

/* 把一列確認過的資料拆成繳費明細的項目。回傳 {parts:[{item,year,months,amt}]} 或 {error}。 */
function 入帳拆分_(type, disc, joinMonth, months, payYear, actual, yearOverride) {
  var parts = [], total;
  if (type === "僅常年會費") {
    var k = Number(months); if (!(k > 0)) return { error: "月數沒填" };
    parts.push({ item: "常年會費", year: Number(yearOverride) || payYear, months: k, amt: k * 月費_ }); total = k * 月費_;
  } else if (type === "新會員含明年" || type === "新會員只當年") {
    var m = Number(joinMonth); if (!(m >= 1 && m <= 12)) return { error: "入會月沒填" };
    var fee = disc === "9折" ? 入會費9折_ : disc === "8折" ? 入會費8折_ : 入會費_;
    parts.push({ item: "入會費", year: payYear, months: "", amt: fee });
    parts.push({ item: "常年會費", year: payYear, months: 13 - m, amt: (13 - m) * 月費_ });
    total = fee + (13 - m) * 月費_;
    if (type === "新會員含明年") { parts.push({ item: "常年會費", year: payYear + 1, months: 12, amt: 12 * 月費_ }); total += 12 * 月費_; }
  } else return { error: "類型沒選" };
  if (total !== Number(actual)) return { error: "拆出來 " + total + " 元，和實收 " + actual + " 元差 " + (Number(actual) - total) + " 元" };
  return { parts: parts };
}

/* 摘要裡有沒有這個姓名。先去掉所有空白；郵局會把姓名中某一個字遮成 0／○／＊ 之類的符號，
   所以只要「長度一樣、只有一個位置是非中文字元、其餘字都相同」就算吻合（兩個字的名字也適用，例：巫0、0佳）。 */
/* 暱稱對照：只收「特別指定」的暱稱（例：小巫→某員編）。一般暱稱都是取名字，已由姓名比對處理，不必登記。
   想加減隨時改「暱稱對照」分頁就好（A暱稱、B員編），不用動程式。 */
function 取得暱稱對照_(ss) {
  var S = ss.getSheetByName("暱稱對照");
  if (!S) {
    S = ss.insertSheet("暱稱對照");
    S.getRange(1, 1, 1, 3).setValues([["暱稱（摘要裡會出現的字）", "員編", "備註（本人是誰，自己看的）"]]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF");
    S.getRange("A:B").setNumberFormat("@"); S.getRange(2, 1, 1, 3).setValues([["小巫", "", "← 請在 B2 填「小巫」本人的員編，之後摘要有「小巫」就自動對到這個人"]]);
    S.setFrozenRows(1); S.setColumnWidth(1, 170); S.setColumnWidth(2, 100); S.setColumnWidth(3, 420);
  }
  var l = S.getLastRow(), out = [];
  if (l >= 2) S.getRange(2, 1, l - 1, 2).getValues().forEach(function (r) { var n = String(r[0]).replace(/\s+/g, ""), id = String(r[1]).trim(); if (n && id) out.push({ nick: n, id: id }); });
  return out;
}

/* 姓名比對分兩層：先找「全名完整出現」的人；只有完全找不到時，才退一步用「只寫名字（不含姓）」去找。
   避免「柯慧淳」出現時，另一位同名字部分的人（例：陳慧淳）也被拉進來，造成「多位會員」而不預填。 */
function 嚴格優先(mem, desc) {
  var strict = mem.filter(function (m) { return 姓名比對_(desc, m.name, false); });
  return strict.length ? strict : mem.filter(function (m) { return 姓名比對_(desc, m.name, true); });
}

function 姓名比對_(desc, name, loose) {
  desc = String(desc || "").replace(/\s+/g, ""); name = String(name || "").replace(/\s+/g, "");
  if (name.length < 2) return false;
  if (desc.indexOf(name) >= 0) return true;
  if (loose && name.length >= 3 && desc.indexOf(name.slice(1)) >= 0) return true;   // 轉帳人只寫名字不寫姓（例：濟涵會費）：3字以上姓名，名字部分出現就算候選（仍需人確認）
  var cjk = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/;
  for (var i = 0; i + name.length <= desc.length; i++) {
    var miss = 0, ok = true;
    for (var k = 0; k < name.length; k++) {
      var c = desc.charAt(i + k);
      if (c === name.charAt(k)) continue;
      if (!cjk.test(c)) { miss++; continue; }
      ok = false; break;
    }
    if (ok && miss === 1) return true;
  }
  return false;
}

/* 讀「未入會名單」（A員編 B姓名 C單位 D職稱，第5列起）。這些人舊表有名字、但還沒繳費入會；他們第一次轉帳時就會出現在郵局明細裡。 */
function 讀未入會名單_(ss) {
  var S = ss.getSheetByName("未入會名單"), out = [];
  if (!S || S.getLastRow() < 5) return out;
  S.getRange(5, 1, S.getLastRow() - 4, 4).getValues().forEach(function (r) {
    var id = String(r[0]).trim(), name = String(r[1]).trim();
    if (id && name && !/^#/.test(id)) out.push({ id: id, name: name, unit: String(r[2]).trim(), title: String(r[3]).trim() });
  });
  return out;
}

function 入帳對應() {
  僅限編輯者_();
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), B = ss.getSheetByName("銀行入帳"), M = ss.getSheetByName("會員主檔");
  if (!B || !M) { ui.alert("找不到「銀行入帳」或「會員主檔」分頁。"); return; }
  var T = ss.getSheetByName("入帳對應"), created = false;
  if (!T) {
    created = true; T = ss.insertSheet("入帳對應");
    var hd = ["入帳日期", "金額", "匯款帳號後5碼", "摘要", "銀行核對碼", "員編（確認）", "姓名", "類型", "入會費優惠", "入會月", "月數（僅常年會費）", "常年會費年度（僅常年會費）", "預期金額", "差額（0才對）", "狀態", "說明"];
    T.getRange(1, 1, 1, hd.length).setValues([hd]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF").setHorizontalAlignment("center");
    T.setFrozenRows(1); [95, 80, 90, 260, 130, 100, 80, 120, 90, 70, 90, 110, 90, 90, 80, 340].forEach(function (w, i) { T.setColumnWidth(i + 1, w); });
    T.getRange("A:A").setNumberFormat("@"); T.getRange("C:C").setNumberFormat("@"); T.getRange("F:F").setNumberFormat("@");
    function dd(a1, list) { T.getRange(a1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(list, true).setAllowInvalid(false).build()); }
    dd("H2:H2000", ["新會員含明年", "新會員只當年", "僅常年會費", "善心捐款", "其他非會費"]); dd("I2:I2000", ["無", "9折", "8折"]); dd("O2:O2000", ["待確認", "確認", "已套用", "略過"]);
  }
  var bl = B.getLastRow(); if (bl < 2) { ui.alert("「銀行入帳」是空的，請先用「郵局明細轉入銀行入帳」。"); return; }
  var bv = B.getRange(2, 1, Math.min(bl - 1, 1999), 5).getValues();
  var tl = T.getLastRow(), tv = tl >= 2 ? T.getRange(2, 1, tl - 1, 15).getValues() : [], have = {}, acctMap = {};
  tv.forEach(function (r) {
    have[[String(r[0]).trim(), Number(r[1]), String(r[2]).trim(), String(r[3]).trim()].join("|")] = true;
    if (r[14] === "已套用" && String(r[2]).trim() && String(r[5]).trim()) { var a = String(r[2]).trim(); (acctMap[a] = acctMap[a] || {})[String(r[5]).trim()] = true; }
  });
  var AC0 = 取得帳號對照_(ss), al0 = AC0.getLastRow();
  (al0 >= 2 ? AC0.getRange(2, 1, al0 - 1, 2).getValues() : []).forEach(function (r) { var a = String(r[0]).trim(), i = String(r[1]).trim(); if (a && i) (acctMap[a] = acctMap[a] || {})[i] = true; });
  var mOff = 會員偏移_(M), ml = M.getLastRow(), mv = ml >= 2 ? M.getRange(2, 1 + mOff, ml - 1, 9).getValues() : [], mem = [];
  mv.forEach(function (r) { if (String(r[0]).trim() && String(r[1]).trim()) mem.push({ id: String(r[0]).trim(), name: String(r[1]).trim(), join: r[5], code: String(r[8] == null ? "" : r[8]).trim() }); });
  var 未入會 = 讀未入會名單_(ss).filter(function (p) { return !mem.some(function (m) { return m.id === p.id; }); });
  var 暱稱表 = 取得暱稱對照_(ss);
  function 暱稱ids(d) { var o = []; 暱稱表.forEach(function (x) { if (d.replace(/\s+/g, "").indexOf(x.nick) >= 0 && mem.some(function (m) { return m.id === x.id; })) o.push(x.id); }); return o; }
  var start = tl >= 2 ? tl + 1 : 2, rows = [], added = 0, auto = 0;
  bv.forEach(function (b) {
    var date = String(b[0]).trim(), amt = Number(b[1]), a5 = String(b[2]).trim(), desc = String(b[3]).trim(), code = String(b[4]).trim();
    if (!date || !(amt > 0)) return;
    var key = [date, amt, a5, desc].join("|"); if (have[key]) return; have[key] = true;
    var why = [], hint = 認人_(a5 && acctMap[a5] ? Object.keys(acctMap[a5]) : [],
      mem.filter(function (m) { return m.code && 代碼比對_(desc, m.code); }).map(function (m) { return m.id; }),
      嚴格優先(mem, desc).map(function (m) { return m.id; }).concat(暱稱ids(desc))), id = hint.id;
    if (!id && !hint.detail) {                                   // 會員主檔認不出來：看看是不是「未入會名單」裡剛繳費的人
      var pm = 嚴格優先(未入會, desc);
      if (pm.length === 1) { id = pm[0].id; hint = { id: id, basis: "未入會名單", detail: "摘要姓名 " + pm[0].name + " 在「未入會名單」（員編 " + id + "），目前還不是會員；確認套用時會自動加進會員主檔" }; }
      else if (pm.length > 1) hint = { id: "", basis: "", detail: "摘要姓名同時像「未入會名單」的多個人（" + pm.map(function (p) { return p.name; }).join("、") + "），請自己選" };
    }
    if (hint.basis) why.push("【依據：" + hint.basis + "】" + hint.detail); else why.push(hint.detail || "摘要沒有可辨識的姓名、代碼，後5碼也沒登記過，請自己選員編");
    var payYear = parseInt(date.slice(0, 3), 10) + 1911, jm = "", isNew = null;
    if (id) {
      var m0 = mem.filter(function (m) { return m.id === id; })[0], jd = m0 && m0.join;
      if (Object.prototype.toString.call(jd) === "[object Date]") { if (jd.getFullYear() === payYear) { jm = jd.getMonth() + 1; isNew = true; } else isNew = false; }
    }
    var type = "", disc = "無", months = "", yr = "";
    var cand = id ? 入帳建議_(amt, jm, isNew === null ? undefined : isNew) : 入帳建議_(amt, "", undefined);
    if (id && cand.length === 1) {
      type = cand[0].type; disc = cand[0].disc; if (cand[0].m) jm = cand[0].m; if (type === "僅常年會費") { months = cand[0].months; yr = payYear + (parseInt(date.slice(4, 6), 10) >= 11 && /116/.test(desc) ? 1 : 0); }
      why.push("依金額 " + amt + " 建議：" + type + (disc === "9折" ? "（入會費9折）" : "")); auto++;
    } else if (cand.length === 1 && !id) why.push("金額 " + amt + " 的可能拆法是「" + cand[0].type + (cand[0].disc === "9折" ? "（9折）" : "") + "」，請先選員編再確認");
    else if (cand.length > 1) why.push("金額 " + amt + " 有 " + cand.length + " 種可能拆法，請自己選（例：" + cand.slice(0, 3).map(function (c) { return c.type + (c.m ? c.m + "月入會" : "") + (c.disc === "9折" ? "9折" : ""); }).join("、") + "）");
    else why.push("金額 " + amt + " 套不進入會費／月費的算法，需人工處理");
    rows.push([date, amt, a5, desc, code, id, "", type, disc, jm, months, yr, "", "", "待確認", why.join("；")]);
  });
  if (!rows.length) { ui.alert(created ? "「銀行入帳」沒有可對應的入帳。" : "沒有新的入帳需要處理（「入帳對應」已涵蓋「銀行入帳」全部）。"); ss.setActiveSheet(T); return; }
  rows.forEach(function (r, i) {
    var n = start + i;
    r[6] = '=IFERROR(INDEX(\'會員主檔\'!$' + 欄字母_(2 + mOff) + ':$' + 欄字母_(2 + mOff) + ',MATCH($F' + n + ',\'會員主檔\'!$' + 欄字母_(1 + mOff) + ':$' + 欄字母_(1 + mOff) + ',0)),"")';
    r[12] = '=IF($H' + n + '="","",IF(OR($H' + n + '="善心捐款",$H' + n + '="其他非會費"),$B' + n + ',IF($H' + n + '="僅常年會費",$K' + n + '*' + 月費_ + ',IF($I' + n + '="9折",' + 入會費9折_ + ',IF($I' + n + '="8折",' + 入會費8折_ + ',' + 入會費_ + '))+(13-$J' + n + ')*' + 月費_ + '+IF($H' + n + '="新會員含明年",' + 12 * 月費_ + ',0))))';
    r[13] = '=IF($M' + n + '="","",$B' + n + '-$M' + n + ')';
  });
  T.getRange(start, 1, rows.length, 16).setValues(rows);
  T.getRange(start, 2, rows.length, 1).setNumberFormat("#,##0"); T.getRange(start, 13, rows.length, 2).setNumberFormat("#,##0");
  ss.setActiveSheet(T);
  ui.alert("✅ 新增 " + rows.length + " 筆到「入帳對應」（其中 " + auto + " 筆程式有給出建議）。\n\n請逐列檢查：\n1. 員編對不對（姓名欄會跟著出現）\n2. 類型、入會費優惠、入會月對不對\n3.「差額」要是 0\n確認沒問題的列，把「狀態」改成「確認」。\n全部弄好後，再選「✅ 套用已確認的入帳對應」。\n\n程式只是建議，不確定的不要確認。");
}

function 入帳對應套用() {
  僅限編輯者_();
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), T = ss.getSheetByName("入帳對應"), P = ss.getSheetByName("繳費明細"), M = ss.getSheetByName("會員主檔");
  if (!T || !P || !M) { ui.alert("找不到「入帳對應」「繳費明細」或「會員主檔」分頁。"); return; }
  var tl = T.getLastRow(); if (tl < 2) { ui.alert("「入帳對應」是空的。"); return; }
  var tv = T.getRange(2, 1, tl - 1, 15).getValues();
  var mOff = 會員偏移_(M), ml = M.getLastRow(), mv = ml >= 2 ? M.getRange(2, 1 + mOff, ml - 1, 6).getValues() : [], mem = {};
  mv.forEach(function (r, i) { var id = String(r[0]).trim(); if (id) mem[id] = { name: String(r[1]).trim(), unit: String(r[2]).trim(), join: r[5], row: i + 2 }; });
  var pendMap = {}; 讀未入會名單_(ss).forEach(function (p) { pendMap[p.id] = p; });
  var pl = P.getLastRow(), pv = pl >= 2 ? P.getRange(2, 1, pl - 1, 13).getValues() : [];
  var todo = [], errs = [], todoNF = [];
  tv.forEach(function (r, i) {
    if (r[14] !== "確認") return;
    var typ0 = String(r[7]);
    if (typ0 === "善心捐款" || typ0 === "其他非會費") {          // 不是會費：不進「繳費明細」。捐款寫進收支日記簿（捐贈收入），其他只留註記
      var dm = String(r[0]).trim().match(/^(\d{2,3})\/(\d{1,2})\/(\d{1,2})/);
      if (!dm) { errs.push("第 " + (i + 2) + " 列：日期格式看不懂「" + r[0] + "」"); return; }
      todoNF.push({ line: i + 2, when: new Date(parseInt(dm[1], 10) + 1911, parseInt(dm[2], 10) - 1, parseInt(dm[3], 10)), amt: Number(r[1]), desc: String(r[3]).replace(/｜\d{1,2}:\d{2}(:\d{2})?\s*$/, ""), code: String(r[4]).trim(), type: typ0 });
      return;
    }
    var line = i + 2, id = String(r[5]).trim(), m = mem[id];
    if (!m && pendMap[id]) { m = mem[id] = { name: pendMap[id].name, unit: pendMap[id].unit, title: pendMap[id].title, join: "", row: 0, isNew: true }; }
    if (!m) { errs.push("第 " + line + " 列：員編「" + id + "」不在會員主檔"); return; }
    var date = String(r[0]).trim(), mo = date.match(/^(\d{2,3})\/(\d{1,2})\/(\d{1,2})/);
    if (!mo) { errs.push("第 " + line + " 列：日期格式看不懂「" + date + "」"); return; }
    var y = parseInt(mo[1], 10) + 1911, mon = parseInt(mo[2], 10), day = parseInt(mo[3], 10);
    var sp = 入帳拆分_(String(r[7]), String(r[8]) || "無", r[9], r[10], y, Number(r[1]), r[11]);
    if (sp.error) { errs.push("第 " + line + " 列（" + m.name + "）：" + sp.error); return; }
    todo.push({ line: line, id: id, a5: String(r[2]).trim(), m: m, code: String(r[4]).trim(), when: new Date(y, mon - 1, day), parts: sp.parts, joinMonth: Number(r[9]), y: y, type: String(r[7]) });
  });
  if (errs.length) { ui.alert("❌ 有 " + errs.length + " 列不能套用，一筆都沒寫入，請先改好：\n\n" + errs.slice(0, 12).join("\n") + (errs.length > 12 ? "\n…（還有 " + (errs.length - 12) + " 列）" : "")); return; }
  if (!todo.length && !todoNF.length) { ui.alert("沒有狀態是「確認」的列。請在「入帳對應」把檢查過的列的「狀態」改成「確認」。"); return; }
  var J = ss.getSheetByName("收支日記簿");
  if (todoNF.some(function (t) { return t.type === "善心捐款"; }) && !J) { ui.alert("❌ 找不到「收支日記簿」分頁，捐款沒辦法記帳，一筆都沒寫入。"); return; }
  var newMem = 0;                                                  // 「未入會名單」裡剛繳費的人：先補進會員主檔（狀態「在會」），入會日期由下面依入會月補
  Object.keys(mem).forEach(function (id) {
    var m = mem[id]; if (!m.isNew) return;
    var colA = M.getRange(1, 1 + mOff, Math.max(M.getLastRow(), 1), 1).getValues(), last = 1;
    for (var q = 0; q < colA.length; q++) if (String(colA[q][0]).trim() !== "") last = q + 1;
    var nr = last + 1;
    M.getRange(nr, 1 + mOff, 1, 4).setNumberFormat("@").setValues([[id, m.name, m.unit, m.title]]);
    M.getRange(nr, 7 + mOff).setValue("在會"); M.getRange(nr, 11 + mOff).setValue("由入帳對應自動加入 " + Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM-dd"));
    m.row = nr; newMem++;
  });
  var add = [], upd = 0, skip = [], fillJoin = 0, total = 0;
  todo.forEach(function (t) {
    t.parts.forEach(function (p) {
      var idx = -1;
      for (var k = 0; k < pv.length; k++) { if (String(pv[k][2]).trim() === t.id && pv[k][5] === p.item && Number(pv[k][6]) === p.year) { idx = k; break; } }
      var rowVals = [t.code, t.when, t.id, t.m.name, t.m.unit, p.item, p.year, p.months, p.amt, "郵局轉帳", "", "已入帳", "入帳對應 " + Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM-dd")];
      if (idx >= 0) {
        var st = pv[idx][11];
        if (st === "已入帳" || st === "已開收據") { skip.push(t.m.name + " " + p.year + p.item + "（繳費明細已有「" + st + "」）"); return; }
        if (st === "待核對") { rowVals[10] = pv[idx][10]; P.getRange(idx + 2, 1, 1, 13).setValues([rowVals]); pv[idx] = rowVals; upd++; total += p.amt; return; }
      }
      add.push(rowVals); total += p.amt;
    });
    if (t.type !== "僅常年會費" && !(Object.prototype.toString.call(t.m.join) === "[object Date]") && t.joinMonth) { M.getRange(t.m.row, 6 + mOff).setValue(new Date(t.y, t.joinMonth - 1, 1)); t.m.join = new Date(); fillJoin++; }
  });
  if (add.length) {
    var pl2 = P.getLastRow(), r0 = pl2 + 1;
    P.getRange(r0, 1, add.length, 13).setValues(add);
    P.getRange(r0, 2, add.length, 1).setNumberFormat("yyyy-mm-dd");
  }
  todo.forEach(function (t) { T.getRange(t.line, 15).setValue("已套用"); });
  var nDon = 0, donSum = 0;
  if (todoNF.length) {
    var jlast = 1;
    if (J) { var ja = J.getRange(1, 1, 5000, 1).getValues(); for (var q = 0; q < ja.length; q++) if (String(ja[q][0]).trim() !== "") jlast = q + 1; }
    var jr = jlast + 1;
    todoNF.forEach(function (t) {
      if (t.type === "善心捐款" && J) {
        J.getRange(jr, 1, 1, 19).setValues([[t.when, "收入傳票", "收-" + t.code, "善心捐款（" + t.desc + "）", "捐贈收入", "", t.amt, "", "銀行存款", "其他", t.code, "", "入帳對應", "", false, false, false, "否", "善心捐款，非會費；入帳對應 " + Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM-dd")]]);
        J.getRange(jr, 1).setNumberFormat("yyyy-mm-dd"); J.getRange(jr, 7).setNumberFormat("#,##0"); jr++; nDon++; donSum += t.amt;
      }
      T.getRange(t.line, 15).setValue("已套用");
    });
  }
  var AC = 取得帳號對照_(ss), al = AC.getLastRow(), seen = {}, newMap = [], today = Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM-dd");
  (al >= 2 ? AC.getRange(2, 1, al - 1, 2).getValues() : []).forEach(function (r) { seen[String(r[0]).trim() + "|" + String(r[1]).trim()] = true; });
  todo.forEach(function (t) { var k = t.a5 + "|" + t.id; if (/^\d{5}$/.test(t.a5) && !seen[k]) { seen[k] = true; newMap.push([t.a5, t.id, "", "入帳對應確認", today, ""]); } });
  if (newMap.length) {
    var r1 = AC.getLastRow() + 1;
    newMap.forEach(function (row, i) { row[2] = '=IFERROR(INDEX(\'會員主檔\'!$' + 欄字母_(2 + mOff) + ':$' + 欄字母_(2 + mOff) + ',MATCH($B' + (r1 + i) + ',\'會員主檔\'!$' + 欄字母_(1 + mOff) + ':$' + 欄字母_(1 + mOff) + ',0)),"")'; });
    AC.getRange(r1, 1, newMap.length, 6).setValues(newMap);
  }
  ui.alert("✅ 已套用 " + todo.length + " 筆會費入帳（合計 " + total.toLocaleString() + " 元）。" + (todoNF.length ? "\n非會費 " + todoNF.length + " 筆（其中善心捐款 " + nDon + " 筆，" + donSum.toLocaleString() + " 元，已記入「收支日記簿」捐贈收入）。" : "") + "\n新增 " + add.length + " 列、更新原本「待核對」的 " + upd + " 列到「繳費明細」。" + (newMem ? "\n新加入會員主檔 " + newMem + " 位（來自未入會名單）。" : "") + (fillJoin ? "\n補上入會日期 " + fillJoin + " 位（填當月 1 日，可自行改）。" : "") + (skip.length ? "\n\n⚠ 略過 " + skip.length + " 項（繳費明細已經記過，避免重複）：\n" + skip.slice(0, 8).join("\n") : "") + "\n\n下一步：到「對帳檢查」看有沒有差額，再補開收據。");
}

/* ═══ 待開收據清單＋收據編號回填 ═══
   ① 選單「🧾 產生待開收據清單」：把「繳費明細」裡狀態「已入帳」、還沒有收據編號的列，依「入帳核對碼」併成一張收據一行，
      輸出到「待開收據」分頁。複製 A～G 欄（含抬頭）貼到網站「批次收據」頁的綠色框，就能一次開完。
   ② 選單「📝 收據編號回填」：把批次收據頁「📋 複製姓名→收據編號」的結果貼到「收據回填」分頁，
      程式依姓名把編號填回「繳費明細」並把狀態改成「已開收據」。同名或一人有多筆待開時不會亂填，會列出來讓你手動處理。 */

/* 收據編號依「費用年度」排（使用者 12/15 決定）：一筆入帳若含不同年度（例：5,000＝115 年度 2,000＋116 年度 3,000），拆成各自一張收據，
   115 年度的用 115-xxx、116 年度的用 116-xxx。這個函式算「每一列是哪個民國年度」：
   常年會費列＝自己的年度（G 欄，西元）；入會費列＝自己的年度與同一核對碼最早的常年會費年度，取較小者；都沒有年度就用今年。 */
function 收據年度_(items, curRoc) {
  var dues = [];
  items.forEach(function (x) { if (x.item === "常年會費" && x.yr > 1911) dues.push(x.yr - 1911); });
  var minDue = dues.length ? Math.min.apply(null, dues) : 0;
  return items.map(function (x) {
    var own = x.yr > 1911 ? x.yr - 1911 : 0;
    if (x.item === "入會費") return own && minDue ? Math.min(own, minDue) : (own || minDue || curRoc);
    return own || minDue || curRoc;
  });
}

/* 純函式：rows＝繳費明細 A～M 的值，emailOf＝員編→Email。回傳 {list:[…], skipped:n}（一個「入帳核對碼＋費用年度」一張收據）。
   同一核對碼有 2 個以上年度時，輸出的入帳核對碼會加「/年度」（例：對帳1207-A106/115、對帳1207-A106/116），因為網站規定同一核對碼只能開一張。 */
function 待開收據分組_(rows, emailOf, curRoc) {
  curRoc = curRoc || (new Date().getFullYear() - 1911);
  var byCode = {}, codeOrder = [], noCode = 0;
  rows.forEach(function (r) {
    var code = String(r[0]).trim(), st = String(r[11]).trim(), no = String(r[10]).trim();
    if (st !== "已入帳" || no) return;
    if (!code) { noCode++; return; }
    if (!byCode[code]) { byCode[code] = []; codeOrder.push(code); }
    byCode[code].push({ id: String(r[2]).trim(), name: String(r[3]).trim(), item: String(r[5]).trim(), yr: Number(r[6]) || 0, mo: Number(r[7]) || 0, amt: Number(r[8]) || 0, method: String(r[9]).trim() });
  });
  var list = [];
  codeOrder.forEach(function (code) {
    var items = byCode[code], yrOf = 收據年度_(items, curRoc), gs = {}, gOrder = [];
    items.forEach(function (x, k) {
      var y = yrOf[k];
      if (!gs[y]) { gs[y] = { y: y, id: x.id, name: x.name, method: x.method || "郵局轉帳", fee: false, feeAmt: 0, months: 0, paid: 0, ids: {} }; gOrder.push(y); }
      var g = gs[y]; g.ids[x.id] = true; g.paid += x.amt;
      if (x.item === "入會費") { g.fee = true; g.feeAmt += x.amt; }
      else if (x.item === "常年會費") { g.months += x.mo; }
    });
    gOrder.sort(function (a, b) { return a - b; });
    gOrder.forEach(function (y) {
      var g = gs[y], warn = [];
      var note = g.months ? "含" + y + "年度會費" + g.months + "個月" : (g.fee && y !== curRoc ? "含" + y + "年度入會費" : "");
      var expect = (g.fee ? g.feeAmt : 0) + g.months * 250, feeTxt = !g.fee ? "不含" : g.feeAmt === 1000 ? "含8折" : g.feeAmt === 1125 ? "含9折" : "含";
      if (Object.keys(g.ids).length > 1) warn.push("同一核對碼對到多位會員，請拆開處理");
      if (g.fee && [1000, 1125, 1250].indexOf(g.feeAmt) < 0) warn.push("入會費實收 " + g.feeAmt + " 元，不是 8折1,000／9折1,125／原價1,250，批次收據算不出來，請改用單張收據");
      else if (expect !== g.paid) warn.push("金額不符：收據會算 " + expect + " 元，實收 " + g.paid + " 元");
      list.push({ code: gOrder.length > 1 ? code + "/" + y : code, baseCode: code, year: y, id: g.id, name: g.name, email: emailOf(g.id) || "", fee: feeTxt, months: g.months, method: g.method, note: note, paid: g.paid, warn: warn.join("；") });
    });
  });
  return { list: list, skipped: noCode };
}

function 產生待開收據清單() {
  僅限編輯者_();
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), P = ss.getSheetByName("繳費明細"), M = ss.getSheetByName("會員主檔");
  if (!P || !M) { ui.alert("找不到「繳費明細」或「會員主檔」分頁。"); return; }
  var pl = P.getLastRow(), ml = M.getLastRow(), em = {};
  (ml >= 2 ? M.getRange(2, 1 + 會員偏移_(M), ml - 1, 5).getValues() : []).forEach(function (r) { var id = String(r[0]).trim(); if (id) em[id] = String(r[4]).trim(); });
  var res = 待開收據分組_(pl >= 2 ? P.getRange(2, 1, pl - 1, 13).getValues() : [], function (id) { return em[id]; });
  var T = ss.getSheetByName("待開收據") || ss.insertSheet("待開收據");
  T.clear();
  var hd = ["姓名", "Email", "入會費", "月數", "繳費方式", "入帳核對碼", "收據備註", "實收金額", "員編", "提醒", "批次"];
  T.getRange(1, 1, 1, hd.length).setValues([hd]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF");
  T.setFrozenRows(1); [90, 200, 70, 60, 90, 140, 220, 90, 90, 360, 50].forEach(function (w, i) { T.setColumnWidth(i + 1, w); });
  if (!res.list.length) { ui.alert("沒有待開收據的入帳。\n（要先在「繳費明細」把狀態改成「已入帳」，且收據編號是空白。）" + (res.skipped ? "\n另有 " + res.skipped + " 列沒有入帳核對碼，已略過。" : "")); return; }
  // 批次收據頁「同一個人一次只能放一列」：同一人有第 2 張（例：現金一張、轉帳一張）要分批。這裡把每人的第 1 張排前面、第 2 張排後面，並標「批次」。
  // （12/15 起：同一人不同費用年度＝各自獨立收據，可在同一批；只有「同一人同年度」的第 2 張才分到第 2 批）
  var cnt = {}; res.list.forEach(function (x) { var k = x.name + "|" + x.year; cnt[k] = (cnt[k] || 0) + 1; x.batch = cnt[k]; });
  res.list.forEach(function (x, i) { x._i = i; }); res.list.sort(function (a, b) { return a.batch - b.batch || a._i - b._i; });
  var vals = res.list.map(function (x) { return [x.name, x.email, x.fee, x.months, x.method, x.code, x.note, x.paid, x.id, x.warn, x.batch]; });
  T.getRange(2, 1, vals.length, hd.length).setNumberFormat("@").setValues(vals);
  T.getRange(2, 4, vals.length, 1).setNumberFormat("0"); T.getRange(2, 8, vals.length, 1).setNumberFormat("#,##0"); T.getRange(2, 11, vals.length, 1).setNumberFormat("0");
  var nB1 = res.list.filter(function (x) { return x.batch === 1; }).length, nB2 = vals.length - nB1, sB1 = 0, sB2 = 0; res.list.forEach(function (x) { if (x.batch === 1) sB1 += x.paid; else sB2 += x.paid; });
  T.getRange("M1:O3").setValues([["", "張數", "合計"], ["第1批", nB1, sB1], ["第2批", nB2, sB2]]).setFontWeight("bold"); T.getRange("N2:O3").setNumberFormat("#,##0"); T.setColumnWidth(13, 70);
  var bad = res.list.filter(function (x) { return x.warn; }).length, noMail = res.list.filter(function (x) { return !x.email; }).length;
  ss.setActiveSheet(T);
  ui.alert("✅ 「待開收據」已產生 " + vals.length + " 張。\n" + (bad ? "⚠ 有 " + bad + " 張有「提醒」（看 J 欄），這幾張先不要批次開，請單獨處理。\n" : "") + (noMail ? "⚠ 有 " + noMail + " 張沒有 Email（到「會員主檔」E 欄補，再重新產生）。\n" : "") +
    "\n【第 1 批】" + nB1 + " 張、合計 " + sB1.toLocaleString() + " 元：複製 A1 到 G" + (nB1 + 1) + "（含抬頭列）" + (nB2 ? "\n【第 2 批】" + nB2 + " 張、合計 " + sB2.toLocaleString() + " 元（同一人的第 2 張）：第 1 批開完後再做，複製 A" + (nB1 + 2) + " 到 G" + (vals.length + 1) + "（不用抬頭列）" : "") +
    "\n\n下一步：\n1. 複製上面的範圍\n2. 到網站「批次收據」頁，貼進綠色框，按「① 轉成下方表格」\n3. 看頁面上方藍色框的「共 N 列、應收合計」，對上面的張數、合計就好\n4. 沒問題再按「批次產生收據」\n5. 開完按「📋 複製姓名→收據編號」，回來選「📝 收據編號回填」，再做第 2 批。");
}

function 收據編號回填() {
  僅限編輯者_();
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), P = ss.getSheetByName("繳費明細");
  if (!P) { ui.alert("找不到「繳費明細」分頁。"); return; }
  var T = ss.getSheetByName("收據回填");
  if (!T) { T = ss.insertSheet("收據回填"); T.getRange("A1:F500").setNumberFormat("@"); ui.alert("已建立「收據回填」分頁。\n\n到網站批次收據頁，按「📋 複製姓名→收據編號」，回來貼到這個分頁的 A1，再選一次這個選單。"); ss.setActiveSheet(T); return; }
  var tl = T.getLastRow(); if (tl < 1) { ui.alert("「收據回填」是空的。請把批次收據頁複製的「姓名、收據編號」貼在 A1，再選一次這個選單。"); ss.setActiveSheet(T); return; }
  var tv = T.getRange(1, 1, tl, 3).getValues(), pl = P.getLastRow(), pv = pl >= 2 ? P.getRange(2, 1, pl - 1, 13).getValues() : [];
  var done = 0, amb = [], none = [], filled = 0;
  tv.forEach(function (r) {
    var name = String(r[0]).trim(), no = String(r[1]).trim(); if (!name || !no || /^姓名/.test(name)) return;
    var groups = {}, ids = {}, cand = [];
    pv.forEach(function (p, i) { if (String(p[3]).trim() === name && String(p[11]).trim() === "已入帳" && !String(p[10]).trim()) cand.push(i); });
    // 收據編號的年度（115-xxx／116-xxx）要對上繳費明細列的「費用年度」：一筆入帳拆成 115、116 兩張時，各張只回填自己年度的列
    var ny = /^(\d{3})-/.exec(no);
    if (ny && cand.length) {
      var sameCode = {}; cand.forEach(function (i) { var c = String(pv[i][0]).trim(); if (c) sameCode[c] = true; });
      var yearOf = {};
      Object.keys(sameCode).forEach(function (c) {
        var idxs = []; pv.forEach(function (p, i) { if (String(p[0]).trim() === c && String(p[11]).trim() === "已入帳" && !String(p[10]).trim()) idxs.push(i); });
        var ys = 收據年度_(idxs.map(function (i) { return { item: String(pv[i][5]).trim(), yr: Number(pv[i][6]) || 0 }; }), new Date().getFullYear() - 1911);
        idxs.forEach(function (i, k) { yearOf[i] = ys[k]; });
      });
      var hit = cand.filter(function (i) { return yearOf[i] === Number(ny[1]); });
      if (hit.length) cand = hit;
    }
    cand.forEach(function (i) { var c = String(pv[i][0]).trim() || ("#" + i); (groups[c] = groups[c] || []).push(i); ids[String(pv[i][2]).trim()] = true; });
    var keys = Object.keys(groups);
    if (!keys.length) { none.push(name + " " + no); return; }
    if (keys.length > 1 || Object.keys(ids).length > 1) { amb.push(name + " " + no + (Object.keys(ids).length > 1 ? "（同名多位會員）" : "（有 " + keys.length + " 筆待開，不知道是哪一筆）")); return; }
    groups[keys[0]].forEach(function (i) { pv[i][10] = no; pv[i][11] = "已開收據"; P.getRange(i + 2, 11, 1, 2).setValues([[no, "已開收據"]]); filled++; });
    done++;
  });
  ui.alert("✅ 已回填 " + done + " 張收據（改了 " + filled + " 列繳費明細，狀態變「已開收據」）。" +
    (amb.length ? "\n\n⚠ 以下不敢自動填，請到「繳費明細」手動填收據編號：\n" + amb.slice(0, 10).join("\n") : "") +
    (none.length ? "\n\n以下找不到「已入帳、尚無收據」的列（可能已填過、或還沒入帳）：\n" + none.slice(0, 10).join("\n") : "") +
    "\n\n回填完後，請把「收據回填」分頁內容清掉。");
}


/* ═══ 認人：帳號後5碼對照＋繳費代碼＋姓名 ═══ */
function 代碼比對_(desc, code) {
  code = String(code || "").trim(); if (code.length < 3) return false;
  var d = String(desc || "").replace(/｜\d{1,2}:\d{2}(:\d{2})?\s*$/, "").replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); });
  var esc = code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp("(^|[^0-9])" + esc + "([^0-9]|$)").test(d);
}

/* 三路線索（帳號後5碼對照／繳費代碼／姓名）各給一串員編，回傳 {id, basis, detail}。有衝突或不唯一就不預填。 */
function 認人_(acc, code, name) {
  function uniq(a) { var o = {}; a.forEach(function (x) { o[x] = true; }); return Object.keys(o); }
  acc = uniq(acc); code = uniq(code); name = uniq(name);
  var det = [];
  function pick(list, basis, label) {
    if (list.length !== 1) return null;
    var other = name.length === 1 && basis !== "姓名" && name[0] !== list[0] ? name[0] : "";
    if (other) return { id: "", basis: "", detail: "⚠ " + label + "指向員編 " + list[0] + "，但姓名指向員編 " + other + "，請自己判斷" };
    return { id: list[0], basis: basis, detail: label + "→員編 " + list[0] };
  }
  var r;
  if ((r = pick(acc, "帳號", "此後5碼之前確認過"))) return r;
  if (acc.length > 1) det.push("此後5碼對到多位會員（" + acc.join("、") + "）");
  if ((r = pick(code, "代碼", "附言有繳費代碼"))) return r;
  if (code.length > 1) det.push("附言的代碼對到多位會員");
  if ((r = pick(name, "姓名", "摘要有姓名"))) return r;
  if (name.length > 1) det.push("摘要出現多位會員姓名（員編 " + name.join("、") + "）");
  return { id: "", basis: "", detail: det.join("；") };
}

/* 「帳號對照」分頁：一列一個「後5碼→員編」，同一人可有多列（多個轉帳帳號）。第一次確認入帳時程式自動寫入，也可以手動新增。 */
function 取得帳號對照_(ss) {
  var AC = ss.getSheetByName("帳號對照");
  if (AC) return AC;
  AC = ss.insertSheet("帳號對照");
  AC.getRange(1, 1, 1, 6).setValues([["匯款帳號後5碼", "員編", "姓名", "來源", "建立日期", "備註"]]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF");
  AC.setFrozenRows(1); [110, 90, 90, 110, 100, 240].forEach(function (w, i) { AC.setColumnWidth(i + 1, w); });
  AC.getRange("A:B").setNumberFormat("@");
  return AC;
}

/* 一鍵確認：只確認「用後5碼或繳費代碼認出、類型已填、差額是 0」的列。只靠姓名認出的、有疑問的，留給人看。 */
function 一鍵確認可信入帳() {
  僅限編輯者_();
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), T = ss.getSheetByName("入帳對應");
  if (!T) { ui.alert("還沒有「入帳對應」分頁，請先選「🔗 入帳對應（建議）」。"); return; }
  var tl = T.getLastRow(); if (tl < 2) { ui.alert("「入帳對應」是空的。"); return; }
  var tv = T.getRange(2, 1, tl - 1, 16).getValues(), ok = 0, manual = 0;
  tv.forEach(function (r, i) {
    if (r[14] !== "待確認") return;
    var trusted = /^【依據：(帳號|代碼)】/.test(String(r[15])), diff = r[13];
    if (trusted && String(r[5]).trim() && String(r[7]).trim() && typeof diff === "number" && diff === 0) { T.getRange(i + 2, 15).setValue("確認"); ok++; }
    else manual++;
  });
  ui.alert("⚡ 已自動確認 " + ok + " 列（依據是帳號後5碼或繳費代碼，且差額為 0）。\n還有 " + manual + " 列要你自己看（沒認出人、只靠姓名、金額對不上、或是你已經處理過的）。\n\n接著可以選「✅ 套用已確認的入帳對應」。");
}

/* ═══ 繳費代碼（＝工會自己的會員編號）═══
   每人一組固定 4 碼流水號（0001、0002…），請會員轉帳時在「附言」填這組，銀行明細會帶進來，入帳對應就能 100% 認出。
   和網站「會員名冊」的繳費代碼同一套規則：已有的不改、只幫空白的接在目前最大號之後配發。 */
function 配發代碼_(rows) {
  var max = 0, used = {};
  rows.forEach(function (r) { var c = String(r[8] == null ? "" : r[8]).trim(); if (c) { used[c] = true; if (/^\d+$/.test(c) && Number(c) > max) max = Number(c); } });
  var out = [], seq = max;
  rows.forEach(function (r, i) {
    var id = String(r[0]).trim(), name = String(r[1]).trim(), st = String(r[6]).trim(), code = String(r[8] == null ? "" : r[8]).trim();
    if (code || !name || /^範例/.test(id) || st === "出會" || st === "停權") return;
    do { seq++; } while (used[String(seq).padStart(4, "0")]);
    var c = String(seq).padStart(4, "0"); used[c] = true; out.push({ index: i, code: c });
  });
  return out;
}

function 產生繳費代碼() {
  僅限編輯者_();
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), M = ss.getSheetByName("會員主檔");
  if (!M) { ui.alert("找不到「會員主檔」分頁。"); return; }
  var mOff = 會員偏移_(M), codeCol = 9 + mOff;
  if (String(M.getRange(1, codeCol).getValue()).trim() !== "繳費代碼") { ui.alert("「會員主檔」的「繳費代碼」欄不在我預期的位置（應該在員編往右第 9 欄，抬頭要寫「繳費代碼」），沒有動任何資料。"); return; }
  var ml = M.getLastRow(); if (ml < 2) { ui.alert("會員主檔沒有資料。"); return; }
  var rows = M.getRange(2, 1 + mOff, ml - 1, 11).getValues(), give = 配發代碼_(rows);
  M.getRange(2, codeCol, ml - 1, 1).setNumberFormat("@");
  give.forEach(function (g) { M.getRange(g.index + 2, codeCol).setValue(g.code); rows[g.index][8] = g.code; });
  var N = ss.getSheetByName("繳費代碼通知") || ss.insertSheet("繳費代碼通知");
  N.clear(); N.getRange(1, 1, 1, 3).setValues([["姓名", "繳費代碼", "LINE訊息（整格複製，貼給本人）"]]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF");
  N.setFrozenRows(1); N.setColumnWidth(1, 90); N.setColumnWidth(2, 90); N.setColumnWidth(3, 520);
  var msgs = [];
  rows.forEach(function (r) {
    var name = String(r[1]).trim(), code = String(r[8] == null ? "" : r[8]).trim(), id = String(r[0]).trim(), st = String(r[6]).trim();
    if (!name || !code || /^範例/.test(id) || st === "出會" || st === "停權") return;
    msgs.push([name, code, name + " 您好：之後繳會費轉帳時，請在匯款的「附言」欄填寫您的繳費代碼【" + code + "】，這樣工會才能快速對帳、開收據，謝謝您。"]);
  });
  if (msgs.length) N.getRange(2, 1, msgs.length, 3).setNumberFormat("@").setValues(msgs);
  ui.alert("✅ 新配發 " + give.length + " 組繳費代碼（原本就有的不變）。\n\n已在「繳費代碼通知」分頁產生 " + msgs.length + " 則 LINE 訊息，每人一則，內容是請他轉帳時附言填代碼。\n\n注意：如果網站「會員名冊」已經發過代碼給某些人，這裡的代碼要跟它一致，請先對照再通知，不要讓同一個人有兩組不同的代碼。");
}


/* 🔎 解析檢查：把「郵局暫存」每一列原始內容，和程式判讀出的日期／金額／末5碼／摘要並排攤開，方便一眼看出哪裡錯。只讀不改任何資料。 */
function 解析檢查() {
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), T = ss.getSheetByName("郵局暫存");
  if (!T || T.getLastRow() < 2) { ui.alert("「郵局暫存」是空的，請先把明細貼到 A1。"); return; }
  var lr = T.getLastRow(), lc = Math.max(T.getLastColumn(), 1), raw = T.getRange(1, 1, lr, lc).getValues();
  var res = 解析郵局明細_(raw);
  if (res.error) { ui.alert("❌ " + res.error); return; }
  var byRow = {}; res.items.forEach(function (it) { byRow[it.row] = it; });
  var C = ss.getSheetByName("解析檢查") || ss.insertSheet("解析檢查"); C.clear();
  C.getRange(1, 1, 1, 7).setValues([["暫存列號", "原始內容（每格用｜隔開，看欄位有沒有偏）", "判讀日期", "判讀金額", "判讀末5碼", "判讀摘要", "判讀為存款？"]]).setFontWeight("bold");
  var out = [];
  for (var r = 1; r < lr; r++) {
    var cells = raw[r].map(function (c) { return Object.prototype.toString.call(c) === "[object Date]" ? "(日期格式)" + c : String(c == null ? "" : c); });
    while (cells.length && cells[cells.length - 1] === "") cells.pop();
    var it = byRow[r + 1];
    out.push([r + 1, cells.join("｜"), it ? it.date : "", it ? it.amt : "", it ? it.acct : "", it ? it.desc : "", it ? "是" : ""]);
  }
  C.getRange(2, 1, out.length, 7).setNumberFormat("@").setValues(out);
  C.setColumnWidth(2, 520); C.setColumnWidth(6, 320); C.setFrozenRows(1); ss.setActiveSheet(C);
  ui.alert("已在「解析檢查」分頁攤開每一列。\n共判讀出存款 " + res.items.length + " 筆。\n請截圖前 5 列（帳號可遮一部分）給我。");
}

/* ═══ 手動對帳 → 帳號對照（把「12/7 理監事對帳表」變成認人的種子） ═══
   手動對帳表（用 IMPORTRANGE 拉進「手動對帳」分頁）已經寫明「每個員工編號實際繳了多少」。
   這裡拿它和「銀行入帳」比：姓名＋金額都對上＝很有把握；只有金額唯一＝參考。確認後寫進「帳號對照」，
   之後同一個末5碼出現就會自動認人。同一位會員有兩個轉帳帳號也沒問題：帳號對照一人可有多列。 */
function 讀手動對帳_(ss) {
  var S = null, ok = function (n) { return n.indexOf("手動對帳") >= 0 || n.indexOf("手搓") >= 0; };   // 名稱含「手動對帳」或「手搓」都算（例：12/7手動對帳、總務手搓帳）
  var cand = ss.getSheets().filter(function (x) { return ok(x.getName()); });
  if (cand.length === 1) S = cand[0];
  else if (cand.length > 1) { S = cand.filter(function (x) { return x.getName().indexOf("手搓") >= 0; })[0] || cand.filter(function (x) { return /^12\/7/.test(x.getName()); })[0] || cand.filter(function (x) { return x.getName() === "手動對帳"; })[0] || cand[0]; }
  if (!S) return { error: "找不到名稱含「手動對帳」或「手搓」的分頁（例：12/7手動對帳、總務手搓帳）。" };
  var v = S.getDataRange().getValues(), hr = -1, ci = {};
  for (var i = 0; i < Math.min(v.length, 8) && hr < 0; i++) {
    var h = v[i].map(function (c) { return String(c == null ? "" : c).replace(/\s/g, ""); });
    var idc = -1; h.forEach(function (c, j) { if (idc < 0 && (c.indexOf("員工編號") >= 0 || c === "員編")) idc = j; });
    if (idc >= 0) { hr = i; ci.id = idc; h.forEach(function (c, j) { if (c === "名字" || c === "姓名") ci.name = j; else if (c.indexOf("對帳") >= 0) ci.amt = j; else if (c === "說明") ci.note = j; else if (c.indexOf("成立大會") >= 0) ci.found = j; else if (c === "職稱") ci.title = j; else if (c === "單位") ci.unit = j; }); }
  }
  if (hr >= 0 && ci.amt == null) { var h2 = v[hr].map(function (c) { return String(c == null ? "" : c).replace(/\s/g, ""); }); h2.forEach(function (c, j) { if (ci.amt == null && /金額|實收|已繳|繳費/.test(c)) ci.amt = j; }); }   // 沒有「對帳」欄時，退而找「金額／實收／已繳」
  if (hr < 0 || ci.name == null) return { error: "「" + S.getName() + "」找不到抬頭（要有「員工編號」「名字」）。" };
  if (ci.amt == null) return { error: "「" + S.getName() + "」找不到金額欄（抬頭要含「對帳」或「金額」「實收」「已繳」）。目前抬頭：" + v[hr].join(" | ") };
  var people = [], extra = [];
  for (var r = hr + 1; r < v.length; r++) {
    var id = String(v[r][ci.id] == null ? "" : v[r][ci.id]).trim(), nm = String(v[r][ci.name] == null ? "" : v[r][ci.name]).trim();
    var amt = ci.amt != null ? Number(String(v[r][ci.amt]).replace(/[,\s]/g, "")) : NaN, note = ci.note != null ? String(v[r][ci.note] == null ? "" : v[r][ci.note]) : "";
    if (id && nm) people.push({ id: id, name: nm, amt: amt > 0 ? amt : 0, note: note, found: ci.found != null && String(v[r][ci.found]).trim() !== "", title: ci.title != null ? String(v[r][ci.title] == null ? "" : v[r][ci.title]).trim() : "", unit: ci.unit != null ? String(v[r][ci.unit] == null ? "" : v[r][ci.unit]).trim() : "" });
    else if ((amt > 0 || note) && !/總計|合計|小計|帳戶|餘額/.test(note)) extra.push({ amt: amt > 0 ? amt : 0, note: note });   // 總計列、帳戶餘額列不是款項，不算
  }
  // 贊助會員以「會員主檔」為準（狀態＝贊助，或會員類別含「贊助」）；手搓帳沒有職稱欄也不會把贊助會員當成正式會員
  var sp = 贊助名單_(ss); people.forEach(function (q) { if (sp[q.id] && !/公職|公務/.test(q.title || "")) q.title = (q.title ? q.title + "／" : "") + "公職（贊助會員）"; });
  return { people: people, extra: extra, sheetName: S.getName() };
}
function 贊助名單_(ss) {
  var out = {}, M = ss.getSheetByName("會員主檔"); if (!M || M.getLastRow() < 2) return out;
  var mo = 會員偏移_(M), lc = M.getLastColumn(), hd = M.getRange(1, 1, 1, lc).getValues()[0].map(function (c) { return String(c == null ? "" : c).replace(/\s/g, ""); });
  var ct = hd.indexOf("會員類別"), v = M.getRange(2, 1, M.getLastRow() - 1, lc).getValues();
  v.forEach(function (r) { var id = String(r[mo] == null ? "" : r[mo]).trim(); if (!id) return; var st = String(r[6 + mo] == null ? "" : r[6 + mo]).trim(), ty = ct >= 0 ? String(r[ct] == null ? "" : r[ct]) : ""; if (st === "贊助" || ty.indexOf("贊助") >= 0) out[id] = true; });
  return out;
}

function 帳號對照建議() {
  僅限編輯者_();
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), B = ss.getSheetByName("銀行入帳"), M = ss.getSheetByName("會員主檔");
  if (!B) { ui.alert("找不到「銀行入帳」分頁。"); return; }
  var src = 讀手動對帳_(ss); if (src.error) { ui.alert("❌ " + src.error); return; }
  var people = src.people, bl = B.getLastRow(); if (bl < 2) { ui.alert("「銀行入帳」是空的。"); return; }
  var bv = B.getRange(2, 1, Math.min(bl - 1, 1999), 5).getValues();
  var AC = 取得帳號對照_(ss), al = AC.getLastRow(), known = {};
  (al >= 2 ? AC.getRange(2, 1, al - 1, 2).getValues() : []).forEach(function (r) { var a = String(r[0]).trim(); if (a) known[a] = true; });
  var nick = 取得暱稱對照_(ss), rows = [], strong = 0;
  bv.forEach(function (b) {
    var date = String(b[0]).trim(), amt = Number(b[1]), a5 = String(b[2]).trim(), desc = String(b[3]).trim(), code = String(b[4]).trim();
    if (!date || !(amt > 0) || !/^\d{5}$/.test(a5) || known[a5]) return;
    var nameHits = 嚴格優先(people, desc);
    nick.forEach(function (x) { if (desc.replace(/\s+/g, "").indexOf(x.nick) >= 0) people.forEach(function (p) { if (p.id === x.id && nameHits.indexOf(p) < 0) nameHits.push(p); }); });
    var amtHits = people.filter(function (p) { return p.amt === amt; }), cand = null, basis = "", status = "待確認";
    if (nameHits.length >= 1) {
      var both = nameHits.filter(function (p) { return p.amt === amt; });
      if (both.length === 1) { cand = both[0]; basis = "姓名＋金額都相符"; status = "確認"; strong++; }
      else if (nameHits.length === 1) { cand = nameHits[0]; basis = "只有姓名相符（對帳表金額 " + (cand.amt || "空白") + "，和入帳 " + amt + " 不同，可能分多筆）"; }
      else basis = "摘要像多個人：" + nameHits.map(function (p) { return p.name; }).join("、");
    } else if (amtHits.length === 1) { cand = amtHits[0]; basis = "只有金額唯一相符（摘要沒有名字，請確認）"; }
    else basis = amtHits.length ? "金額 " + amt + " 對到 " + amtHits.length + " 人，摘要又沒有名字，請手動填" : "對帳表裡沒有這個金額";
    rows.push([date, amt, a5, desc, code, cand ? cand.id : "", cand ? cand.name : "", basis, cand ? cand.id : "", status]);
  });
  var T = ss.getSheetByName("帳號對照建議") || ss.insertSheet("帳號對照建議"); T.clear();
  T.getRange(1, 1, 1, 10).setValues([["入帳日期", "金額", "匯款帳號後5碼", "摘要", "銀行核對碼", "建議員編", "建議姓名", "依據", "員編（確認）", "狀態"]]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF");
  T.setFrozenRows(1); [95, 70, 90, 280, 130, 90, 80, 300, 100, 80].forEach(function (w, i) { T.setColumnWidth(i + 1, w); });
  if (!rows.length) { ui.alert("沒有需要建議的入帳（有5碼帳號、且還沒登記在「帳號對照」的入帳都處理完了）。"); ss.setActiveSheet(T); return; }
  T.getRange(2, 1, rows.length, 10).setNumberFormat("@").setValues(rows); T.getRange(2, 2, rows.length, 1).setNumberFormat("#,##0");
  T.getRange("J2:J" + (rows.length + 1)).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(["待確認", "確認", "略過", "已套用"], true).setAllowInvalid(false).build());
  var mlist = {}; if (M) { var mo = 會員偏移_(M), ml = M.getLastRow(); (ml >= 2 ? M.getRange(2, 1 + mo, ml - 1, 1).getValues() : []).forEach(function (r) { mlist[String(r[0]).trim()] = true; }); }
  var notIn = people.filter(function (p) { return !mlist[p.id]; });
  ss.setActiveSheet(T);
  ui.alert("✅ 產生 " + rows.length + " 筆建議。其中 " + strong + " 筆「姓名＋金額都相符」，狀態已先設為「確認」（還沒寫入任何東西）。\n\n請逐列看「依據」：\n• 狀態「確認」的列，沒問題就留著\n• 不對的改「略過」，或改「員編（確認）」\n• 沒有建議的列，可自己填員編再把狀態改「確認」\n\n全部看完，選單「✅ 套用帳號對照建議」才會寫進「帳號對照」。" +
    (notIn.length ? "\n\n⚠ 對帳表有 " + notIn.length + " 人不在「會員主檔」：" + notIn.slice(0, 6).map(function (p) { return p.name; }).join("、") + (notIn.length > 6 ? "…" : "") + "\n（他們的轉帳之後要先進會員主檔，入帳對應才認得到。）" : ""));
}

function 套用帳號對照建議() {
  僅限編輯者_();
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), T = ss.getSheetByName("帳號對照建議");
  if (!T || T.getLastRow() < 2) { ui.alert("還沒有「帳號對照建議」，請先選「🧩 手動對帳→帳號對照建議」。"); return; }
  var tv = T.getRange(2, 1, T.getLastRow() - 1, 10).getValues(), AC = 取得帳號對照_(ss), al = AC.getLastRow(), seen = {}, add = [], n = 0, today = Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM-dd");
  (al >= 2 ? AC.getRange(2, 1, al - 1, 2).getValues() : []).forEach(function (r) { seen[String(r[0]).trim() + "|" + String(r[1]).trim()] = true; });
  tv.forEach(function (r, i) {
    if (r[9] !== "確認") return;
    var a5 = String(r[2]).trim(), id = String(r[8]).trim();
    if (!/^\d{5}$/.test(a5) || !id) return;
    var k = a5 + "|" + id; if (!seen[k]) { seen[k] = true; add.push([a5, id, "", "手動對帳", today, String(r[7])]); }
    T.getRange(i + 2, 10).setValue("已套用"); n++;
  });
  if (!n) { ui.alert("沒有狀態是「確認」的列。"); return; }
  if (add.length) {
    var mo = 0, M = ss.getSheetByName("會員主檔"); if (M) mo = 會員偏移_(M);
    var r1 = AC.getLastRow() + 1;
    add.forEach(function (row, i) { row[2] = '=IFERROR(INDEX(\'會員主檔\'!$' + 欄字母_(2 + mo) + ':$' + 欄字母_(2 + mo) + ',MATCH($B' + (r1 + i) + ',\'會員主檔\'!$' + 欄字母_(1 + mo) + ':$' + 欄字母_(1 + mo) + ',0)),"")'; });
    AC.getRange(r1, 1, add.length, 6).setValues(add);
  }
  ui.alert("✅ 已把 " + n + " 筆寫進「帳號對照」（新增 " + add.length + " 列；已存在的不重複）。\n\n同一位會員有第二個轉帳帳號時，直接再多一列就行，認人會把兩個帳號都算他的。\n下一步：選「🔗 入帳對應」，這些入帳就會自動帶出員編。");
}


/* ═══ 手動對帳 → 繳費明細（趕著開收據用）═══
   把 12/7 手動對帳表每個人的金額，拆成入會費／常年會費，先給你預覽（「對帳解析」分頁），確認後才寫進「繳費明細」（狀態「已入帳」），
   然後就能「產生待開收據清單」。拆法依據：①說明欄的算式（例 1000+250*3+3000）②標「v」＝成立大會現金 2,000＝入會費8折1,000＋9~12月1,000
   ③沒算式的 2,000／5,000／3,000 依成立大會同價推（8折＋9~12月、＋2027整年）。不確定的不猜，列在預覽讓你處理。 */
var 對帳日_ = [2026, 12, 7], 成立大會現金日_ = [2026, 11, 2];

function 對帳拆解_(p) {
  var parts = [], basis = [], total = 0;
  function add(item, year, months, amt, method, code, d, tag) { parts.push({ item: item, year: year, months: months, amt: amt, method: method, code: code, date: d, tag: tag }); }
  if (p.found) {
    add("入會費", 2026, "", 1000, "現金", "對帳現金-" + p.id, 成立大會現金日_, "入會費8折"); add("常年會費", 2026, 4, 1000, "現金", "對帳現金-" + p.id, 成立大會現金日_, "9~12月");
    basis.push("成立大會現金2,000（8折1,000＋9~12月1,000）");
  }
  var rem = p.amt, code = "對帳1207-" + p.id, ok = true;
  if (rem > 0) {
    var note = String(p.note || "").replace(/[,，\s]/g, ""), m = note.split("=")[0];
    if (/^\d+\+250\*\d+/.test(m)) {                              // 說明欄有算式
      var fee = 0, mo = 0, nxt = false, bad = false;
      m.split("+").forEach(function (t, i) {
        var mm;
        if (/^\d+$/.test(t)) { var n = Number(t); if (i === 0) fee = n; else if (n === 3000) nxt = true; else if (n === 125 && fee === 1125) fee = 1250; else bad = true; }
        else if ((mm = t.match(/^250\*(\d+)$/))) mo += Number(mm[1]); else bad = true;
      });
      var sum = fee + mo * 250 + (nxt ? 3000 : 0);
      if (bad || [1000, 1125, 1250].indexOf(fee) < 0 || sum !== rem) { ok = false; basis.push("說明欄算式 " + note + " 算出 " + sum + "，和對帳金額 " + rem + " 對不上"); }
      else {
        add("入會費", 2026, "", fee, "郵局轉帳", code, 對帳日_, fee === 1000 ? "入會費8折" : fee === 1125 ? "入會費9折" : "入會費");
        if (mo) add("常年會費", 2026, mo, mo * 250, "郵局轉帳", code, 對帳日_, "當年" + mo + "個月");
        if (nxt) add("常年會費", 2027, 12, 3000, "郵局轉帳", code, 對帳日_, "2027整年");
        basis.push("依說明欄算式 " + m);
      }
    } else if (rem === 3000) { add("常年會費", 2027, 12, 3000, "郵局轉帳", code, 對帳日_, "2027整年"); basis.push("3,000＝2027整年"); }
    else if (rem === 2000 && !p.found) { add("入會費", 2026, "", 1000, "郵局轉帳", code, 對帳日_, "入會費8折"); add("常年會費", 2026, 4, 1000, "郵局轉帳", code, 對帳日_, "9~12月"); basis.push("2,000＝成立大會同價（8折＋9~12月）【推定，沒有說明欄算式】"); }
    else if (rem === 5000 && !p.found) { add("入會費", 2026, "", 1000, "郵局轉帳", code, 對帳日_, "入會費8折"); add("常年會費", 2026, 4, 1000, "郵局轉帳", code, 對帳日_, "9~12月"); add("常年會費", 2027, 12, 3000, "郵局轉帳", code, 對帳日_, "2027整年"); basis.push("5,000＝成立大會同價＋2027整年【推定，沒有說明欄算式】"); }
    else { ok = false; basis.push("金額 " + rem + " 看不出拆法，請手動處理"); }
  }
  parts.forEach(function (x) { total += x.amt; });
  var expect = p.amt + (p.found ? 2000 : 0);
  return { parts: parts, basis: basis.join("；"), ok: ok && total === expect, total: total, expect: expect };
}

function 對帳解析() {
  僅限編輯者_();
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), src = 讀手動對帳_(ss);
  if (src.error) { ui.alert("❌ " + src.error); return; }
  var T = ss.getSheetByName("對帳解析") || ss.insertSheet("對帳解析"); T.clear();
  T.getRange(1, 1, 1, 12).setValues([["員編", "姓名", "單位", "職稱", "對帳金額", "成立大會v", "拆解", "依據", "拆出合計", "差額", "類別提醒", "狀態"]]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF");
  T.setFrozenRows(1); [90, 80, 80, 90, 80, 70, 320, 360, 80, 70, 260, 80].forEach(function (w, i) { T.setColumnWidth(i + 1, w); });
  var rows = [], okN = 0, badN = 0, pubN = 0;
  src.people.forEach(function (p) {
    var d = 對帳拆解_(p), desc = d.parts.map(function (x) { return x.item + (x.item === "常年會費" ? x.year + "年" + x.months + "月" : "") + x.amt + "（" + x.method + "）"; }).join("＋");
    var pub = /公職|公務/.test(p.title), st = d.ok ? "確認" : "待確認", warn = "";
    if (!d.ok) badN++; else okN++;
    if (pub) { pubN++; warn = "公職→轉贊助：這筆錢記入收支日記簿「捐贈收入」（贊助金），不計會費收入、不計會員人數；會員主檔狀態改「贊助」"; }
    if (!p.amt && !p.found) { st = "略過"; warn = (warn ? warn + "；" : "") + "對帳金額空白（沒繳）"; }
    rows.push([p.id, p.name, p.unit, p.title, p.amt, p.found ? "v" : "", desc, d.basis, d.total, d.total - d.expect, warn, st]);
  });
  T.getRange(2, 1, rows.length, 12).setNumberFormat("@").setValues(rows); T.getRange(2, 5, rows.length, 1).setNumberFormat("#,##0"); T.getRange(2, 9, rows.length, 2).setNumberFormat("#,##0");
  T.getRange("L2:L" + (rows.length + 1)).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(["待確認", "確認", "略過", "已套用"], true).setAllowInvalid(false).build());
  ss.setActiveSheet(T);
  var sumAll = src.people.reduce(function (a, p) { return a + p.amt + (p.found ? 2000 : 0); }, 0);
  ui.alert("✅ 已產生「對帳解析」" + rows.length + " 人。\n\n• 拆得出來且合計對得上：" + okN + " 人（狀態已先設「確認」，還沒寫入）\n• 拆不出來／對不上：" + badN + " 人（請看「依據」欄）\n• 公職人員：" + pubN + " 人（依你的決定轉贊助：記入捐贈收入，不進繳費明細，見「類別提醒」）\n\n對帳表這 " + rows.length + " 人合計 " + sumAll.toLocaleString() + " 元（不含開戶100、善心捐款5,000）。\n\n請逐列看「拆解」和「依據」，確認後選「✅ 套用對帳解析」才會寫進「繳費明細」。");
}

function 允許贊助狀態_(M, mo) {
  var rng = M.getRange(2, 7 + mo, 1999, 1);
  rng.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(["在會", "申請中", "停權", "出會", "贊助"], true).setAllowInvalid(false).build());
}
function 對帳公職_(p) { return /公職|公務/.test(p.title || ""); }

function 套用對帳解析() {
  僅限編輯者_();
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), T = ss.getSheetByName("對帳解析"), P = ss.getSheetByName("繳費明細"), M = ss.getSheetByName("會員主檔"), J = ss.getSheetByName("收支日記簿");
  if (!T || !P || !M) { ui.alert("找不到「對帳解析」「繳費明細」或「會員主檔」。請先選「🧮 手動對帳→對帳解析」。"); return; }
  var src = 讀手動對帳_(ss); if (src.error) { ui.alert("❌ " + src.error); return; }
  var byId = {}; src.people.forEach(function (p) { byId[p.id] = p; });
  var tv = T.getRange(2, 1, T.getLastRow() - 1, 12).getValues(), want = [];
  tv.forEach(function (r, i) { if (r[11] === "確認" && byId[String(r[0]).trim()]) want.push({ line: i + 2, p: byId[String(r[0]).trim()] }); });
  if (!want.length) { ui.alert("沒有狀態是「確認」的列。"); return; }
  var bad = want.filter(function (w) { return !對帳拆解_(w.p).ok; });
  if (bad.length) { ui.alert("❌ 有 " + bad.length + " 人拆不出來或合計對不上，一筆都沒寫入：\n" + bad.slice(0, 8).map(function (w) { return w.p.name + "（" + w.p.id + "）"; }).join("、") + "\n\n把他們的狀態改成「略過」，或修正對帳表的說明欄後重做「對帳解析」。"); return; }
  if (want.some(function (w) { return 對帳公職_(w.p); }) && !J) { ui.alert("❌ 有公職人員要轉贊助，但找不到「收支日記簿」分頁，一筆都沒寫入。"); return; }
  var mo = 會員偏移_(M), ml = M.getLastRow(), mem = {};
  if (want.some(function (w) { return 對帳公職_(w.p); })) 允許贊助狀態_(M, mo);     // 會員主檔「狀態」有下拉限制（在會／申請中／停權／出會），要先把「贊助」加進去，否則寫入會被擋
  (ml >= 2 ? M.getRange(2, 1 + mo, ml - 1, 6).getValues() : []).forEach(function (r, i) { var id = String(r[0]).trim(); if (id) mem[id] = { row: i + 2, join: r[5] }; });
  var pl = P.getLastRow(), pv = pl >= 2 ? P.getRange(2, 1, pl - 1, 13).getValues() : [], add = [], upd = 0, skip = [], newMem = 0, total = 0, fillJoin = 0, pubN = 0, pubSum = 0, pubOld = 0;
  var colA = M.getRange(1, 1 + mo, Math.max(M.getLastRow(), 1), 1).getValues(), mlast = 1; for (var q = 0; q < colA.length; q++) if (String(colA[q][0]).trim() !== "") mlast = q + 1;
  var jlast = 1, jexist = {};
  if (J) { var ja = J.getRange(1, 1, 5000, 11).getValues(); for (var z = 0; z < ja.length; z++) { if (String(ja[z][0]).trim() !== "") jlast = z + 1; if (String(ja[z][10]).trim()) jexist[String(ja[z][10]).trim()] = true; } }
  var jr = jlast + 1, stamp = "手動對帳1207 " + Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM-dd");
  want.forEach(function (w) {
    var p = w.p, d = 對帳拆解_(p), pub = 對帳公職_(p), mths = 0;
    d.parts.forEach(function (x) { if (x.item === "常年會費" && x.year === 2026) mths += Number(x.months) || 0; });
    if (!mem[p.id]) { mlast++; M.getRange(mlast, 1 + mo, 1, 4).setNumberFormat("@").setValues([[p.id, p.name, p.unit, p.title]]); M.getRange(mlast, 7 + mo).setValue(pub ? "贊助" : "在會"); M.getRange(mlast, 11 + mo).setValue("由手動對帳加入 " + stamp); mem[p.id] = { row: mlast, join: "" }; newMem++; }
    var mm = mem[p.id];
    if (pub) {                                                    // 公職：轉贊助。錢記進收支日記簿（捐贈收入），不進繳費明細、不算會費、不算會員
      M.getRange(mm.row, 7 + mo).setValue("贊助");
      var groups = {}; d.parts.forEach(function (x) { (groups[x.code] = groups[x.code] || { date: x.date, amt: 0, method: x.method }).amt += x.amt; });
      Object.keys(groups).forEach(function (code) {
        var g = groups[code], vk = "贊助-" + code;
        if (jexist[vk]) { skip.push(p.name + " 贊助（日記簿已有）"); return; }
        J.getRange(jr, 1, 1, 19).setValues([[new Date(g.date[0], g.date[1] - 1, g.date[2]), "收入傳票", "收-" + vk, "贊助金（公職贊助會員，員編 " + p.id + "）", "捐贈收入", "", g.amt, "", "銀行存款", "其他", vk, "", "手動對帳", "", false, false, false, "否", "公職轉贊助，非會費、非會員；" + stamp + (g.method === "郵局轉帳" ? "；日期暫用對帳日" : "；成立大會現金存入")]]);
        J.getRange(jr, 1).setNumberFormat("yyyy-mm-dd"); J.getRange(jr, 7).setNumberFormat("#,##0"); jr++; jexist[vk] = true; pubSum += g.amt;
      });
      for (var k = 0; k < pv.length; k++) if (String(pv[k][2]).trim() === p.id && pv[k][11] === "待核對") { P.getRange(k + 2, 12).setValue("作廢"); P.getRange(k + 2, 13).setValue("公職轉贊助：此列作廢，改列贊助金（見收支日記簿）"); pv[k][11] = "作廢"; pubOld++; }
      pubN++; return;
    }
    if (mths > 0 && !(Object.prototype.toString.call(mm.join) === "[object Date]") && String(mm.join).trim() === "") { M.getRange(mm.row, 6 + mo).setValue(new Date(2026, 13 - mths - 1, 1)); mm.join = new Date(); fillJoin++; }
    d.parts.forEach(function (x) {
      var when = new Date(x.date[0], x.date[1] - 1, x.date[2]), idx = -1;
      for (var k = 0; k < pv.length; k++) { if (String(pv[k][2]).trim() === p.id && pv[k][5] === x.item && Number(pv[k][6]) === x.year) { idx = k; break; } }
      var rowVals = [x.code, when, p.id, p.name, p.unit, x.item, x.year, x.months, x.amt, x.method, "", "已入帳", stamp + "；" + x.tag + (x.date === 對帳日_ ? "；日期暫用對帳日，實際入帳日待郵局明細核對" : "")];
      if (idx >= 0) {
        var st = pv[idx][11];
        if (st === "已入帳" || st === "已開收據") { skip.push(p.name + " " + x.year + x.item + "（已有「" + st + "」）"); return; }
        if (st === "待核對") { rowVals[10] = pv[idx][10]; P.getRange(idx + 2, 1, 1, 13).setValues([rowVals]); pv[idx] = rowVals; upd++; total += x.amt; return; }
      }
      add.push(rowVals); pv.push(rowVals); total += x.amt;
    });
  });
  if (add.length) { var r0 = P.getLastRow() + 1; P.getRange(r0, 1, add.length, 13).setValues(add); P.getRange(r0, 2, add.length, 1).setNumberFormat("yyyy-mm-dd"); }
  want.forEach(function (w) { T.getRange(w.line, 12).setValue("已套用"); });
  ui.alert("✅ 已套用 " + want.length + " 人。\n\n會費入帳（契約）：合計 " + total.toLocaleString() + " 元；新增 " + add.length + " 列、更新原本「待核對」 " + upd + " 列到「繳費明細」（狀態「已入帳」）。" + (pubN ? "\n公職轉贊助：" + pubN + " 人、" + pubSum.toLocaleString() + " 元，已記入「收支日記簿」捐贈收入；會員主檔狀態改「贊助」；原有待核對繳費列 " + pubOld + " 列改為「作廢」（備註註明轉贊助）。" : "") + (newMem ? "\n新加入會員主檔 " + newMem + " 位。" : "") + (fillJoin ? "\n補上入會日期 " + fillJoin + " 位。" : "") + (skip.length ? "\n\n⚠ 略過 " + skip.length + " 項（已存在）：\n" + skip.slice(0, 8).join("\n") : "") + "\n\n下一步：\n① 選「🔢 建立工會會員編號」\n② 選「🧾 產生待開收據清單」（契約）\n③ 選「🔎 雙重對帳」看手動 vs 自動有沒有差。\n公職的贊助收據要另外開，不要用會費收據。");
}

/* ═══ 工會會員編號＋會員類別 ═══
   類別：職稱含「公職」＝贊助會員，其他＝正式會員。編號：正式 A-001…、贊助 S-001…，依會員主檔目前順序配發，已有的不改。
   加在會員主檔最右邊兩欄（不動你的欄位）。跨表鑰匙仍是「員編」，工會會員編號是給人看、給收據用的。 */
function 建立工會會員編號() {
  僅限編輯者_();
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), M = ss.getSheetByName("會員主檔");
  if (!M) { ui.alert("找不到「會員主檔」。"); return; }
  var mo = 會員偏移_(M), lc = Math.max(M.getLastColumn(), 12 + mo), h = M.getRange(1, 1, 1, lc).getValues()[0].map(function (x) { return String(x).trim(); });
  var cT = h.indexOf("會員類別") + 1, cN = h.indexOf("工會會員編號") + 1;
  if (!cT) { cT = lc + 1; M.getRange(1, cT).setValue("會員類別"); lc++; }
  if (!cN) { cN = lc + 1; M.getRange(1, cN).setValue("工會會員編號"); lc++; }
  M.getRange(1, cT, 1, 2).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF");
  var ml = M.getLastRow(); if (ml < 2) { ui.alert("會員主檔沒有資料。"); return; }
  var base = M.getRange(2, 1 + mo, ml - 1, 4).getValues(), cur = M.getRange(2, cT, ml - 1, 2).getValues(), maxN = { A: 0, S: 0 }, used = {};
  cur.forEach(function (r) { var c = String(r[1]).trim(), m = c.match(/^([AS])-(\d+)$/); if (m) { used[c] = true; if (Number(m[2]) > maxN[m[1]]) maxN[m[1]] = Number(m[2]); } });
  var out = [], nA = 0, nS = 0;
  base.forEach(function (r, i) {
    var id = String(r[0]).trim(), name = String(r[1]).trim(), title = String(r[3]).trim(), t = String(cur[i][0]).trim(), c = String(cur[i][1]).trim();
    if (!id || !name || /^範例/.test(id)) { out.push([cur[i][0], cur[i][1]]); return; }
    if (!t) t = /公職|公務/.test(title) ? "贊助會員" : "正式會員";
    if (!c) { var k = t === "贊助會員" ? "S" : "A"; do { maxN[k]++; c = k + "-" + ("000" + maxN[k]).slice(-3); } while (used[c]); used[c] = true; if (k === "S") nS++; else nA++; }
    out.push([t, c]);
  });
  M.getRange(2, cT, out.length, 2).setNumberFormat("@").setValues(out);
  ui.alert("✅ 已在會員主檔最右邊加上「會員類別」「工會會員編號」。\n新配發：正式會員 " + nA + " 位（A-…）、贊助會員 " + nS + " 位（S-…）；原本有的沒動。\n\n規則：贊助會員（公職）沒有表決、選舉、被選舉權，不計入會員人數；他們繳的錢記捐贈收入（贊助金），不是會費。\n請檢查「會員類別」有沒有判錯（職稱沒寫「公職」的，要手動改）。");
}

/* ═══ 雙重對帳：手動對帳表 ⇄ 繳費明細（自動對帳的結果） ═══
   每個人比一次：手動對帳金額（對帳金額＋成立大會現金2,000）vs 繳費明細已入帳合計（公職則比收支日記簿贊助金）。再比總數：對帳表 vs 銀行入帳。 */
function 雙重對帳() {
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), P = ss.getSheetByName("繳費明細"), B = ss.getSheetByName("銀行入帳"), J = ss.getSheetByName("收支日記簿");
  var src = 讀手動對帳_(ss); if (src.error) { ui.alert("❌ " + src.error); return; }
  if (!P) { ui.alert("找不到「繳費明細」。"); return; }
  var pl = P.getLastRow(), pv = pl >= 2 ? P.getRange(2, 1, pl - 1, 13).getValues() : [], sum = {};
  pv.forEach(function (r) { var st = String(r[11]).trim(); if (st === "已入帳" || st === "已開收據") { var id = String(r[2]).trim(); sum[id] = (sum[id] || 0) + (Number(r[8]) || 0); } });
  var jsum = {}; if (J) { var jv = J.getRange(2, 1, 4999, 11).getValues(); jv.forEach(function (r) { var k = String(r[10]); var m = k.match(/^贊助-對帳(?:現金|1207)-(.+)$/); if (m) jsum[m[1]] = (jsum[m[1]] || 0) + (Number(r[6]) || 0); }); }
  var rows = [], okN = 0, diffN = 0, manualTotal = 0, autoTotal = 0;
  src.people.forEach(function (p) {
    var man = p.amt + (p.found ? 2000 : 0), pub = 對帳公職_(p), auto = pub ? (jsum[p.id] || 0) : (sum[p.id] || 0);
    manualTotal += man; autoTotal += auto;
    var res = man === auto ? (man === 0 ? "（沒繳）" : "✅ 一致") : (auto === 0 ? "⚠ 還沒入帳" : "⚠ 差 " + (man - auto));
    if (man === auto) okN++; else diffN++;
    rows.push([p.id, p.name, pub ? "贊助（公職）" : "會員", man, auto, man - auto, res]);
  });
  var bank = 0, bn = 0; if (B && B.getLastRow() >= 2) B.getRange(2, 2, B.getLastRow() - 1, 1).getValues().forEach(function (r) { var v = Number(r[0]); if (v > 0) { bank += v; bn++; } });
  var extraSum = src.extra.reduce(function (a, x) { return a + x.amt; }, 0), extraTxt = src.extra.filter(function (x) { return x.amt || x.note; }).map(function (x) { return (x.note || "（無說明）") + " " + x.amt; }).join("、");
  var T = ss.getSheetByName("雙重對帳") || ss.insertSheet("雙重對帳"); T.clear();
  T.getRange(1, 1, 6, 2).setValues([["對帳表（手動）人員合計", manualTotal], ["繳費明細＋贊助金（自動）合計", autoTotal], ["兩邊差額（手動 − 自動）", manualTotal - autoTotal], ["對帳表非會員款項（" + (extraTxt || "無") + "）", extraSum], ["銀行入帳（已轉入 " + bn + " 筆）合計", bank], ["銀行入帳 − 對帳表（人員＋非會員款項）", bank - manualTotal - extraSum]]);
  T.getRange(1, 1, 6, 1).setFontWeight("bold"); T.getRange(1, 2, 6, 1).setNumberFormat("#,##0");
  T.getRange(8, 1, 1, 7).setValues([["員編", "姓名", "類別", "手動對帳金額", "自動（繳費明細／贊助金）", "差額", "結果"]]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF");
  T.setFrozenRows(8); [90, 80, 100, 110, 150, 80, 120].forEach(function (w, i) { T.setColumnWidth(i + 1, w); }); T.setColumnWidth(1, 330);
  T.getRange(9, 1, rows.length, 7).setNumberFormat("@").setValues(rows); T.getRange(9, 4, rows.length, 3).setNumberFormat("#,##0");
  ss.setActiveSheet(T);
  ui.alert("✅ 雙重對帳完成（只讀）。\n\n逐人：一致 " + okN + " 人、有差 " + diffN + " 人。\n手動 " + manualTotal.toLocaleString() + " ／ 自動 " + autoTotal.toLocaleString() + " ／ 差 " + (manualTotal - autoTotal).toLocaleString() + "。\n銀行入帳 " + bank.toLocaleString() + "，和對帳表（含非會員款項 " + extraSum.toLocaleString() + "）差 " + (bank - manualTotal - extraSum).toLocaleString() + "。\n\n沒下載的 11/19 之後入帳會讓銀行這邊偏少或對不上，這個先不管。有差的人看「雙重對帳」分頁。");
}

/* ═══ Email 檢查（只讀）═══
   開收據前檢查會員主檔的 Email：格式不對、前後有空格、全形符號、同一個 Email 出現在兩個人、網域疑似打錯（例 gmial.com）。
   結果在「Email檢查」分頁，只列有問題的；沒問題的不列。不會改任何資料。 */
function 編輯距離_(a, b) {
  var m = a.length, n = b.length, d = [], i, j; for (i = 0; i <= m; i++) { d[i] = [i]; } for (j = 1; j <= n; j++) d[0][j] = j;
  for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
  return d[m][n];
}
function Email檢查() {
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), M = ss.getSheetByName("會員主檔");
  if (!M) { ui.alert("找不到「會員主檔」。"); return; }
  var mo = 會員偏移_(M), ml = M.getLastRow(); if (ml < 2) { ui.alert("會員主檔沒有資料。"); return; }
  var v = M.getRange(2, 1 + mo, ml - 1, 5).getValues(), known = ["gmail.com", "yahoo.com.tw", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com", "msn.com", "live.com", "pchome.com.tw", "seed.net.tw", "hinet.net"];
  var byMail = {}, rows = [], filled = 0, empty = 0;
  v.forEach(function (r, i) {
    var id = String(r[0]).trim(), name = String(r[1]).trim(), raw = String(r[4] == null ? "" : r[4]), e = raw.trim();
    if (!id || !name || /^範例/.test(id)) return;
    if (!e) { empty++; return; }
    filled++;
    var probs = [];
    if (raw !== e) probs.push("前後有空格");
    if (/[＠．，；]/.test(e)) probs.push("有全形符號");
    if (/\s/.test(e)) probs.push("中間有空格");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) probs.push("格式不對（要像 abc@gmail.com）");
    else {
      var dom = e.split("@")[1].toLowerCase();
      if (known.indexOf(dom) < 0) { for (var k = 0; k < known.length; k++) { var dist = 編輯距離_(dom, known[k]); if (dist >= 1 && dist <= 2) { probs.push("網域「" + dom + "」疑似打錯，是不是「" + known[k] + "」？"); break; } } }
      if (/\.con$|\.cmo$|\.coom$/i.test(dom)) probs.push("結尾疑似打錯（.con／.cmo）");
    }
    var key = e.toLowerCase(); (byMail[key] = byMail[key] || []).push(name);
    rows.push({ line: i + 2, id: id, name: name, mail: e, probs: probs });
  });
  var out = [];
  rows.forEach(function (x) { var p = x.probs.slice(); var same = byMail[x.mail.toLowerCase()]; if (same.length > 1) p.push("同一個 Email 也出現在：" + same.filter(function (n) { return n !== x.name; }).join("、")); if (p.length) out.push([x.id, x.name, x.mail, p.join("；")]); });
  var T = ss.getSheetByName("Email檢查") || ss.insertSheet("Email檢查"); T.clear();
  T.getRange(1, 1, 1, 4).setValues([["員編", "姓名", "Email", "問題"]]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF"); T.setFrozenRows(1); [90, 90, 240, 420].forEach(function (w, i) { T.setColumnWidth(i + 1, w); });
  if (out.length) T.getRange(2, 1, out.length, 4).setNumberFormat("@").setValues(out);
  ss.setActiveSheet(T);
  ui.alert("📧 Email 檢查（只讀，沒改任何資料）\n\n有填 Email：" + filled + " 人；沒填：" + empty + " 人。\n有問題：" + out.length + " 人。" + (out.length ? "\n請看「Email檢查」分頁，逐一到會員主檔更正。" : "\n沒有發現格式、重複、網域打錯的問題。") + "\n\n提醒：程式只能擋明顯打錯，擋不到「格式正確但其實是別人的信箱」。寄出前請再用眼睛核對一次姓名和信箱。");
}

/* ═══ Email 與原始名單比對（只讀，防複製貼上錯位）═══
   第一次按：建立「Email原始」分頁，把你當初登記 Email 的原始來源（LINE、表單、紙本…）貼進去：A 欄姓名、B 欄 Email。
   第二次按：逐人比對「會員主檔」的 Email 是否和原始一樣，不一樣、少了、多了、可能貼錯行的，都列在「Email比對結果」。 */
function Email對照比對() {
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), M = ss.getSheetByName("會員主檔");
  if (!M) { ui.alert("找不到「會員主檔」。"); return; }
  var O = ss.getSheetByName("Email原始");
  if (!O) {
    O = ss.insertSheet("Email原始");
    O.getRange(1, 1, 1, 3).setValues([["姓名（照原始來源）", "Email（照原始來源）", "備註（選填）"]]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF");
    O.getRange("A:C").setNumberFormat("@"); O.setFrozenRows(1); O.setColumnWidth(1, 150); O.setColumnWidth(2, 260); O.setColumnWidth(3, 200);
    ss.setActiveSheet(O);
    ui.alert("已建立「Email原始」分頁。\n\n請把你當初登記 Email 的『原始來源』（LINE 訊息、表單、紙本抄下來的都可以）整理成兩欄貼進去：\nA 欄＝姓名、B 欄＝Email，從第 2 列開始。\n\n⚠ 請從原始來源貼，不要從會員主檔複製，否則比不出錯。\n貼好後，再按一次這個選單，就會逐人比對。\n（比對完請把這個分頁的內容清掉，裡面有個資。）");
    return;
  }
  var ol = O.getLastRow(); if (ol < 2) { ui.alert("「Email原始」是空的。請把原始來源貼進去（A姓名、B Email），再按一次。"); ss.setActiveSheet(O); return; }
  var norm = function (x) { return String(x == null ? "" : x).replace(/[\s　]/g, ""); };
  var mo = 會員偏移_(M), ml = M.getLastRow(), mv = ml >= 2 ? M.getRange(2, 1 + mo, ml - 1, 5).getValues() : [];
  var orig = {}, origList = O.getRange(2, 1, ol - 1, 2).getValues().filter(function (r) { return norm(r[0]) || norm(r[1]); });
  origList.forEach(function (r) { var n = norm(r[0]); (orig[n] = orig[n] || []).push(String(r[1]).trim()); });
  var mail2name = {}; mv.forEach(function (r) { var e = String(r[4] == null ? "" : r[4]).trim().toLowerCase(); if (e) (mail2name[e] = mail2name[e] || []).push(norm(r[1])); });
  var rows = [], ok = 0, bad = 0, seen = {};
  mv.forEach(function (r) {
    var id = String(r[0]).trim(), name = norm(r[1]), mail = String(r[4] == null ? "" : r[4]).trim();
    if (!id || !name || /^範例/.test(id)) return; seen[name] = true;
    var o = orig[name], res = "", note = "";
    if (!mail && (!o || !o.some(function (x) { return x; }))) { res = "兩邊都沒有 Email"; }
    else if (!o) { res = "⚠ 原始名單裡找不到這個人"; note = "姓名可能不同（別名、錯字）或原始名單漏了"; bad++; }
    else if (!mail) { res = "⚠ 會員主檔沒填，原始有"; note = "原始：" + o.join(" / "); bad++; }
    else if (o.some(function (x) { return x.toLowerCase() === mail.toLowerCase(); })) { res = "✅ 一致"; ok++; }
    else {
      res = "❌ 不一樣"; bad++;
      var hit = o.map(function (x) { return x.toLowerCase(); }).map(function (x) { return mail2name[x] ? mail2name[x] : null; }).filter(function (x) { return x; });
      note = "原始：" + o.join(" / ") + (mail2name[o[0].toLowerCase()] && mail2name[o[0].toLowerCase()].indexOf(name) < 0 ? "；而且原始這個信箱在主檔被填給了「" + mail2name[o[0].toLowerCase()].join("、") + "」→ 很可能貼錯行" : "");
    }
    if (res !== "✅ 一致" && res !== "兩邊都沒有 Email") rows.push([id, name, mail, res, note]);
    if (res === "兩邊都沒有 Email") rows.push([id, name, "", res, "這位收據只能下載、用 LINE 傳，不能寄信"]);
  });
  var onlyOrig = Object.keys(orig).filter(function (n) { return !seen[n]; });
  onlyOrig.forEach(function (n) { rows.push(["", n, orig[n].join(" / "), "⚠ 只在原始名單、不在會員主檔", "這個人不是會員，或姓名寫法不同"]); bad++; });
  var T = ss.getSheetByName("Email比對結果") || ss.insertSheet("Email比對結果"); T.clear();
  T.getRange(1, 1, 1, 5).setValues([["員編", "姓名", "會員主檔的 Email", "結果", "說明"]]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF"); T.setFrozenRows(1); [90, 90, 260, 220, 420].forEach(function (w, i) { T.setColumnWidth(i + 1, w); });
  if (rows.length) T.getRange(2, 1, rows.length, 5).setNumberFormat("@").setValues(rows);
  ss.setActiveSheet(T);
  ui.alert("📧 Email 與原始名單比對（只讀）\n\n✅ 一致：" + ok + " 人\n需要看的：" + rows.length + " 筆（不一樣／缺／多／沒 Email）\n\n請看「Email比對結果」分頁，只列有問題的；沒列的就是完全一致。\n\n比完請把「Email原始」分頁清空（含個資）。");
}

/* ═══ 清掉一次性分頁（含個資的暫時分頁）═══
   只刪「用完就沒用」的暫時分頁：Email原始、Email比對結果、Email檢查、解析檢查、帳號對照建議、郵局暫存。
   會員主檔、繳費明細、銀行入帳、入帳對應、帳號對照、暱稱對照、待開收據、收據回填、對帳解析、手動對帳、雙重對帳都不會動。
   刪錯了可以用「檔案 → 版本記錄」還原。 */
function 清除一次性分頁() {
  僅限編輯者_();
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), names = ["Email原始", "Email比對結果", "Email檢查", "解析檢查", "帳號對照建議", "郵局暫存"];
  var have = names.filter(function (n) { return !!ss.getSheetByName(n); });
  if (!have.length) { ui.alert("沒有要清的分頁，已經乾淨了。"); return; }
  var r = ui.alert("要刪除這 " + have.length + " 個一次性分頁嗎？\n\n" + have.map(function (n) { return "• " + n; }).join("\n") + "\n\n不會動：會員主檔、繳費明細、銀行入帳、入帳對應、帳號對照、暱稱對照、待開收據、收據回填、對帳解析、手動對帳、雙重對帳。\n（「郵局暫存」下次轉入明細時會自動重建。刪錯可用「檔案 → 版本記錄」還原。）", ui.ButtonSet.YES_NO);
  if (r !== ui.Button.YES) return;
  var done = [];
  have.forEach(function (n) { var s = ss.getSheetByName(n); if (s) { if (ss.getSheets().length > 1) { ss.deleteSheet(s); done.push(n); } } });
  ui.alert("✅ 已刪除 " + done.length + " 個分頁：\n" + done.join("、"));
}

/* ═══ 待開贊助收據清單（12/15）═══
   公職轉贊助的錢記在「收支日記簿」（憑證編號 贊助-對帳現金-員編／贊助-對帳1207-員編），不在「繳費明細」。
   這個功能把它們整理成「待開贊助收據」分頁（姓名、Email 從會員主檔帶出），
   複製 A～G 欄（含抬頭）貼到網站收據頁「批次」的綠色框，就會變成「贊助收據」列（編號 贊115-001 起）。 */
function 產生待開贊助收據清單() {
  僅限編輯者_();
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), J = ss.getSheetByName("收支日記簿"), M = ss.getSheetByName("會員主檔");
  if (!J || !M) { ui.alert("找不到「收支日記簿」或「會員主檔」分頁。"); return; }
  var ml = M.getLastRow(), mo = 會員偏移_(M), info = {};
  (ml >= 2 ? M.getRange(2, 1 + mo, ml - 1, 5).getValues() : []).forEach(function (r) { var id = String(r[0]).trim(); if (id) info[id] = { name: String(r[1]).trim(), email: String(r[4]).trim() }; });
  var jl = J.getLastRow(), jv = jl >= 2 ? J.getRange(2, 1, jl - 1, 19).getValues() : [], out = [], total = 0;
  jv.forEach(function (r) {
    var k = String(r[10]).trim(), m = k.match(/^贊助-(.+)-([^-]+)$/); if (!m) return;
    var amt = Number(r[6]) || 0; if (amt <= 0) return;
    var id = m[2], who = info[id] || { name: "", email: "" }, code = k.replace(/^贊助-/, "");
    var method = /現金/.test(code) ? "現金" : "郵局轉帳", warn = [];
    if (!who.name) warn.push("會員主檔找不到員編 " + id); if (!who.email) warn.push("沒有 Email");
    out.push([who.name, who.email, "贊助", amt, method, code, "贊助款（非會費）", id, warn.join("；")]);
    total += amt;
  });
  var T = ss.getSheetByName("待開贊助收據") || ss.insertSheet("待開贊助收據"); T.clear();
  var hd = ["姓名", "Email", "類別", "金額", "繳費方式", "入帳核對碼", "收據備註", "員編", "提醒"];
  T.getRange(1, 1, 1, hd.length).setValues([hd]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF"); T.setFrozenRows(1);
  [90, 200, 60, 80, 90, 160, 160, 90, 260].forEach(function (w, i) { T.setColumnWidth(i + 1, w); });
  if (!out.length) { ui.alert("收支日記簿裡沒有「贊助-…」的入帳（要先套用對帳解析，公職才會轉贊助）。"); return; }
  T.getRange(2, 1, out.length, hd.length).setNumberFormat("@").setValues(out); T.getRange(2, 4, out.length, 1).setNumberFormat("0");
  T.getRange("K1:L2").setValues([["", "張數"], ["", out.length]]); T.getRange("K2:L2").setFontWeight("bold"); T.getRange("M1:M2").setValues([["合計"], [total]]).setFontWeight("bold"); T.getRange("M2").setNumberFormat("#,##0");
  ss.setActiveSheet(T);
  var noMail = out.filter(function (x) { return !x[1]; }).length, noName = out.filter(function (x) { return !x[0]; }).length;
  ui.alert("✅ 「待開贊助收據」已產生 " + out.length + " 張，合計 " + total.toLocaleString() + " 元。\n" + (noName ? "⚠ 有 " + noName + " 筆找不到姓名（看 I 欄）。\n" : "") + (noMail ? "⚠ 有 " + noMail + " 筆沒有 Email（到「會員主檔」補，再重新產生；沒有 Email 的用 LINE 傳圖片）。\n" : "") +
    "\n下一步：\n1. 複製 A1 到 G" + (out.length + 1) + "（含抬頭列）\n2. 到網站收據頁「⑤ 批次開立收據」，貼進綠色框，按「① 轉成下方表格」\n3. 看藍色框的「共 N 列、合計」，要等於上面的張數、合計\n4. 沒問題再按「批次產生收據」\n（贊助收據編號是 贊115-001 起，和會費收據分開）");
}

/* ═══ 對帳表 ⇄ 銀行（逐人）（12/16）═══
   檢查 12/7 手動對帳表「每個人的金額」對不對得上「銀行入帳」（這是對外的真正檢查，不是對自己的檔）。
   銀行入帳怎麼認人：用「帳號對照」分頁（後5碼→員編）。成立大會現金 2,000 沒有轉帳，不在逐人比對內，另外合計。
   結果在「對帳表vs銀行」分頁：①每人一列（對帳表金額、銀行對應合計、差額、結果）②銀行有入帳但認不出是誰的清單。只讀，不改任何資料。 */
function 對帳表對銀行逐人() {
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), B = ss.getSheetByName("銀行入帳");
  if (!B || B.getLastRow() < 2) { ui.alert("「銀行入帳」是空的或不存在。"); return; }
  var src = 讀手動對帳_(ss); if (src.error) { ui.alert("❌ " + src.error); return; }
  var AC = ss.getSheetByName("帳號對照"), map = {};
  (AC && AC.getLastRow() >= 2 ? AC.getRange(2, 1, AC.getLastRow() - 1, 2).getValues() : []).forEach(function (r) { var a = String(r[0]).trim(), id = String(r[1]).trim(); if (a && id) map[a] = id; });
  var bv = B.getRange(2, 1, B.getLastRow() - 1, 5).getValues(), byId = {}, loose = [], looseSum = 0, bankSum = 0, bankN = 0;
  bv.forEach(function (b) {
    var amt = Number(b[1]); if (!(amt > 0)) return;
    bankSum += amt; bankN++;
    var a5 = String(b[2]).trim(), id = map[a5];
    if (id) { (byId[id] = byId[id] || []).push({ date: String(b[0]).trim(), amt: amt }); }
    else { loose.push([String(b[0]).trim(), amt, a5, String(b[3]).trim()]); looseSum += amt; }
  });
  var rows = [], okN = 0, diffN = 0, noN = 0, manualSum = 0, matchedSum = 0, cashN = 0, notInBankSum = 0;
  src.people.forEach(function (p) {
    var want = p.amt, got = (byId[p.id] || []).reduce(function (a, x) { return a + x.amt; }, 0), n = (byId[p.id] || []).length;
    if (p.found) cashN++;
    manualSum += want; matchedSum += got;
    var res;
    if (want === 0 && got === 0) res = p.found ? "（只有成立大會現金）" : "（沒繳）";
    else if (want === got) { res = "✅ 銀行有 " + n + " 筆，合計一致"; okN++; }
    else if (got === 0) { res = "⚠ 銀行沒有這個人的入帳（可能是 11/19 之後、或還沒設帳號對照）"; noN++; notInBankSum += want; }
    else { res = "⚠ 銀行 " + n + " 筆合計 " + got.toLocaleString() + "，差 " + (want - got).toLocaleString(); diffN++; }
    rows.push([p.id, p.name, want, got, want - got, res]);
  });
  var cash = cashN * 2000, extraSum = src.extra.reduce(function (a, x) { return a + x.amt; }, 0);
  var T = ss.getSheetByName("對帳表vs銀行") || ss.insertSheet("對帳表vs銀行"); T.clear();
  var sum = [["對帳表「轉帳／現金」人員合計（不含成立大會現金）", manualSum], ["其中銀行已對到人的合計", matchedSum], ["銀行還沒對到的人員金額（多半是 11/19 後入帳）", notInBankSum],
    ["成立大會現金（" + cashN + " 人 × 2,000）", cash], ["對帳表非會員款項", extraSum], ["銀行入帳總額（" + bankN + " 筆）", bankSum], ["銀行有入帳但認不出是誰的合計（" + loose.length + " 筆）", looseSum]];
  T.getRange(1, 1, sum.length, 2).setValues(sum).setFontWeight("bold"); T.getRange(1, 2, sum.length, 1).setNumberFormat("#,##0"); T.setColumnWidth(1, 430);
  var r0 = sum.length + 2;
  T.getRange(r0, 1, 1, 6).setValues([["員編", "姓名", "對帳表金額", "銀行對應合計", "差額", "結果"]]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF");
  if (rows.length) { T.getRange(r0 + 1, 1, rows.length, 6).setNumberFormat("@").setValues(rows); T.getRange(r0 + 1, 3, rows.length, 3).setNumberFormat("#,##0"); }
  var r1 = r0 + rows.length + 3;
  T.getRange(r1 - 1, 1).setValue("▼ 銀行有入帳、但「帳號對照」認不出是誰的（現金存入、開戶、善心捐款、或還沒設對照的人）").setFontWeight("bold");
  T.getRange(r1, 1, 1, 4).setValues([["日期", "金額", "帳號後5碼", "摘要／附言"]]).setFontWeight("bold").setBackground("#B7860B").setFontColor("#FFFFFF");
  if (loose.length) { T.getRange(r1 + 1, 1, loose.length, 4).setNumberFormat("@").setValues(loose); T.getRange(r1 + 1, 2, loose.length, 1).setNumberFormat("#,##0"); }
  [70, 90, 110, 110, 90, 380].forEach(function (w, i) { if (i > 0) T.setColumnWidth(i + 1, w); });
  ss.setActiveSheet(T);
  ui.alert("✅ 對帳表 ⇄ 銀行（逐人，只讀）\n\n• 銀行合計一致：" + okN + " 人\n• 銀行有入帳但金額不同：" + diffN + " 人\n• 銀行找不到這個人的入帳：" + noN + " 人（合計 " + notInBankSum.toLocaleString() + " 元）\n\n對帳表人員合計 " + manualSum.toLocaleString() + "，銀行已對到人 " + matchedSum.toLocaleString() + "。\n銀行認不出是誰的 " + loose.length + " 筆、合計 " + looseSum.toLocaleString() + "（成立大會現金應為 " + cash.toLocaleString() + "，另有開戶／捐款等）。\n\n細節看「對帳表vs銀行」分頁。");
}

/* ═══ 對帳表 ⇄ 有效會員名單（12/16）═══
   第二步：手動對帳表「有繳費的人」和會員主檔「確定的有效會員（狀態＝在會或贊助）」是不是同一批人。
   ①對帳表有繳費、但會員主檔不是有效會員（找不到／狀態是出會、申請中、停權、空白）
   ②會員主檔是有效會員、但對帳表沒有他的繳費
   ③兩邊都有的人，順便列出繳費明細（或贊助金）已入帳的金額 vs 對帳表金額。只讀，不改任何資料。 */
function 對帳表對有效會員() {
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), M = ss.getSheetByName("會員主檔"), P = ss.getSheetByName("繳費明細"), J = ss.getSheetByName("收支日記簿");
  if (!M) { ui.alert("找不到「會員主檔」。"); return; }
  var src = 讀手動對帳_(ss); if (src.error) { ui.alert("❌ " + src.error); return; }
  var mo = 會員偏移_(M), ml = M.getLastRow(), mem = {};
  (ml >= 2 ? M.getRange(2, 1 + mo, ml - 1, 7).getValues() : []).forEach(function (r) { var id = String(r[0]).trim(); if (id) mem[id] = { name: String(r[1]).trim(), status: String(r[6]).trim() }; });
  var sum = {}; if (P && P.getLastRow() >= 2) P.getRange(2, 1, P.getLastRow() - 1, 13).getValues().forEach(function (r) { var st = String(r[11]).trim(); if (st === "已入帳" || st === "已開收據") { var id = String(r[2]).trim(); sum[id] = (sum[id] || 0) + (Number(r[8]) || 0); } });
  var jsum = {}; if (J) J.getRange(2, 1, 4999, 11).getValues().forEach(function (r) { var m = String(r[10]).match(/^贊助-對帳(?:現金|1207)-(.+)$/); if (m) jsum[m[1]] = (jsum[m[1]] || 0) + (Number(r[6]) || 0); });
  var valid = function (s) { return s === "在會" || s === "贊助"; }, inTable = {}, A = [], C = [], okN = 0;
  src.people.forEach(function (p) {
    var man = p.amt + (p.found ? 2000 : 0); if (man <= 0) return;
    inTable[p.id] = true;
    var m = mem[p.id], pub = 對帳公職_(p), auto = pub ? (jsum[p.id] || 0) : (sum[p.id] || 0);
    if (!m) A.push([p.id, p.name, man, "會員主檔找不到這個員編"]);
    else if (!valid(m.status)) A.push([p.id, p.name, man, "會員主檔狀態是「" + (m.status || "空白") + "」，不是在會／贊助"]);
    else { okN++; C.push([p.id, p.name, m.status, man, auto, man - auto, man === auto ? "✅ 一致" : "⚠ 差 " + (man - auto)]); }
  });
  var Bl = []; Object.keys(mem).forEach(function (id) { var m = mem[id]; if (valid(m.status) && !inTable[id]) Bl.push([id, m.name, m.status, "對帳表沒有他的繳費"]); });
  var T = ss.getSheetByName("對帳表vs有效會員") || ss.insertSheet("對帳表vs有效會員"); T.clear();
  var r = 1;
  var put = function (title, head, rows, color) {
    T.getRange(r, 1).setValue(title).setFontWeight("bold"); r++;
    T.getRange(r, 1, 1, head.length).setValues([head]).setFontWeight("bold").setBackground(color).setFontColor("#FFFFFF"); r++;
    if (rows.length) { T.getRange(r, 1, rows.length, head.length).setNumberFormat("@").setValues(rows); r += rows.length; } else { T.getRange(r, 1).setValue("（無）"); r++; }
    r++;
  };
  put("① 對帳表有繳費、但會員主檔不是有效會員（" + A.length + " 人）", ["員編", "姓名", "對帳表金額", "原因"], A, "#C0392B");
  put("② 會員主檔是有效會員（在會／贊助）、但對帳表沒有繳費（" + Bl.length + " 人）", ["員編", "姓名", "主檔狀態", "原因"], Bl, "#B7860B");
  put("③ 兩邊都有（" + okN + " 人）：對帳表金額 vs 已入帳金額", ["員編", "姓名", "主檔狀態", "對帳表金額", "已入帳（繳費明細／贊助金）", "差額", "結果"], C, "#1A3A6B");
  [90, 90, 110, 110, 190, 80, 110].forEach(function (w, i) { T.setColumnWidth(i + 1, w); }); T.setColumnWidth(4, 260);
  ss.setActiveSheet(T);
  var nValid = Object.keys(mem).filter(function (id) { return valid(mem[id].status); }).length;
  ui.alert("✅ 對帳表 ⇄ 有效會員（只讀）\n\n會員主檔有效會員（在會＋贊助）：" + nValid + " 人\n對帳表有繳費的人：" + Object.keys(inTable).length + " 人\n\n① 對帳表有繳費、主檔不是有效會員：" + A.length + " 人\n② 主檔是有效會員、對帳表沒有繳費：" + Bl.length + " 人\n③ 兩邊都有：" + okN + " 人\n\n①和②都是 0 人，代表兩份名單完全是同一批人。細節看「對帳表vs有效會員」分頁。");
}

/* ═══ 三重校對（一鍵）（12/16）═══
   手動對帳表 ⇄ ①自動紀錄（雙重對帳）②銀行入帳（逐人）③有效會員名單，依序各跑一次（每一步跳一個視窗，按確定看下一步）。全部只讀。 */
function 三重校對() { 對帳表總覽_(); }

/* 銀行逐筆認人（對帳總覽、校正繳費日期共用）：帳號對照 → 入帳對應（你填過的員編）→ 姓名＋金額 → （第二輪）只有姓名／金額唯一，且他的金額還沒對滿才算。
   回傳 got（員編→[{amt,how,date,a5}]）、loose（認不出的列）、bankSum／bankN／looseSum。 */
function 銀行認人_(ss, B, people, pool) {
  var byId = {}; people.forEach(function (p) { byId[p.id] = p; });
  var poolById = {}; pool.forEach(function (p) { poolById[p.id] = p; });
  var AC = ss.getSheetByName("帳號對照"), map = {};
  (AC && AC.getLastRow() >= 2 ? AC.getRange(2, 1, AC.getLastRow() - 1, 2).getValues() : []).forEach(function (r) { var a = String(r[0]).trim(), id = String(r[1]).trim(); if (a && id) map[a] = id; });
  // 入帳對應：你已經填過員編的列（已套用／確認＝你確認過；待確認但有填＝你手填的）
  var ZD = ss.getSheetByName("入帳對應"), zmap = {};
  if (ZD && ZD.getLastRow() >= 2) ZD.getRange(2, 1, ZD.getLastRow() - 1, 15).getValues().forEach(function (r) {
    var zid = String(r[5]).trim(), zst = String(r[14]).trim(); if (!zid || zst === "略過") return;
    zmap[[String(r[0]).trim(), Number(r[1]), String(r[2]).trim()].join("|")] = { id: zid, st: zst };
  });
  var nick = 取得暱稱對照_(ss), bv = B.getRange(2, 1, B.getLastRow() - 1, 5).getValues(), got = {}, loose = [], bankSum = 0, bankN = 0, looseSum = 0, weakRows = [];
  var gotSum = function (id) { return (got[id] || []).reduce(function (a, x) { return a + x.amt; }, 0); };
  // 第一輪：只收有把握的（帳號對照、你在入帳對應填過的、姓名＋金額都對）
  bv.forEach(function (b) {
    var amt = Number(b[1]); if (!(amt > 0)) return; bankSum += amt; bankN++;
    var date = String(b[0]).trim(), a5 = String(b[2]).trim(), desc = String(b[3]).trim(), id = "", how = "";
    var z = zmap[[date, amt, a5].join("|")];
    if (map[a5] && poolById[map[a5]]) { id = map[a5]; how = "帳號對照"; }
    else if (z && poolById[z.id]) { id = z.id; how = (z.st === "已套用" || z.st === "確認") ? "入帳對應（你確認過）" : "入帳對應（你手填）"; }
    if (!id) {
      var hits = 嚴格優先(pool, desc);
      nick.forEach(function (x) { if (desc.replace(/\s+/g, "").indexOf(x.nick) >= 0 && poolById[x.id] && hits.indexOf(poolById[x.id]) < 0) hits.push(poolById[x.id]); });
      var both = hits.filter(function (p) { return p.amt === amt; });
      if (both.length === 1) { id = both[0].id; how = "姓名＋金額"; }
    }
    if (id) { (got[id] = got[id] || []).push({ amt: amt, how: how, date: date, a5: a5 }); } else weakRows.push({ date: date, amt: amt, a5: a5, desc: desc });
  });
  // 第二輪：只靠名字、或只靠金額唯一的——只有「他的金額還沒對滿」才收，否則放進「認不出」並寫出猜測，避免把別人的錢算給他
  weakRows.forEach(function (w) {
    var cand = null, how = "", hits = 嚴格優先(pool, w.desc);
    nick.forEach(function (x) { if (w.desc.replace(/\s+/g, "").indexOf(x.nick) >= 0 && poolById[x.id] && hits.indexOf(poolById[x.id]) < 0) hits.push(poolById[x.id]); });
    if (hits.length === 1) { cand = hits[0]; how = "只有姓名"; }
    else if (hits.length === 0) { var am = people.filter(function (p) { return p.amt === w.amt; }); if (am.length === 1) { cand = am[0]; how = "金額唯一（沒名字）"; } }
    var hint = "";
    if (cand) {
      var exp = byId[cand.id] ? byId[cand.id].amt : null;   // 手搓帳有他的轉帳金額；只在會員主檔的新會員沒有上限
      if (exp === null || exp === 0 || gotSum(cand.id) + w.amt <= exp) { (got[cand.id] = got[cand.id] || []).push({ amt: w.amt, how: how, date: w.date, a5: w.a5 }); return; }
      hint = "可能是「" + cand.name + "」（只靠" + how + "，但他的 " + exp.toLocaleString() + " 元已對滿，所以沒算給他）";
    } else if (hits.length > 1) hint = "名字像好幾個人：" + hits.map(function (p) { return p.name; }).join("、");
    loose.push([w.date, w.amt, w.a5, w.desc, hint, ""]); looseSum += w.amt;
  });
  return { got: got, loose: loose, bankSum: bankSum, bankN: bankN, looseSum: looseSum };
}

/* ═══ 對帳總覽（三重校對合一）（12/18）═══
   每月對帳用：一次比 ①總務手搓帳 ②繳費明細／贊助金（也就是開收據的依據）③銀行入帳 ④會員主檔狀態，結果合成一張「對帳總覽」分頁。
   有問題的人排最上面（紅＝要處理、黃＝待查／等資料），每人一列、寫白話原因。只讀，不會改任何資料。
   銀行認人：帳號對照 → 摘要姓名（＋金額）→ 金額唯一。成立大會現金 2,000 不在轉帳裡，不拿去比銀行。 */
function 對帳表總覽_() {
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi();
  var B = ss.getSheetByName("銀行入帳"), M = ss.getSheetByName("會員主檔"), P = ss.getSheetByName("繳費明細"), J = ss.getSheetByName("收支日記簿");
  if (!B || B.getLastRow() < 2) { ui.alert("「銀行入帳」是空的或不存在。"); return; }
  if (!M) { ui.alert("找不到「會員主檔」。"); return; }
  var src = 讀手動對帳_(ss); if (src.error) { ui.alert("❌ " + src.error); return; }
  var people = src.people, byId = {}; people.forEach(function (p) { byId[p.id] = p; });
  var mo = 會員偏移_(M), ml = M.getLastRow(), mem = {};
  (ml >= 2 ? M.getRange(2, 1 + mo, ml - 1, 7).getValues() : []).forEach(function (r) { var id = String(r[0]).trim(); if (id && !/^範例/.test(id)) mem[id] = { name: String(r[1]).trim(), status: String(r[6]).trim() }; });
  var valid = function (s) { return s === "在會" || s === "贊助"; };
  var sum = {}; if (P && P.getLastRow() >= 2) P.getRange(2, 1, P.getLastRow() - 1, 13).getValues().forEach(function (r) { var st = String(r[11]).trim(); if (st === "已入帳" || st === "已開收據") { var id = String(r[2]).trim(); sum[id] = (sum[id] || 0) + (Number(r[8]) || 0); } });
  var jsum = {}; if (J) J.getRange(2, 1, 4999, 11).getValues().forEach(function (r) { var mm = String(r[10]).match(/^贊助-對帳(?:現金|1207)-(.+)$/); if (mm) jsum[mm[1]] = (jsum[mm[1]] || 0) + (Number(r[6]) || 0); });
  // —— 銀行逐筆認人（候選＝手搓帳的人＋會員主檔的有效會員）——
  var pool = people.slice(); Object.keys(mem).forEach(function (id) { if (valid(mem[id].status) && !byId[id]) pool.push({ id: id, name: mem[id].name, amt: 0, found: false, title: "" }); });
  var poolById = {}; pool.forEach(function (p) { poolById[p.id] = p; });
  var bk = 銀行認人_(ss, B, people, pool), got = bk.got, loose = bk.loose, bankSum = bk.bankSum, bankN = bk.bankN, looseSum = bk.looseSum;
  // —— 要列出的人 ——
  var ids = [], seen = {}, add = function (id) { if (id && !seen[id]) { seen[id] = true; ids.push(id); } };
  people.forEach(function (p) { add(p.id); });
  Object.keys(mem).forEach(function (id) { if (valid(mem[id].status)) add(id); });
  Object.keys(sum).forEach(add); Object.keys(jsum).forEach(add); Object.keys(got).forEach(add);
  var rows = [], nRed = 0, nYel = 0, nOk = 0, manTotal = 0, autoTotal = 0, cashN = 0;
  ids.forEach(function (id) {
    var p = byId[id] || poolById[id] || { id: id, name: (mem[id] || {}).name || "", amt: 0, found: false, title: "" };
    var m = mem[id], pub = 對帳公職_(p), man = p.amt + (p.found ? 2000 : 0), manT = p.amt;
    var auto = pub ? (jsum[id] || 0) : (sum[id] || 0), arr = got[id] || [], g = arr.reduce(function (a, x) { return a + x.amt; }, 0);
    var how = arr.map(function (x) { return x.how; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join("、");
    if (man === 0 && auto === 0 && g === 0 && !(m && valid(m.status))) return;
    if (p.found) cashN++;
    manTotal += man; autoTotal += auto;
    var iss = [], lv = 0, up = function (n, t) { iss.push(t); if (n > lv) lv = n; };
    // ① 會員主檔狀態
    if (man > 0 || auto > 0 || g > 0) {
      if (!m) up(2, "會員主檔找不到這個員編");
      else if (!valid(m.status)) up(2, "會員主檔狀態是「" + (m.status || "空白") + "」，不是在會／贊助");
    } else if (m && valid(m.status)) up(1, "有效會員，但三邊都沒有繳費紀錄");
    // ② 手搓帳 vs 繳費明細（＝收據的依據）
    var d = man - auto;
    if (d !== 0) {
      if (man > 0 && auto === 0) up(2, "手搓帳有 " + man.toLocaleString() + " 元，繳費明細還沒入帳（要先「入帳對應」或「對帳解析」）");
      else if (man === 0 && auto > 0) up(1, "繳費明細有 " + auto.toLocaleString() + " 元，手搓帳還沒記" + (g > 0 ? "（銀行已有入帳，手搓帳待補記）" : "，銀行也沒對到，請查"));
      else up(2, "手搓帳 " + man.toLocaleString() + "、繳費明細 " + auto.toLocaleString() + "，差 " + d.toLocaleString());
    }
    // ③ 銀行（成立大會現金不在轉帳裡，只比轉帳部分）
    var expB = (man === 0 && auto > 0) ? auto : manT;
    if (!(expB === 0 && g === 0)) {
      if (g === expB) { /* 一致 */ }
      else if (g === 0) up(1, "銀行還沒看到 " + expB.toLocaleString() + " 元（可能還沒下載，或摘要認不出是他）");
      else up(2, "銀行對到 " + g.toLocaleString() + "，應為 " + expB.toLocaleString() + "（差 " + (expB - g).toLocaleString() + "）");
    }
    var res = lv === 0 ? "✅ 三方一致" : (lv === 1 ? "🟡 待查" : "🔴 要處理");
    if (lv === 2) nRed++; else if (lv === 1) nYel++; else nOk++;
    rows.push({ lv: lv, row: [id, p.name || (m ? m.name : ""), pub ? "贊助" : "會員", man, auto, g, res, iss.join("；"), how] });
  });
  rows.sort(function (a, b) { return b.lv - a.lv; });
  var ver = (typeof 程式版本_ !== "undefined") ? 程式版本_ : "";
  var T = ss.getSheetByName("對帳總覽") || ss.insertSheet("對帳總覽"); T.clear();
  var concl = nRed + nYel === 0 ? "✅ 全部一致，本期沒有要處理的。" : "本期要處理 " + nRed + " 人（紅），待查 " + nYel + " 人（黃），三方一致 " + nOk + " 人。";
  var top = [
    ["對帳總覽（只讀）", ""], ["結論", concl], ["程式版本／手搓帳分頁", ver + "／" + src.sheetName],
    ["手搓帳合計（含成立大會現金）", manTotal], ["繳費明細＋贊助金合計（收據依據）", autoTotal],
    ["銀行入帳（" + bankN + " 筆）", bankSum], ["　其中認不出是誰的（" + loose.length + " 筆）", looseSum],
    ["成立大會現金（" + cashN + " 人 × 2,000，應是現金存入）", cashN * 2000]
  ];
  T.getRange(1, 1, top.length, 2).setValues(top).setFontWeight("bold"); T.getRange(4, 2, 5, 1).setNumberFormat("#,##0"); T.getRange(2, 2).setFontSize(12);
  T.getRange(2, 2).setBackground(nRed ? "#FDE2E2" : (nYel ? "#FFF4CC" : "#DFF3E3"));
  var r0 = top.length + 2, head = ["員編", "姓名", "類別", "手搓帳", "繳費明細／贊助金", "銀行（轉帳）", "結果", "原因與建議", "銀行認人依據"];
  T.getRange(r0, 1, 1, head.length).setValues([head]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF");
  if (rows.length) {
    var vals = rows.map(function (x) { return x.row; });
    T.getRange(r0 + 1, 1, vals.length, head.length).setNumberFormat("@").setValues(vals); T.getRange(r0 + 1, 4, vals.length, 3).setNumberFormat("#,##0");
    rows.forEach(function (x, i) { var rg = T.getRange(r0 + 1 + i, 1, 1, head.length); if (x.lv === 2) rg.setBackground("#FDE2E2"); else if (x.lv === 1) rg.setBackground("#FFF4CC"); else T.getRange(r0 + 1 + i, 7).setBackground("#DFF3E3"); });
  }
  var r1 = r0 + rows.length + 3;
  T.getRange(r1 - 1, 1).setValue("▼ 銀行有入帳、但認不出是誰（成立大會現金存入、開戶、善心捐款，或還沒對應的新入帳）").setFontWeight("bold");
  T.getRange(r1, 1, 1, 6).setValues([["日期", "金額", "帳號後5碼", "摘要／附言", "程式的猜測", "員編（你認得是誰就填這格）"]]).setFontWeight("bold").setBackground("#B7860B").setFontColor("#FFFFFF");
  if (loose.length) { T.getRange(r1 + 1, 1, loose.length, 6).setNumberFormat("@").setValues(loose); T.getRange(r1 + 1, 2, loose.length, 1).setNumberFormat("#,##0"); T.getRange(r1 + 1, 6, loose.length, 1).setBackground("#FFFCE0"); }
  T.getRange(r1 + loose.length + 2, 1).setValue("填好員編後，點選單「📌 記住對帳總覽認不出的入帳」，程式會把「後5碼→員編」記進「帳號對照」，以後同一個人（不管寫暱稱或名字）都會自動認出。").setFontStyle("italic");
  [90, 90, 70, 100, 130, 110, 100, 470, 140].forEach(function (w, i) { T.setColumnWidth(i + 1, w); }); T.setColumnWidth(1, 300);
  ss.setActiveSheet(T);
  var worst = rows.filter(function (x) { return x.lv > 0; }).slice(0, 12).map(function (x) { var q = x.row; return (x.lv === 2 ? "🔴 " : "🟡 ") + (q[1] || q[0]) + "｜手搓帳 " + Number(q[3]).toLocaleString() + "｜明細 " + Number(q[4]).toLocaleString() + "｜銀行 " + Number(q[5]).toLocaleString() + "｜" + q[7]; });
  ui.alert("✅ 對帳總覽完成（只讀）\n使用的手搓帳分頁：「" + src.sheetName + "」\n\n" + concl + (worst.length ? "\n\n" + worst.join("\n") + (nRed + nYel > 12 ? "\n…（其餘請看「對帳總覽」分頁）" : "") : "") + "\n\n銀行入帳 " + bankSum.toLocaleString() + "，其中認不出是誰的 " + loose.length + " 筆、" + looseSum.toLocaleString() + "。\n細節看「對帳總覽」分頁（紅＝要處理、黃＝待查）。");
}

/* 📌 記住「對帳總覽」下面「認不出」清單裡、你填了員編的列：把「帳號後5碼→員編」寫進「帳號對照」，之後自動認人，然後重跑對帳總覽。 */
function 記住對帳總覽員編() {
  僅限編輯者_();
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), T = ss.getSheetByName("對帳總覽");
  if (!T) { ui.alert("還沒有「對帳總覽」分頁，請先跑「✅ 對帳總覽」。"); return; }
  var v = T.getDataRange().getValues(), st = -1;
  for (var i = 0; i < v.length; i++) if (String(v[i][0]).indexOf("▼ 銀行有入帳、但認不出是誰") === 0) { st = i; break; }
  if (st < 0) { ui.alert("找不到「認不出是誰」清單。請重跑「✅ 對帳總覽」。"); return; }
  var M = ss.getSheetByName("會員主檔"), mo = M ? 會員偏移_(M) : 0, ok = {};
  if (M && M.getLastRow() >= 2) M.getRange(2, 1 + mo, M.getLastRow() - 1, 1).getValues().forEach(function (r) { var id = String(r[0]).trim(); if (id) ok[id] = true; });
  var src = 讀手動對帳_(ss); if (!src.error) src.people.forEach(function (p) { ok[p.id] = true; });
  var AC = 取得帳號對照_(ss), al = AC.getLastRow(), have = {}, today = Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM-dd");
  (al >= 2 ? AC.getRange(2, 1, al - 1, 2).getValues() : []).forEach(function (r) { have[String(r[0]).trim() + "|" + String(r[1]).trim()] = true; });
  var add = [], bad = [], dup = 0;
  for (var k = st + 2; k < v.length; k++) {
    var a5 = String(v[k][2]).trim(), id = String(v[k][5]).trim();
    if (!String(v[k][0]).trim() && !a5) break;
    if (!id) continue;
    if (!/^\d{5}$/.test(a5)) { bad.push("第 " + (k + 1) + " 列：帳號後5碼「" + a5 + "」不是 5 位數字（例如現金存入沒有帳號，不能記）"); continue; }
    if (!ok[id]) { bad.push("第 " + (k + 1) + " 列：員編「" + id + "」不在會員主檔／手搓帳"); continue; }
    if (have[a5 + "|" + id]) { dup++; continue; }
    have[a5 + "|" + id] = true; add.push([a5, id, "", "對帳總覽指定", today, ""]);
  }
  var badTxt = bad.length ? "\n\n⚠ 有 " + bad.length + " 列沒記（其他的照記）：\n" + bad.slice(0, 8).join("\n") : "";
  if (!add.length) { ui.alert((dup ? "這些都已經記過了（" + dup + " 筆）。" : "你還沒在「員編」那一欄填任何可記的員編。") + badTxt); return; }
  var r1 = AC.getLastRow() + 1;
  add.forEach(function (row, i2) { row[2] = '=IFERROR(INDEX(\'會員主檔\'!$' + 欄字母_(2 + mo) + ':$' + 欄字母_(2 + mo) + ',MATCH($B' + (r1 + i2) + ',\'會員主檔\'!$' + 欄字母_(1 + mo) + ':$' + 欄字母_(1 + mo) + ',0)),"")'; });
  AC.getRange(r1, 1, add.length, 6).setNumberFormat("@").setValues(add);
  ui.alert("✅ 已記住 " + add.length + " 個帳號（" + (dup ? "另有 " + dup + " 筆本來就記過；" : "") + "以後這些人轉帳會自動認出）。" + badTxt + "\n\n接著重新跑一次對帳總覽。");
  對帳表總覽_();
}

/* ═══ 預算分頁＋收支日記簿「預算科目」欄（12/19）═══
   預算期間：115 年 8 月–12 月（準則曆年制，2026 曆年自然涵蓋）。科目結構照理事長的預算表（款／項／目）。
   ①建立「預算」分頁：預算金額（黃底）由你自己填；小計、本期總收入／總支出／結餘是公式。已經有「預算」分頁就不覆蓋你填的金額。
   ②在「收支日記簿」最右邊加一欄「預算科目」（下拉選單），每筆支出（或捐款）選一個「目」，之後預算決算才算得到目。 */
var 預算科目_ = [
  ["1", "收入", "款"], ["1-A", "會費", "項"],
  ["1-A-1", "入會費（八折）", "目"], ["1-A-2", "入會費（九折）", "目"],
  ["1-A-3", "經常性會費（8-12月）", "目"], ["1-A-4", "經常性會費（11-12月）", "目"], ["1-A-5", "經常性會費（12月）", "目"],
  ["1-B", "捐款", "目"], ["1-C", "郵局成立費", "目"],
  ["2", "支出", "款"], ["2-A", "人事費用", "項"], ["2-A-1", "顧問費", "目"], ["2-A-2", "秘書費", "目"],
  ["2-B", "辦公支出", "項"], ["2-B-1", "文具費", "目"], ["2-B-2", "印刷費", "目"], ["2-B-3", "郵電費", "目"], ["2-B-4", "數位費", "目"], ["2-B-5", "差旅費", "目"], ["2-B-6", "辦公室租金", "目"], ["2-B-7", "辦公雜費", "目"],
  ["2-C", "業務費", "項"], ["2-C-1", "活動費", "目"], ["2-C-2", "會議費", "目"], ["2-C-3", "勞工教育費", "目"]
];
function 建立預算分頁() {
  僅限編輯者_();
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), J = ss.getSheetByName("收支日記簿"), made = false;
  var T = ss.getSheetByName("預算");
  if (!T) {
    made = true; T = ss.insertSheet("預算");
    var head = ["編號", "科目", "預算金額（元）", "實際（預算決算自動算）", "差額（預算−實際）", "執行率", "說明", "", "下拉選單用（勿改）"];
    T.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF");
    T.getRange("A:A").setNumberFormat("@");
    var rows = [], list = [], r = 2, firstRow = {}, lastRow = {};
    預算科目_.forEach(function (x) {
      rows.push([x[0], (x[2] === "目" ? "　　" : (x[2] === "項" ? "　" : "")) + x[1], "", "", "", "", ""]);
      if (x[2] === "目") list.push(x[0] + " " + x[1]);
    });
    T.getRange(2, 1, rows.length, 7).setValues(rows);
    // 小計公式：項＝底下各目加總，款＝底下各項加總
    var rowOf = {}; 預算科目_.forEach(function (x, i) { rowOf[x[0]] = i + 2; });
    預算科目_.forEach(function (x, i) {
      var rr = i + 2;
      if (x[2] === "目") { T.getRange(rr, 3).setBackground("#FFF4CC").setNumberFormat("#,##0"); T.getRange(rr, 5).setFormula('=IF(C' + rr + '="","",C' + rr + '-N(D' + rr + '))'); T.getRange(rr, 6).setFormula('=IF(OR(C' + rr + '="",C' + rr + '=0),"",N(D' + rr + ')/C' + rr + ')'); }
      else {
        var kids = 預算科目_.filter(function (y) { return y[0] !== x[0] && y[0].indexOf(x[0] + "-") === 0 && (x[2] === "項" ? y[2] === "目" : y[2] === "項" || (y[2] === "目" && y[0].split("-").length === 2)); });
        var parts = kids.map(function (y) { return "C" + rowOf[y[0]]; });
        if (parts.length) T.getRange(rr, 3).setFormula("=SUM(" + parts.join(",") + ")"); 
        var dparts = kids.map(function (y) { return "N(D" + rowOf[y[0]] + ")"; }); if (dparts.length) T.getRange(rr, 4).setFormula("=" + dparts.join("+"));
        T.getRange(rr, 5).setFormula('=IF(C' + rr + '="","",C' + rr + '-N(D' + rr + '))'); T.getRange(rr, 6).setFormula('=IF(OR(C' + rr + '="",C' + rr + '=0),"",N(D' + rr + ')/C' + rr + ')');
        T.getRange(rr, 1, 1, 7).setFontWeight("bold"); T.getRange(rr, 3, 1, 3).setNumberFormat("#,##0");
        if (x[2] === "款") T.getRange(rr, 1, 1, 7).setBackground("#E6ECF5");
      }
      T.getRange(rr, 6).setNumberFormat("0%");
    });
    var n = rows.length + 3;
    T.getRange(n, 2).setValue("本期總收入").setFontWeight("bold"); T.getRange(n, 3).setFormula("=C" + rowOf["1"]); T.getRange(n, 4).setFormula("=D" + rowOf["1"]);
    T.getRange(n + 1, 2).setValue("本期總支出").setFontWeight("bold"); T.getRange(n + 1, 3).setFormula("=C" + rowOf["2"]); T.getRange(n + 1, 4).setFormula("=D" + rowOf["2"]);
    T.getRange(n + 2, 2).setValue("本期結餘").setFontWeight("bold"); T.getRange(n + 2, 3).setFormula("=N(C" + n + ")-N(C" + (n + 1) + ")"); T.getRange(n + 2, 4).setFormula("=N(D" + n + ")-N(D" + (n + 1) + ")");
    T.getRange(n, 3, 3, 2).setNumberFormat("#,##0").setFontWeight("bold");
    T.getRange(n + 4, 2).setValue("期間：115 年 8 月–12 月（成立日 115/08/30）。黃底格子填預算金額；小計與本期結餘自動算。「實際」等做好預算決算報表再自動填入。").setFontStyle("italic");
    T.getRange(2, 9, list.length, 1).setValues(list.map(function (x) { return [x]; })).setFontColor("#888888");
    T.setFrozenRows(1); [70, 200, 130, 170, 140, 80, 260, 20, 220].forEach(function (w, i) { T.setColumnWidth(i + 1, w); });
  }
  var jmsg = "（沒有「收支日記簿」分頁，沒加欄）";
  if (J) {
    var have = J.getRange(1, 22).getValue();
    if (String(have).trim() === "預算科目") jmsg = "「收支日記簿」本來就有「預算科目」欄。";
    else if (String(have).trim() !== "") jmsg = "⚠ 日記簿第 22 欄（V 欄）已經有東西「" + have + "」，沒有動它。";
    else {
      J.getRange(1, 22).setValue("預算科目").setFontWeight("bold").setBackground(J.getRange(1, 21).getBackground()).setFontColor(J.getRange(1, 21).getFontColor());
      J.setColumnWidth(22, 190); jmsg = "已在「收支日記簿」最右邊（V 欄）加「預算科目」欄。";
    }
    if (String(J.getRange(1, 22).getValue()).trim() === "預算科目") {
      try { J.getRange("V2:V5000").setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(T.getRange("I2:I40"), true).setAllowInvalid(true).build()); } catch (e) {}
    }
  }
  ss.setActiveSheet(T);
  ui.alert((made ? "✅ 已建立「預算」分頁。\n\n到黃底的「預算金額」格子，把理事長預算表的金額填進去（小計和結餘自動算）。\n" : "「預算」分頁本來就有，沒有覆蓋你填的金額。\n") + "\n" + jmsg + "\n\n之後記支出時，在日記簿「預算科目」欄選對應的「目」（例：2-B-1 文具費）。");
}

/* ═══ 校正繳費日期（12/18）═══
   「對帳解析」當初把轉帳的繳費日期暫用 12/7（備註有「日期暫用對帳日」）。會計月報是依繳費日期分月，所以要換成銀行入帳的真正匯款日。
   兩步：①「🗓 校正繳費日期（預覽）」只產生「繳費日期校正」分頁，不改任何資料 ②你看過、把「狀態」留成「確認」，再按「✅ 套用繳費日期校正」才寫入。
   保守規則：只在「這個人的銀行入帳合計＝他那幾列的金額合計」且「全部同一天」時才建議校正；金額對不上、分多天、認不出的，一律不動，列出原因讓你手動處理。
   範圍：繳費明細核對碼「對帳1207-員編」的列（日期是 12/7 或備註有暫用對帳日），以及收支日記簿憑證「贊助-對帳1207-員編」的列。成立大會現金（對帳現金-）不動。 */
function 銀行日期轉換_(v) {
  if (Object.prototype.toString.call(v) === "[object Date]") return v;
  var m = String(v).trim().match(/^(\d{2,3})\/(\d{1,2})\/(\d{1,2})/);
  return m ? new Date(parseInt(m[1], 10) + 1911, parseInt(m[2], 10) - 1, parseInt(m[3], 10)) : null;
}
function 日期字串_(d) { return Utilities.formatDate(d, "Asia/Taipei", "yyyy-MM-dd"); }
function 校正繳費日期預覽() {
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), P = ss.getSheetByName("繳費明細"), B = ss.getSheetByName("銀行入帳"), J = ss.getSheetByName("收支日記簿");
  if (!P || !B || B.getLastRow() < 2) { ui.alert("找不到「繳費明細」或「銀行入帳」是空的。"); return; }
  var src = 讀手動對帳_(ss); if (src.error) { ui.alert("❌ " + src.error); return; }
  var people = src.people, bk = 銀行認人_(ss, B, people, people), got = bk.got;
  var pl = P.getLastRow(), pv = pl >= 2 ? P.getRange(2, 1, pl - 1, 13).getValues() : [], items = [];
  pv.forEach(function (r, i) {
    var code = String(r[0]).trim(), m = code.match(/^對帳1207-(.+)$/); if (!m) return;
    var d = r[1], isTmp = String(r[12]).indexOf("日期暫用對帳日") >= 0 || (Object.prototype.toString.call(d) === "[object Date]" && 日期字串_(d) === "2026-12-07");
    if (!isTmp) return;
    items.push({ where: "繳費明細", row: i + 2, id: m[1], name: String(r[3]).trim(), what: String(r[5]).trim() + (r[6] ? " " + r[6] : ""), amt: Number(r[8]) || 0, cur: d, code: code });
  });
  var jv = []; if (J && J.getLastRow() >= 2) jv = J.getRange(2, 1, Math.min(J.getLastRow() - 1, 4999), 11).getValues();
  jv.forEach(function (r, i) {
    var m = String(r[10]).trim().match(/^贊助-對帳1207-(.+)$/); if (!m) return;
    var d = r[0]; if (!(Object.prototype.toString.call(d) === "[object Date]" && 日期字串_(d) === "2026-12-07")) return;
    items.push({ where: "收支日記簿", row: i + 2, id: m[1], name: (people.filter(function (p) { return p.id === m[1]; })[0] || {}).name || "", what: "贊助金", amt: Number(r[6]) || 0, cur: d, code: String(r[10]).trim() });
  });
  var byPerson = {}; items.forEach(function (x) { (byPerson[x.id] = byPerson[x.id] || []).push(x); });
  var out = [], okN = 0, skipN = 0;
  Object.keys(byPerson).forEach(function (id) {
    var list = byPerson[id], tot = list.reduce(function (a, x) { return a + x.amt; }, 0), bank = got[id] || [], bsum = bank.reduce(function (a, x) { return a + x.amt; }, 0);
    var dates = {}; bank.forEach(function (x) { var d = 銀行日期轉換_(x.date); if (d) dates[日期字串_(d)] = true; });
    var dk = Object.keys(dates), weak = bank.some(function (x) { return /只有姓名|金額唯一/.test(x.how); }), judge = "", newD = "", st = "略過";
    if (!bank.length) judge = "銀行沒對到這個人，不校正（可能還沒下載或認不出）";
    else if (bsum !== tot) judge = "銀行對到 " + bsum.toLocaleString() + " 元，這個人的明細共 " + tot.toLocaleString() + " 元，金額不符，不校正";
    else if (dk.length !== 1) judge = "分多天入帳（" + dk.join("、") + "），無法判斷哪一項費用是哪一天，請手動改";
    else { newD = dk[0]; judge = "可校正" + (weak ? "（認人只靠姓名／金額，請看一眼）" : ""); st = weak ? "待確認" : "確認"; }
    list.forEach(function (x) {
      if (judge.indexOf("可校正") === 0) okN++; else skipN++;
      out.push([id, x.name, x.where, x.what, x.amt, 日期字串_(x.cur), newD, judge, st, x.row, x.code]);
    });
  });
  var T = ss.getSheetByName("繳費日期校正") || ss.insertSheet("繳費日期校正"); T.clear();
  var head = ["員編", "姓名", "改哪張表", "項目", "金額", "目前日期", "銀行入帳日", "判斷", "狀態", "列號", "核對碼（驗證用）"];
  T.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF");
  if (out.length) {
    T.getRange(2, 1, out.length, head.length).setNumberFormat("@").setValues(out); T.getRange(2, 5, out.length, 1).setNumberFormat("#,##0");
    try { T.getRange(2, 9, out.length, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(["確認", "待確認", "略過"], true).build()); } catch (e) {}
    out.forEach(function (r, i) { if (String(r[7]).indexOf("可校正") !== 0) T.getRange(2 + i, 1, 1, head.length).setBackground("#FDE2E2"); else if (r[8] === "待確認") T.getRange(2 + i, 1, 1, head.length).setBackground("#FFF4CC"); });
  }
  T.setFrozenRows(1); [80, 80, 90, 130, 80, 100, 100, 420, 80, 60, 150].forEach(function (w, i) { T.setColumnWidth(i + 1, w); });
  ss.setActiveSheet(T);
  ui.alert("🗓 繳費日期校正預覽（只讀，還沒改任何資料）\n\n共 " + out.length + " 列要看：\n• 可校正：" + okN + " 列\n• 不校正（金額不符／分多天／認不出）：" + skipN + " 列（紅底，原因在「判斷」欄）\n\n到「繳費日期校正」分頁檢查：\n1.「目前日期」和「銀行入帳日」對不對\n2. 黃底（待確認）是認人靠姓名／金額的，看過再把「狀態」改成「確認」\n3. 不想改的列，狀態改「略過」\n\n都看完，再選「✅ 套用繳費日期校正」。");
}
function 套用繳費日期校正() {
  僅限編輯者_();
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), T = ss.getSheetByName("繳費日期校正"), P = ss.getSheetByName("繳費明細"), J = ss.getSheetByName("收支日記簿");
  if (!T || T.getLastRow() < 2) { ui.alert("還沒有「繳費日期校正」分頁或是空的，請先選「🗓 校正繳費日期（預覽）」。"); return; }
  var tv = T.getRange(2, 1, T.getLastRow() - 1, 11).getValues(), done = 0, skip = [], errs = [];
  tv.forEach(function (r, i) {
    if (String(r[8]).trim() !== "確認") return;
    if (String(r[7]).indexOf("可校正") !== 0) return;
    var line = i + 2, where = String(r[2]).trim(), row = Number(r[9]), nd = String(r[6]).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!nd) { errs.push("第 " + line + " 列：銀行入帳日格式不對"); return; }
    var d = new Date(Number(nd[1]), Number(nd[2]) - 1, Number(nd[3]));
    if (where === "繳費明細") {
      if (!P) { errs.push("第 " + line + " 列：找不到繳費明細"); return; }
      var cur = P.getRange(row, 1, 1, 13).getValues()[0];
      if (String(cur[0]).trim() !== String(r[10]).trim() || String(cur[2]).trim() !== String(r[0]).trim() || (Number(cur[8]) || 0) !== Number(r[4])) { skip.push("第 " + line + " 列：繳費明細第 " + row + " 列內容已和預覽時不同，沒改（請重跑預覽）"); return; }
      P.getRange(row, 2).setValue(d).setNumberFormat("yyyy-mm-dd");
      var memo = String(cur[12]); P.getRange(row, 13).setValue(memo.indexOf("日期暫用對帳日，實際入帳日待郵局明細核對") >= 0 ? memo.replace("日期暫用對帳日，實際入帳日待郵局明細核對", "繳費日期已依銀行入帳日校正（原 " + 日期字串_(cur[1]) + "）") : memo + "；繳費日期已依銀行入帳日校正（原 " + 日期字串_(cur[1]) + "）");
    } else if (where === "收支日記簿") {
      if (!J) { errs.push("第 " + line + " 列：找不到收支日記簿"); return; }
      var cj = J.getRange(row, 1, 1, 11).getValues()[0];
      if (String(cj[10]).trim() !== String(r[10]).trim() || (Number(cj[6]) || 0) !== Number(r[4])) { skip.push("第 " + line + " 列：收支日記簿第 " + row + " 列內容已和預覽時不同，沒改（請重跑預覽）"); return; }
      J.getRange(row, 1).setValue(d).setNumberFormat("yyyy-mm-dd");
    } else { errs.push("第 " + line + " 列：不認識的分頁「" + where + "」"); return; }
    T.getRange(line, 9).setValue("已套用"); done++;
  });
  ui.alert((errs.length ? "⚠ 有問題：\
" + errs.slice(0, 8).join("\
") + "\
" : "") + "✅ 已校正 " + done + " 列繳費日期。" + (skip.length ? "\
沒改的：\
" + skip.slice(0, 8).join("\
") : "") + "\
下一步：再跑「🔎 雙重對帳」或「✅ 對帳總覽」確認金額沒變；日期校正只改日期，不動金額。");
}


/* ═══ 銀行入帳 ⇄ 手動對帳表（一次對完）（12/16）═══
   不需要先設「帳號對照」：每一筆銀行入帳直接認人（①帳號對照 ②摘要姓名＋金額 ③金額唯一），再逐人比「手動對帳表金額」vs「銀行對到的合計」。
   結果在「銀行vs手動對帳」分頁。只讀。成立大會現金 2,000 不在轉帳裡，另外列。 */
function 銀行對手動對帳() {
  var ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi(), B = ss.getSheetByName("銀行入帳");
  if (!B || B.getLastRow() < 2) { ui.alert("「銀行入帳」是空的或不存在。"); return; }
  var src = 讀手動對帳_(ss); if (src.error) { ui.alert("❌ " + src.error); return; }
  var people = src.people, AC = ss.getSheetByName("帳號對照"), map = {};
  (AC && AC.getLastRow() >= 2 ? AC.getRange(2, 1, AC.getLastRow() - 1, 2).getValues() : []).forEach(function (r) { var a = String(r[0]).trim(), id = String(r[1]).trim(); if (a && id) map[a] = id; });
  var byId = {}; people.forEach(function (p) { byId[p.id] = p; });
  var nick = 取得暱稱對照_(ss), bv = B.getRange(2, 1, B.getLastRow() - 1, 5).getValues(), got = {}, loose = [], bankSum = 0, bankN = 0, looseSum = 0;
  bv.forEach(function (b) {
    var amt = Number(b[1]); if (!(amt > 0)) return; bankSum += amt; bankN++;
    var date = String(b[0]).trim(), a5 = String(b[2]).trim(), desc = String(b[3]).trim(), id = "", how = "";
    if (map[a5] && byId[map[a5]]) { id = map[a5]; how = "帳號對照"; }
    if (!id) {
      var hits = 嚴格優先(people, desc);
      nick.forEach(function (x) { if (desc.replace(/\s+/g, "").indexOf(x.nick) >= 0 && byId[x.id] && hits.indexOf(byId[x.id]) < 0) hits.push(byId[x.id]); });
      var both = hits.filter(function (p) { return p.amt === amt; });
      if (both.length === 1) { id = both[0].id; how = "姓名＋金額"; }
      else if (hits.length === 1) { id = hits[0].id; how = "只有姓名（金額不同）"; }
    }
    if (!id) { var am = people.filter(function (p) { return p.amt === amt; }); if (am.length === 1) { id = am[0].id; how = "金額唯一（沒名字）"; } }
    if (id) { (got[id] = got[id] || []).push({ date: date, amt: amt, how: how, a5: a5 }); }
    else { loose.push([date, amt, a5, desc]); looseSum += amt; }
  });
  var rows = [], okN = 0, diffN = 0, missN = 0, manualSum = 0, matchedSum = 0, missSum = 0, cashN = 0, weak = 0;
  people.forEach(function (p) {
    var arr = got[p.id] || [], g = arr.reduce(function (a, x) { return a + x.amt; }, 0), how = arr.map(function (x) { return x.how; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join("、");
    if (p.found) cashN++;
    manualSum += p.amt; matchedSum += g;
    var res;
    if (p.amt === 0 && g === 0) res = p.found ? "（只有成立大會現金）" : "（沒繳）";
    else if (p.amt === g) { res = "✅ 一致"; okN++; if (/只有姓名|金額唯一/.test(how)) weak++; }
    else if (g === 0) { res = "⚠ 銀行沒有入帳"; missN++; missSum += p.amt; }
    else { res = "⚠ 銀行合計 " + g.toLocaleString() + "，差 " + (p.amt - g).toLocaleString(); diffN++; }
    rows.push([p.id, p.name, p.amt, g, p.amt - g, how, res]);
  });
  var bad = rows.filter(function (r) { return String(r[6]).indexOf("⚠") === 0; });   // 有問題的（銀行沒入帳／金額不同）
  var pri = function (r) { var t = String(r[6]); return t.indexOf("⚠") === 0 ? 0 : (t.indexOf("✅") === 0 ? 2 : 1); };
  rows = rows.map(function (r, i) { return { r: r, i: i }; }).sort(function (a, b) { return pri(a.r) - pri(b.r) || a.i - b.i; }).map(function (x) { return x.r; });   // 有問題的排最上面
  var cash = cashN * 2000, extraSum = src.extra.reduce(function (a, x) { return a + x.amt; }, 0);
  var T = ss.getSheetByName("銀行vs手動對帳") || ss.insertSheet("銀行vs手動對帳"); T.clear();
  var sum = [["使用的手動對帳分頁", src.sheetName], ["手動對帳表：轉帳人員合計（不含成立大會現金）", manualSum], ["銀行入帳總額（" + bankN + " 筆）", bankSum], ["銀行對得上人的合計", matchedSum], ["手動對帳表有、銀行沒有的人員合計", missSum],
    ["銀行有、但認不出是誰的合計（" + loose.length + " 筆）", looseSum], ["成立大會現金（" + cashN + " 人 × 2,000，應是現金存入，不在轉帳）", cash], ["對帳表非會員款項（開戶、捐款…）", extraSum]];
  T.getRange(1, 1, sum.length, 2).setValues(sum).setFontWeight("bold"); T.getRange(2, 2, sum.length - 1, 1).setNumberFormat("#,##0"); T.setColumnWidth(1, 430);
  var r0 = sum.length + 2;
  T.getRange(r0, 1, 1, 7).setValues([["員編", "姓名", "手動對帳金額", "銀行對到合計", "差額", "認人依據", "結果"]]).setFontWeight("bold").setBackground("#1A3A6B").setFontColor("#FFFFFF");
  if (rows.length) { T.getRange(r0 + 1, 1, rows.length, 7).setNumberFormat("@").setValues(rows); T.getRange(r0 + 1, 3, rows.length, 3).setNumberFormat("#,##0");
    rows.forEach(function (r, i) { var t = String(r[6]); if (t.indexOf("⚠") === 0) T.getRange(r0 + 1 + i, 1, 1, 7).setBackground("#FDE2E2"); else if (t.indexOf("✅") === 0) T.getRange(r0 + 1 + i, 7).setBackground("#DFF3E3"); }); }   // 紅底＝有問題，綠＝一致
  var r1 = r0 + rows.length + 3;
  T.getRange(r1 - 1, 1).setValue("▼ 銀行有入帳、但認不出是對帳表上哪個人（現金存入、開戶、善心捐款，或名字／金額都對不上的）").setFontWeight("bold");
  T.getRange(r1, 1, 1, 4).setValues([["日期", "金額", "帳號後5碼", "摘要／附言"]]).setFontWeight("bold").setBackground("#B7860B").setFontColor("#FFFFFF");
  if (loose.length) { T.getRange(r1 + 1, 1, loose.length, 4).setNumberFormat("@").setValues(loose); T.getRange(r1 + 1, 2, loose.length, 1).setNumberFormat("#,##0"); }
  [90, 90, 110, 110, 90, 170, 300].forEach(function (w, i) { if (i > 0) T.setColumnWidth(i + 1, w); });
  ss.setActiveSheet(T);
  ui.alert("✅ 銀行入帳 ⇄ 手動對帳表（只讀）\n使用的分頁：「" + src.sheetName + "」\n\n• 一致：" + okN + " 人（其中 " + weak + " 人只靠「姓名」或「金額唯一」認出，建議看一眼）\n• 金額不同：" + diffN + " 人\n• 銀行沒有入帳：" + missN + " 人（合計 " + missSum.toLocaleString() + " 元）\n\n手動對帳表轉帳合計 " + manualSum.toLocaleString() + "，銀行對得上 " + matchedSum.toLocaleString() + "。\n銀行總額 " + bankSum.toLocaleString() + "，其中認不出是誰的 " + loose.length + " 筆、" + looseSum.toLocaleString() + "（成立大會現金應為 " + cash.toLocaleString() + "，另有開戶／捐款）。\n\n" + (bad.length ? "\n\n▼ 沒對上的人（紅底，在分頁最上面）：\n" + bad.map(function (r) { return "• " + r[1] + "｜總務手搓帳 " + Number(r[2]).toLocaleString() + "｜銀行 " + Number(r[3]).toLocaleString() + "｜" + String(r[6]).replace("⚠ ", ""); }).join("\n") : "\n\n全部都對上了。") + "\n\n細節看「銀行vs手動對帳」分頁。");
}

/* ═══════════ 以下是小幫手側邊視窗 ═══════════ */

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

function 一鍵建立全部() {
  建立收費管理表();
  建立查帳模組();
  安裝異動紀錄();
}
