/* 高榮企業工會網站 — 自動化端對端測試（功能／流程／導覽／錯誤邊界）
   用法：bash tests/run.sh   （會自動開本機伺服器、跑測試、收尾）
   單獨跑：BASE=http://localhost:8099/ node tests/e2e.cjs
   可用環境變數覆寫：
     BASE         測試網址（預設 http://localhost:8099/）
     PW_CORE      playwright-core 路徑（預設 /opt/node22/.../playwright-core）
     CHROME       Chromium 執行檔（預設 /opt/pw-browsers/chromium-1194/chrome-linux/chrome）
   全部通過 exit 0；有失敗 exit 1（方便 CI／改完一鍵重跑）。 */
const PW_CORE = process.env.PW_CORE || '/opt/node22/lib/node_modules/playwright/node_modules/playwright-core';
// CHROME 留空＝用 Playwright 自帶的瀏覽器（GitHub Actions 用）；沙箱預設指到本機 Chromium。
const CHROME  = process.env.CHROME != null ? process.env.CHROME
              : '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const BASE    = process.env.BASE    || 'http://localhost:8099/';
const { chromium } = require(PW_CORE);
// 對話框在頁面關閉瞬間才被處理時，Playwright 會丟 handleJavaScriptDialog 的未處理錯誤；這不是測試失敗，忽略它避免整個程序誤崩。
process.on('unhandledRejection', e => { if (/handleJavaScriptDialog|No dialog/i.test(String((e && e.message) || e))) return; console.error(e); process.exit(1); });

let pass = 0, fail = 0; const fails = [];
const ok  = n => { pass++; console.log('  ✅ ' + n); };
const bad = (n, d) => { fail++; fails.push(n + ' — ' + d); console.log('  ❌ ' + n + ' — ' + d); };

(async () => {
  const b = await chromium.launch(CHROME ? { executablePath: CHROME } : {});
  // 全站服務對象是台灣用戶，測試固定用台灣時區，才驗證得出 UTC-vs-本地時間 的日期 bug。
  const ctx = await b.newContext({ timezoneId: 'Asia/Taipei' });
  // 把頁面的系統時間鎖在指定的 UTC 瞬間（用來測「台灣時間 00:00~08:00 換算本地日期」的邊界）。
  // 順便在頁面自己的程式碼跑之前先解鎖幹部密碼鎖（addInitScript 早於頁面內嵌script執行）——
  // 這裡用到的頁面全是已上鎖的幹部工具頁，不解鎖的話 #gate 蓋住內容，摸不到元素。
  const fixClock = async (p, isoUTC) => { const FIXED = new Date(isoUTC).getTime();
    await p.addInitScript(FIXED => { var OD = Date; function FD(...a){ return a.length ? new OD(...a) : new OD(FIXED); } FD.prototype = OD.prototype; FD.now = () => FIXED; window.Date = FD; }, FIXED);
    await p.addInitScript(() => { try { localStorage.setItem('union_panel_unlocked', '1'); } catch (e) {} }); };
  const page = async () => { const p = await ctx.newPage(); p.__err = []; p.on('pageerror', e => p.__err.push(e.message)); return p; };
  // 清完 localStorage 順手補上幹部密碼鎖的解鎖旗標——測試不是在測密碼鎖本身，
  // 不解鎖的話這幾頁的內容會被 #gate 蓋住，摸不到裡面的元素。
  const go = async (p, u) => { await p.goto(BASE + u, { waitUntil: 'domcontentloaded' }); await p.evaluate(() => { try { localStorage.clear(); localStorage.setItem('union_panel_unlocked', '1'); } catch (e) {} }); await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(200); };
  const T = async (name, fn) => { const p = await page(); try { await fn(p); if (p.__err.length) bad(name, 'JS error: ' + p.__err.join('|')); } catch (e) { bad(name, e.message.split('\n')[0]); } await p.close(); };

  console.log('\n========== A. 功能測試（計算機） ==========');
  await T('leavepay 月薪基準計算', async p => { await go(p, 'leavepay.html'); await p.fill('#salary', '42000'); await p.fill('#dv', '30'); await p.waitForTimeout(150);
    const t = await p.textContent('#base'); (t.includes('1,400') && t.includes('175')) ? ok('一日1400/時薪175') : bad('leavepay base', 'got ' + t.replace(/\s+/g, ' ')); });
  await T('leavepay 平日加班逐日', async p => { await go(p, 'leavepay.html'); await p.fill('#salary', '42000'); await p.fill('#wkDays .wkrow:nth-child(1) .wk-h', '3'); await p.waitForTimeout(150);
    const t = await p.textContent('#outWk'); t.includes('758') ? ok('3小時=758') : bad('outWk', 'got ' + t.replace(/\s+/g, ' ')); });
  await T('leavepay 國定假日加倍', async p => { await go(p, 'leavepay.html'); await p.fill('#salary', '42000'); await p.fill('#holi', '1'); await p.waitForTimeout(150);
    const t = await p.textContent('#outHoli'); t.includes('1,400') ? ok('1天=1400') : bad('outHoli', 'got ' + t.replace(/\s+/g, ' ')); });
  await T('leavepay 特休折算', async p => { await go(p, 'leavepay.html'); await p.fill('#salary', '42000'); await p.fill('#unused', '3'); await p.waitForTimeout(150);
    const t = await p.textContent('#outLeave'); t.includes('4,200') ? ok('3天=4200') : bad('outLeave', 'got ' + t.replace(/\s+/g, ' ')); });
  await T('leavepay 薪資明細加總+套用', async p => { await go(p, 'leavepay.html'); await p.click('#salWrap summary');
    await p.fill('#salRows .salrow:nth-child(1) .sal-amt', '30000'); await p.fill('#salRows .salrow:nth-child(2) .sal-amt', '8000'); await p.waitForTimeout(120);
    await p.click('#salApply'); await p.waitForTimeout(120);
    const v = await p.inputValue('#salary'); v === '38000' ? ok('套用後月薪=38000') : bad('salApply', 'salary=' + v); });
  await T('joinroi 入會ROI試算', async p => { await go(p, 'joinroi.html'); await p.fill('#salary', '40000'); await p.fill('#otHr', '20'); await p.waitForTimeout(150);
    const t = await p.textContent('#out'); (t && t.length > 5) ? ok('有輸出結果') : bad('joinroi', 'out empty'); });

  console.log('\n========== B. 功能測試（互動流程） ==========');
  await T('index 正式入會按鈕→入會選單', async p => { await go(p, 'index.html'); await p.click('#cta-join-off'); await p.waitForTimeout(150);
    (await p.$('#join-sheet-off') && (await p.textContent('#join-sheet-off')).includes('電子入會申請書')) ? ok('正式入會按鈕→入會選單') : bad('pledge', 'join-sheet-off not shown correctly'); });
  await T('index FAQ 小幫手回答', async p => { await go(p, 'index.html'); await p.fill('#bot-in', '約用可以加入嗎'); await p.click('#bot-send'); await p.waitForTimeout(400);
    const n = await p.$$eval('#bot-log .bubble.bot', e => e.length); n >= 2 ? ok('機器人有回覆(' + n + '泡泡)') : bad('faqbot', 'no answer bubble'); });
  await T('index 連署進度條渲染', async p => { await go(p, 'index.html'); await p.waitForTimeout(300);
    const w = await p.$eval('#sign-fill', e => e.style.width); (w && w !== '0px' && w !== '') ? ok('進度條寬度=' + w) : bad('signbar', 'width ' + w); });
  await T('meet 連結未設定狀態正確', async p => { await go(p, 'meet.html');
    const t = await p.textContent('#join-prep'); (t.includes('LINE') || t.includes('尚未') || t.includes('開會議')) ? ok('按鈕顯示待設定提示') : bad('meet', 'btn=' + t); });
  await T('charter.html 為理監事會核定最新版(47條,無未填佔位符)', async p => {
    await p.goto(BASE + 'charter.html', { waitUntil: 'domcontentloaded' });
    const t = await p.textContent('.doc');
    (t.includes('第四十七條') && t.includes('理監事會核定') && !t.includes('【○】')) ? ok('47條內容齊全，無未填佔位符') : bad('charter-date', t.slice(0, 80)); });

  await T('草稿恢復提示條改貼頂部，不會蓋住表單底部送出鈕', async p => {
    await p.setViewportSize({ width: 375, height: 812 });
    await p.goto(BASE + 'join-form.html', { waitUntil: 'domcontentloaded' });
    await p.fill('#f-name', '測試王'); await p.waitForTimeout(700);
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(500);
    await p.evaluate(() => { var b = document.getElementById('btnSubmit'); if (b) b.scrollIntoView({ block: 'center' }); });
    await p.waitForTimeout(150);
    const hitId = await p.evaluate(() => {
      var el = document.getElementById('btnSubmit'); if (!el) return 'no-btn';
      var r = el.getBoundingClientRect();
      var h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return h ? h.id : 'null';
    });
    hitId === 'btnSubmit' ? ok('捲到送出鈕時真實可點、沒被草稿提示條蓋住') : bad('draftbar-overlap', 'hit=' + hitId); });

  await T('roster.html 手機版小幫手鈕不會蓋住篩選chip', async p => {
    await p.setViewportSize({ width: 375, height: 812 });
    await go(p, 'roster.html');
    const helpExists = await p.evaluate(() => !!document.getElementById('ebnHelp'));
    const hitOk = await p.evaluate(() => {
      var el = document.querySelector('[data-f="left"]'); if (!el) return false;
      var r = el.getBoundingClientRect();
      var h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return h === el || el.contains(h);
    });
    (!helpExists && hitOk) ? ok('這頁關閉小幫手浮鈕、篩選chip真實可點') : bad('roster-help-overlap', 'helpExists=' + helpExists + ' hitOk=' + hitOk); });

  await T('meeting.html 返回鈕不重複、保留「編輯中返回=回清單」的頁內邏輯', async p => {
    // 這頁的返回鈕身兼兩職：平常點了離開頁面(回union.html)，但「編輯中」點了是回清單、不離開頁面
    // (JS靠 $('back').addEventListener 判斷)——之前一度誤刪這顆鈕、讓common.js注入的泛用版補上，
    // 結果JS在這顆鈕不存在時噴錯(Cannot read properties of null)。現在改成這頁自己的鈕留著、
    // 用 data-nonav 擋掉common.js的重複注入，兩全其美。
    await p.goto(BASE + 'meeting.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(300);
    const count = await p.evaluate(() => document.querySelectorAll('.back, #ebnBack, #ebnHome').length);
    (count === 1 && p.__err.length === 0) ? ok('只有一顆返回鈕、沒有common.js重複注入、頁面無JS錯誤') : bad('meeting-back-dup', 'count=' + count); });

  await T('activity.html 同款「編輯中返回=回清單」邏輯沒被破壞', async p => {
    await p.goto(BASE + 'activity.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(300);
    const count = await p.evaluate(() => document.querySelectorAll('.back, #ebnBack, #ebnHome').length);
    (count === 1 && p.__err.length === 0) ? ok('只有一顆返回鈕、頁面無JS錯誤') : bad('activity-back-dup', 'count=' + count); });

  await T('proxy-form.html 會議日期時間自動帶入可被<input type=date/time>接受的格式', async p => {
    await p.goto(BASE + 'proxy-form.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(500);
    const d = await p.inputValue('#f-mdate'); const t = await p.inputValue('#f-mtime');
    (d === '2026-08-30' && t === '14:00') ? ok('日期時間正確帶入(2026-08-30 14:00)') : bad('proxy-form-date', 'd=' + d + ' t=' + t); });
  await T('zhizai 職災就醫小幫手互動', async p => { await go(p, 'zhizai.html'); await p.waitForTimeout(300);
    const init = await p.$$eval('#jbot-log .b.bot', e => e.length); if (init < 1) return bad('jbot', 'no greeting');
    await p.click('#jbot-chips button'); await p.waitForTimeout(200);
    const me = await p.$$eval('#jbot-log .b.me', e => e.length);
    const bot = await p.$$eval('#jbot-log .b.bot', e => e.length);
    (me >= 1 && bot > init) ? ok('小幫手問答前進(' + bot + 'bot/' + me + 'me)') : bad('jbot', 'no advance'); });

  console.log('\n========== C. 功能測試（幹部後台：名冊/案件） ==========');
  const gateShown = p => p.evaluate(() => { const g = document.getElementById('gate'); return !!(g && getComputedStyle(g).display !== 'none'); });
  await T('roster 新增會員→出現在名單', async p => { await go(p, 'roster.html');
    if (await p.$('#gate') && await gateShown(p)) return bad('roster', '被密碼鎖擋住（草創期應開放）');
    await p.click('#add-btn').catch(() => {}); await p.waitForTimeout(150);
    await p.fill('#f-name', '測試員A').catch(() => {});
    await p.click('#f-save').catch(() => {}); await p.waitForTimeout(200);
    const list = await p.textContent('#list').catch(() => ''); list.includes('測試員A') ? ok('會員加入名單') : bad('roster', '名單沒出現新會員'); });
  await T('cases 新增案件→出現在列表', async p => { await go(p, 'cases.html'); await p.waitForTimeout(200);
    if (await p.$('#gate') && await gateShown(p)) return bad('cases', '被密碼鎖擋住');
    await p.click('#newBtn').catch(() => {}); await p.waitForTimeout(150);
    await p.fill('#c-name', '測試案件X').catch(() => {});
    await p.click('#saveBtn').catch(() => {}); await p.waitForTimeout(200);
    const list = await p.textContent('#list').catch(() => ''); list.includes('測試案件X') ? ok('案件加入列表') : bad('cases', '列表沒出現新案件'); });

  await T('roster 八折名單篩選：只留籌備期(115/8/30前)入會者', async p => { await go(p, 'roster.html');
    await p.evaluate(() => { localStorage.setItem('roster_members_v1', JSON.stringify([
      { id: 'p1', name: '籌備期甲', status: 'active', join: '2026-07-15' },
      { id: 'p2', name: '成立後乙', status: 'active', join: '2026-09-10' },
      { id: 'p3', name: '剛好成立日丙', status: 'active', join: '2026-08-30' }
    ])); });
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(300);
    await p.click('button.chip[data-f="fee80"]'); await p.waitForTimeout(200);
    const t = await p.textContent('#list');
    (t.includes('籌備期甲') && !t.includes('成立後乙') && !t.includes('剛好成立日丙'))
      ? ok('八折名單只留成立大會前入會者') : bad('roster-fee80', t.replace(/\s+/g, ' ').slice(0, 200)); });

  await T('roster 九折名單篩選：只留成立後～115/12/31入會者', async p => { await go(p, 'roster.html');
    await p.evaluate(() => { localStorage.setItem('roster_members_v1', JSON.stringify([
      { id: 'p1', name: '籌備期甲', status: 'active', join: '2026-07-15' },
      { id: 'p2', name: '成立後乙', status: 'active', join: '2026-09-10' },
      { id: 'p3', name: '剛好成立日丙', status: 'active', join: '2026-08-30' },
      { id: 'p4', name: '超過期限丁', status: 'active', join: '2027-01-05' }
    ])); });
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(300);
    await p.click('button.chip[data-f="fee90"]'); await p.waitForTimeout(200);
    const t = await p.textContent('#list');
    (t.includes('成立後乙') && t.includes('剛好成立日丙') && !t.includes('籌備期甲') && !t.includes('超過期限丁'))
      ? ok('九折名單只留成立後～期限內入會者') : bad('roster-fee90', t.replace(/\s+/g, ' ').slice(0, 200)); });

  await T('founding.html 工會成立過程紀錄預設全部打勾（已正式成立）', async p => { await go(p, 'founding.html'); await p.waitForTimeout(300);
    const n = await p.textContent('#pnum').catch(() => null);
    const tot = await p.textContent('#ptot').catch(() => null);
    (n && tot && n === tot) ? ok('8步驟預設全部完成（' + n + '/' + tot + '）') : bad('founding-default', 'n=' + n + ' tot=' + tot); });

  console.log('\n========== D. 流暢/導覽測試 ==========');
  await T('返回鈕 index→leavepay→返回', async p => { await go(p, 'index.html'); await p.goto(BASE + 'leavepay.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(200);
    await p.click('#ebnBack'); await p.waitForTimeout(400);
    const u = p.url(); (u.endsWith('index.html') || u.endsWith('/')) ? ok('返回到首頁/上一頁') : bad('back', 'landed ' + u); });
  await T('leavepay 重開保留輸入(本機暫存)', async p => { await go(p, 'leavepay.html'); await p.fill('#salary', '55555'); await p.waitForTimeout(300);
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(300);
    const v = await p.inputValue('#salary'); v === '55555' ? ok('重開後月薪保留') : bad('persist', 'salary=' + v); });
  await T('頁面載入速度(leavepay)', async p => { const t0 = Date.now(); await p.goto(BASE + 'leavepay.html', { waitUntil: 'domcontentloaded' }); const dt = Date.now() - t0;
    dt < 3000 ? ok('domcontentloaded ' + dt + 'ms') : bad('perf', '慢 ' + dt + 'ms'); });

  console.log('\n========== E. 錯誤/邊界測試 ==========');
  await T('leavepay 月薪空白不崩潰', async p => { await go(p, 'leavepay.html'); await p.fill('#salary', ''); await p.waitForTimeout(150);
    p.__err.length === 0 ? ok('空白安全(顯示0)') : bad('empty', 'err'); });
  await T('leavepay 除數=0 不除以零', async p => { await go(p, 'leavepay.html'); await p.fill('#salary', '40000'); await p.fill('#dv', '0'); await p.waitForTimeout(150);
    const t = await p.textContent('#base'); t.includes('1,333') ? ok('÷0 自動退回÷30') : bad('divzero', 'got ' + t.replace(/\s+/g, ' ')); });
  await T('leavepay 超大數字不崩潰', async p => { await go(p, 'leavepay.html'); await p.fill('#salary', '999999999'); await p.fill('#wkDays .wkrow:nth-child(1) .wk-h', '999'); await p.waitForTimeout(150);
    p.__err.length === 0 ? ok('超大值安全') : bad('big', 'err'); });
  await T('leavepay 文字輸入(非數字)安全', async p => { await go(p, 'leavepay.html'); await p.fill('#salary', 'abc'); await p.waitForTimeout(150);
    p.__err.length === 0 ? ok('非數字不崩潰') : bad('nan', 'err'); });
  await T('joinroi 空白輸入安全', async p => { await go(p, 'joinroi.html'); await p.fill('#salary', '').catch(() => {}); await p.fill('#otHr', '').catch(() => {}); await p.waitForTimeout(150);
    p.__err.length === 0 ? ok('空白安全') : bad('joinroi-empty', 'err'); });

  console.log('\n========== F. 幹部文書工具（帶入／批次） ==========');
  await T('基本資料中心 儲存持久化', async p => { await p.goto(BASE + 'org.html', { waitUntil: 'domcontentloaded' }); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('union_panel_unlocked', '1'); }); await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(200);
    await p.fill('#org-fullName', '測試工會'); await p.fill('#org-chair', '測試長'); await p.click('#saveBtn'); await p.waitForTimeout(150);
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(200);
    (await p.inputValue('#org-chair')) === '測試長' ? ok('基本資料重開保留') : bad('org', 'not persisted'); });
  await T('org.js cadres() 草稿優先於已發布(改名不被蓋回)', async p => { await p.goto(BASE + 'org.html', { waitUntil: 'domcontentloaded' }); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('union_panel_unlocked', '1'); }); await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.EBNOrg && window.EBNOrg.publicLoaded()); await p.waitForTimeout(150);
    await p.fill('#cadre-fin', '測試總務新名字'); await p.click('#pubBtn'); await p.waitForTimeout(150);
    const txt = await p.inputValue('#pubOut'); const j = JSON.parse(txt);
    j.cadres && j.cadres.fin === '測試總務新名字' ? ok('改名存檔沒被舊 public.json 蓋回') : bad('cadres-order', 'fin=' + (j.cadres && j.cadres.fin)); });

  await T('org.html 發布前public.json還沒載完，按發布會被擋下(不會發布成空值)', async p => {
    await p.goto(BASE + 'org.html', { waitUntil: 'domcontentloaded' });
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('union_panel_unlocked', '1'); });
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(300);
    // 直接模擬「public.json 還沒真的抓到資料」這個狀態來驗證發布鈕有沒有檢查它——
    // 用網路延遲模擬這個狀態在共用瀏覽器context下會被 sw.js（其他測試跑過後已註冊）的
    // 快取先回應掉、測不準，所以改成直接覆寫判斷函式，穩定驗證「有檢查就擋下」這件事本身。
    await p.evaluate(() => { EBNOrg.hasPublicData = () => false; });
    await p.click('#pubBtn'); await p.waitForTimeout(150);
    const toast = await p.textContent('#pubToast');
    const outVisible = await p.isVisible('#pubOut');
    (toast.includes('還沒載入完成') && !outVisible) ? ok('資料未載完時發布被擋下、沒有產生內容') : bad('org-pub-guard', 'toast=' + toast + ' outVisible=' + outVisible); });

  await T('cadres.html 發布前public.json還沒載完，按發布會被擋下', async p => {
    await go(p, 'cadres.html');
    await p.evaluate(() => { EBNOrg.hasPublicData = () => false; });
    await p.click('#pubBtn'); await p.waitForTimeout(150);
    const toast = await p.textContent('#toast');
    const boxVisible = await p.isVisible('#pubBox');
    (toast.includes('還沒載入完成') && !boxVisible) ? ok('資料未載完時發布被擋下、沒有產生內容') : bad('cadres-pub-guard', 'toast=' + toast + ' boxVisible=' + boxVisible); });

  await T('index.html 關鍵字搜尋跳過被.prep-only隱藏的區塊', async p => { await go(p, 'index.html');
    // 「徵集 30 位連署發起人」只出現在已成立後被 .prep-only 隱藏的「成立進度」時間軸裡，
    // 搜這個字應該說「沒有符合」，不能說「找到了」卻什麼都沒捲動到（元素是 display:none）
    await p.fill('#pageSearch', '徵集 30 位連署發起人'); await p.waitForTimeout(500);
    const hint = await p.textContent('#pageSearchHint');
    hint.includes('沒有符合') ? ok('正確跳過隱藏區塊、回報沒有符合') : bad('index-search-hidden', 'hint=' + hint); });
  await T('合併列印 批次產生N份+帶入抬頭', async p => { await p.goto(BASE + 'mailmerge.html', { waitUntil: 'domcontentloaded' });
    await p.evaluate(() => { localStorage.setItem('union_panel_unlocked', '1'); localStorage.setItem('ebn_org_v1', JSON.stringify({ fullName: '測試工會', chair: '測試長', docWord: '測', docYear: '115', docSeq: '1' })); localStorage.setItem('roster_members_v1', JSON.stringify([{ id: 'a', name: '甲' }, { id: 'b', name: '乙' }])); });
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.evaluate(() => { window.print = () => {}; }); await p.waitForTimeout(200);
    await p.click('#gen'); await p.waitForTimeout(300);
    const n = await p.$$eval('#sheets .sheet', e => e.length); const t = await p.textContent('#sheets');
    (n === 2 && t.includes('測試工會') && t.includes('甲') && t.includes('乙')) ? ok('2份+抬頭+姓名') : bad('mailmerge', 'n=' + n); });
  await T('文號流水簿 取號+1並留底', async p => { await p.goto(BASE + 'wenhao.html', { waitUntil: 'domcontentloaded' });
    await p.evaluate(() => { localStorage.setItem('union_panel_unlocked', '1'); localStorage.setItem('ebn_org_v1', JSON.stringify({ docWord: '測', docYear: '115', docSeq: '7' })); });
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(200);
    await p.click('#issue'); await p.waitForTimeout(150);
    const next = (await p.textContent('#nextNo')).trim();
    (next.includes('008')) ? ok('取號後+1=008並留底') : bad('wenhao', 'next=' + next); });
  await T('收文登記簿 新增+列表+獨立存於專屬key', async p => { await p.goto(BASE + 'wenhao.html', { waitUntil: 'domcontentloaded' });
    await p.evaluate(() => { localStorage.setItem('union_panel_unlocked', '1'); localStorage.removeItem('ebn_org_inlog_v1'); });
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(200);
    await p.click('#tabBtnIn'); await p.waitForTimeout(100);
    await p.fill('#in-from', '高雄市政府勞工局'); await p.fill('#in-subject', '函請提供財務報表');
    await p.click('#in-add'); await p.waitForTimeout(150);
    const cnt = (await p.textContent('#in-cnt')).trim();
    const rowTxt = await p.textContent('#in-logWrap');
    const inKeyHasIt = await p.evaluate(() => { var a = JSON.parse(localStorage.getItem('ebn_org_inlog_v1') || '[]'); return a.length === 1 && a[0].fromOrg === '高雄市政府勞工局'; });
    (cnt.includes('1') && rowTxt.includes('高雄市政府勞工局') && inKeyHasIt) ? ok('收文1筆+內容正確+存進專屬key') : bad('wenhao-in', 'cnt=' + cnt); });
  await T('批次收據 多筆+彙總+合計', async p => { await p.goto(BASE + 'receipt-batch.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(150);
    await p.evaluate(() => { window.print = () => {}; });
    await p.fill('#year', '115'); await p.fill('#defAmt', '200'); await p.fill('#startNo', '1');
    await p.fill('#lines', '甲 200\n乙\n丙 500'); await p.waitForTimeout(120);
    await p.click('#gen'); await p.waitForTimeout(300);
    const rc = await p.$$eval('#sheets .rcpt', e => e.length); const t = await p.textContent('#sheets');
    (rc === 3 && t.includes('900') && t.includes('115-003')) ? ok('3收據+合計900') : bad('receipt-batch', 'rc=' + rc); });

  await T('自動導覽 可開啟並前進', async p => { await p.goto(BASE + 'leavepay.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(300);
    if (!await p.$('#ebntour-launch')) return bad('tour', '沒有導覽啟動鈕');
    await p.click('#ebntour-launch'); await p.waitForTimeout(120);
    await p.click('#ebntour-menu button[data-m="text"]'); await p.waitForTimeout(400);
    const on = await p.$eval('#ebntour-ov', e => e.classList.contains('on'));
    await p.click('#ebntour-tip .ebnt-next', { force: true }); await p.waitForTimeout(220);
    const pg = await p.textContent('#ebntour-tip .pg');
    (on && /2 \/ 7/.test(pg)) ? ok('導覽開啟並前進到 2/7') : bad('tour', 'on=' + on + ' pg=' + pg); });

  await T('導覽「下一步」有會動引導圖示（全站共用）', async p => { await p.goto(BASE + 'qingjia.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(300);
    await p.click('#ebntour-launch'); await p.waitForTimeout(120); await p.click('#ebntour-menu button[data-m="text"]'); await p.waitForTimeout(400);
    const hand = await p.$('#ebntour-tip .ebnt-next .ebnt-hand');
    hand ? ok('下一步鈕有會動手指') : bad('tourcue', '導覽下一步無引導圖示'); });

  await T('導覽 spotlight 聚焦實際元素', async p => { await p.goto(BASE + 'zhizai.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(300);
    if (!await p.$('#ebntour-launch')) return bad('spot', '沒有導覽啟動鈕');
    await p.click('#ebntour-launch'); await p.waitForTimeout(120);
    await p.click('#ebntour-menu button[data-m="text"]'); await p.waitForTimeout(600);
    const w = await p.$eval('#ebntour-spot', e => parseFloat(e.style.width) || 0);
    (w > 0) ? ok('spotlight 有框住元素(' + Math.round(w) + 'px)') : bad('spot', '聚焦框寬度=' + w); });
  await T('union.html 導覽spotlight真的框到工具卡片（非href精確比對落空）', async p => {
    await p.goto(BASE + 'union.html', { waitUntil: 'domcontentloaded' });
    await p.evaluate(() => { try { localStorage.setItem('union_panel_unlocked', '1'); } catch (e) {} });
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(300);
    await p.click('#ebntour-launch'); await p.waitForTimeout(120);
    await p.click('#ebntour-menu button[data-m="text"]'); await p.waitForTimeout(400);
    await p.click('#ebntour-tip .ebnt-next', { force: true }); await p.waitForTimeout(300);
    const w = await p.$eval('#ebntour-spot', e => parseFloat(e.style.width) || 0);
    (w > 0) ? ok('工具卡片導覽第①步有框住真實元素(' + Math.round(w) + 'px)') : bad('union-tour-spot', '聚焦框寬度=' + w); });

  await T('help 自助問答即時回答', async p => { await go(p, 'help.html'); await p.waitForTimeout(300);
    const init = await p.$$eval('#jbot-log .b.bot', e => e.length); if (init < 1) return bad('help', 'no greeting');
    await p.fill('#jbot-in', '特休沒休完有錢嗎'); await p.click('#jbot-send'); await p.waitForTimeout(250);
    const me = await p.$$eval('#jbot-log .b.me', e => e.length);
    const ans = await p.$$eval('#jbot-log .b.bot .ans', e => e.length);
    const txt = await p.textContent('#jbot-log');
    (me >= 1 && ans >= 1 && txt.includes('38')) ? ok('打字即答(' + ans + '答案段)') : bad('help', 'me=' + me + ' ans=' + ans); });
  await T('help 熱門問題按鈕可答', async p => { await go(p, 'help.html'); await p.waitForTimeout(300);
    await p.click('#jbot-chips button'); await p.waitForTimeout(200);
    const ans = await p.$$eval('#jbot-log .b.bot .ans', e => e.length);
    (ans >= 1) ? ok('熱門問題給答案') : bad('help', 'hot no answer'); });
  await T('從小幫手來的頁面顯示回小幫手鈕', async p => { await p.goto(BASE + 'leavepay.html?from=help#sec-holi', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(400);
    const t = await p.textContent('#ebnHelp').catch(() => '');
    (t && t.includes('回小幫手')) ? ok('回小幫手鈕出現') : bad('backbtn', 'ebnHelp=' + t); });
  await T('小幫手深連直達計算器區塊', async p => { await go(p, 'help.html'); await p.waitForTimeout(300);
    await p.fill('#jbot-in', '國定假日上班的薪水'); await p.click('#jbot-send'); await p.waitForTimeout(300);
    const href = await p.$eval('#jbot-chips a', e => e.getAttribute('href')).catch(() => '');
    if (!/leavepay\.html\?from=help#sec-holi/.test(href)) return bad('deeplink', 'href=' + href);
    await Promise.all([p.waitForNavigation({ waitUntil: 'domcontentloaded' }), p.click('#jbot-chips a')]); await p.waitForTimeout(400);
    const inView = await p.$eval('#sec-holi', e => { const r = e.getBoundingClientRect(); return r.top >= -5 && r.top < 700; }).catch(() => false);
    inView ? ok('深連落在國定假日區塊') : bad('deeplink', '#sec-holi 不在視窗'); });
  await T('送出鈕在手機畫面內可見', async p => { await p.setViewportSize({ width: 390, height: 844 }); await go(p, 'help.html'); await p.waitForTimeout(300);
    const v = await p.$eval('#jbot-send', e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom <= 844; }).catch(() => false);
    v ? ok('送出鈕在視窗內') : bad('sendbtn', '送出鈕不在視窗內'); });
  await T('到職日自動算特休天數', async p => { await go(p, 'leavepay.html'); await p.waitForTimeout(300);
    await p.fill('#hireDate', '2024-01-01'); await p.waitForTimeout(200);
    const t = await p.textContent('#hireOut');
    /特休 10 天/.test(t) ? ok('到職日→10天') : bad('hiredate', t.slice(0, 40)); });
  await T('行動鈕有會動的引導圖示', async p => { await go(p, 'help.html'); await p.waitForTimeout(300);
    await p.fill('#jbot-in', '我有幾天特休'); await p.click('#jbot-send'); await p.waitForTimeout(250);
    const cue = await p.$('#jbot-chips a.cue .cuehand');
    cue ? ok('行動鈕有會動手指') : bad('cue', '沒有引導圖示'); });
  await T('小幫手能接資方刁難（接招話術）', async p => { await go(p, 'help.html'); await p.waitForTimeout(300);
    await p.fill('#jbot-in', '叫我簽自願離職書'); await p.click('#jbot-send'); await p.waitForTimeout(250);
    const t = await p.textContent('#jbot-log');
    (/當場.*不簽|簽名前先問工會/.test(t) && !/一時對不到/.test(t)) ? ok('資方話術有接招') : bad('counter', t.slice(-60)); });
  await T('被醫院刁難常見問題不落空', async p => { await go(p, 'help.html'); await p.waitForTimeout(300);
    const qs = ['主管說加班是我自願的不給錢', '威脅把我調到最遠的單位', '站太久得靜脈曲張算職業病嗎', '我好怕不敢跟主管講話', '他們不發離職證明'];
    let missed = [];
    for (const q of qs) { await p.evaluate(() => { document.getElementById('jbot-log').innerHTML = ''; }); await p.fill('#jbot-in', q); await p.click('#jbot-send'); await p.waitForTimeout(160);
      const t = await p.textContent('#jbot-log'); if (/一時對不到/.test(t)) missed.push(q); }
    missed.length === 0 ? ok('5 題刁難全有回應') : bad('counter', '落空:' + missed.join('|')); });
  await T('小幫手可整理案件單交工會', async p => { await go(p, 'help.html'); await p.waitForTimeout(300);
    await p.fill('#jbot-in', '我被資遣了'); await p.click('#jbot-send'); await p.waitForTimeout(250);
    const btns = await p.$$('#jbot-chips button'); let done = false;
    for (const b of btns) { const t = await b.textContent(); if (/交給工會/.test(t)) { await b.click(); done = true; break; } }
    await p.waitForTimeout(200);
    (done && await p.isVisible('#casebox')) ? ok('案件單表單可開') : bad('casebox', '未開啟'); });
  await T('案件台 貼上會員案件自動分類帶入', async p => { await go(p, 'cases.html'); await p.waitForTimeout(400);
    await p.click('#importBtn'); await p.waitForTimeout(150);
    await p.fill('#imp-text', '【工會案件單】\n分類：加班費／工時\n姓名：陳大文\n聯絡：0912\n問題：國定假日上班只給調休未給加班費');
    await p.click('#impParse'); await p.waitForTimeout(250);
    const cat = await p.$eval('#c-cat', e => e.value).catch(() => ''); const nm = await p.$eval('#c-name', e => e.value).catch(() => '');
    (cat === 'ot' && nm === '陳大文') ? ok('案件自動分類+帶入') : bad('caseimport', 'cat=' + cat + ' nm=' + nm); });

  await T('加班情境回報 情境可勾選並更新摘要', async p => { await go(p, 'jb-menu.html'); await p.waitForTimeout(300);
    const items = await p.$$('.sc-item');
    if (items.length < 33) { bad('jb-sc-count', '情境數 ' + items.length + ' < 33'); return; }
    ok('33 個情境（含洗腎／ICU／急診／安寧）全部渲染');
    await items[0].click(); await p.waitForTimeout(120);
    const sel = await items[0].evaluate(el => el.classList.contains('sel'));
    const summary = await p.textContent('#summary-tags');
    (sel && !/還沒勾選/.test(summary)) ? ok('勾選情境摘要即時更新') : bad('jb-summary', summary.slice(0, 40)); });

  console.log('\n========== G. 時區正確性（UTC vs 台灣本地日期） ==========');
  // 固定時鐘在 UTC 2026-06-20T20:00:00Z＝台灣本地 2026-06-21 04:00。
  // 用 toISOString().slice(0,10) 算「今天」的舊寫法會誤判成 06-20（UTC 那天），
  // 應該要是台灣當地的 06-21。
  await T('org.js localDateStr() 用台灣本地日期，不是 UTC', async p => {
    await fixClock(p, '2026-06-20T20:00:00Z');
    await p.goto(BASE + 'org.html', { waitUntil: 'domcontentloaded' });
    await p.evaluate(() => { try { localStorage.setItem('union_panel_unlocked', '1'); } catch (e) {} });
    await p.waitForFunction(() => window.EBNOrg);
    const d = await p.evaluate(() => EBNOrg.localDateStr());
    d === '2026-06-21' ? ok('UTC 20:00 → 台灣日期 06-21（正確，非 06-20）') : bad('localDateStr', 'got ' + d); });
  await T('jianshi.html today()/addDays() 用台灣本地日期', async p => {
    await fixClock(p, '2026-06-20T20:00:00Z');
    await p.goto(BASE + 'jianshi.html', { waitUntil: 'domcontentloaded' });
    await p.evaluate(() => { try { localStorage.setItem('union_panel_unlocked', '1'); } catch (e) {} });
    const d = await p.evaluate(() => window.today());
    const d7 = await p.evaluate(() => window.addDays(0));
    (d === '2026-06-21' && d7 === '2026-06-21') ? ok('today()/addDays(0)=06-21（正確，非 06-20）') : bad('jianshi-today', 'today=' + d + ' addDays=' + d7); });
  await T('gongwen.html today() 用台灣本地日期', async p => {
    await fixClock(p, '2026-06-20T20:00:00Z');
    await p.goto(BASE + 'gongwen.html', { waitUntil: 'domcontentloaded' });
    await p.evaluate(() => { try { localStorage.setItem('union_panel_unlocked', '1'); } catch (e) {} });
    const d = await p.evaluate(() => window.today());
    d === '2026-06-21' ? ok('公文日期=06-21（正確，非 06-20）') : bad('gongwen-today', 'got ' + d); });
  await T('roster.html curMonth() 跨月邊界用台灣本地時間', async p => {
    // UTC 2026-06-30T20:00:00Z＝台灣本地 2026-07-01 04:00：已經跨進 7 月，
    // 舊寫法(toISOString)還停在 UTC 的 6/30，會讓 7 月才欠費的人晚一天才被標欠費。
    await fixClock(p, '2026-06-30T20:00:00Z');
    await p.goto(BASE + 'roster.html', { waitUntil: 'domcontentloaded' });
    await p.evaluate(() => { try { localStorage.setItem('union_panel_unlocked', '1'); } catch (e) {} });
    const m = await p.evaluate(() => window.curMonth());
    m === '2026-07' ? ok('curMonth()=2026-07（正確，非 2026-06）') : bad('roster-curmonth', 'got ' + m); });
  await T('checklist.html 30日登記死線不因時區多算一天', async p => {
    // 固定「現在」= 台灣本地 2026-07-01 00:00 整；大會日填 2026-06-01（剛好 30 天前）。
    // 應顯示「還有 0 天」；舊寫法會把大會日解析成 UTC 午夜(=台灣早上8點)，
    // 跟本地午夜的 today 相減多出 8 小時，Math.ceil 後誤報「還有 1 天」。
    await fixClock(p, '2026-06-30T16:00:00Z');
    // 工會已正式成立(public.json phase:official)後，倒數會自動換成「已完成設立登記」訊息（見下方
    // 'checklist.html 已成立時自動停用倒數' 測試）；這裡要單獨驗證的是舊有的時區算法本身沒有壞掉，
    // 所以攔截 public.json 讓這次請求回傳 prep，逼出舊的倒數分支來測。
    await p.route('**/public.json*', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ phase: 'prep' }) }));
    await p.goto(BASE + 'checklist.html', { waitUntil: 'domcontentloaded' });
    await p.evaluate(() => { try { localStorage.setItem('union_panel_unlocked', '1'); } catch (e) {} });
    await p.fill('#dday', '2026-06-01'); await p.waitForTimeout(150);
    const t = await p.textContent('#ddOut');
    /還有\s*0\s*天/.test(t) ? ok('30日死線剛好到期顯示「還有0天」（不多算一天）') : bad('checklist-ddl', t.replace(/\s+/g, ' ')); });
  await T('checklist.html 已成立時自動停用倒數、改顯示登記完成', async p => {
    await p.goto(BASE + 'checklist.html', { waitUntil: 'domcontentloaded' });
    await p.evaluate(() => { try { localStorage.setItem('union_panel_unlocked', '1'); } catch (e) {} });
    await p.fill('#dday', '2026-06-01'); await p.waitForTimeout(150);
    const t = await p.textContent('#ddOut');
    (t.includes('已完成設立登記') && !/還有|逾期/.test(t)) ? ok('已成立後倒數停用、顯示登記完成') : bad('checklist-ddl-official', t.replace(/\s+/g, ' ')); });

  console.log('\n========== H. 幹部卡片自動同步 ==========');
  await T('union.html 理事長/文宣/監事卡片會隨改名同步（原本只有總務/法規/組訓會動）', async p => {
    await p.goto(BASE + 'union.html', { waitUntil: 'domcontentloaded' });
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('union_panel_unlocked', '1');
      localStorage.setItem('ebn_cadres_v3', JSON.stringify({ chair: '測試理事長', wel: '測試文宣', sup: '測試監事' })); });
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(300);
    const chair = await p.textContent('#name-chair').catch(() => null);
    const wel = await p.textContent('#name-wel').catch(() => null);
    const sup = await p.textContent('#name-sup').catch(() => null);
    (chair === '測試理事長' && wel === '測試文宣' && sup === '測試監事') ? ok('三張卡片改名後同步(chair/wel/sup)') : bad('union-sync', 'chair=' + chair + ' wel=' + wel + ' sup=' + sup); });

  await T('union.html 籌備中徽章讀public.json phase，不是本機舊開關', async p => {
    await p.goto(BASE + 'union.html', { waitUntil: 'domcontentloaded' });
    // 本機舊開關刻意留空／不設定 union_status_v1，確認徽章改讀 EBNOrg 的 public.json phase（目前是 official）
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('union_panel_unlocked', '1'); localStorage.removeItem('union_status_v1'); });
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(300);
    const t = await p.textContent('#prepBadge').catch(() => null);
    (t && t.includes('正式運營')) ? ok('徽章正確顯示正式運營（不靠本機開關）') : bad('union-badge', 'prepBadge=' + t); });

  await T('finance.html 解鎖前phase事件誤觸發不會清空本機帳本（race防護）', async p => {
    await p.goto(BASE + 'finance.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1500);   // 等 public.json 載完，避免測試本身跟頁面搶時間
    // 塞一筆有辨識度的「假帳本資料」進明文鍵，模擬使用者真實資料已經存在
    await p.evaluate(() => { localStorage.setItem('union_fin_db', JSON.stringify({ entries: [{ note: '哨兵資料不應被清空', amt: 123, type: 'in', date: '2026-01-01' }], settings: { prep: true } })); });
    // 模擬 ebnorg:public 搶在 SecLock 解鎖前觸發的最壞情況：dbUnlocked 還是 false 時直接呼叫
    await p.evaluate(() => { try { window.dbUnlocked = false; if (window.migratePrepIfOfficial) migratePrepIfOfficial(); } catch (e) {} });
    const raw = await p.evaluate(() => localStorage.getItem('union_fin_db'));
    (raw && raw.includes('哨兵資料不應被清空')) ? ok('解鎖前呼叫不會清空本機帳本') : bad('finance-race', 'raw=' + raw); });

  await T('finance.html 已成立時自動把籌備中帳本設定切成已成立（非window.DB誤判卡死）', async p => {
    await go(p, 'finance.html');
    await p.evaluate(() => { localStorage.setItem('union_fin_db', JSON.stringify({ settings: { prep: true } })); });
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(400);
    const disp = await p.evaluate(() => { const b = document.getElementById('prepBanner'); return b && getComputedStyle(b).display; });
    disp === 'none' ? ok('偵測到正式成立後，籌備中橫幅自動收起') : bad('finance-migrate', 'prepBanner display=' + disp); });

  await T('petition.html 招募分工含組訓角色（不是只有5個舊角色）', async p => { await go(p, 'petition.html'); await p.waitForTimeout(200);
    const t = await p.textContent('#recruiterList').catch(() => ''); t.includes('組訓') ? ok('組訓角色有出現在招募分工列表') : bad('petition-org', t.slice(0, 80)); });

  console.log('\n========== I. 計算機負數防呆 ==========');
  await T('leavepay 月薪填負數不算出負的工資', async p => { await go(p, 'leavepay.html'); await p.fill('#salary', '-40000'); await p.waitForTimeout(150);
    const t = await p.textContent('#base'); !/-/.test(t) ? ok('負數月薪被擋下，不出現負號') : bad('leavepay-neg', t.replace(/\s+/g, ' ')); });
  await T('leavepay 除數填負數不把金額變號', async p => { await go(p, 'leavepay.html'); await p.fill('#salary', '30000'); await p.fill('#dv', '-30'); await p.waitForTimeout(150);
    const t = await p.textContent('#base'); !/-/.test(t) ? ok('負除數被擋下，退回正常算法') : bad('leavepay-negdv', t.replace(/\s+/g, ' ')); });
  await T('joinroi 月薪填負數不算出負的會費/回收', async p => { await go(p, 'joinroi.html'); await p.fill('#salary', '-40000'); await p.fill('#otHr', '3'); await p.waitForTimeout(150);
    const t = await p.textContent('#out'); !/-/.test(t) ? ok('負數月薪被擋下') : bad('joinroi-neg', t.replace(/\s+/g, ' ')); });
  await T('receipt-batch 預設金額填負數不產生負數收據', async p => { await p.goto(BASE + 'receipt-batch.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(150);
    await p.evaluate(() => { window.print = () => {}; });
    await p.fill('#year', '115'); await p.fill('#defAmt', '-200'); await p.fill('#startNo', '1');
    await p.fill('#lines', '甲\n乙 500'); await p.waitForTimeout(120);
    await p.click('#gen'); await p.waitForTimeout(300);
    const t = await p.textContent('#sheets'); !/NT\$ -/.test(t) ? ok('負數預設金額被擋下，未出現負數收據') : bad('receipt-neg', t.slice(0, 80)); });

  console.log('\n========== J. 文宣物品準備清單 ==========');
  await T('swag.html 預設項目分類渲染、進度0%', async p => { await go(p, 'swag.html'); await p.waitForTimeout(150);
    const groups = await p.$$eval('h2.sec', els => els.map(e => e.textContent));
    const pct = await p.textContent('#progPct');
    (groups.includes('服裝與識別') && groups.includes('小物贈品') && pct === '0%') ? ok('四分類渲染＋初始進度0%') : bad('swag-init', groups.join(',') + ' ' + pct); });
  await T('swag.html 選到貨後進度更新、重開保留', async p => { await go(p, 'swag.html'); await p.waitForTimeout(150);
    await p.selectOption('select.st[data-id="wear-0"]', '已到貨'); await p.waitForTimeout(150);
    const pct1 = await p.textContent('#progPct');
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(150);
    const st = await p.inputValue('select.st[data-id="wear-0"]');
    (pct1 !== '0%' && st === '已到貨') ? ok('狀態變更即時反映進度＋重開仍保留') : bad('swag-persist', pct1 + ' ' + st); });
  await T('swag.html 自訂新增項目、刪除後不再出現', async p => { await go(p, 'swag.html'); await p.waitForTimeout(150);
    await p.fill('input[data-addgroup="gift"]', '測試贈品'); await p.click('button[data-addbtn="gift"]'); await p.waitForTimeout(150);
    const added = await p.$$eval('.item .nm', els => els.some(e => e.textContent.includes('測試贈品')));
    await p.click('.item[data-id^="custom-"] .del'); await p.waitForTimeout(150);
    const removed = await p.$$eval('.item .nm', els => !els.some(e => e.textContent.includes('測試贈品')));
    (added && removed) ? ok('自訂項目新增後出現、刪除後消失') : bad('swag-custom', added + ' ' + removed); });

  await T('pay.html 複製帳號鈕點擊後顯示已複製', async p => { await go(p, 'pay.html'); await p.waitForTimeout(400);
    const acctBefore = await p.textContent('#bankAcctVal');
    await p.click('#copyAcctBtn'); await p.waitForTimeout(150);
    const btnTxt = await p.textContent('#copyAcctBtn');
    (acctBefore.indexOf('尚未公布') < 0 && btnTxt.includes('已複製')) ? ok('帳號已帶入且複製鈕回饋正常') : bad('pay-copy', 'acct=' + acctBefore + ' btn=' + btnTxt); });

  console.log('\n========== K. 電子收據防呆／示範模式／印章交接／取號隔離 ==========');
  const rcpt = async (p, q) => { p.on('dialog', d => { try { d.accept(); } catch (e) {} }); await p.addInitScript(() => { try { localStorage.setItem('union_panel_unlocked', '1'); } catch (e) {} });
    await p.goto(BASE + 'receipt-image.html' + (q || ''), { waitUntil: 'domcontentloaded' });
    await p.evaluate(() => { Object.keys(localStorage).filter(k => k.startsWith('ebn_rcpt')).forEach(k => localStorage.removeItem(k)); localStorage.removeItem('ebn_org_v1'); });
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(800); };
  const rgen = async (p, n, mail, ref) => { await p.fill('#name', n); await p.fill('#mail', mail); await p.fill('#ref', ref); await p.click('#gen'); await p.waitForTimeout(2200); };
  const rlog = p => p.evaluate(() => JSON.parse(localStorage.getItem('ebn_rcpt_log_v1') || '[]').map(r => (r.resend ? 'R:' : 'N:') + r.no + r.name + (r.nth > 1 ? '#' + r.nth : '')));
  await T('收據：同一入帳核對碼不能開兩張（補寄／擋下別人）', async p => { await rcpt(p);
    await rgen(p, '王甲', 'a@x.com', '1128-001'); await rgen(p, '王甲', 'a@x.com', '1128-001'); await rgen(p, '李乙', 'b@x.com', '1128-001');
    const l = await rlog(p); (l.length === 2 && l.some(x => x.startsWith('R:115-001王甲')) && l.some(x => x.startsWith('N:115-001王甲')) && !l.some(x => x.includes('李乙'))) ? ok('同核對碼=補寄、別人被擋') : bad('rcpt-ref', JSON.stringify(l)); });
  await T('收據：沒填入帳核對碼不能開', async p => { await rcpt(p); const rv0 = await p.inputValue('#ref'); await p.fill('#ref', ''); await p.fill('#name', '王甲'); await p.click('#gen'); await p.waitForTimeout(500);
    const l = await rlog(p); l.length === 0 ? ok('空核對碼不會開出收據') : bad('rcpt-noref', JSON.stringify(l) + ' ref=' + rv0); });
  await T('收據：同年度同一人補繳＝第2筆、新編號不重複', async p => { await rcpt(p);
    await rgen(p, '王甲', 'a@x.com', '1128-001'); await rgen(p, '王甲', 'a@x.com', '1128-002');
    const l = await rlog(p); (l.includes('N:115-001王甲') && l.includes('N:115-002王甲#2')) ? ok('第2筆=115-002 且標 #2') : bad('rcpt-nth', JSON.stringify(l)); });
  await T('收據：示範模式資料與正式完全隔離', async p => { await rcpt(p, '?demo=1');
    await p.fill('#bList', '王小明,d1@example.com,含,12,郵局轉帳,D-1'); await p.click('#bConv'); await p.click('#bGen'); await p.waitForTimeout(3500);
    const r = await p.evaluate(() => ({ demo: !!localStorage.getItem('ebn_rcpt_log_demo'), real: !!localStorage.getItem('ebn_rcpt_log_v1'), no: (document.querySelector('#bOut b') || {}).textContent }));
    (r.demo && !r.real && r.no === '000-001') ? ok('示範=000-001 且不寫入正式紀錄') : bad('rcpt-demo', JSON.stringify(r)); });
  await T('收據：編號依費用年度（116 年度用 116-001 起算、同人兩年度各一張同批開出）', async p => { await rcpt(p);
    await p.fill('#bList', '王甲,a@x.com,不含,4,郵局轉帳,K1/115,含115年度會費4個月\n王甲,a@x.com,不含,12,郵局轉帳,K1/116,含116年度會費12個月\n李乙,b@x.com,不含,12,郵局轉帳,K2,含116年度會費12個月');
    await p.click('#bConv'); await p.click('#bGen'); await p.waitForTimeout(500);
    await p.waitForTimeout(4500);
    const r = await p.evaluate(() => [].map.call(document.querySelectorAll('#bOut b'), b => b.textContent).join(','));
    r === '115-001,116-001,116-002' ? ok('115-001、116-001、116-002') : bad('rcpt-peryear', r); });
  await T('收據：備註含兩個費用年度要擋（要拆成兩列）', async p => { await rcpt(p);
    await p.fill('#bList', '王甲,a@x.com,不含,16,郵局轉帳,K9,含115年度會費4個月、含116年度會費12個月'); await p.click('#bConv'); await p.click('#bGen'); await p.waitForTimeout(500);
    const t = await p.textContent('#bStat'); const l = await rlog(p); (/多個費用年度/.test(t) && l.length === 0) ? ok('擋下且沒開出任何收據') : bad('rcpt-multiyr', t + JSON.stringify(l)); });
  await T('取號隔離：收據取號網址不啟用公文取號', async p => { await go(p, 'org.html'); await p.waitForTimeout(500);
    const r = await p.evaluate(() => { const o = EBNOrg.get(); o.rcptQuhaoUrl = 'https://script.google.com/macros/s/x/exec?key=k'; EBNOrg.set(o); return [EBNOrg.quhao.rcptEnabled(), EBNOrg.quhao.enabled()]; });
    (r[0] === true && r[1] === false) ? ok('收據啟用、公文維持關閉') : bad('quhao-split', JSON.stringify(r)); });
  await T('印章交接：收到通知→要上傳才能完成', async p => { await p.addInitScript(() => { try { localStorage.setItem('union_panel_unlocked', '1'); } catch (e) {} });
    await p.goto(BASE + 'seal-handoff.html', { waitUntil: 'domcontentloaded' }); await p.evaluate(() => { localStorage.removeItem('ebn_sealh_in'); localStorage.removeItem('ebn_sealh_out'); localStorage.removeItem('ebn_seal_union'); });
    await p.goto(BASE + 'seal-handoff.html?h=SH20261128120012&s=union&f=%E7%90%86%E4%BA%8B%E9%95%B7&d=11%2F28', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(700);
    const vis = await p.locator('#inCard').isVisible(), dis = await p.locator('button[data-done]').isDisabled();
    await p.evaluate(() => localStorage.setItem('ebn_seal_union', 'data:image/png;base64,AAAA')); await p.waitForTimeout(4600);
    const dis2 = await p.locator('button[data-done]').isDisabled();
    (vis && dis && !dis2) ? ok('沒上傳不能完成、上傳後可完成') : bad('seal-handoff', JSON.stringify([vis, dis, dis2])); });

  await T('收據作廢：編號不重用、核對碼可重開、作廢不計入合計', async p => { await rcpt(p); p.removeAllListeners('dialog'); p.on('dialog', d => { try { if (d.type() === 'prompt') d.accept('金額開錯'); else d.accept(); } catch (e) {} });
    await rgen(p, '王甲', 'a@x.com', 'R-1'); await p.click('#logList button[data-vd]'); await p.waitForTimeout(400); await rgen(p, '王甲', 'a@x.com', 'R-1');
    const l = await p.evaluate(() => JSON.parse(localStorage.getItem('ebn_rcpt_log_v1')).map(r => r.no + (r.void ? '#void' : '')));
    const sum = await p.textContent('#rqSum');
    (l.includes('115-001#void') && l.includes('115-002') && sum.includes('1 張') && sum.includes('已作廢 1 張')) ? ok('作廢後重開=115-002，合計不含作廢') : bad('rcpt-void', JSON.stringify(l) + sum); });
  await T('每月對帳檢查：匯入CSV找出跳號與重複核對碼、查驗金額', async p => { await p.addInitScript(() => { try { localStorage.setItem('union_panel_unlocked', '1'); } catch (e) {} });
    await p.goto(BASE + 'audit-monthly.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(500);
    const csv = '﻿收據編號,日期,繳款人,金額,繳費方式,開立時間,補寄次數,入帳核對碼,同年度第幾筆,狀態,作廢原因\n115-001,2026-11-05,王甲,4250,郵局轉帳,x,0,A1,1,有效,\n115-002,2026-11-06,李乙,1500,現金,x,0,A2,1,有效,\n115-004,2026-11-07,丙丙,4250,郵局轉帳,x,0,A1,1,有效,\n';
    await p.fill('#mon', '2026-11'); await p.setInputFiles('#csv', { name: 'a.csv', mimeType: 'text/csv', buffer: Buffer.from(csv, 'utf-8') }); await p.waitForTimeout(500);
    const auto = await p.textContent('#auto'); await p.fill('#vNo', '115-001'); await p.fill('#vAmt', '9999'); await p.click('#vGo');
    const v = await p.textContent('#vOut');
    (auto.includes('跳號：115-003') && auto.includes('重複的入帳核對碼') && v.includes('金額不符')) ? ok('跳號、重複核對碼、金額不符都抓到') : bad('audit-monthly', auto.slice(0, 80) + '|' + v.slice(0, 30)); });
  await T('監事工作台：頁面可開並連到對帳檢查', async p => { await p.addInitScript(() => { try { localStorage.setItem('union_panel_unlocked', '1'); } catch (e) {} });
    await p.goto(BASE + 'sup-desk.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(400);
    const n = await p.locator('a[href="audit-monthly.html"]').count(); const todo = await p.locator('#todo input').count();
    (n >= 1 && todo === 4) ? ok('有對帳檢查入口與 4 項每月待辦') : bad('sup-desk', 'links=' + n + ' todo=' + todo); });

  await T('收款匯入：判讀入會費／月數／含明年，並一鍵送到批次收據', async p => { await p.addInitScript(() => { try { localStorage.setItem('union_panel_unlocked', '1'); localStorage.removeItem('ebn_rcpt_batch_draft_v2'); } catch (e) {} });
    p.on('dialog', d => { try { d.accept(); } catch (e) {} });
    await p.goto(BASE + 'pay-import.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(500);
    await p.fill('#raw', '姓名\t金額\t日期\t備註\t後5碼\n新人乙\t4750\t2026-11-06\t入會\t22222\n陳大文\t1500\t2026-11-07\t\t44444');
    await p.click('#read'); await p.fill('#roc', '115'); await p.click('#go'); await p.waitForTimeout(300);
    const r = await p.$$eval('#tbl tr:not(:first-child)', trs => trs.map(tr => [tr.querySelector('select[data-f]').value, tr.querySelector('input[data-m]').value, tr.className, tr.querySelector('input[data-n]').value]));
    const blocked = await p.locator('#send').isDisabled(); await p.check('input[data-ok]'); await p.click('#send'); await p.waitForTimeout(1500);
    const b = await p.$$eval('#bRows .brow', rs => rs.map(x => x.querySelector('.n').value + '|' + x.querySelector('.f').value + '|' + x.querySelector('.o').value + '|' + x.querySelector('.rf').value));
    (r[0][0] === '1' && r[0][1] === '14' && r[0][2] === 'hi' && r[0][3].includes('116') && r[1][2] === 'lo' && blocked && b.length === 2 && b[0] === '新人乙|1|14|1106-22222')
      ? ok('入會費＋14個月含116年；模糊的標紅需確認；匯入後批次表格有 2 列') : bad('pay-import', JSON.stringify([r, blocked, b])); });

  await T('收款匯入：年度繳費表（●入會費／★經常會費）判讀月數與含明年、已開過預設不匯入', async p => { await p.addInitScript(() => { try { localStorage.setItem('union_panel_unlocked', '1'); localStorage.setItem('roster_members_v1', JSON.stringify([{ name: '老會員', status: 'active', join: '2026-03', feeTo: '2026-08' }])); localStorage.setItem('ebn_rcpt_log_v1', JSON.stringify([{ no: '115-001', name: '已開過', date: '2026-11-01', amt: 1 }])); } catch (e) {} });
    await p.goto(BASE + 'pay-import.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(500);
    await p.fill('#raw', '職稱\t單位\t員工編號\t名字\t2026\t2027\n護理師\t洗腎室\tA001\t甲甲\t●★\t★\n護理師\t洗腎室\tA003\t老會員\t★\t★\n護理師\t洗腎室\tA005\t已開過\t●★\t★\n護理師\t洗腎室\tA006\t沒繳\t\t');
    await p.click('#read'); await p.fill('#roc', '115'); await p.selectOption('#defJoin', '11'); await p.click('#go'); await p.waitForTimeout(300);
    const r = await p.$$eval('#tbl tr:not(:first-child)', trs => trs.map(tr => [tr.querySelector('input[data-a]').checked, tr.querySelector('select[data-f]').value, tr.querySelector('input[data-m]').value, tr.querySelector('input[data-r]').value]));
    (r.length === 3 && r[0][1] === '1' && r[0][2] === '14' && r[0][3] === 'EMP-A001-115' && r[1][1] === '0' && r[1][2] === '16' && r[2][0] === false)
      ? ok('甲甲=入會費＋14個月；老會員=補4＋整年12=16；已開過預設不匯入；沒繳的略過') : bad('pay-import-matrix', JSON.stringify(r)); });

  await T('收款匯入：貼郵局入帳明細→讀日期/帳號後5碼/金額、略過支出、依金額唯一時自動對應', async p => { await p.addInitScript(() => { try { localStorage.setItem('union_panel_unlocked', '1'); localStorage.removeItem('ebn_acctmap_v1'); } catch (e) {} });
    p.on('dialog', d => { try { d.accept(); } catch (e) {} });
    await p.goto(BASE + 'pay-import.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(500);
    await p.fill('#raw', '職稱\t單位\t員工編號\t名字\t2026\t2027\n護理師\t洗腎室\tA001\t甲甲\t●★\t★\n護理師\t洗腎室\tA002\t乙乙\t★\t★');
    await p.click('#read'); await p.fill('#roc', '115'); await p.selectOption('#defJoin', '11'); await p.click('#go'); await p.waitForTimeout(300);
    await p.fill('#bankRaw', '交易日/摘要 備註 金額\n115/11/01\n跨行轉入\n000002353 12345601\n+4,750\n115/11/04\n提款\n-500\n115/11/05 轉帳存入 00000235311122233 6,000\n'); await p.click('#bankRead'); await p.waitForTimeout(200);
    const deps = await p.$$eval('#bankTbl tr:not(:first-child)', trs => trs.map(tr => tr.querySelectorAll('td')[2].textContent.trim() + '|' + Number(tr.querySelector('input[data-am]').value).toLocaleString('en-US') + '|' + tr.querySelector('select').selectedOptions[0].textContent.slice(0, 2)));
    await p.click('#bankApply'); await p.waitForTimeout(200);
    const rows = await p.$$eval('#tbl tr:not(:first-child)', trs => trs.map(tr => tr.querySelector('input[data-r]').value));
    (deps.length === 2 && deps[0].startsWith('45601|4,750|甲甲') && deps[1].startsWith('22233|6,000|乙乙') && rows[0] === '20261101-45601' && rows[1] === '20261105-22233')
      ? ok('讀到2筆入帳、支出略過、金額唯一自動對應、核對碼=日期-後5碼') : bad('pay-import-bank', JSON.stringify([deps, rows])); });

  await T('收據：連點兩下「產生」只會開一張（防重複送出）', async p => { await rcpt(p, '?demo=1'); await p.fill('#name', '連點'); await p.fill('#mail', 'c@x.com'); await p.fill('#ref', 'DBL-1');
    await p.evaluate(() => { const b = document.getElementById('gen'); b.click(); b.click(); }); await p.waitForTimeout(3000);
    const n = await p.evaluate(() => JSON.parse(localStorage.getItem('ebn_rcpt_log_demo') || '[]').length); n === 1 ? ok('連點只產生 1 筆') : bad('rcpt-dblclick', 'n=' + n); });
  await T('收據：補寄不會汙染新收據日期；同一人第二張（補繳）可順利開出', async p => { await rcpt(p); await p.evaluate(() => { localStorage.setItem('ebn_rcpt_log_v1', JSON.stringify([{ no: '115-001', date: '2020-01-02', name: '舊人', mail: 'o@x.com', ref: 'OLD-1', nth: 1, f: { name: '舊人', mail: 'o@x.com', fee: true, dues: true, months: 12, method: '郵局轉帳', amt: 4250, date: '2020-01-02', ref: 'OLD-1' }, amt: 4250, method: '郵局轉帳', ts: 'x' }])); });
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(600);
    const d0 = await p.inputValue('#date'); await p.click('#logList button[data-rs]'); await p.waitForTimeout(2200); const d1 = await p.inputValue('#date');
    await rgen(p, '新人', 'n@x.com', 'N-1'); await rgen(p, '新人', 'n@x.com', 'N-2');
    const l = await rlog(p); (d0 === d1 && l.includes('N:115-002新人') && l.includes('N:115-003新人#2')) ? ok('補寄後日期不變；補繳第二張=115-003') : bad('rcpt-date-nth', JSON.stringify([d0, d1, l])); });
  await T('收據：全形核對碼視為同一筆（不能繞過一筆入帳一張）', async p => { await rcpt(p); await rgen(p, '甲', 'a@x.com', '1128-12345'); await rgen(p, '乙', 'b@x.com', '１１２８－１２３４５');
    const l = await rlog(p); (l.length === 1) ? ok('全形/半形核對碼被視為相同') : bad('rcpt-fwref', JSON.stringify(l)); });
  await T('收款匯入：全形數字能讀、被略過的列會說明；郵局明細取「+」金額不取餘額', async p => { await p.addInitScript(() => { try { localStorage.setItem('union_panel_unlocked', '1'); } catch (e) {} });
    p.on('dialog', d => { try { d.accept(); } catch (e) {} });
    await p.goto(BASE + 'pay-import.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(500);
    await p.fill('#raw', '姓名\t金額\n全形\t１７５０\n沒金額\t'); await p.click('#read'); await p.click('#go'); await p.waitForTimeout(300);
    const sum = await p.textContent('#sum');
    await p.fill('#bankRaw', '115/11/01 轉入 0000023531234567 +1,250 餘額 20,345'); await p.click('#bankRead'); await p.waitForTimeout(200);
    const am = await p.inputValue('#bankTbl input[data-am]');
    (sum.includes('1 列被略過') && am === '1250') ? ok('全形金額可讀、顯示略過列數、取 +金額 1,250') : bad('pay-import-fixes', sum.slice(0, 60) + '|' + am); });
  await T('印章交接：連結裡的怪編號不會被登記（防 XSS）', async p => { await p.addInitScript(() => { try { localStorage.setItem('union_panel_unlocked', '1'); } catch (e) {} });
    await p.goto(BASE + 'seal-handoff.html', { waitUntil: 'domcontentloaded' }); await p.evaluate(() => { localStorage.removeItem('ebn_sealh_in'); });
    await p.goto(BASE + 'seal-handoff.html?h=' + encodeURIComponent('x"><img src=x onerror=window.__pwn=1>') + '&s=chair', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(600);
    const r = await p.evaluate(() => ({ pwn: !!window.__pwn, inb: (localStorage.getItem('ebn_sealh_in') || '[]') })); (!r.pwn && r.inb === '[]') ? ok('怪編號被拒絕、未執行') : bad('seal-xss', JSON.stringify(r)); });
  await T('取號隔離：發布資料不含收據取號網址', async p => { await go(p, 'org.html'); await p.waitForTimeout(500);
    const r = await p.evaluate(() => { const o = EBNOrg.get(); o.rcptQuhaoUrl = 'https://script.google.com/macros/s/x/exec?key=SECRETXYZ'; EBNOrg.set(o); return JSON.stringify(EBNOrg.buildPublic()); });
    (!r.includes('SECRETXYZ') && !r.includes('rcptQuhaoUrl')) ? ok('public 資料不含收據取號網址') : bad('quhao-public', 'leaked'); });

  await T('名冊：批次核准（有疑問的預設不勾）＋審查紀錄＋匯入繳費更新算會費已繳至', async p => { await p.addInitScript(() => { try { localStorage.setItem('union_panel_unlocked', '1'); localStorage.removeItem('roster_approvals_v1'); localStorage.setItem('roster_members_v1', JSON.stringify([
      { id: 'a1', name: '甲甲', no: 'A001', dept: '洗腎室', title: '護理師', status: 'applicant', email: 'a@x.com', payCode: '0001' },
      { id: 'a2', name: '乙乙', no: '', dept: '洗腎室', status: 'applicant', payCode: '0002' },
      { id: 'm3', name: '老會員', no: 'A003', dept: '內科', status: 'active', join: '2026-03', feeTo: '2026-08' }])); } catch (e) {} });
    p.on('dialog', d => { try { d.accept(); } catch (e) {} });
    await p.goto(BASE + 'roster.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1000);
    await p.click('#ap-toggle'); await p.waitForTimeout(200);
    const chk = await p.$$eval('.ap-chk', cs => cs.map(c => c.dataset.id + ':' + c.checked));
    await p.fill('#ap-note', '測試理事會'); await p.click('#ap-go'); await p.waitForTimeout(300);
    await p.click('#pu-toggle'); await p.fill('#pu-raw', '甲甲，，含，14，115-001，2026-11-06\n老會員，，不含，4，115-002，2026-11-08'); await p.click('#pu-read'); await p.waitForTimeout(200); await p.click('#pu-go'); await p.waitForTimeout(300);
    const st = await p.evaluate(() => JSON.parse(localStorage.getItem('roster_members_v1')).map(m => m.name + ':' + m.status + ':' + (m.feeTo || '—')));
    const ap = await p.evaluate(() => JSON.parse(localStorage.getItem('roster_approvals_v1') || '[]').length);
    (chk[0] === 'a1:true' && chk[1] === 'a2:false' && st[0] === '甲甲:active:' + (() => { const d = new Date(); let y = d.getFullYear(), m = d.getMonth() + 1 + 13; y += Math.floor((m - 1) / 12); m = ((m - 1) % 12) + 1; return y + '-' + String(m).padStart(2, '0'); })() && st[1] === '乙乙:applicant:—' && st[2] === '老會員:active:2026-12' && ap === 1)
      ? ok('只核准勾選者、留下審查紀錄、入會費+14個月（含當月，核准當月起算，與執行月份無關）、老會員補4個月=2026-12') : bad('roster-approve-pay', JSON.stringify([chk, st, ap])); });

  await T('收款匯入：小數金額、同名兩列各配各的入帳、無帳號不產生空核對碼、只記住手選帳號', async p => { await p.addInitScript(() => { try { localStorage.setItem('union_panel_unlocked', '1'); localStorage.setItem('ebn_acctmap_v1', '{}'); localStorage.setItem('ebn_rcpt_log_v1', '[]'); localStorage.setItem('roster_members_v1', '[]'); } catch (e) {} });
    p.on('dialog', d => { try { d.accept(); } catch (e) {} });
    await p.goto(BASE + 'pay-import.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(500);
    await p.fill('#raw', '姓名\t金額\n小數\t3,000.00'); await p.click('#read'); await p.click('#go'); await p.waitForTimeout(200);
    const dec = await p.textContent('#tbl'); const decOk = dec.includes('3,000') && !dec.includes('300,000');
    await p.fill('#raw', '員工編號\t名字\t2026\n1\t王同\t●★\n2\t王同\t●★'); await p.click('#read'); await p.fill('#roc', '115'); await p.selectOption('#defJoin', '11'); await p.click('#go'); await p.waitForTimeout(250);
    await p.fill('#bankRaw', '115/11/01 轉入 000002353 12345601 +1,750\n115/11/02 轉入 +1,750'); await p.click('#bankRead'); await p.waitForTimeout(200);
    const sels = await p.$$('#bankTbl select'); await sels[0].selectOption({ index: 1 }); await p.waitForTimeout(150);
    await p.click('#bankApply'); await p.waitForTimeout(200);
    const refs = await p.$$eval('#tbl input[data-r]', is => is.map(i => i.value)); const acts = await p.$$eval('#tbl tr:not(:first-child)', trs => trs.map(tr => /實收/.test(tr.textContent)));
    const mapN = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('ebn_acctmap_v1') || '{}')).length);
    (decOk && acts[0] === true && acts[1] === true && refs[0] === '20261101-45601' && refs[1] === '' && mapN === 1) ? ok('小數金額正確；同名兩列各配各的入帳；無帳號時核對碼留空；只記住手選的帳號') : bad('pay-import-r3', JSON.stringify([decOk, acts, refs, mapN])); });

  await T('在職名單核對：雜湊清單看不出姓名、密語對才認得、姓名不符會警告', async p => { await p.addInitScript(() => { try { localStorage.setItem('union_panel_unlocked', '1'); localStorage.setItem('ebn_hrhash_v1', ''); } catch (e) {} });
    await p.goto(BASE + 'hr-verify.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(500);
    await p.fill('#src', '員編\t姓名\t單位\nA001\t甲甲\t洗腎室\nA002\t王同\t內科'); await p.fill('#pass1', 'secret99'); await p.click('#mk'); await p.waitForTimeout(400);
    const lst = await p.inputValue('#out'); await p.fill('#inp', lst); await p.click('#imp'); await p.waitForTimeout(200);
    await p.fill('#pass2', 'secret99'); await p.fill('#qe', 'A001'); await p.fill('#qn', '甲甲'); await p.click('#q'); await p.waitForTimeout(250); const ok1 = (await p.textContent('#qOut')).includes('在名單上');
    await p.fill('#qn', '錯名'); await p.click('#q'); await p.waitForTimeout(250); const mm = (await p.textContent('#qOut')).includes('姓名');
    await p.fill('#pass2', 'wrongpw'); await p.fill('#qn', '甲甲'); await p.click('#q'); await p.waitForTimeout(250); const none = (await p.textContent('#qOut')).includes('查無');
    (!/甲甲|A001|王同/.test(lst) && ok1 && mm && none) ? ok('清單不含姓名／員編；對的密語認得，姓名錯→警告，密語錯→查無') : bad('hr-verify', JSON.stringify([ok1, mm, none])); });
  await T('收款匯入：Big5 的郵局CSV（存入/支出欄）能讀；同名用員編＋單位分辨', async p => { await p.addInitScript(() => { try { localStorage.setItem('union_panel_unlocked', '1'); localStorage.setItem('ebn_acctmap_v1', '{}'); localStorage.setItem('roster_members_v1', JSON.stringify([{ id: '1', name: '王同', no: 'A002', dept: '內科', status: 'applicant' }, { id: '2', name: '王同', no: 'A003', dept: '外科', status: 'active', join: '2026-03', feeTo: '2026-08' }])); } catch (e) {} });
    p.on('dialog', d => { try { d.accept(); } catch (e) {} });
    await p.goto(BASE + 'pay-import.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(500);
    await p.fill('#raw', '員工編號\t名字\t單位\t2026\nA003\t王同\t外科\t★'); await p.click('#read'); await p.fill('#roc', '115'); await p.click('#go'); await p.waitForTimeout(250);
    const mo = await p.inputValue('#tbl input[data-m]');
    const csv = '交易日,摘要,備註,存入,支出,餘額\n115/11/01,跨行轉入,0000023531234567,"4,750",,"20,000"\n115/11/03,提款,,,"500","19,500"\n';
    await p.setInputFiles('#bankCsv', { name: 'b.csv', mimeType: 'text/csv', buffer: Buffer.from(csv, 'utf-8') }); await p.waitForTimeout(300);
    const deps = await p.$$eval('#bankTbl tr:not(:first-child)', trs => trs.map(tr => tr.querySelectorAll('td')[2].textContent + '|' + tr.querySelector('input[data-am]').value));
    (mo === '4' && deps.length === 1 && deps[0] === '34567|4750') ? ok('同名王同用員編A003認出（補4個月）；CSV 讀存入、略過提款') : bad('csv-dupname', JSON.stringify([mo, deps])); });

  await T('員編會變（轉正職）：名冊改員編留舊號、雜湊清單可含舊員編、手動對照也認得', async p => { await p.addInitScript(() => { try { localStorage.setItem('union_panel_unlocked', '1'); localStorage.setItem('ebn_empalias_v1', '[]'); localStorage.setItem('roster_members_v1', JSON.stringify([{ id: 'r1', name: '王小', no: 'B100', dept: '內科', status: 'active', join: '2026-03', feeTo: '2026-08' }])); } catch (e) {} });
    p.on('dialog', d => { try { d.accept(); } catch (e) {} });
    await p.goto(BASE + 'roster.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(900);
    await p.click('button[data-act=edit]'); await p.waitForTimeout(200); await p.fill('#f-no', 'A200'); await p.click('#f-save'); await p.waitForTimeout(250);
    const m = await p.evaluate(() => JSON.parse(localStorage.getItem('roster_members_v1'))[0]);
    await p.goto(BASE + 'hr-verify.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(400);
    await p.fill('#src', '員編\t姓名\t單位\t舊員編\nA200\t王小\t內科\tB100\nA400\t趙丙\t藥劑\t'); await p.fill('#pass1', 'secret99'); await p.click('#mk'); await p.waitForTimeout(450);
    await p.fill('#inp', await p.inputValue('#out')); await p.click('#imp');
    const q = async (e, n) => { await p.fill('#pass2', 'secret99'); await p.fill('#qe', e); await p.fill('#qn', n); await p.fill('#qd', ''); await p.click('#q'); await p.waitForTimeout(250); return (await p.textContent('#qOut')).includes('在名單上'); };
    const oldOk = await q('B100', '王小'); const before = await q('C5', '趙丙');
    await p.fill('#aOld', 'C5'); await p.fill('#aNew', 'A400'); await p.click('#aAdd'); await p.waitForTimeout(150); const after = await q('C5', '趙丙');
    (m.no === 'A200' && JSON.stringify(m.noOld) === '["B100"]' && oldOk && !before && after) ? ok('名冊留舊員編；清單含舊員編可認；手動對照後 C5=A400 也認得') : bad('emp-change', JSON.stringify([m.no, m.noOld, oldOk, before, after])); });
  await T('收款匯入：表上員編與名冊不同→提示「換過員編？」，點了記為同一人', async p => { await p.addInitScript(() => { try { localStorage.setItem('union_panel_unlocked', '1'); localStorage.setItem('ebn_empalias_v1', '[]'); localStorage.setItem('roster_members_v1', JSON.stringify([{ id: 'r1', name: '王小', no: 'A200', noOld: ['B100'], dept: '內科', status: 'active', join: '2026-03', feeTo: '2026-08' }, { id: 'r2', name: '甲甲', no: 'A001', dept: '洗腎室', status: 'active', join: '2026-03', feeTo: '2026-08' }])); } catch (e) {} });
    p.on('dialog', d => { try { d.accept(); } catch (e) {} });
    await p.goto(BASE + 'pay-import.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(500);
    await p.fill('#raw', '員工編號\t名字\t單位\t2026\nB100\t王小\t內科\t★\nZ999\t甲甲\t洗腎室\t★'); await p.click('#read'); await p.fill('#roc', '115'); await p.click('#go'); await p.waitForTimeout(250);
    const btns = await p.locator('button[data-al]').count(); const viaOld = (await p.$$eval('#tbl tr:not(:first-child)', trs => trs.map(tr => tr.querySelector('td:nth-child(2)').textContent)))[0].includes('名冊有');
    await p.click('button[data-al]'); await p.waitForTimeout(200); const al = await p.evaluate(() => JSON.parse(localStorage.getItem('ebn_empalias_v1')).map(x => x.ids.join('=')).join(','));
    (btns === 1 && viaOld && al === 'a001=z999') ? ok('舊員編 B100 認得王小；Z999≠A001 出現提示，點後記成同一人') : bad('emp-diff', JSON.stringify([btns, viaOld, al])); });

  await T('雲端查驗：另一支手機擋「同一筆入帳」、同名提示、verify 頁查得到／錯碼／作廢', async p0 => {
    const rowsS = []; let seq = 0;
    const handle = u => { const q = u.searchParams, a = q.get('action');
      if (a === 'peek') return { ok: true, seqRcpt: seq + 1 };
      if (a === 'next') { seq++; return { ok: true, no: q.get('year') + '-' + String(seq).padStart(3, '0') }; }
      if (a === 'rcheck') { let refNo = '', prev = []; rowsS.forEach(r => { if (r.v) return; if (q.get('rh') && r.rh === q.get('rh')) refNo = r.no; if (q.get('mk') && r.mk === q.get('mk') && r.y === q.get('year')) prev.push(r.no); }); return { ok: true, refNo, prev }; }
      if (a === 'rregister') { const f = rowsS.find(r => r.no === q.get('no')); if (f) return { ok: true, code: f.code }; const d = rowsS.find(r => q.get('rh') && r.rh === q.get('rh') && !r.v); if (d) return { ok: false, err: 'dupRef', no: d.no }; rowsS.push({ no: q.get('no'), date: q.get('date'), amt: +q.get('amt'), code: 'AB3D-9KXM', rh: q.get('rh'), mk: q.get('mk'), y: q.get('year'), v: false }); return { ok: true, code: 'AB3D-9KXM' }; }
      if (a === 'rvoid') { const f = rowsS.find(r => r.no === q.get('no')); if (f) { f.v = true; return { ok: true }; } return { ok: false }; }
      if (a === 'verify') { const f = rowsS.find(r => r.no === q.get('no') && r.code.replace('-', '') === String(q.get('code')).toUpperCase().replace(/[^A-Z0-9]/g, '')); return f ? { ok: true, no: f.no, date: f.date, amt: f.amt, void: f.v } : { ok: false, err: '查無相符的收據' }; }
      return { ok: false, err: 'unknown' }; };
    const mkc = async () => { const c = await b.newContext({ timezoneId: 'Asia/Taipei' }); await c.route('https://script.google.com/**', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(handle(new URL(r.request().url()))) }));
      await c.route('**/public.json*', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ phase: 'official', org: { rcptVerifyUrl: 'https://script.google.com/macros/s/MOCK/exec' } }) })); return c; };
    const phone = async () => { const c = await mkc(), p = await c.newPage(), msgs = []; p.on('dialog', d => { msgs.push(d.message().slice(0, 14)); try { d.type() === 'prompt' ? d.accept('金額開錯') : d.accept(); } catch (e) {} });
      await p.addInitScript(() => { try { localStorage.setItem('union_panel_unlocked', '1'); localStorage.setItem('ebn_org_v1', JSON.stringify({ rcptQuhaoUrl: 'https://script.google.com/macros/s/MOCK/exec?key=TESTKEY' })); } catch (e) {} });
      await p.goto(BASE + 'receipt-image.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(900); return { p, msgs, c }; };
    const A = await phone(); await A.p.fill('#name', '甲甲'); await A.p.fill('#mail', 'a@x.com'); await A.p.fill('#ref', '1128-12345'); await A.p.click('#gen'); await A.p.waitForTimeout(2500);
    const aLog = await A.p.evaluate(() => JSON.parse(localStorage.getItem('ebn_rcpt_log_v1') || '[]').map(r => r.no + '|' + r.code));
    const B = await phone(); await B.p.fill('#name', '乙乙'); await B.p.fill('#mail', 'b@x.com'); await B.p.fill('#ref', '1128-12345'); await B.p.click('#gen'); await B.p.waitForTimeout(2000);
    const bBlocked = (await B.p.evaluate(() => localStorage.getItem('ebn_rcpt_log_v1') || '[]')) === '[]' && B.msgs.some(m => m.includes('這一筆入帳'));
    await B.p.fill('#name', '甲甲'); await B.p.fill('#mail', 'a@x.com'); await B.p.fill('#ref', '1129-99999'); await B.p.click('#gen'); await B.p.waitForTimeout(2500);
    const bPrev = B.msgs.some(m => m.includes('雲端紀錄顯示'));
    const vc = await mkc(), V = await vc.newPage(); await V.goto(BASE + 'verify.html', { waitUntil: 'domcontentloaded' }); await V.waitForTimeout(900);
    await V.fill('#no', '115-001'); await V.fill('#code', 'ab3d9kxm'); await V.click('#go'); await V.waitForTimeout(500); const good = (await V.textContent('#out')).includes('工會紀錄相符');
    await V.fill('#code', 'WRONG123'); await V.click('#go'); await V.waitForTimeout(400); const wrong = (await V.textContent('#out')).includes('查無');
    await A.p.click('#logList button[data-vd]'); await A.p.waitForTimeout(500); await V.fill('#code', 'AB3D-9KXM'); await V.click('#go'); await V.waitForTimeout(400); const voided = (await V.textContent('#out')).includes('已作廢');
    await A.c.close(); await B.c.close(); await vc.close();
    (aLog.length === 1 && aLog[0] === '115-001|AB3D-9KXM' && bBlocked && bPrev && good && wrong && voided) ? ok('A 開出帶驗證碼；B 同核對碼被擋、同名有提示；verify 頁查得到／錯碼／作廢') : bad('cloud-verify', JSON.stringify([aLog, bBlocked, bPrev, good, wrong, voided])); });
  await T('收據：複製姓名→收據編號回填、溢繳待退費登記', async p => { await rcpt(p); await rgen(p, '甲', 'a@x.com', 'R1-A');
    await p.evaluate(() => { window.__clip = ''; navigator.clipboard.writeText = t => { window.__clip = t; return Promise.resolve(); }; }); await p.click('#rqBack'); await p.waitForTimeout(200);
    const clip = await p.evaluate(() => window.__clip);
    await p.fill('#rfD', '2026-11-20'); await p.fill('#rfA', '3000'); await p.fill('#rfN', '多匯'); await p.click('#rfAdd'); await p.waitForTimeout(150);
    const rf = await p.evaluate(() => JSON.parse(localStorage.getItem('ebn_rcpt_refund_v1') || '[]').length);
    (clip.startsWith('甲\t115-001\t') && rf === 1) ? ok('可複製 姓名\\t編號\\t日期；待退費可登記') : bad('rcpt-back-refund', JSON.stringify([clip, rf])); });

  console.log('\n================= 總結 =================');
  console.log('PASS: ' + pass + '   FAIL: ' + fail);
  if (fails.length) { console.log('--- 失敗項目 ---'); fails.forEach(f => console.log(' • ' + f)); }
  await b.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('測試執行失敗：', e.message); process.exit(2); });
