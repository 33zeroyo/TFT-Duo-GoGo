# 陣容資料來源與匯入架構

## 資料來源現況

- OP.GG Meta Trends 與騰訊雲頂之弈官方資料站已列為參考來源。
- 在目前執行環境中，這兩個網址無法解析或取得；因此無法確認公開即時 API、授權資料格式或穩定端點。
- 本專案未假設或繞過存取限制，也沒有宣稱已完成即時串接。
- 目前使用 `public/data/comps.demo.json` 中明確標示為示範的本地資料。

## 賽季管理

陣容資料必須包含：

- `season`
- `patch`
- `isDemo`
- `lastUpdated`
- `comps`

匯入介面會接受相同結構的 JSON，並保留資料中的賽季與版本資訊。匯入資料不應與其他賽季的英雄或裝備混用。

## 匯入格式

```json
{
  "isDemo": true,
  "season": "Set 19",
  "patch": "版本或待核對",
  "lastUpdated": "2026-12-17",
  "source": "資料來源名稱",
  "comps": []
}
```
