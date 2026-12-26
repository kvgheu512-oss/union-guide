# VERIFY.md — 改完東西怎麼檢查（下次直接照這份做）

> 給在這個 repo 工作的 Claude 看。重點：**哪些我能自己驗、哪些只有使用者在 Google 試算表才驗得到**，不要把「模擬通過」說成「驗證通過」。

## 一、改了「網站」（html／css／js）

1. 日常小修：**不跑測試**，直接 commit＋push（CLAUDE.md 規則）。
2. 使用者說「結束／收工」才跑一次全測試：

       PW_CORE=playwright CHROME="" bash tests/run.sh

   - 判讀：輸出裡找 `PASS:` 行；有 `FAIL` 就列出是哪一項、不要說「大致正常」。
   - 換埠：`PORT=8170 PW_CORE=playwright CHROME="" bash tests/run.sh`；不要用 `pkill`。
   - 沙箱擋 CDN（qrcodejs／pptxgenjs），這兩個相關的失敗在正式站是正常的，要在回報裡註明。
3. 新功能一定在 `tests/e2e.cjs` 加 `await T(...)`；按鈕要用 `elementFromPoint` 確認真的點得到、送出鈕在 y<844（手機螢幕）。
4. 改完確認版號：`./bump.sh`（同步 `ver.txt`＋`version.js`），不要手改。
5. 推 `main`（上線）＋開發分支，回報最後的 commit 編號。

## 二、改了「試算表程式」（`tools/*.gs`）

建置與離線檢查（我能自己做的部分）：

    ./bump.sh
    # 把 tools/helper.gs 的「程式版本_」改成 ver.txt 的值
    python3 tools/build.py                       # 串接、核對版號、驗語法
    node tests/gas-mock/mock-對帳總覽.js
    node tests/gas-mock/mock-校正繳費日期.js
    node tests/gas-mock/mock-預算分頁.js

- 新增函式就照樣新增一支 `tests/gas-mock/mock-*.js`。
- mock 的欄位順序要和真實試算表一致（會員主檔最左邊可能被使用者插欄，程式一律用 `會員偏移_(M)`，不可寫死 A=員編）。

**這些通過只代表「沒有語法／執行期錯誤、邏輯符合設計」，不代表在 Google 驗證過。** 回報時一定要寫這句。

使用者端才能做的驗證（回報時要列給他，一步一個動作、點名工作表／選單）：

1. 開 `https://kvgheu512-oss.github.io/union-guide/tools/workbook-<版本>.txt`，核對「最後一行行號」。
2. 試算表 → 擴充功能 → Apps Script → Ctrl+A → Delete → 貼上 → 存檔 → 回試算表按 F5。
3. 選單點新功能，**先用「預覽」類功能看結果再套用**；結果貼回給我核對。
4. 不要叫他按「一鍵建立全部」（會重建分頁、洗掉資料）。

## 三、改了「財務／帳務」相關邏輯（會員、收入、收據、預算）

- 以下我**無法驗證**，必須使用者或會計師確認，回報時要明說：
  - 我連不到工會的試算表（我的 Google 連線是他個人 Gmail）。
  - 墊付款、是否扣繳、追認是否成立、法規適用。
- 隱私：預算金額、會員名單**不放 repo**；要核對就請他在試算表自己看，只貼結論給我。
- 會自己列出「哪些人、為什麼」的功能優先；只給一串合計數字不算做完。

## 四、自動檢查（已存在，不必重做）

- `.github/workflows/e2e.yml`：
  - 推 `main` 自動跑（只改 `.md`／`.docx`／`reference/` 不跑）；push 觸發即使失敗也顯示成功，失敗寫在該次執行的「摘要」。
  - **每週一台灣 8:00 排程**跑一次，這個才會真的標失敗、寄一封信。
  - 權限只有 `contents: read`，**不會自動改任何檔案**。
- 所以「固定班表自動檢查」這件事已經有了；不要再建重複的排程。

## 五、回報格式（每次結束時）

1. 做了什麼（一兩句）。
2. 驗了什麼、怎麼驗的（跑了哪個指令、結果幾項過）。
3. **沒驗什麼**（Google 實測、法規判斷、CDN 相關測試）。
4. 要使用者做的下一步（點名工作表／選單）。
5. 最後的 commit 編號＋線上網址：`https://kvgheu512-oss.github.io/union-guide/`
