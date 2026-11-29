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
  G.getRange("A7:C10").setValues([["【權限分工】填入後執行「套用權限」", "", ""], ["總務 Email（可編輯日記簿、繳費明細等）", "", "經手錢與帳的人"], ["監事 Email（只可編輯「監事查帳」）", "", "稽核的人，不經手錢（制衡）"], ["理事長 Email（只讀）", "", "不改帳"]]);
  G.getRange("A7").setFontWeight("bold");

  // ───── 科目表 ─────
  var K = S["科目表"]; head(K, ["#", "會計科目", "大類", "說明"], [40, 140, 90, 360]);
  var inc = ["會費收入", "捐贈收入", "撥入經費", "補助款收入", "會員代辦收入", "代辦收入", "孳息收入", "服務收入", "銷售收入類", "其他收入"];
  var exp = ["人事費", "辦公費", "事業費", "雜項購置", "特別費", "退休撫恤費", "預備金", "其他支出"];
  var other = [["零用金", "資產類"], ["銀行存款", "資產類"], ["應收款", "資產類"], ["暫付款", "資產類"], ["預付費用", "資產類"], ["應付款", "負債類"], ["應付費用", "負債類"], ["暫收款", "負債類"], ["代收款項", "負債類"], ["準備金", "淨值類"], ["累計餘絀", "淨值類"]];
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
  R.getRange("D38").setValue("← 例如 2026 年收到的 2027 年會費：不算 2026 收入，年終列「預收會費」（暫收款／負債）").setFontColor("#B7860B");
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
    "【權限】在「設定」填總務、監事、理事長 Email，執行「套用權限」：總務可改帳、監事只能改「監事查帳」、理事長只讀。",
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

/* 套用權限：總務可改帳、監事只改「監事查帳」、理事長只讀（制衡：稽核的人不經手錢）。先在「設定」B8、B9、B10 填 Email。 */
function 套用權限() {
  var ss = SpreadsheetApp.getActive(), G = ss.getSheetByName("設定");
  var fin = String(G.getRange("B8").getValue()).trim(), sup = String(G.getRange("B9").getValue()).trim(), chair = String(G.getRange("B10").getValue()).trim();
  if (!fin || !sup) { SpreadsheetApp.getUi().alert("請先在「設定」分頁填總務與監事的 Email（B8、B9）。"); return; }
  var owner = Session.getEffectiveUser().getEmail();
  [fin, sup, chair].filter(Boolean).forEach(function (m) { try { ss.addEditor(m); } catch (e) {} });
  var financeSheets = ["會員主檔", "繳費明細", "銀行入帳", "收支日記簿", "會計月報", "季公開揭示", "設定", "科目表"];
  function lock(name, allowed) {
    var sh = ss.getSheetByName(name); if (!sh) return;
    sh.getProtections(SpreadsheetApp.ProtectionType.SHEET).forEach(function (p) { p.remove(); });
    var p = sh.protect().setDescription("權限分工：" + name);
    p.removeEditors(p.getEditors().filter(function (u) { return u.getEmail() !== owner; }));
    allowed.forEach(function (m) { if (m && m !== owner) { try { p.addEditor(m); } catch (e) {} } });
    if (p.canDomainEdit()) p.setDomainEdit(false);
  }
  financeSheets.forEach(function (n) { lock(n, [fin]); });
  lock("監事查帳", [sup]); lock("對帳檢查", []); lock("統計", []); lock("異動紀錄", []); lock("查帳說明", []); lock("使用說明", []);
  SpreadsheetApp.getUi().alert("✅ 已套用：\n總務可改帳；監事只能改「監事查帳」；理事長只讀；異動紀錄僅擁有者可改。\n（擁有者永遠可編輯，請由會長或可信任的第二人持有擁有者帳號。）");
}

/* 月結備份：把整份表複製到雲端硬碟「工會帳務備份」資料夾（檔名帶日期）。可手動執行，也可用「安裝月結備份」每月 1 日自動執行。 */
function 月結備份() {
  var ss = SpreadsheetApp.getActive(), it = DriveApp.getFoldersByName("工會帳務備份"), folder = it.hasNext() ? it.next() : DriveApp.createFolder("工會帳務備份");
  var name = ss.getName() + "_備份_" + Utilities.formatDate(new Date(), "Asia/Taipei", "yyyy-MM-dd");
  DriveApp.getFileById(ss.getId()).makeCopy(name, folder);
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

/* ═══════════ 以下是小幫手側邊視窗 ═══════════ */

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

function 一鍵建立全部() {
  建立收費管理表();
  建立查帳模組();
  安裝異動紀錄();
}
