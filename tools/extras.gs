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
  if (ui.alert("要啟用「欠繳催繳／退會結算／每月總額對帳」嗎？\n只會新增分頁與一個欄位，不會動你已貼的資料。", ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  建立進階功能_(); ui.alert("✅ 已啟用。請看「欠繳催繳」「退會結算」分頁，以及「對帳檢查」下方的「每月總額對帳」。");
}

/* 狀態改成「出會」時，自動填入退會日期（今天），不用再手打 */
function onEdit(e) {
  try {
    var r = e.range, sh = r.getSheet();
    if (sh.getName() !== "會員主檔" || r.getColumn() !== 7 || r.getRow() < 2) return;
    if (String(r.getValue()) === "出會" && String(sh.getRange(r.getRow(), 12).getValue()) === "") sh.getRange(r.getRow(), 12).setValue(new Date());
  } catch (err) {}
}

/* 小幫手用：備份與新功能狀態、一鍵安裝 */
function 小幫手_狀態() {
  var ss = SpreadsheetApp.getActive(), tr = ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); });
  return { backup: tr.indexOf("月結備份") >= 0, log: tr.indexOf("logEdit") >= 0, extras: !!ss.getSheetByName("欠繳催繳") };
}
function 小幫手_裝備份() {
  var tr = ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); });
  if (tr.indexOf("月結備份") < 0) ScriptApp.newTrigger("月結備份").timeBased().onMonthDay(1).atHour(3).create();
  if (tr.indexOf("logEdit") < 0) ScriptApp.newTrigger("logEdit").forSpreadsheet(SpreadsheetApp.getActive()).onEdit().create();
  月結備份(); return "ok";
}
function 小幫手_啟用進階() { return 建立進階功能_(); }
function 小幫手_催繳文字() {
  var K = SpreadsheetApp.getActive().getSheetByName("欠繳計算"); if (!K) return "";
  var v = K.getRange(2, 10, 500, 1).getValues().map(function (r) { return String(r[0]); }).filter(function (x) { return x; });
  return v.join("\n\n──────\n\n");
}
