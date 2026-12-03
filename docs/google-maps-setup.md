# 申請 Google Maps API 金鑰（車主救星用）

大約 15 分鐘。需要：Google 帳號、一張信用卡（綁帳單用；原型期間用量通常在每月免費額度內）。

> Google Cloud 的選單文字偶爾會改版，若名稱略有不同，以意思相近的選項為準。

## 1. 建立專案

1. 打開 <https://console.cloud.google.com/> 並登入。
2. 點左上角 Google Cloud 標誌旁的**專案選單** →「**新增專案**」。
3. 專案名稱填 `car-savior` →「建立」。
4. 建好後，確認左上角專案選單顯示的是 `car-savior`（之後每一步都要在這個專案下做）。

## 2. 綁定帳單帳戶

Google 地圖一定要綁帳單才能用（沒綁的話地圖會變灰並顯示「For development purposes only」）。

1. 左上 ☰ 選單 →「**帳單**」。
2. 若沒有帳單帳戶：「建立帳單帳戶」→ 填國家（台灣）、信用卡。
3. 把 `car-savior` 專案連結到這個帳單帳戶。

> 2025 年 3 月起，Google Maps Platform 對每一項 API 都有每月免費使用量（例如網頁地圖載入每月約 1 萬次），超過才收費。實際額度以官方價目表為準：<https://mapsplatform.google.com/pricing/>

## 3. 啟用兩個 API

☰ 選單 →「**API 和服務**」→「**程式庫**」，分別搜尋並按「**啟用**」：

| API | 用途 |
|---|---|
| **Maps JavaScript API** | 顯示地圖、標記、半徑圓圈 |
| **Places API (New)** | 首頁「輸入地址／交流道」自動完成 |

⚠️ 搜尋 Places 時會看到「Places API」和「**Places API (New)**」兩個，要啟用的是 **(New)**。

## 4. 建立 API 金鑰

1. 「API 和服務」→「**憑證**」→ 上方「**＋建立憑證**」→「**API 金鑰**」。
2. 跳出金鑰（`AIza` 開頭的一長串）→ 先按「關閉」，下一步馬上設定限制。

## 5. 限制金鑰（很重要）

金鑰會被打包進網頁，任何人打開開發者工具都看得到，**一定要限制只能在你的網址使用**，否則別人可以盜用、算你的錢。

在「憑證」頁點剛建立的金鑰名稱（可改名為 `car-savior-web`）：

**應用程式限制** → 選「**網站**」→「新增」以下兩筆：

```
http://localhost:5173/*
https://toastlin-spec.github.io/*
```

**API 限制** → 選「**限制金鑰**」→ 勾選：
- Maps JavaScript API
- Places API (New)

按「**儲存**」。設定生效最多需要約 5 分鐘。

## 6. 建立 Map ID

地圖上的店家編號標記（進階標記）需要 Map ID。

1. ☰ 選單 →「**Google Maps Platform**」→「**地圖管理**」（Map Management）。
2. 「**建立地圖 ID**」→ 名稱 `car-savior-map`，地圖類型選 **JavaScript**、**向量**（Vector）→「儲存」。
3. 複製產生的 **Map ID**。

## 7. 設定預算警示與每日上限（防止意外費用）

**預算警示**（只會寄信，不會自動停用）：
「帳單」→「**預算與快訊**」→「建立預算」→ 範圍選 `car-savior` 專案 → 金額例如 **NT$300** → 門檻 50%、90%、100% 寄 email。

**每日上限**（真的會擋住超量用量）：
「API 和服務」→ 點「Maps JavaScript API」→「**配額與系統限制**」→ 把每日地圖載入次數調成例如 **1,000**。Places API (New) 也可以同樣設定。

## 8. 把金鑰放進 GitHub（不要貼在聊天或程式碼裡）

到 <https://github.com/toastlin-spec/car-savior/settings/secrets/actions> →「**New repository secret**」，新增兩筆：

| Name | Secret |
|---|---|
| `VITE_GOOGLE_MAPS_API_KEY` | 第 4 步的金鑰 |
| `VITE_GOOGLE_MAPS_MAP_ID` | 第 6 步的 Map ID |

再到 <https://github.com/toastlin-spec/car-savior/settings/pages> → **Source** 選「**GitHub Actions**」。

然後到 <https://github.com/toastlin-spec/car-savior/actions> → 點「Deploy to GitHub Pages」→「**Run workflow**」（或任何一次推送到 main 都會自動部署）。

完成後打開：<https://toastlin-spec.github.io/car-savior/>

## 9. 本機開發（選用）

```bash
cp .env.example .env
# 用編輯器打開 .env，填入 VITE_GOOGLE_MAPS_API_KEY 與 VITE_GOOGLE_MAPS_MAP_ID
npm run dev
```

`.env` 已在 `.gitignore`，不會被推上 GitHub。

## 10. 補座標用的第二把金鑰

有些店家沒有經緯度，不會出現在「附近」搜尋。可以用 Places API 依店名與地址查出座標（`npm run geocode`）。

這個查詢是**在伺服器／雲端執行**，不是在瀏覽器，所以**不能用第 5 步那把有網址限制的金鑰**，要另外建一把：

1. 「API 和服務 → 憑證」→「建立憑證 → API 金鑰」，名稱例如 `car-savior-geocode`
2. **應用程式限制**：無
3. **API 限制**：只勾 **Places API (New)**
4. 用法二選一（**不要貼在聊天或程式碼裡**）：
   - **Claude 雲端環境**：環境選單 → 編輯 → Network secrets → 新增，Host 填 `places.googleapis.com`，Header 填 `X-Goog-Api-Key`，值貼金鑰
   - **自己電腦**：`GOOGLE_PLACES_API_KEY=你的金鑰 npm run geocode`
5. 查完座標後可以把這把金鑰**停用或刪除**，要再查時再建

費用：每筆查詢約 US$0.032（Text Search Pro），補 200 筆約 US$6，在每月免費額度內。

## 常見錯誤對照

在瀏覽器按 F12 → Console 可以看到 Google 的錯誤訊息：

| 錯誤訊息 | 原因 | 解法 |
|---|---|---|
| `RefererNotAllowedMapError` | 網址不在金鑰的網站限制內 | 第 5 步補上目前網址，等 5 分鐘 |
| `ApiNotActivatedMapError` | 沒啟用 Maps JavaScript API | 第 3 步 |
| `BillingNotEnabledMapError`／地圖灰色有浮水印 | 沒綁帳單 | 第 2 步 |
| `ApiTargetBlockedMapError` | 金鑰的 API 限制沒勾到 | 第 5 步勾選兩個 API |
| 地圖正常、但地址搜尋沒反應 | 沒啟用 **Places API (New)** 或沒加進 API 限制 | 第 3、5 步 |
| 標記不顯示、Console 提到 Map ID | Map ID 沒填或類型不是 JavaScript | 第 6、8 步 |
| `npm run geocode` 出現 403 `PERMISSION_DENIED` | 沒帶金鑰、金鑰有網址限制，或沒勾 Places API (New) | 第 10 步 |
