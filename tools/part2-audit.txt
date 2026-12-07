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
