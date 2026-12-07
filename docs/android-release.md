# Android 正式版（上傳 Google Play）

## 測試版和正式版的差別

| | 測試版 | 正式版 |
|---|---|---|
| 用途 | 自己和測試者直接安裝 APK | 上傳 Google Play |
| 簽章 | `android/app/debug.keystore`（公開在 repo，誰都拿得到） | **upload key**（你自己保管，存在 GitHub Secrets） |
| 建置 | Actions →「Build Android APK」，每次推到 main 自動建置 | Actions →「Build Android release」，手動執行或推 tag |
| 產出 | `app-debug.apk` | `app-release.aab`（上傳用）＋ `app-release.apk`（自己先裝來測） |

Google Play 使用「Play 應用程式簽署」：使用者下載的版本由 Google 保管的金鑰簽章，你的 upload key 只用來證明「上傳的人是你」。upload key 遺失或外洩時，可以在 Play Console 申請重設，但要等幾天。

## 一、產生 upload key（只要做一次，在你自己的電腦）

需要 `keytool`，安裝 Android Studio 就有。檔名、別名照下面打，之後就不用另外設定別名。

**Mac**（終端機）：

```bash
"/Applications/Android Studio.app/Contents/jbr/Contents/Home/bin/keytool" -genkeypair -v -keystore car-savior-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

**Windows**（PowerShell）：

```powershell
& "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe" -genkeypair -v -keystore car-savior-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

- 會先問**金鑰庫密碼**：至少 6 個字，建議用密碼管理器產生一組長密碼
- 接著問姓名、單位、城市、國家代碼（填 `TW`）：會寫進憑證，可以填英文
- 完成後資料夾裡會有 `car-savior-upload.jks`

> **一定要備份**：把 `car-savior-upload.jks` 和密碼一起存到安全的地方（密碼管理器、加密的雲端硬碟）。
> **不要**放進這個 repo、不要傳到聊天或 Email 裡。

## 二、存進 GitHub Secrets

1. 把金鑰檔轉成一串文字並複製：

   **Mac**：

   ```bash
   base64 -i car-savior-upload.jks | pbcopy
   ```

   **Windows**（PowerShell，在金鑰檔所在的資料夾執行）：

   ```powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\car-savior-upload.jks")) | Set-Clipboard
   ```

2. GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**，新增兩個：

   | Name | Secret |
   |---|---|
   | `ANDROID_UPLOAD_KEYSTORE_BASE64` | 剛剛複製的那一長串文字 |
   | `ANDROID_UPLOAD_KEYSTORE_PASSWORD` | 金鑰庫密碼 |

   別名不是 `upload` 時，再加一個 `ANDROID_UPLOAD_KEY_ALIAS`。

## 三、建置正式版

1. GitHub → **Actions → Build Android release → Run workflow**，填版本號（例如 `1.0.0`）→ Run
2. 完成後（約 5 分鐘）點進這次紀錄，最下方 **Artifacts** 下載 `car-savior-1.0.0-N-release`，解壓縮後：
   - `app-release.aab`：上傳 Google Play
   - `app-release.apk`：用 upload key 簽的 APK，可以先裝在自己手機確認正式版正常。和測試版簽章不同，**要先解除安裝測試版**
3. 也可以用 tag 觸發：在 GitHub 建立 Release，tag 填 `v1.0.0`

**版本號規則**

- 版本號（versionName）：商店上顯示，例如 `1.0.0` → 修正用 `1.0.1`、新功能用 `1.1.0`
- versionCode：自動用這個 workflow 的執行次數，每次上傳都會比上一次大（Google Play 規定）。同一次建置按「Re-run」號碼不變，不能重複上傳，要重新 Run workflow

**還沒設定 Secrets 時**：workflow 一樣會跑，但產出的是 `-UNSIGNED`（未簽章）版本，只用來確認能不能建置，不能上傳 Google Play。

## 四、第一次上傳 Google Play

1. Play Console → 你的應用程式 → **測試 → 封閉測試 → 建立版本**
2. 第一次上傳時會詢問「Play 應用程式簽署」：選 **由 Google 產生並保護應用程式簽署金鑰**（建議）
3. 上傳 `app-release.aab`，填版本說明（zh-TW），例如：

   ```
   第一個版本：找附近的補胎店、汽車玻璃修補店與道路救援專線。
   ```

4. 確認上傳金鑰：Play Console →「測試與發布 → 應用程式完整性」的**上傳金鑰憑證 SHA-256**，要和 Actions 紀錄裡「Show upload certificate」那一步印出的 SHA256 相同
5. 封閉測試的規定和其他設定見 [google-play.md](google-play.md#上架流程)
