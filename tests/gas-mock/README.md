# 試算表程式（Apps Script）離線測試

沒辦法在 Google 裡實測時，用假的 `SpreadsheetApp`／工作表資料，在 Node 裡把 `tools/workbook-all.gs` 的函式跑一遍，抓執行期錯誤、核對判斷邏輯。
先 `python3 tools/build.py`，再：

    node tests/gas-mock/mock-對帳總覽.js        # 對帳總覽 ＋ 記住對帳總覽員編
    node tests/gas-mock/mock-校正繳費日期.js    # 校正繳費日期（預覽→套用）
    node tests/gas-mock/mock-預算分頁.js        # 建立預算分頁

注意：這是「模擬」，欄位版面要和真實試算表一致（例：會員主檔欄位順序是 員編,姓名,單位,職稱,Email,入會日期,狀態；使用者在最左邊加了「序號」欄）。
通過只代表沒有程式錯誤、邏輯符合設計，**不代表已在使用者的 Google 試算表驗證過**。新增函式請照樣加一支。
