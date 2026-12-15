# Sanjeevani AI — Android Appium E2E Automation Framework

Enterprise-grade Appium E2E automation suite for `sanjeevani_mobile` (`com.sanjeevani.ai.sanjeevani_mobile`), featuring Page Object Model (POM), 520 structured test cases across 20 modules, retry & parallel execution, failure screenshots/logcat capture, Excel/HTML/JSON/Markdown reporting, and GitHub Actions CI/CD with GitHub Pages archiving.

## Folder Structure

```
appium-tests/
├── config/appium.config.js         # Capabilities, Appium server & thresholds
├── data/testCatalog.js             # 520 executable test cases (20 modules)
├── drivers/driverFactory.js        # WebdriverIO Android session + ADB/health helpers
├── listeners/testListener.js       # Pass/Fail/Skip/Blocked + screenshot/logcat hooks
├── logs/                           # Execution log files
├── pages/                          # Page Object Model (Login, Register, Dashboards)
├── reports/Appium_E2E_Test_Report.xlsx
├── resources/test-users.json       # Seeded & test account fixtures
├── runners/parallelRunner.js       # Parallel & retry executor + report orchestration
├── screenshots/                    # Failure screenshots
├── tests/mobile-e2e-test.js        # Entry point
└── utils/                          # Logger, retry, screenshot, Excel/HTML/JSON/MD generators
```

## Local Execution Guide

1. **Build the Android Debug APK**:
   ```powershell
   cd sanjeevani_mobile
   flutter build apk --debug
   ```
2. **Connect a phone (USB Debugging) or start an Android Emulator**, then verify:
   ```powershell
   adb devices
   ```
3. **Install dependencies & start Appium Server**:
   ```powershell
   cd appium-tests
   npm install
   npx appium --port 4723 --relaxed-security
   ```
4. **Run the Appium E2E Suite** (in a second terminal):
   ```powershell
   cd appium-tests
   npm test
   ```
   To validate the 520-case catalog and report pipeline without an attached device/emulator:
   ```powershell
   npm run test:validate
   ```

## CI/CD Execution Guide (GitHub Actions)

Workflows in `.github/workflows/`:
- `android-e2e.yml`: Runs on `push`, `pull_request`, `workflow_dispatch`, and nightly `schedule`. Automatically builds the Flutter APK, boots an Android Emulator (API 34), installs the APK, starts Appium, executes the 520-case suite, generates `Test Results/`, uploads 30-day artifacts, publishes `$GITHUB_STEP_SUMMARY`, and deploys to GitHub Pages (`reports/latest/` + `reports/history/build-<run_number>/`).
- `deploy-reports.yml`: Reusable/manual GitHub Pages deployment & history archiver.

## Repository Configuration Guide

1. In GitHub Repository **Settings → Pages**, set **Source** to **Deploy from a branch** (`gh-pages` / `/ (root)`).
2. Ensure **Settings → Actions → General → Workflow permissions** is set to **Read and write permissions** so the workflow can push to `gh-pages` and publish summaries.
3. Live report URL after first CI run:
   `https://<github-username>.github.io/<repository-name>/reports/latest/execution-report.html`

## Troubleshooting Guide

- **Appium `/status` fails**: Ensure `appium-uiautomator2-driver` is installed (`npx appium driver list --installed`) and port `4723` is free.
- **No device found**: Run `adb kill-server && adb start-server && adb devices` and accept the USB debugging prompt.
- **Emulator slow in CI**: Hardware acceleration (`KVM` on Linux runners) is enabled in `.github/workflows/android-e2e.yml`.
