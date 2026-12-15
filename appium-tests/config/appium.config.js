const path = require('path');

const APPIUM_DIR = path.resolve(__dirname, '..');
const ROOT_DIR = path.resolve(__dirname, '..', '..');

const IS_CI = process.env.CI === 'true';
const APK_PREINSTALLED = process.env.ANDROID_APK_ALREADY_INSTALLED === 'true';

module.exports = {
  appium: {
    hostname: process.env.APPIUM_HOST || '127.0.0.1',
    port: parseInt(process.env.APPIUM_PORT || '4723', 10),
    path: '/',
    logLevel: process.env.APPIUM_LOG_LEVEL || 'error'
  },
  capabilities: {
    platformName: 'Android',
    'appium:automationName': 'UiAutomator2',
    'appium:deviceName': process.env.ANDROID_DEVICE_NAME || 'Android Device',
    'appium:udid': process.env.ANDROID_UDID || undefined,
    ...((IS_CI && !APK_PREINSTALLED) ? { 'appium:app': process.env.ANDROID_APK_PATH || path.join(ROOT_DIR, 'sanjeevani_mobile', 'build', 'app', 'outputs', 'flutter-apk', 'app-debug.apk') } : {}),
    'appium:appPackage': 'com.sanjeevani.ai.sanjeevani_mobile',
    'appium:appActivity': '.MainActivity',
    'appium:autoGrantPermissions': true,
    'appium:noReset': !IS_CI || APK_PREINSTALLED,
    'appium:skipServerInstallation': !IS_CI,
    'appium:fullReset': false,
    'appium:newCommandTimeout': 180,
    'appium:adbExecTimeout': 60000,
    'appium:uiautomator2ServerInstallTimeout': 120000,
    'appium:uiautomator2ServerLaunchTimeout': 60000
  },
  execution: {
    parallelWorkers: parseInt(process.env.APPIUM_WORKERS || '1', 10),
    maxRetries: parseInt(process.env.APPIUM_RETRIES || '1', 10),
    commandTimeoutMs: 15000,
    passThresholdPct: 95,
    criticalFailThresholdPct: 5
  },
  paths: {
    rootDir: ROOT_DIR,
    appiumDir: APPIUM_DIR,
    testResultsDir: path.join(ROOT_DIR, 'Test Results'),
    screenshotsDir: path.join(APPIUM_DIR, 'screenshots'),
    logsDir: path.join(APPIUM_DIR, 'logs'),
    reportsDir: path.join(APPIUM_DIR, 'reports')
  }
};
