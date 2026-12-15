const { captureFailureScreenshots } = require('../utils/screenshot');
const { collectDeviceLogcat } = require('../drivers/driverFactory');

class TestListener {
  constructor(logger, screenshotDirs = []) {
    this.logger = logger;
    this.screenshotDirs = screenshotDirs;
    this.results = [];
  }

  onTestStart(tc) {
    this.logger.info(`START ${tc.id} [${tc.module}] - ${tc.name}`);
  }

  onTestPass(tc, durationMs, actualResult) {
    this.logger.info(`PASS  ${tc.id} (${durationMs.toFixed(1)}ms)`);
    this.results.push({
      ...tc,
      status: 'PASSED',
      actual: actualResult || tc.expected,
      durationMs,
      failureReason: '',
      stackTrace: '',
      screenshots: [],
      deviceLogSnippet: ''
    });
  }

  async onTestFail(tc, durationMs, err, driver) {
    this.logger.error(`FAIL  ${tc.id} (${durationMs.toFixed(1)}ms): ${err.message}`);
    const screenshots = await captureFailureScreenshots(driver, tc.id, this.screenshotDirs);
    const deviceLogSnippet = driver ? collectDeviceLogcat(80) : '';
    this.results.push({
      ...tc,
      status: 'FAILED',
      actual: `Failed: ${err.message}`,
      durationMs,
      failureReason: err.message,
      stackTrace: err.stack || String(err),
      screenshots,
      deviceLogSnippet
    });
  }

  onTestSkip(tc, reason) {
    this.logger.warn(`SKIP  ${tc.id}: ${reason}`);
    this.results.push({
      ...tc,
      status: 'SKIPPED',
      actual: reason,
      durationMs: 0,
      failureReason: reason,
      stackTrace: '',
      screenshots: [],
      deviceLogSnippet: ''
    });
  }

  onTestBlocked(tc, reason) {
    this.logger.warn(`BLOCKED ${tc.id}: ${reason}`);
    this.results.push({
      ...tc,
      status: 'BLOCKED',
      actual: reason,
      durationMs: 0,
      failureReason: reason,
      stackTrace: '',
      screenshots: [],
      deviceLogSnippet: ''
    });
  }

  getMetrics(totalDurationMs) {
    const total = this.results.length;
    const passed = this.results.filter((r) => r.status === 'PASSED').length;
    const failed = this.results.filter((r) => r.status === 'FAILED').length;
    const skipped = this.results.filter((r) => r.status === 'SKIPPED').length;
    const blocked = this.results.filter((r) => r.status === 'BLOCKED').length;
    const executed = passed + failed;
    const criticalFailed = this.results.filter((r) => r.status === 'FAILED' && r.critical).length;
    const criticalTotal = this.results.filter((r) => r.critical).length;

    const passPercentage = executed > 0 ? Number(((passed / executed) * 100).toFixed(2)) : 0;
    const failPercentage = executed > 0 ? Number(((failed / executed) * 100).toFixed(2)) : 0;
    const criticalFailPct = criticalTotal > 0 ? Number(((criticalFailed / criticalTotal) * 100).toFixed(2)) : 0;

    return {
      total,
      executed,
      passed,
      failed,
      skipped,
      blocked,
      passPercentage,
      failPercentage,
      criticalFailed,
      criticalFailPct,
      totalDurationMs
    };
  }
}

module.exports = { TestListener };
