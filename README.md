# TFT-Duo-GoGo

獨立開發的 TFT 雙人戰術工作台。

公開網站：https://33zeroyo.github.io/TFT-Duo-GoGo/

## 功能

- 雙人房間代碼與需求即時同步
- Set 19 完整英雄圖鑑、搜尋與費用／羈絆篩選
- 獨立羈絆圖鑑：多重羈絆篩選、費用篩選、英雄詳情與加入持有清單
- 147 件裝備圖鑑與一般／特殊合成查詢
- 英雄、裝備及增幅裝置選擇與陣容評分
- 陣容資料匯入；未驗證統計不會顯示
- 支援電腦及手機版面

## 開發

```bash
npm install
npm run dev
npm run build
npm run preview
```

推送至 `main` 會自動建置並部署到 GitHub Pages。

## 資料同步

```bash
npm run sync:set19
npm run check:set19
```

完整性腳本會核對 94 位英雄、147 件裝備、47 個羈絆及 36 組一般合成公式。
