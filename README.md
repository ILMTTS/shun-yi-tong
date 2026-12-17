# 順意堂 · 一念・隨身

[打開順意堂網站](https://ilmtts.github.io/shun-yi-tong/)

順意堂的品牌、選物與祈福文化展示。網站包括 15 款水晶手鏈、香水與佛牌、6 組生活配搭，以及物品開光、淨宅祈安、安康祈福的情境範例。手鏈系列為「一念・隨身 | YAT NIM」，品牌聯絡為 WhatsApp +852 6272 8891。

首頁主圖每 5 秒自動輪播。以手指左右滑動、滑鼠拖動畫面或使用鍵盤方向鍵切換。輕點主圖，或聚焦輪播後按空白鍵，可暫停或繼續。偏好減少動態效果時，預設手動切換。

電腦與手機瀏覽時，右下角的 WhatsApp 圖示會直達順意堂對話。聯絡頁亦提供二維碼與電話號碼。

首頁與選物總覽會橫排展示三個系列，點擊選定的系列才展開款式。產品卡和詳情頁標示港幣示例價，可在內容編輯器調整。

- [瀏覽配搭範例](https://ilmtts.github.io/shun-yi-tong/examples/)
- [瀏覽祈福文化及情境](https://ilmtts.github.io/shun-yi-tong/services/)
- [下載完整網站模板與離線內容編輯器](https://github.com/ILMTTS/shun-yi-tong/releases/latest)

## 修改內容

- 文字、規格、香調、寓意與例子可在 [catalog.json](shunyi-source/catalog.json) 修改。標示為「款式示意」的產品相片及規格為設計範例。
- 改好後，可用離線編輯器匯出 GitHub 展示版 ZIP，解壓到本項目的 docs 資料夾，再提交至 main。請保留壓縮檔內的 .nojekyll。
- WhatsApp 如有變動，請一併更新聯絡文字、QR 碼、字幕及短片片尾。

## 從程式碼建置

站點用 Node.js 22 以上執行，不需要建置框架。如要調整上線網址，設定 SITE_URL 後重新產生 docs。

PowerShell

    $env:SITE_URL = "https://ilmtts.github.io/shun-yi-tong"
    node shunyi-source/build.mjs --pages

GitHub Pages 從 main 的 docs 目錄發佈。完整網站模板另外提供可編輯的結緣查詢內容，供獨立託管時使用。Pages 上線版本是資訊展示與文化導覽。 [GitHub Pages 使用限制](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)

如需從原始碼重建完整模板與離線編輯器，可先執行 npm install，然後把現有媒體加入完整網站的建置。

    $env:SITE_ASSETS = (Resolve-Path docs/assets).Path
    Remove-Item Env:SITE_URL -ErrorAction SilentlyContinue
    node shunyi-source/build.mjs
    node shunyi-source/package.mjs
    node shunyi-source/offline.mjs

Noto Serif TC 與 Cinzel 的字型授權存於 docs/assets/fonts。新字若超出字型子集，網站會使用後備中文字型。
