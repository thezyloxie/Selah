# Selah Global App Store Release Guide (`org.selah.devotional`)

This project is pre-configured with PWA compliance, offline caching, Capacitor configuration (`capacitor.config.json`), native `android/` and `ios/` projects, lockfiles (`package-lock.json`, `ios/App/CapApp-SPM/Package.resolved`), Digital Asset Links (`/.well-known/assetlinks.json`), Apple Universal Links (`/.well-known/apple-app-site-association`), Privacy Policy (`/privacy.html`), Terms (`/terms.html`), and in-app Account Deletion.

## 1. Google Play Store & Verified APK Distribution
Option A — **Capacitor Native Android Build (`.aab` for Play Store, signed `.apk` for APK websites)**:
```bash
npm ci
npm run build
npx cap sync android
npx cap open android
```
- To generate or refresh Gradle dependency locks locally: `cd android && ./gradlew dependencies --write-locks`.
- In Android Studio: **Build > Generate Signed Bundle / APK** -> select **Android App Bundle (.aab)** for Google Play Store or **APK** (release keystore) for safe APK distribution portals.
- Verify APK checksum before publishing: `shasum -a 256 app-release.apk`.

Option B — **Google Play Trusted Web Activity (Bubblewrap)**:
```bash
npx @bubblewrap/cli init --manifest=https://<your-production-domain>/manifest.webmanifest
npx @bubblewrap/cli build
```
- Copy your Play App Signing SHA-256 fingerprint into `public/.well-known/assetlinks.json`.

## 2. Apple App Store (iOS)
```bash
npm run build
npm install @capacitor/ios
npx cap add ios
npx cap sync ios
npx cap open ios
```
- In Xcode: set Bundle Identifier to `org.selah.devotional`, enable **Sign in with Apple** capability, update `public/.well-known/apple-app-site-association` with your Apple Team ID, and upload via **Product > Archive**.
- Ensure Apple & Phone Sign-In are enabled in Firebase Console (`gen-lang-client-0273671947` -> Authentication -> Sign-in method).

## 3. Microsoft Store, Samsung Galaxy Store, Amazon Appstore & Huawei AppGallery
- **Microsoft Store**: Package the live HTTPS URL via [PWABuilder](https://www.pwabuilder.com/) as an MSIX package.
- **Samsung Galaxy Store / Amazon Appstore / Huawei AppGallery**: Upload the signed `.apk` / `.aab` generated in Step 1.
- **Store Compliance URLs**:
  - Privacy Policy: `https://<your-production-domain>/privacy.html`
  - Terms of Service: `https://<your-production-domain>/terms.html`
  - In-App Account Deletion: Available in `Journal -> Security & App Readiness`.

## 4. Automated GitHub Actions APK & iOS IPA Builds
Once this repository is saved to GitHub (via AI Studio's **Save to GitHub** or `git push`), `.github/workflows/mobile-builds.yml` automatically compiles:
- **Android `.apk`**: Built on `ubuntu-latest` (`selah-android-debug.apk` & `selah-android-release-unsigned.apk` under workflow artifacts).
- **iOS `.ipa`**: Built on `macos-latest` (`selah-ios-unsigned.ipa` under workflow artifacts; re-sign or archive in Xcode with your Apple Developer Team ID for App Store Connect).
- Tagging a release (`git tag v1.0.0 && git push --tags`) publishes both `.apk` and `.ipa` directly to **GitHub Releases**.

