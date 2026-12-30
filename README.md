# 車主救星（Car Savior）

開車在陌生地方遇到麻煩時，輸入所在地或直接定位，就能列出 **5–10 公里內**的店家，含價格、營業狀態、電話，一鍵撥號、一鍵導航，評分與評論直接開 Google 地圖看最新的。

- **前檔玻璃修補**：被小石頭打到的小裂痕（50 元硬幣大小以內）
- **補胎・爆胎救援**：附近補胎店、24 小時到場救援、原廠道路救援，以及「高速公路上爆胎」的安全步驟
- **道路救援**：14 家產險公司的道路救援專線（多數車險附免費拖吊）、高速公路局國道特約拖吊業者、附近到場救援

目前是**網頁版原型（PWA）**，同一份程式碼用 Capacitor 包成 iOS／Android App（Android 測試版 APK 由 GitHub Actions 自動建置，見 [App 版說明](docs/app-setup.md)）。

| 首頁 | 搜尋結果 | 店家資訊 | 能不能修？ |
|---|---|---|---|
| ![](docs/screenshots/1-home.png) | ![](docs/screenshots/2-results.png) | ![](docs/screenshots/3-shop.png) | ![](docs/screenshots/4-self-check.png) |

**補胎模式**

| 你在哪裡？ | 白天結果 | 夜間結果 | 夜間到場救援 | 高速公路上 | 能不能補？ |
|---|---|---|---|---|---|
| ![](docs/screenshots/6-tire-home.png) | ![](docs/screenshots/7-tire-results-day.png) | ![](docs/screenshots/9-tire-results-night.png) | ![](docs/screenshots/10-tire-rescue-night.png) | ![](docs/screenshots/11-tire-highway.png) | ![](docs/screenshots/12-tire-check.png) |

**道路救援**

| 你在哪裡？ | 保險公司救援 | 國道上 | 國道特約拖吊 |
|---|---|---|---|
| ![](docs/screenshots/13-rescue-home.png) | ![](docs/screenshots/14-rescue-results.png) | ![](docs/screenshots/15-rescue-highway.png) | ![](docs/screenshots/16-rescue-tow.png) |

> 截圖為「未設定 Google 金鑰」模式；設定金鑰後，搜尋結果頁上方（手機）或右側（電腦）會出現 Google 地圖、半徑圓圈與編號標記。

## 功能

- **找店**：用我的位置（GPS）／輸入地址或交流道（Google 地址自動完成）／選縣市
- **半徑搜尋**：5 / 10 公里切換；範圍內沒店時自動放寬到 20 公里
- **排序**：營業中優先，再依距離；同 1 公里級距內有公開價者在前（不用評分排序，見下方「Google 評分」）
- **篩選**：可到府、有公開價、4.5 星以上
- **地圖**：Google 地圖顯示你的位置、搜尋半徑、店家編號標記，點標記會跳到對應卡片
- **撥號／導航**：`tel:` 撥號；導航開啟 Google 地圖 App（Maps URLs，免費不耗 API 額度）
- **在地圖上看**：每張店家卡片都能開 Google 地圖看位置（有 place_id 的直接開到這家店），不需要 API 金鑰
- **未定位店家**：沒有座標的同縣市店家另列在清單下方，不會漏掉
- **能不能修？自我檢查**：4 個問題 → 可修補／現場評估／建議更換，附行情價
- **拍照給店家估價**：店家頁與自我檢查結果後，拍破損或輪胎（旁邊放 50 元硬幣比大小），用 LINE 等傳給店家；照片不上傳
- **應急提示**、行車安全提醒、深色模式、手機優先版面

### 補胎模式另外有

- **先問「你在哪裡？」**：在高速公路上 → 安全步驟（雙黃燈、到護欄外、車後 100 公尺三角架、記里程牌）＋ 1968／110 ＋原廠救援；一般道路 → 找附近補胎店
- **營業狀態**：依店家營業時間即時顯示「營業中・到 21:00／即將打烊／已打烊・明天 09:00 開」（台北時間），營業中的排前面，已打烊的收合
- **夜間模式（22:00–06:00）**：24 小時店家放寬到 30 公里、提醒先問價；附近沒有營業中的店時，預設打開「到場救援」分頁
- **三個分頁**：店面／到場救援（依服務縣市）／救援專線（Toyota、Lexus、Honda、Kia、Benz 原廠救援＋保險公司道路救援）
- **24 小時標示分級**：查證過的顯示「24 小時」，店家自稱的顯示「24h・店家自稱，先致電」
- **提醒**：暫時歇業、停業傳聞、報價爭議以中性文字提醒「出發前先致電確認」
- **能不能補？**：5 個問題（位置、大小、鼓包、是否沒氣硬開、補過幾次）→ 可以補／到店評估／建議換胎；建議換胎時仍列出附近輪胎行
- **行情參考**：外補 NT$100–300、內補 NT$300–600、蘑菇釘 NT$400–800 以上

### 道路救援模式

- **先問「你在哪裡？」**：在國道上 → 安全步驟＋ 1968／110 ＋保險公司救援＋國道特約拖吊＋原廠救援；一般道路 → 定位後看保險公司／到場救援／救援專線
- **保險公司道路救援**（14 家產險）：一鍵撥打救援專線，顯示「接通後按 1」等轉接說明、24 小時、免費拖吊公里數；展開可看免費條件、其他專線、合作救援廠商、注意事項
- **我的保險公司**：設定後排在最上面，首頁也會出現一鍵撥號（只存在這支手機的瀏覽器）
- **國道特約拖吊**（42 家）：依北部／中部／南部／國道 5 號分組，可用定位自動選路段、由近到遠；0800 與市話兩顆撥號鍵
- **安全提醒**：先打保險公司申告再拖吊；國道上被警方通知的拖吊車先拖走時保留三聯單，可依各家規定申請退費
- 不用定位也能用：首頁「保險公司道路救援專線」直接列出 14 家

## 開發

需要 Node 24 以上。

```bash
npm install
cp .env.example .env   # 填入 Google Maps API 金鑰（不填也能跑，只是沒有地圖與地址自動完成）
npm run dev            # http://localhost:5173
npm test               # 單元測試（距離、排序、篩選、自我檢查、資料完整性）
npm run build          # 輸出到 dist/
npm run app:sync       # App 版：建置並同步到 android、ios（見 docs/app-setup.md）
```

### 更新店家資料

| 檔案 | 內容 |
|---|---|
| `data/shops-glass.csv` | 玻璃修補店家（與 Excel 清單同欄位） |
| `data/shops-tire.csv` | 補胎店家與救援（`類型` 欄：店面／24h救援／原廠救援／官方救援） |
| `data/geocode-cache.json` | 用 Google 補上的座標（`npm run geocode` 產生） |
| `data/geocode-decisions.json` | 人工判斷 Google 比對對不對（accept／reject） |
| `data/rescue-insurers.csv` | 產險公司道路救援專線（救援專線、轉接方式、免費拖吊條件） |
| `data/rescue-highway-tow.csv` | 高速公路局國道特約拖吊業者（區段、0800、市話） |

修改後執行：

```bash
npm run data
```

會合併成 `src/data/shops.json`，救援資料另外產生 `src/data/insurers.json`、`src/data/highway-tow.json`。**沒有經緯度的店家不會出現在半徑搜尋**，只會列在「同縣市其他店家」。

救援資料整理時會：同一支電話＋同一個地址的拖吊業者合併（名稱誤植列為「同一支電話也登記為」）、「托吊」改回「拖吊」、官方名單有兩個電話版本的標示「官方名單有兩支電話」並列出備用號碼、注意事項中查核過程的說明（資料來源、待確認）不顯示給車主。

### 用 Google 補座標

缺座標的店家可以用 Places API（Text Search）依「店名＋縣市＋地址」查詢。需要一把**伺服器用的金鑰**（設定方式見 [docs/google-maps-setup.md](docs/google-maps-setup.md#10-補座標用的第二把金鑰)）。

```bash
npm run geocode -- --limit 5   # 先試 5 筆
npm run geocode                # 全部（已查過的會跳過）
npm run data
```

1. 用「店名＋地址」查 Google 店家，依縣市、店名相似度、路名門牌給高／中／低信心；高、中自動採用
2. `data/geocode-decisions.json` 的人工判斷優先（綁定 place_id，Google 換成別家時判斷自動失效）
3. 不是同一家、但原資料有完整門牌的，改用「只查地址」推算座標（不帶 Google 的營業狀態）
4. 需要人工看的列在 `data/geocode-review.csv`

只有採用的比對才會帶入 Google 營業狀態：「永久歇業」不列出，「暫時歇業」排在營業中後面並提醒先致電。

原資料有座標、但沒有 Google 店家編號（place_id）的店家，`npm run geocode` 也會在原座標附近查同名店家，**只補 place_id 與營業狀態，座標照用原資料**，讓導航目的地顯示店名。原始試算表的 `place_id` 欄有 176 筆是 15～16 位純數字，不是 Google 的 place_id，會當作沒有。用錯會把車主導到別家，所以只自動採用高信心（店名或門牌相符且離原座標 300 公尺內，或門牌相符 1.5 公里內）；中信心列在 `data/geocode-review.csv` 等人工判斷。2026-12-07 查詢結果：174 筆補上 173 筆（1 筆同門牌但 Google 是另一家，待電話確認），全部 327 間店面有 312 間有店家編號。

依 Google 條款，座標最多快取 30 天，`place_id` 可永久保存。座標最近一次在 2026-12-30 重查（輪胎大師 台中梧棲店新列為暫時歇業，其餘位置與狀態不變），下次請在 **2027-01-29 前**重查：

```bash
npm run geocode -- --refresh --limit 3   # 先試 3 筆
npm run geocode -- --refresh             # 重查 20 天以上的座標
npm run data
```

採用 Google 的店家用 place_id 取最新位置與營業狀態（Place Details）；Google 已移除的地點、以及用地址推算的店家會整筆重新查詢。人工判斷會保留。

## 設定 Google Maps（你的 Google Cloud 帳號）

> 圖文逐步教學（含常見錯誤對照）：[docs/google-maps-setup.md](docs/google-maps-setup.md)

1. [Google Cloud Console](https://console.cloud.google.com/) → 建立專案（例如 `car-savior`）→ 綁定帳單帳戶。
2. 「API 和服務 → 程式庫」啟用：
   - **Maps JavaScript API**（地圖）
   - **Places API (New)**（地址自動完成）
3. 「API 和服務 → 憑證」→ 建立 API 金鑰，並設定限制：
   - **應用程式限制**：網站（HTTP referrer），加入 `http://localhost:5173/*` 和正式網址（例如 `https://toastlin-spec.github.io/*`）
   - **API 限制**：只勾上面兩個 API
4. （建議）「Google Maps Platform → 地圖管理」建立一個 **Map ID**（JavaScript、向量），填到 `VITE_GOOGLE_MAPS_MAP_ID`；不填時使用 `DEMO_MAP_ID`，僅供開發。
5. 「帳單 → 預算與快訊」設定每月預算警示（例如 NT$300），避免意外費用。

> 金鑰會打包進前端程式，任何人都看得到，所以**一定要設定網址限制**。這是 Google 地圖網頁版的正常做法。

## 部署到 GitHub Pages

已附 `.github/workflows/deploy.yml`：推到 `main` 會自動測試、建置、部署。

1. Repo → Settings → Pages → Source 選 **GitHub Actions**
2. Repo → Settings → Secrets and variables → Actions → 新增 `VITE_GOOGLE_MAPS_API_KEY`（選填 `VITE_GOOGLE_MAPS_MAP_ID`）
3. 推送後網址為 https://toastlin-spec.github.io/car-savior/，記得加進金鑰的網址限制

## 架構

```
src/
  types.ts               Shop、ServiceType（glass / tire / rescue）與服務設定 SERVICES
  data/shops.json        由 CSV 產生的店家資料
  data/insurers.json     產險公司道路救援
  data/highway-tow.json  國道特約拖吊業者
  lib/
    geo.ts               Haversine 距離、半徑搜尋、排序、篩選、縣市中心點
    shopRepository.ts    店家資料來源（之後換成後端 API 只改這裡）
    location.ts          定位：App 內用 Capacitor 原生定位，網頁用瀏覽器定位
    links.ts             撥號、Google 地圖導航連結
    searchParams.ts      搜尋條件存在網址（可分享、可返回）
    hours.ts             解析營業時間文字、判斷營業中／即將打烊／已打烊、夜間時段
    selfCheck.ts         玻璃「能不能修」判斷規則
    tireCheck.ts         輪胎「能不能補」判斷規則
    rescue.ts            保險公司、國道拖吊路段推估與排序、我的保險公司
    native.ts            App 啟動設定（狀態列）
    photo.ts             拍照、選照片、分享（App 用原生相機，網頁用檔案選擇）
  components/            地圖、地址搜尋、店家卡片、篩選列、保險公司清單、國道拖吊清單、定位按鈕、拍照卡片…
  pages/                 首頁、搜尋結果、店家資訊、自我檢查、國道安全頁（補胎／道路救援）、保險公司救援
scripts/
  build-data.mjs         合併 CSV 與座標快取 → src/data/*.json
  rescue-data.mjs        整理保險公司與國道拖吊資料
  geocode.mjs            用 Places API 補座標
```

### 新增其他服務（例如電瓶）

1. 準備 `data/shops-xxx.csv`，在 `scripts/build-data.mjs` 的 `SOURCES` 加一筆
2. 在 `src/types.ts` 的 `ServiceType` 與 `SERVICES` 加入新服務（標題、篩選、行情）

搜尋、排序、營業狀態、救援分頁都已支援多服務類別。

## 路線圖

| 階段 | 內容 |
|---|---|
| 0 原型 | 網頁版、靜態資料、Google 地圖、自我檢查；玻璃＋補胎＋道路救援三模組 |
| **1 App 化（進行中）** | ✅ Android／iOS 專案、系統定位、拍照給店家估價（50 元硬幣比大小）、圖示與啟動畫面、Android APK 自動建置（固定測試簽章，可覆蓋安裝）、[隱私權政策頁](https://toastlin-spec.github.io/car-savior/privacy.html)；⬜ 實機測試、iOS 在 Mac 上建置 |
| 2 後端 | Supabase（Postgres + PostGIS 半徑查詢）、店家認領與更新、車主實付價格與評價回報 |
| 3 上架 | ✅ 隱私權政策、使用說明頁、商店資料與截圖（[Google Play](docs/google-play.md)、[App Store](docs/app-store.md)）、[Android 正式版建置](docs/android-release.md)、iOS 編譯檢查；⬜ upload key、Google Play（US$25 一次）、Apple Developer（US$99/年）、在 Mac 上傳 iOS；Google Play 新個人帳號需 12 位測試者封閉測試 14 天 |
| 4 擴充 | 更多原廠救援品牌、交流道提示、LINE 傳照片詢價、電瓶 |

## 已知限制與注意事項

- **資料**：玻璃 107 間（105 間有座標，2 間為到府服務或無地址）、補胎店面 220 間（全部有座標）＋救援／專線 20 筆。座標中 139 筆由 Google 店家比對、12 筆依地址推算。多數店家未公開價格（App 顯示行情參考）。資料查核日：玻璃 2026-12-02、補胎 2026-12-03，上線前需電話確認。
- **道路救援資料**（2026-12-04 整理）：保險公司免費拖吊里程、次數依險種與保單不同，App 只列摘要，以保單為準。國道特約拖吊名單有 4 家官方資料出現兩個電話版本；國道 5 號（區段 7）仍是 110 年版資料，只有 1 家。北／中／南分組是依區段推估（1–2 北部、3–4 中部、5–6 南部、7 國道 5 號），實際以 1968 或國道警察指派為準。
- **營業時間**：解析店家登記的文字，少數寫法不完整的標為「約略」；國定假日、臨時公休無法得知，夜間請先致電。
- **Google 評分**：依 Google Maps Platform 條款，Places 的評分等內容**不能長期存在自己的資料庫**（place_id 可永久保存、座標最多 30 天）。所以 App **不儲存、不顯示評分**，店家卡片和店家頁改成「Google 評分與評論」連結，用 place_id 直接開到 Google 地圖的店家頁看最新評分（不耗 API 額度）。原始試算表 `data/shops-*.csv` 的「Google評分」「評論數」欄只是查核紀錄，`npm run data` 不會輸出到 App。
- **App Store 審核 4.2**：純網頁包殼容易被退件，App 版已加入原生定位、相機拍照、系統分享。上架前待辦見 [docs/app-setup.md](docs/app-setup.md#上架前待辦)。
- 「能不能修」只是初步判斷，最終以店家現場檢查為準。
