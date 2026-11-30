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
