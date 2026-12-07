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
    var mv = M.getRange(2, 1, lm - 1, 6).getValues();
    mv.forEach(function (r, i) { var e = String(r[0]).trim(); if (e && joins[e] && String(r[5]).trim() === "") { M.getRange(i + 2, 6).setValue(joins[e]); filled++; } });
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
  var items = [], skipped = 0, noAcct = 0, cur = null;
  for (var r = hi + 1; r < rows.length; r++) {
    var row = rows[r], dv = row[ix.date];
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
    }
    var sum = cell(row, ix.sum), memo = cell(row, ix.memo), note = cell(row, ix.note);
    if (sum.replace(/\s/g, "") === "續上一筆") {            // 續上一筆＝上一筆交易的補充說明，併回上一筆
      if (cur) { cur.memos.push(memo); cur.notes.push(note); }
      continue;
    }
    var amt = Number(cell(row, ix.dep).replace(/[,\s]/g, ""));
    if (!(amt > 0)) { skipped++; cur = null; continue; }       // 提款或 0 元：略過，後面的「續上一筆」也不歸任何人
    cur = { date: roc, amt: amt, time: tm, sum: sum, memos: [memo], notes: [note] };
    items.push(cur);
  }
  items.forEach(function (it) {
    var acct = "", m0 = it.memos[0].match(/\d{5,}/), rest0 = it.memos[0];
    if (m0) { acct = m0[0].slice(-5); rest0 = rest0.replace(m0[0], ""); }
    else {                                                        // 第一列沒有帳號：從補充列找，但排除「822822-NETB0001」這類交易序號
      for (var k = 1; k < it.memos.length && !acct; k++) { var m1 = it.memos[k].replace(/\d+-[A-Za-z]+\d+/g, "").match(/\d{5,}/); if (m1) acct = m1[0].slice(-5); }
    }
    if (!acct) noAcct++;
    var parts = [it.sum, rest0].concat(it.memos.slice(1), it.notes).map(function (x) { return String(x || "").replace(/=+/g, "").trim(); })
      .filter(function (x, k, arr) { return x && !/^\d+-[A-Za-z]+\d+$/.test(x) && arr.indexOf(x) === k; });
    it.acct = acct; it.desc = parts.join(" ") + (it.time ? "｜" + it.time : "");
    delete it.memos; delete it.notes; delete it.sum;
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
