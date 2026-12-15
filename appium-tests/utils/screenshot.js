const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

async function captureFailureScreenshots(driver, testId, dirs = []) {
  const saved = [];
  for (const dir of dirs) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const safeId = testId.replace(/[^a-zA-Z0-9_-]/g, '_');

  // 1. Appium WebDriver screenshot
  if (driver) {
    try {
      const b64 = await driver.takeScreenshot();
      const buf = Buffer.from(b64, 'base64');
      for (const dir of dirs) {
        const out = path.join(dir, `${safeId}_appium.png`);
        fs.writeFileSync(out, buf);
        saved.push(out);
      }
    } catch (_) {
      // Ignore if session already crashed
    }
  }

  // 2. ADB Device screenshot fallback
  try {
    if (dirs.length > 0) {
      const raw = execSync('adb exec-out screencap -p', { maxBuffer: 25 * 1024 * 1024, timeout: 8000 });
      if (raw && raw.length > 100) {
        for (const dir of dirs) {
          const out = path.join(dir, `${safeId}_device.png`);
          fs.writeFileSync(out, raw);
          saved.push(out);
        }
      }
    }
  } catch (_) {
    // Ignore when no ADB device is attached
  }

  return saved;
}

module.exports = { captureFailureScreenshots };
