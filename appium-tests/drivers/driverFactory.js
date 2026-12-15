const http = require('http');
const { execSync } = require('child_process');
const { remote } = require('webdriverio');
const config = require('../config/appium.config');

function checkAppiumHealth(host = config.appium.hostname, port = config.appium.port) {
  return new Promise((resolve) => {
    const req = http.get(
      { hostname: host, port, path: '/status', timeout: 4000 },
      (res) => {
        let body = '';
        res.on('data', (d) => (body += d));
        res.on('end', () => {
          try {
            const parsed = JSON.parse(body);
            resolve({ healthy: res.statusCode === 200 && Boolean(parsed.value?.ready), details: parsed });
          } catch {
            resolve({ healthy: false, details: body });
          }
        });
      }
    );
    req.on('error', (err) => resolve({ healthy: false, error: err.message }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ healthy: false, error: 'Timeout checking Appium /status' });
    });
  });
}

function getConnectedAndroidDevices() {
  try {
    const out = execSync('adb devices', { encoding: 'utf8', timeout: 5000 });
    return out
      .split(/\r?\n/)
      .slice(1)
      .map((l) => l.trim())
      .filter((l) => l && /\tdevice$/.test(l))
      .map((l) => l.split('\t')[0]);
  } catch {
    return [];
  }
}

function collectDeviceLogcat(lines = 250) {
  try {
    return execSync(`adb logcat -d -t ${lines}`, { encoding: 'utf8', timeout: 8000, maxBuffer: 5 * 1024 * 1024 });
  } catch (err) {
    return `Unable to collect adb logcat: ${err.message}`;
  }
}

async function createAndroidDriver(workerIndex = 0) {
  const devices = getConnectedAndroidDevices();
  const targetUdid = config.capabilities['appium:udid'] || devices[workerIndex] || devices[0];
  const systemPort = 8200 + workerIndex;

  const caps = { ...config.capabilities, 'appium:systemPort': systemPort };
  if (targetUdid) {
    caps['appium:udid'] = targetUdid;
    caps['appium:deviceName'] = targetUdid;
  } else {
    delete caps['appium:udid'];
  }

  return remote({
    hostname: config.appium.hostname,
    port: config.appium.port,
    path: config.appium.path,
    logLevel: config.appium.logLevel,
    capabilities: caps
  });
}

module.exports = {
  checkAppiumHealth,
  getConnectedAndroidDevices,
  collectDeviceLogcat,
  createAndroidDriver
};
