# 操作與設定：搜尋證據與文章候選

查核：2026-12-21。狀態：候選，尚未部署。以 main 31956517a157666ff710e8c8a1e3bdb0797efb6a 為基準，不依賴 PR #5。

## 真實搜尋資料

OpenSEO 讀取已連線 Search Console 屬性 https://s235038.github.io/s235038-gta6-tw-guide/ ，期間 2026-11-19 至 2026-12-19，query 維度：

| 查詢 | 曝光 | 點擊 | 平均排名 |
| --- | --- | --- | --- |
| gta6 操作 | 1 | 0 | 30 |
| gta6設定 | 1 | 0 | 24 |

只有兩筆可見查詢，不能把查詢列加總當全站總量，也不能稱作高需求或排名改善。此次據此優先改善既有文章，不建立未知玩法新文章。

## 本次查核來源

- Rockstar 設定分類，官方更新 2026-11-18，本次讀取全文：https://support.rockstargames.com/articles/4jUHNdP22SmaKSF8DWqhXC/how-to-change-grand-theft-auto-vi-settings
- Rockstar 無障礙功能，官方更新 2026-11-23，本次讀取全文：https://support.rockstargames.com/articles/5g5CmDTne3WcpK7nsWsMR8/grand-theft-auto-vi-accessibility-features

只引用兩份文件支持的設定項目。中文作閱讀輔助，未聲稱台灣介面實測或通用最佳數值，未新增 GTA V 按鍵表。

## 候選流程與驗收範圍

升級前：首頁新手入口 → 三段概述。升級後：首頁問題入口 → 四張問題跳轉卡 → 對應英文設定分類、操作提醒 → 收藏後重整保留。

沿用既有文章網址 /guides/first-hour/；更新標題、描述、首頁內鏈文字，並新增可跨手機矩陣驗證的完整流程測試。搜尋表現改善須等發布後再量測，不能先宣稱成功。

本機 Astro 檢查 0 errors / warnings / hints；內容檢查 11 篇通過、建置 13 頁。內容檢查另提示 5 篇時效來源待複查，此輪未聲稱已完成它們的查核。本機 Playwright 瀏覽器下載 HTTP 403，未完成本機瀏覽器驗收。GitHub CI 及公開新版驗收以 PR 的實際結果為準。真實主機介面未驗收。
