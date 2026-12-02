# 車主救星（Car Savior）

前檔玻璃在高速公路上被小石頭打到？輸入所在地或直接定位，就能列出 **5–10 公里內**的玻璃修補店家，含評分、起價、電話，一鍵撥號、一鍵導航。
之後會再加入**補胎・爆胎救援**店家。

目前是**網頁版原型（PWA）**，同一份程式碼之後用 Capacitor 包成 iOS／Android App 上架。

| 首頁 | 搜尋結果 | 店家資訊 | 能不能修？ |
|---|---|---|---|
| ![](docs/screenshots/1-home.png) | ![](docs/screenshots/2-results.png) | ![](docs/screenshots/3-shop.png) | ![](docs/screenshots/4-self-check.png) |

> 截圖為「未設定 Google 金鑰」模式；設定金鑰後，搜尋結果頁上方（手機）或右側（電腦）會出現 Google 地圖、半徑圓圈與編號標記。

## 功能

- **找店**：用我的位置（GPS）／輸入地址或交流道（Google 地址自動完成）／選縣市
- **半徑搜尋**：5 / 10 公里切換；範圍內沒店時自動放寬到 20 公里
- **排序**：距離優先，同 1 公里級距內評分高（依評論數加權）、有公開價者在前
- **篩選**：可到府、有公開價、4.5 星以上
- **地圖**：Google 地圖顯示你的位置、搜尋半徑、店家編號標記，點標記會跳到對應卡片
- **撥號／導航**：`tel:` 撥號；導航開啟 Google 地圖 App（Maps URLs，免費不耗 API 額度）
- **未定位店家**：沒有座標的同縣市店家另列在清單下方，不會漏掉
- **能不能修？自我檢查**：4 個問題 → 可修補／現場評估／建議更換，附行情價
- **應急提示**、行車安全提醒、深色模式、手機優先版面

## 開發

```bash
npm install
cp .env.example .env   # 填入 Google Maps API 金鑰（不填也能跑，只是沒有地圖與地址自動完成）
npm run dev            # http://localhost:5173
npm test               # 單元測試（距離、排序、篩選、自我檢查、資料完整性）
npm run build          # 輸出到 dist/
```

### 更新店家資料

店家清單是 `data/shops-glass.csv`（與 Excel 清單同欄位）。修改後執行：

```bash
npm run data
```

會重新產生 `src/data/shops.json`。**沒有經緯度的店家不會出現在半徑搜尋**，只會列在「同縣市其他店家」。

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
  types.ts               Shop、ServiceType（glass / tire）與服務設定 SERVICES
  data/shops.json        由 CSV 產生的店家資料
  lib/
    geo.ts               Haversine 距離、半徑搜尋、排序、篩選、縣市中心點
    shopRepository.ts    店家資料來源（之後換成後端 API 只改這裡）
    location.ts          定位：App 內用 Capacitor 原生定位，網頁用瀏覽器定位
    links.ts             撥號、Google 地圖導航連結
    searchParams.ts      搜尋條件存在網址（可分享、可返回）
    selfCheck.ts         「能不能修」判斷規則
  components/            地圖、地址搜尋、店家卡片、篩選列…
  pages/                 首頁、搜尋結果、店家資訊、自我檢查
```

### 加入補胎店家（之後）

1. 準備 `data/shops-tire.csv`（同欄位），執行 `node scripts/csv-to-json.mjs data/shops-tire.csv src/data/shops-tire.json tire`
2. 在 `src/lib/shopRepository.ts` 一起匯入
3. 在 `src/types.ts` 把 `SERVICES.tire.available` 改成 `true`

首頁的服務分頁、搜尋、排序都已經支援多服務類別，不用改畫面。

## 路線圖

| 階段 | 內容 |
|---|---|
| **0 原型（目前）** | 網頁版、靜態資料、Google 地圖、自我檢查 |
| 1 App 化 | `npx cap add ios` / `npx cap add android`；原生定位、相機拍裂痕（附 50 元硬幣比例）、App 圖示與啟動畫面 |
| 2 後端 | Supabase（Postgres + PostGIS 半徑查詢）、店家認領與更新、車主實付價格與評價回報 |
| 3 上架 | 隱私權政策頁、Apple Developer（US$99/年）、Google Play（US$25 一次）；Google Play 新個人帳號需 12 位測試者封閉測試 14 天 |
| 4 擴充 | 補胎・爆胎救援店家、交流道提示、LINE 傳照片詢價 |

## 已知限制與注意事項

- **資料**：107 間店家中 32 間缺座標；多數店家未公開價格（App 顯示行情參考）。資料查核日 2026-12-02，上線前需電話確認。
- **Google 評分**：目前顯示的是查核當下抄錄的數字。依 Google Maps Platform 條款，Places 的評分等內容**不能長期存在自己的資料庫**（place_id 可永久保存、座標最多 30 天）。正式版應改為即時向 Places API 查詢評分，或只提供「在 Google 地圖看評論」連結。
- **App Store 審核 4.2**：純網頁包殼容易被退件，App 版需加入原生定位、相機等功能（已預留 Capacitor）。
- 「能不能修」只是初步判斷，最終以店家現場檢查為準。
