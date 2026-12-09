# App Store 上架資料

照這份文件到 [App Store Connect](https://appstoreconnect.apple.com) 填寫即可。文字可以直接複製，截圖在 `store/app-store/screenshots/`。

**iOS 一定要在 Mac 上用 Xcode 上傳**，這個專案的雲端環境和 GitHub Actions 只能檢查 iOS 專案能不能編譯（Actions →「Build iOS (simulator)」）。

## 準備

- [ ] 加入 [Apple Developer Program](https://developer.apple.com/programs/)（個人 US$99／年）。App Store 上的「開發者」會顯示你的法定姓名；要顯示公司名稱，需用公司身分加入（要有鄧白氏編碼 D-U-N-S）
- [ ] 一台 Mac，安裝最新版 Xcode

## 一、建立 App（App Store Connect → 我的 App → ＋ 新增 App）

| 欄位 | 填寫 |
|---|---|
| 平台 | iOS |
| 名稱 | 車主救星 |
| 主要語言 | 繁體中文 |
| 套件識別碼（Bundle ID） | `tw.carsavior.app`（在 Xcode 選好 Team 後會自動註冊；沒出現在選單時，到 developer.apple.com → Identifiers 手動新增） |
| SKU | `car-savior-ios`（自己看的代號，不會公開） |
| 使用者存取權限 | 完整存取權限 |

## 二、App 資訊

| 欄位 | 填寫 |
|---|---|
| 名稱（30 字以內） | 車主救星 |
| 副標題（30 字以內） | 補胎・玻璃修補・道路救援 |
| 主要類別 | 工具程式 |
| 次要類別 | 導航 |
| 內容版權 | 是，包含第三方內容（店家名稱、地址、電話等公開資訊）。評分與評論不儲存，連到 Google 地圖查看 |
| 年齡分級 | 見下方，結果應為 4+ |

### 年齡分級問卷

全部選「無」或「否」：

- 暴力、性、粗話、恐怖、藥物、酒精菸草、賭博、模擬賭博：無
- 醫療或治療資訊、健康或保健主題：無
- 不受限制的網頁存取：否（只會開啟 Google 地圖和撥號）
- 使用者產生的內容、使用者之間互傳訊息：否
- 廣告：否
- 抽獎箱或付費隨機獎勵：否

## 三、價格與供應情況

- 價格：**免費**
- 供應國家或地區：**只選台灣**（店家資料只有台灣）

## 四、App 隱私權

| 欄位 | 填寫 |
|---|---|
| 隱私權政策網址 | `https://toastlin-spec.github.io/car-savior/privacy.html` |
| 資料收集 | **否，我們不會從此 App 收集資料** |

商店頁會顯示「**未收集資料**」。理由和 Google Play 相同：位置只在手機上計算距離、照片不上傳、「我的保險公司」只存在手機、沒有帳號、分析工具或廣告。

> App 版目前沒有設定地圖金鑰，上面的答案成立。之後如果設定了 `VITE_GOOGLE_MAPS_API_KEY_APP`，地圖和地址搜尋會把區域、輸入的地址傳給 Google，要改成收集「粗略位置」和「搜尋記錄」（用途：App 功能；不會連結到使用者身分；不用於追蹤）。
>
> Capacitor 和各外掛已經自帶隱私權清單（PrivacyInfo.xcprivacy），App 本身的程式沒有用到需要另外申報的 API。

## 五、版本資訊（1.0）

**截圖**：只要上傳 **iPhone 6.9 吋**（1320×2868），依序上傳 `store/app-store/screenshots/01`～`06`。其他尺寸 Apple 會自動縮放。App 設定為只支援 iPhone，所以不需要 iPad 截圖。

**宣傳文字**（170 字以內，之後可以隨時改，不用送審）

```
爆胎、擋風玻璃被石頭打到、車子拋錨？打開就能找附近的補胎店、玻璃修補店，和保險公司的免費道路救援專線。
```

**描述**：用 [google-play.md](google-play.md#主要商店資訊) 的「完整說明」，內容相同。

**關鍵字**（100 字以內，用半形逗號分隔、不要空格；名稱和副標題裡的字不用重複）

```
爆胎,輪胎,換胎,破胎,擋風玻璃,汽車玻璃,玻璃裂痕,拖吊,拋錨,汽車保險,修車,國道,高速公路,1968,輪胎行,汽車百貨
```

| 欄位 | 填寫 |
|---|---|
| 支援網址 | `https://toastlin-spec.github.io/car-savior/support.html` |
| 行銷網址（選填） | `https://toastlin-spec.github.io/car-savior/` |
| 版權 | `2026 你的姓名或公司名稱` |

### App 審查資訊

- **需要登入**：不勾選（不需要帳號）
- **聯絡資訊**：填你的姓名、電話、Email（Apple 審核人員有問題時聯絡用，不會公開）
- **備註**（複製貼上）：

```
車主救星幫台灣車主在車子出狀況時，找到附近的補胎店、汽車玻璃修補店，以及保險公司道路救援專線。不需要帳號。

App 的原生功能：系統定位（找附近店家、計算距離）、相機與相簿（拍下玻璃或輪胎破損，傳給店家估價）、系統分享（把照片傳給店家）、一鍵撥號、開啟地圖導航。

店家資料只有台灣。審核地點在台灣以外時，按「用我的位置」會提示改選縣市，請在首頁「選擇所在縣市」選「台北市」查看店家。

Car Savior helps drivers in Taiwan find nearby tire repair shops, windshield repair shops and roadside assistance numbers. No account is required. The shop data covers Taiwan only: outside Taiwan, please pick "台北市" (Taipei) from the county menu on the home screen to see results.
```

## 六、在 Mac 上建置並上傳

1. 取得程式碼後安裝並同步：

   ```bash
   npm ci
   ```

   ```bash
   npm run app:sync
   ```

   ```bash
   npm run app:ios
   ```

2. Xcode 左側選 **App** → **Signing & Capabilities** → Team 選你的開發者帳號（勾選 Automatically manage signing）
3. **General** 分頁：Version 填 `1.0.0`；Build 填 `1`，**之後每次上傳都要加 1**
4. 上方裝置選 **Any iOS Device (arm64)** → 選單 **Product → Archive**
5. 封存完成會開啟 Organizer → **Distribute App → App Store Connect → Upload**
6. 約 10～30 分鐘後，App Store Connect 的 **TestFlight** 會出現這個版本
   - 加密問題已在 `Info.plist` 回答（只用系統內建的 HTTPS），不會再問
   - 內部測試（最多 100 人，要加入你的 App Store Connect 團隊）不用審核，可以先自己裝來試
7. 回到 App Store 分頁 → 版本 1.0 → **建置版本** 選剛上傳的版本 → **新增以供審查** → 送出
8. 審核通常 1～3 天，結果會寄到開發者帳號的 Email

## 常見退件原因與對策

| 審核準則 | 對策 |
|---|---|
| 4.2 最低功能（只是包網頁） | 已有原生定位、相機、系統分享；備註裡已說明 |
| 2.1 App 完整性（審核人員在國外找不到店家） | 國外定位會提示改選縣市；備註裡已說明 |
| 5.1.1 權限說明不清楚 | `Info.plist` 已用中文說明定位、相機、相簿的用途 |
| 2.3 截圖與實際畫面不符 | 截圖由 App 畫面產生；畫面改版後要重拍 |
