# TFT 資料來源與版本紀錄

## 英雄與裝備

- 完整 Set 19 資料快取來源：`utils.iesdev.com/static/json/tftTest/set19/zh_cn/`
- 本地來源檔：`public/data/set19-source.json`
- 繁體中文檔：`public/data/set19-tw.json`
- 圖示：已快取於 `public/assets/set19`
- 目標遊戲版本：Patch 19.2
- 快取時間：見來源 JSON 的 `meta.fetched`
- 台版名稱：由 `public/data/zh-tw-names.json` 覆寫英雄與羈絆名稱

## 完整性基準

- 英雄：94
- 裝備：147
- 羈絆：47
- 羈絆英雄關聯：使用來源快取中的 `traits.champions` 與英雄的 `traitNames`
- 一般兩件基礎裝備合成公式：36

載入錯誤或數量不符時，介面不會降級顯示部分英雄。

## 陣容統計

OP.GG 與騰訊 TFT 已列為參考來源，但目前執行環境無法確認穩定、合法且可自動使用的即時陣容統計 API。

- 不會自行編造勝率、平均名次或前四率。
- 陣容推薦可匯入來源明確標示的 JSON。
- 匯入資料應包含 `source`、`patch`、`updated` 與統計欄位。
