/* 工會基本資料（單一資料源）— 建一次，全站文件自動帶入。
   只存本機 localStorage，不上傳。其他頁面用法：
   ・讀資料：var o = EBNOrg.get();  o.fullName / o.chair / o.addr ...
   ・自動帶入：頁面上 <input data-org="chair"> 或 <span data-org-text="fullName"></span>
     會在載入時被自動填上（input 只在「空白時」才填，不蓋掉使用者輸入）。
   ・取下一個公文文號（會遞增並留底）：EBNOrg.nextDocNo()  → 例「高榮工字第115007號」 */
(function () {
  var KEY = "ebn_org_v1";
  var LOG = "ebn_org_doclog_v1";
  var INLOG = "ebn_org_inlog_v1";
  // 台灣本地日期（YYYY-MM-DD）。注意：不要用 new Date().toISOString().slice(0,10)——
  // 那是 UTC 日期，台灣時間每天 00:00~08:00（UTC 前一天）會少算一天，
  // 公文日期、發文簿等以「今天」為準的地方都要用這支。
  function localDateStr(d) {
    d = d || new Date();
    var p2 = function (n) { return n < 10 ? "0" + n : String(n); };
    return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
  }
  // 欄位清單（org.html 編輯用）：key, 中文標籤, 提示
  var FIELDS = [
    ["fullName", "工會全名", "例：高雄榮民總醫院企業工會"],
    ["regNo", "立案／登記證字號", "主管機關核發；尚未成立可留空"],
    ["taxId", "統一編號", "如已申請；可留空"],
    ["chair", "理事長", "姓名"],
    ["clerk", "總幹事／秘書", "承辦人，可留空"],
    ["addr", "會址（含郵遞區號）", "例：813 高雄市左營區…"],
    ["tel", "聯絡電話", ""],
    ["email", "電子信箱", ""],
    ["bankHolder", "轉帳戶名", "收款帳戶戶名，可留空"],
    ["bank", "金融機構／分行", "收款帳戶用，可留空"],
    ["bankAcct", "帳號", "可留空"],
    ["docWord", "公文文號「字別」（正式）", "成立後對外發文用，例：高總工"],
    ["docYear", "公文文號民國年", "例：115"],
    ["docSeq", "正式文號目前流水號", "下一件會用這個號，發文後自動+1"],
    ["docWordPrep", "籌備期文號「字別」", "籌備會的選舉公告、公報專用，與成立後公文分開編號，例：高總籌工"],
    ["docSeqPrep", "籌備期文號目前流水號", "下一件會用這個號，發文後自動+1"],
    ["quhaoUrl", "雲端取號服務網址", "進階（解決撞號）：部署 Apps Script 取號服務後，把網址加 ?key=通行碼 貼進來。⚠️ 此欄只存這台裝置、發布時自動剔除不會公開——網址請由幹部間私下傳（LINE），每台要用的裝置各貼一次"],
    ["rcptQuhaoUrl", "電子收據取號服務網址（只管收據，跟公文完全分開）", "部署「收據取號」Apps Script 後，把網址加 ?key=通行碼 貼進來。⚠️ 此欄只存這台裝置、發布時自動剔除不會公開——網址請由幹部間私下傳（LINE），每台要開收據的裝置各貼一次。這個服務只算收據編號（115-001…），不會動到公文文號"],
    ["rcptVerifyUrl", "收據真偽查驗服務網址（公開，不含 key）", "收據取號程式（Apps Script）更新部署後，把『網址本身（結尾 /exec，後面不要加 ?key）』貼這裡並按「儲存與發布」；verify.html 會用它讓會員查收據真偽。⚠️ 這欄會公開，所以絕對不能帶 ?key="],
    ["beikeUrl", "貝殼集器繳款連結", "申請開通貝殼集器後把收款連結貼這裡並發布；繳費方式頁（pay.html）會自動顯示線上繳費按鈕。未開通前留空"],
    ["joinSheetUrl", "入會申請書自動回傳網址", "部署「入會申請自動寫入 Google Sheet」服務後，把網址貼這裡並發布；join-form.html 送出申請時會自動回傳，不用再靠會員手動傳連結。這欄會公開（寫在網頁原始碼裡讓所有申請人都連得到），不是機密，未部署前留空"]
  ];

  // 已發布的公開資料（全站每個人都讀同一份 public.json）；本機草稿(KEY)會疊在上面
  var PUB = "public.json", _pub = null, _pubLoaded = false;

  // 幹部名單（大會選出後／會員輪動時，可在「基本資料中心」改名，改一次→發布→全站同步）
  var CKEY = "ebn_cadres_v3"; // v1／v2 草稿已廢棄：舊草稿殘留舊名（如總務蔣雅竹、監事黃敏），會蓋掉已發布名單
  var CADRE_ROLES = [
    ["chair", "理事長"], ["fin", "總務"], ["doc", "法規"], ["wel", "文宣"], ["org", "組訓"], ["sup", "監事"]
  ];
  var CADRE_DEFAULTS = { chair: "楊淯涵", fin: "潘奕瑄", doc: "巫佳容", wel: "黃淑姸", org: "陳依婷", sup: "莊瑋聆" };
  function cadreDraft() { try { return JSON.parse(localStorage.getItem(CKEY)) || {}; } catch (e) { return {}; } }
  // 跟 get()／candidates() 同邏輯：草稿優先於已發布，否則 org.html 改名存檔的當下，
  // 舊的已發布資料（buildPublic 用的 _pub）會蓋掉剛存的新草稿，改名等於白改。
  function cadres() { return Object.assign({}, CADRE_DEFAULTS, (_pub && _pub.cadres) || {}, cadreDraft()); }
  function setCadres(o) { try { localStorage.setItem(CKEY, JSON.stringify(o || {})); } catch (e) {} }
  function cadreName(key) { return cadres()[key] || CADRE_DEFAULTS[key] || ""; }

  // 理監事候選人名單（登記期，公開組／法規組維護；每屆選舉可重新增刪，不綁死本屆）
  var CANDKEY = "ebn_candidates_v1";
  function candidatesDraft() { try { return JSON.parse(localStorage.getItem(CANDKEY)); } catch (e) { return null; } }
  // 跟 get() 同邏輯：本機草稿優先（讓正在編輯的裝置永遠看得到自己剛存的東西）；
  // 沒有草稿（例如其他裝置、還沒編輯過）才回退到已發布版本。
  function candidates() {
    var d = candidatesDraft();
    var src = d || (_pub && _pub.candidates) || { directors: [], supervisors: [] };
    return { directors: (src.directors || []).slice(), supervisors: (src.supervisors || []).slice() };
  }
  function setCandidates(o) { try { localStorage.setItem(CANDKEY, JSON.stringify({ directors: (o && o.directors) || [], supervisors: (o && o.supervisors) || [] })); } catch (e) {} }

  function draft() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  // get()＝已發布的 org ＋ 本機草稿（草稿優先，讓正在編輯的人看到自己最新的）
  // 本機草稿優先，但「空白」不能蓋掉已發布的值——否則手機上只要存過一次空白欄位（例如公告資料還沒載入就按了儲存），
  // 繳費頁的轉帳戶名／帳號就會永遠顯示「尚未公布」，即使網站上其實已經公布了。
  function get() {
    var pub = (_pub && _pub.org) || {}, d = draft(), m = Object.assign({}, pub);
    Object.keys(d).forEach(function (k) {
      var v = d[k];
      if (v !== "" && v != null) m[k] = v;
      else if (!(k in pub)) m[k] = v;
    });
    return m;
  }
  function set(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function publicData() { return _pub || {}; }
  // 給「公開頁面」顯示會址專用：addrPublic 沒勾＝回傳空字串。org-addr 可能是理事長住家，
  // 公文/內部工具（如 mailmerge.html）不受此限，但任何要給不特定訪客看的頁面都該呼叫這支，不要直接讀 get().addr。
  function publicAddr() { var o = get(); return o.addrPublic ? (o.addr || "") : ""; }
  function publicLoaded() { return _pubLoaded; }
  // 跟 publicLoaded() 不一樣：publicLoaded() 連 fetch 失敗／逾時都算「跑完了」＝true，
  // 不能拿來判斷「真的抓到資料了沒」。發布流程（org.html/cadres.html 的「發布」按鈕）
  // 一定要用這支——如果在 _pub 還沒真正抓到資料時就呼叫 buildPublic()，
  // 會把 phase/meet/sign/candidates 等欄位用空值蓋掉全站唯一的 public.json。
  function hasPublicData() { return !!(_pub && _pub.updated); }
  function loadPublic(cb) {
    var done = function () { _pubLoaded = true; if (cb) cb(); };
    try {
      fetch(PUB, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { if (j) _pub = j; done(); })
        .catch(function () { done(); });
    } catch (e) { done(); }
  }
  // 把目前的 org 草稿合進完整的 public.json（供「發布」匯出；保留 meet/sign 等其他區塊）
  function buildPublic(orgObj) {
    var base = _pub ? JSON.parse(JSON.stringify(_pub)) : {};
    base.org = JSON.parse(JSON.stringify(orgObj || get()));
    delete base.org.rcptQuhaoUrl;           // 收據取號網址同樣不發布
    delete base.org.quhaoUrl;               // 雲端取號網址（含通行碼）絕不發布——公開等於把鑰匙貼在門上
    base.cadres = cadres();                 // 連同幹部名單一起發布（全站讀同一份）
    base.candidates = candidates();         // 連同理監事候選人名單一起發布（成立大會手冊選舉公報讀這份）
    base.updated = localDateStr();
    return base;
  }

  function fill(root) {
    var o = get(); root = root || document;
    root.querySelectorAll("[data-org]").forEach(function (el) {
      var k = el.getAttribute("data-org"); var v = o[k];
      if (v == null || v === "") return;
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT") { if (!el.value) el.value = v; }
      else el.textContent = v;
    });
    root.querySelectorAll("[data-org-text]").forEach(function (el) {
      var k = el.getAttribute("data-org-text"); var v = o[k];
      if (v != null && v !== "") el.textContent = v;
    });
  }

  // 取下一個公文文號（民國年＋3碼流水），並把流水號+1、寫入發文簿。
  // 雙序列：series="prep"＝籌備期（選舉公告、公報，字別如「高總籌工」）；series="main"＝成立後正式公文。
  // 不指定 series 時依已發布的 phase 自動判斷（籌備中→prep），舊呼叫端（mailmerge 等）不用改。
  function seriesKeys(series) {
    if (!series) series = ((_pub && _pub.phase) || "prep") === "prep" ? "prep" : "main";
    return series === "prep" ? { word: "docWordPrep", seq: "docSeqPrep" } : { word: "docWord", seq: "docSeq" };
  }
  function fmtDocNo(o, seq, wordKey) {
    var word = o[wordKey || "docWord"] || "（字別）";
    var year = o.docYear || "";
    var n = String(seq);
    while (n.length < 3) n = "0" + n;
    return word + "字第" + year + n + "號";
  }
  function peekDocNo(series) {
    var k = seriesKeys(series); var o = get();
    return fmtDocNo(o, parseInt(o[k.seq], 10) || 1, k.word);
  }
  function nextDocNo(subject, series) {
    var k = seriesKeys(series);
    var o = get(); var seq = parseInt(o[k.seq], 10) || 1;
    var no = fmtDocNo(o, seq, k.word);
    var d = draft(); d[k.seq] = seq + 1; set(d);
    try {
      var log = JSON.parse(localStorage.getItem(LOG) || "[]");
      log.push({ no: no, date: localDateStr(), subject: subject || "", series: k.seq === "docSeqPrep" ? "prep" : "main" });
      localStorage.setItem(LOG, JSON.stringify(log));
    } catch (e) {}
    return no;
  }
  function getLog() { try { return JSON.parse(localStorage.getItem(LOG) || "[]"); } catch (e) { return []; } }
  function setLog(arr) { try { localStorage.setItem(LOG, JSON.stringify(arr || [])); } catch (e) {} }

  // ── 文件登記（收文／外部核發的發文，跟本站自動編號的發文簿分開存）──
  // dir: "in"＝收文（外部來文）、"out"＝發文（文號由外部系統/理事長核發，非本站自動編號）
  function getInLog() { try { return JSON.parse(localStorage.getItem(INLOG) || "[]"); } catch (e) { return []; } }
  function setInLog(arr) { try { localStorage.setItem(INLOG, JSON.stringify(arr || [])); } catch (e) {} }
  function addIncoming(rec) {
    var log = getInLog();
    var item = {
      id: Date.now() + "_" + Math.random().toString(36).slice(2, 7),
      dir: (rec && rec.dir === "out") ? "out" : "in",
      date: (rec && rec.date) || localDateStr(),
      fromOrg: (rec && rec.fromOrg) || "",
      refNo: (rec && rec.refNo) || "",
      subject: (rec && rec.subject) || "",
      handler: (rec && rec.handler) || "",
      status: (rec && rec.status) || "待處理",
      note: (rec && rec.note) || "",
      createdAt: localDateStr()
    };
    log.push(item);
    setInLog(log);
    return item;
  }

  // ── 雲端取號（Google Apps Script 共用計數器）：org.quhaoUrl 有填就啟用 ──
  function fmtNo(word, year, seq) {
    var n = String(seq); while (n.length < 3) n = "0" + n;
    return (word || "（字別）") + "字第" + (year || "") + n + "號";
  }
  function quhaoBase() { return String(get().quhaoUrl || "").trim(); }
  function quhaoEnabled() { return !!quhaoBase(); }
  function rcptBase() { return String(get().rcptQuhaoUrl || "").trim(); }   // 收據專用，跟公文取號完全分開
  function rcptEnabled() { return !!rcptBase(); }
  function quhaoCall(params, baseOverride) {
    var base = baseOverride || quhaoBase();
    if (!base) return Promise.reject(new Error("未設定雲端取號服務網址"));
    var sep = base.indexOf("?") >= 0 ? "&" : "?";
    var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
    var t = ctrl ? setTimeout(function () { ctrl.abort(); }, 10000) : null;
    return fetch(base + sep + params, { method: "GET", signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { if (t) clearTimeout(t); if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) { if (!j || j.ok !== true) throw new Error((j && j.err) || "服務回應異常"); return j; });
  }
  function quhaoPeek() { return quhaoCall("action=peek"); }
  function quhaoNext(series, subject) {
    var o = get();
    var word = series === "prep" ? (o.docWordPrep || "") : (o.docWord || "");
    return quhaoCall("action=next&series=" + encodeURIComponent(series) +
      "&word=" + encodeURIComponent(word) + "&year=" + encodeURIComponent(o.docYear || "") +
      "&subject=" + encodeURIComponent(subject || ""));
  }
  function quhaoGetLog(limit) { return quhaoCall("action=log&limit=" + (limit || 50)); }
  // 電子收據編號：跟公文共用同一個雲端計數服務，但獨立一條序列（series=rcpt），編號格式「115-001」
  function quhaoReceipt(year, note) { return quhaoCall("action=next&series=rcpt&year=" + encodeURIComponent(year || "") + "&subject=" + encodeURIComponent(note || ""), rcptBase()); }
  function rcptPeek() { return quhaoCall("action=peek", rcptBase()); }
  function rcptKey() { try { return new URL(rcptBase()).searchParams.get("key") || ""; } catch (e) { return ""; } }
  function rcptCall(params) { return quhaoCall(params, rcptBase()); }

  window.EBNOrg = { get: get, set: set, fill: fill, peekDocNo: peekDocNo, nextDocNo: nextDocNo, getLog: getLog, setLog: setLog, getInLog: getInLog, setInLog: setInLog, addIncoming: addIncoming, publicData: publicData, publicAddr: publicAddr, publicLoaded: publicLoaded, hasPublicData: hasPublicData, loadPublic: loadPublic, buildPublic: buildPublic, FIELDS: FIELDS, KEY: KEY, LOG: LOG, PUB: PUB, cadres: cadres, setCadres: setCadres, cadreName: cadreName, CADRE_ROLES: CADRE_ROLES, CADRE_DEFAULTS: CADRE_DEFAULTS, CKEY: CKEY, candidates: candidates, setCandidates: setCandidates, CANDKEY: CANDKEY, fmtNo: fmtNo, localDateStr: localDateStr, quhao: { receipt: quhaoReceipt, rcptEnabled: rcptEnabled, rcptPeek: rcptPeek, rcptKey: rcptKey, rcptCall: rcptCall, enabled: quhaoEnabled, peek: quhaoPeek, next: quhaoNext, log: quhaoGetLog } };
  // 先用本機草稿即時填一次（不必等網路）；public.json 載到後再填一次（公告版蓋上來）
  function init() { fill(); loadPublic(function () { fill(); try { document.dispatchEvent(new CustomEvent("ebnorg:public")); } catch (e) {} }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
