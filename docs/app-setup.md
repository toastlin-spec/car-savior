# App 版（Android／iOS）

同一份網頁程式碼用 [Capacitor](https://capacitorjs.com/) 包成 App。網頁版有的功能 App 都有，另外加上：

| 原生功能 | 用在哪裡 |
|---|---|
| 系統定位 | 「用我的位置找店／找救援」、國道頁「📍 用我的位置」。Android 用系統的定位按鈕（見下方 Google Play 規定） |
| 相機、相簿 | 店家頁、自我檢查結果後的「📷 拍照給店家估價」：拍破損或輪胎，旁邊放 50 元硬幣比大小 |
| 系統分享 | 照片＋詢價文字一起分享到 LINE、訊息等，照片不會上傳 |
| 撥號、導航 | 一鍵撥號開啟電話；導航開啟 Google 地圖 App，目的地直接帶入店名（327 間中 312 間；其他用座標） |
| 圖示、啟動畫面 | 深藍底橘色定位圖示 |

App ID：`tw.carsavior.app`（**第一次上傳商店後就不能改**，上架前再確認一次）。

## 在 Android 手機上試用（不需要電腦開發環境）

每次推到 `main` 會自動建置 Android 測試版 APK。

1. 登入 GitHub，打開 repo 的 **Actions → Build Android APK**，點最新一次成功（綠色勾勾）的紀錄
2. 頁面最下方 **Artifacts → car-savior-android-debug**，下載後解壓縮得到 `app-debug.apk`
3. 把 APK 傳到 Android 手機（LINE 傳給自己、Google 雲端硬碟都可以），點開安裝
4. 第一次安裝會要求允許「安裝不明應用程式」，允許即可

> 測試版固定用 `android/app/debug.keystore` 簽章，之後的新版可以**直接覆蓋安裝**，設定和「我的保險公司」都會保留。
> 只有 2026-12-07 之前裝的舊測試版簽章不同，要**先解除安裝一次**再裝新版。
>
> 這把測試簽章是公開的（放在 repo 裡），只能用來簽測試版。正式上架的 upload key 要另外產生、自己保管，**不要放進 repo**。

### 試用時請檢查

- [ ] 首頁「用我的位置找店」：Android 會顯示系統的定位按鈕（文字由系統決定，例如「使用精確位置」），按下後跳到附近店家
- [ ] 店家頁「📷 拍照給店家估價」：拍照 → 傳給店家 → 選 LINE，照片和詢價文字都有帶過去
- [ ] 一鍵撥號、導航（應開啟電話與 Google 地圖 App；有 Google 店家編號的店，目的地顯示店名）
- [ ] 首頁最下方「隱私權政策」可以打開，左上角能回首頁
- [ ] 裝新版時直接覆蓋安裝，不用先解除安裝
- [ ] 手機返回鍵：回上一頁；在首頁按返回會離開 App
- [ ] 狀態列文字是白色、頁首沒有被瀏海或狀態列蓋住
- [ ] 深色模式

## 本機開發

需要 **Node 24 以上**（Capacitor 9 的要求）。

```bash
npm install
npm run app:sync      # 建置網頁並同步到 android、ios
npm run app:android   # 用 Android Studio 開啟 → 按 Run 裝到手機或模擬器
npm run app:ios       # 用 Xcode 開啟（只能在 Mac 上）
```

改了網頁程式碼之後，重新執行 `npm run app:sync` 再從 Android Studio／Xcode 執行。

改 App 圖示或啟動畫面：修改 `scripts/make-app-assets.mjs` 裡的圖案，然後：

```bash
npm run app:assets
```

## iOS

iOS 一定要在 **Mac + Xcode** 上建置，這個專案的雲端環境沒辦法產生 iOS App。

1. Mac 安裝最新版 Xcode，`npm install` 後執行 `npm run app:sync`、`npm run app:ios`
2. Xcode 左側選 **App** → **Signing & Capabilities** → Team 選你的 Apple ID
3. 手機用線接上 Mac，上方選你的 iPhone，按 ▶︎ 執行
   - 免費 Apple ID：只能裝在自己手機，7 天後要重新安裝
   - Apple Developer Program（US$99／年）：可以用 TestFlight 給別人測試、上架 App Store

權限說明（定位、相機、相簿）已經用繁體中文寫在 `ios/App/App/Info.plist`。App 設定為只支援 iPhone（在 iPad 上以 iPhone 模式執行），上架不需要 iPad 截圖。

每次 iOS 專案有改動，GitHub Actions 的「Build iOS (simulator)」會在 Mac 上編譯一次，確認專案沒有壞掉。上架步驟見 [app-store.md](app-store.md)。

## Google 地圖金鑰（App 版）

沒有設定金鑰時，App 用「清單＋距離＋導航」模式運作，不影響找店。要在 App 裡顯示地圖：

1. Google Cloud Console 另外建立一把 **App 用的金鑰**（不要和網站共用，方便分開管控）
2. 應用程式限制選「網站」，加入：
   - `https://localhost/*`（Android App 的網址）
   - `capacitor://localhost/*`（iOS App 的網址）
3. API 限制：只勾 **Maps JavaScript API**、**Places API (New)**
4. 在「配額」設定每日上限，避免金鑰被盜用時產生大量費用
5. GitHub repo → Settings → Secrets and variables → Actions 新增 `VITE_GOOGLE_MAPS_API_KEY_APP`

> Google 只保證 `http`／`https` 開頭的網址限制有效，**iOS 的 `capacitor://` 不一定能通過**，要在實機確認地圖有出來。金鑰包在 App 裡任何人都拿得到，網址限制只能擋一般盜用，所以第 4 步的每日上限很重要。

## 上架前待辦

### 兩邊都要

- [ ] 確認 App ID（`tw.carsavior.app`）
- [x] 隱私權政策網頁：<https://toastlin-spec.github.io/car-savior/privacy.html>（原始檔 `public/privacy.html`，App 首頁最下方也有連結）
- [x] 隱私權政策的聯絡 Email：Linslc99@gmail.com（商店的開發者聯絡 Email 也填這個）
- [ ] 店家資料電話確認完成
- [x] Google 評分：App 不儲存評分，改成「Google 評分與評論」連結（Google 條款不能長期儲存評分）
- [x] 商店截圖、說明文字：[google-play.md](google-play.md)、[app-store.md](app-store.md)
- [x] 使用說明與聯絡頁（App Store 的支援網址）：<https://toastlin-spec.github.io/car-savior/support.html>

### Google Play

- [ ] 開發者帳號（US$25 一次）。新的個人帳號要先找 **12 位測試者封閉測試 14 天**才能正式上架
- [x] 正式版建置：Actions →「Build Android release」產生 AAB，`versionCode` 自動遞增（[android-release.md](android-release.md)）
- [ ] 產生 upload key 並存進 GitHub Secrets（**不要放進 repo**，也不要用 `debug.keystore`），使用 Play App Signing
- [ ] 定位權限：App 的精確位置只透過系統定位按鈕取得（`AndroidManifest.xml` 已設定 `onlyForLocationButton`），符合 Google Play 對「找附近」這類一次性定位的規定
- [ ] 資料安全表單、內容分級、目標對象：答案見 [google-play.md](google-play.md#應用程式內容政策聲明)

### App Store

- [ ] Apple Developer Program（US$99／年）
- [x] 審核 4.2「最低功能」：App 已有原生定位、相機、系統分享，不是單純包網頁
- [x] 審核人員在國外：按「用我的位置」會提示改選縣市（不會顯示空白結果）
- [x] 出口合規：`Info.plist` 已設定 `ITSAppUsesNonExemptEncryption = NO`
- [ ] App 隱私權標籤、年齡分級、審查備註：答案見 [app-store.md](app-store.md)
- [ ] 在 Mac 上 Archive 並上傳（[app-store.md](app-store.md#六在-mac-上建置並上傳)）
