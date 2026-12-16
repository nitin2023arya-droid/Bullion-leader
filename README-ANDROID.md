# Billion Ledger — Android APK build (phone + GitHub Actions)

This package wraps the supplied HTML/CSS/Vanilla-JavaScript ledger in Capacitor. The original accounting modules are kept in `www/js` and the original styles are kept in `www/css`.

## What is included

- Offline app assets bundled into the APK (no internet connection required at runtime).
- Capacitor Android project generated automatically by GitHub Actions.
- Android customer statement PDF creation using the locally bundled `html2pdf.js` package, followed by the Android share sheet.
- JSON backup export through the Android share sheet. Choose a file manager/cloud drive or another destination in the share sheet to save a copy.
- JSON restore continues to use the existing file input and FileReader flow.
- Chrome's original print and download behavior remains as the non-Android fallback.

## Build from an Android phone

### Easiest upload method (upload only one ZIP)

1. Create an **empty** GitHub repository.
2. In the repository, use **Add file → Upload files** and upload this complete ZIP as `Billion-Ledger-Android-GitHub-Actions.zip` (do not extract it first).
3. In GitHub choose **Add file → Create new file**. Name the new file exactly `.github/workflows/android.yml`.
4. Open `GITHUB-WORKFLOW-COPY.txt` from the extracted download on your phone, copy its entire contents, and paste them into the GitHub editor. Commit the new file to `main`.
5. Open **Actions** and run **Build Billion Ledger APK**. The workflow automatically extracts the uploaded ZIP and builds the app.

### Alternative: upload the extracted project

1. Extract this ZIP on your phone and upload all its contents to the repository root, preserving the folders (including `.github/workflows`).
2. Commit the files to `main`. The workflow starts automatically.

1. Download and extract this ZIP on your phone. Keep the folder structure intact.
2. Open https://github.com and sign in.
3. Create a **new empty repository** named `billion-ledger-android`. Do not initialize it with a README or license.
4. Open the repository in Chrome. If necessary, use Chrome's menu and enable **Desktop site**.
5. Upload the contents of the extracted `billion-ledger-android` folder to the repository root. Upload the `.github` folder too; it contains the required workflow. Make sure `.github/workflows/android.yml` is present in GitHub.
6. Commit the uploaded files to the `main` branch.
7. Open the repository's **Actions** tab. If GitHub asks to enable workflows, enable them.
8. Open **Build Billion Ledger APK** and watch the running job. The first build may take several minutes.
9. When the run is green, open that run, scroll to **Artifacts**, and download **Billion-Ledger-APK**.
10. Extract the downloaded artifact ZIP and install `app-debug.apk`. Android may ask you to allow installation from that browser or file manager.

## Later builds

Whenever you change and commit code to `main` or `master`, GitHub Actions builds another APK. You can also start a build manually from Actions → Build Billion Ledger APK → Run workflow.

## Important app identity

The Android application ID is `com.billion.ledger` in `capacitor.config.json`. Keep it unchanged for future updates to the same installed app. If you change it after installation, Android treats it as a different app.

## Data and backup safety

The app still stores ledger data in the WebView's localStorage, preserving the existing data model. Normal app updates should retain app data, but uninstalling the app or clearing its storage can erase it. Export JSON backups regularly and verify that you can import a backup before relying on this APK for live business records.

## Before using with live accounts

Test with sample customers first. Verify stock, cash, sauda, round-off, customer balances, PDF output, JSON export and JSON import on the actual Android phone. Compare statements against Chrome. PDF layout can differ slightly from Chrome printing because Android PDF is rendered from the statement HTML.

## Notes

- The APK produced by this workflow is a **debug APK** for personal testing/installation, not a signed Play Store release.
- GitHub Actions needs internet access during compilation to download npm packages and Android build tools. The installed ledger itself runs offline.
- The `android/` folder is generated during the workflow and is intentionally not included in this source package.
