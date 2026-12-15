const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');

const HEADER_STYLE = {
  font: { bold: true, color: { argb: 'FFFFFFFF' } },
  fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } },
  alignment: { vertical: 'middle', horizontal: 'center' }
};

function styleHeader(sheet) {
  sheet.getRow(1).eachCell((cell) => Object.assign(cell, HEADER_STYLE));
}

function addTestCaseColumns(sheet) {
  sheet.columns = [
    { header: 'Test ID', key: 'id', width: 18 },
    { header: 'Module', key: 'module', width: 24 },
    { header: 'Test Name', key: 'name', width: 46 },
    { header: 'Priority', key: 'priority', width: 10 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Execution Time (ms)', key: 'durationMs', width: 18 },
    { header: 'Preconditions', key: 'preconditions', width: 34 },
    { header: 'Test Steps', key: 'steps', width: 44 },
    { header: 'Test Data', key: 'testData', width: 28 },
    { header: 'Expected Result', key: 'expected', width: 38 },
    { header: 'Actual Result', key: 'actual', width: 42 },
    { header: 'Pass/Fail', key: 'passFail', width: 12 }
  ];
  styleHeader(sheet);
}

function toRowObj(r) {
  return {
    id: r.id,
    module: r.module,
    name: r.name,
    priority: r.priority,
    status: r.status,
    durationMs: Number((r.durationMs || 0).toFixed(2)),
    preconditions: r.preconditions,
    steps: r.steps,
    testData: r.testData,
    expected: r.expected,
    actual: r.actual,
    passFail: r.status === 'PASSED' ? 'PASS' : (r.status === 'FAILED' ? 'FAIL' : r.status)
  };
}

function buildModuleBreakdown(results) {
  const map = new Map();
  for (const r of results) {
    if (!map.has(r.module)) {
      map.set(r.module, { total: 0, executed: 0, passed: 0, failed: 0, skipped: 0, blocked: 0, durationMs: 0 });
    }
    const m = map.get(r.module);
    m.total++;
    m.durationMs += r.durationMs || 0;
    if (r.status === 'PASSED') { m.executed++; m.passed++; }
    else if (r.status === 'FAILED') { m.executed++; m.failed++; }
    else if (r.status === 'SKIPPED') m.skipped++;
    else if (r.status === 'BLOCKED') m.blocked++;
  }
  return Array.from(map.entries()).map(([module, m]) => ({
    module,
    ...m,
    passRate: m.executed > 0 ? Number(((m.passed / m.executed) * 100).toFixed(2)) : 0
  }));
}

async function generateAllExcelReports(results, metrics, meta, excelDir, appiumReportPath) {
  fs.mkdirSync(excelDir, { recursive: true });
  fs.mkdirSync(path.dirname(appiumReportPath), { recursive: true });

  const passedList = results.filter((r) => r.status === 'PASSED');
  const failedList = results.filter((r) => r.status === 'FAILED');
  const skippedList = results.filter((r) => r.status === 'SKIPPED' || r.status === 'BLOCKED');
  const modStats = buildModuleBreakdown(results);

  // 1. Main 7-sheet Automation_Test_Report.xlsx
  const mainWb = new ExcelJS.Workbook();
  mainWb.creator = 'Sanjeevani AI Appium E2E Framework';
  mainWb.created = new Date();

  const s1 = mainWb.addWorksheet('Executed Test Cases');
  addTestCaseColumns(s1);
  results.forEach((r) => s1.addRow(toRowObj(r)));

  const s2 = mainWb.addWorksheet('Passed Tests');
  addTestCaseColumns(s2);
  passedList.forEach((r) => s2.addRow(toRowObj(r)));

  const s3 = mainWb.addWorksheet('Failed Tests');
  s3.columns = [
    { header: 'Test ID', key: 'id', width: 18 },
    { header: 'Module', key: 'module', width: 24 },
    { header: 'Test Name', key: 'name', width: 44 },
    { header: 'Priority', key: 'priority', width: 10 },
    { header: 'Failure Reason', key: 'failureReason', width: 46 },
    { header: 'Screenshots', key: 'screenshots', width: 40 },
    { header: 'Execution Time (ms)', key: 'durationMs', width: 18 }
  ];
  styleHeader(s3);
  failedList.forEach((r) => s3.addRow({
    id: r.id,
    module: r.module,
    name: r.name,
    priority: r.priority,
    failureReason: r.failureReason,
    screenshots: (r.screenshots || []).join('; '),
    durationMs: Number((r.durationMs || 0).toFixed(2))
  }));

  const s4 = mainWb.addWorksheet('Skipped Tests');
  addTestCaseColumns(s4);
  skippedList.forEach((r) => s4.addRow(toRowObj(r)));

  const s5 = mainWb.addWorksheet('Execution Metrics');
  s5.columns = [
    { header: 'Metric', key: 'metric', width: 32 },
    { header: 'Value', key: 'value', width: 36 }
  ];
  styleHeader(s5);
  [
    ['Build Number', meta.buildNumber],
    ['Execution Date', meta.executionDate],
    ['Git Commit', meta.gitCommit],
    ['Branch', meta.branch],
    ['Device', meta.device],
    ['Android Version', meta.androidVersion],
    ['APK Version', meta.apkVersion],
    ['Total Test Cases', metrics.total],
    ['Executed', metrics.executed],
    ['Passed', metrics.passed],
    ['Failed', metrics.failed],
    ['Skipped', metrics.skipped],
    ['Blocked', metrics.blocked],
    ['Pass Percentage (%)', metrics.passPercentage],
    ['Fail Percentage (%)', metrics.failPercentage],
    ['Execution Duration (s)', Number((metrics.totalDurationMs / 1000).toFixed(2))]
  ].forEach(([metric, value]) => s5.addRow({ metric, value }));

  const s6 = mainWb.addWorksheet('Defect Summary');
  s6.columns = [
    { header: 'Defect / Test ID', key: 'id', width: 18 },
    { header: 'Module', key: 'module', width: 24 },
    { header: 'Severity / Priority', key: 'priority', width: 18 },
    { header: 'Summary', key: 'name', width: 44 },
    { header: 'Root Cause / Failure Reason', key: 'reason', width: 52 }
  ];
  styleHeader(s6);
  failedList.forEach((r) => s6.addRow({
    id: r.id,
    module: r.module,
    priority: r.priority,
    name: r.name,
    reason: r.failureReason
  }));

  const s7 = mainWb.addWorksheet('Pass Rate Summary');
  s7.columns = [
    { header: 'Module', key: 'module', width: 26 },
    { header: 'Total', key: 'total', width: 10 },
    { header: 'Executed', key: 'executed', width: 12 },
    { header: 'Passed', key: 'passed', width: 10 },
    { header: 'Failed', key: 'failed', width: 10 },
    { header: 'Skipped', key: 'skipped', width: 10 },
    { header: 'Blocked', key: 'blocked', width: 10 },
    { header: 'Pass Rate (%)', key: 'passRate', width: 15 },
    { header: 'Duration (ms)', key: 'durationMs', width: 16 }
  ];
  styleHeader(s7);
  modStats.forEach((m) => s7.addRow({ ...m, durationMs: Number(m.durationMs.toFixed(2)) }));

  const mainPath = path.join(excelDir, 'Automation_Test_Report.xlsx');
  await mainWb.xlsx.writeFile(mainPath);
  await mainWb.xlsx.writeFile(appiumReportPath);

  // 2. Passed_Test_Cases.xlsx
  const passWb = new ExcelJS.Workbook();
  const ps = passWb.addWorksheet('Passed Test Cases');
  addTestCaseColumns(ps);
  passedList.forEach((r) => ps.addRow(toRowObj(r)));
  await passWb.xlsx.writeFile(path.join(excelDir, 'Passed_Test_Cases.xlsx'));

  // 3. Failed_Test_Cases.xlsx
  const failWb = new ExcelJS.Workbook();
  const fsSheet = failWb.addWorksheet('Failed Test Cases');
  addTestCaseColumns(fsSheet);
  failedList.forEach((r) => fsSheet.addRow(toRowObj(r)));
  await failWb.xlsx.writeFile(path.join(excelDir, 'Failed_Test_Cases.xlsx'));

  // 4. Execution_Summary.xlsx
  const sumWb = new ExcelJS.Workbook();
  const sumS1 = sumWb.addWorksheet('Summary');
  sumS1.columns = [
    { header: 'Metric', key: 'metric', width: 32 },
    { header: 'Value', key: 'value', width: 36 }
  ];
  styleHeader(sumS1);
  [
    ['Total Test Cases', metrics.total],
    ['Executed', metrics.executed],
    ['Passed', metrics.passed],
    ['Failed', metrics.failed],
    ['Skipped', metrics.skipped],
    ['Blocked', metrics.blocked],
    ['Pass Percentage (%)', metrics.passPercentage],
    ['Execution Duration (s)', Number((metrics.totalDurationMs / 1000).toFixed(2))]
  ].forEach(([metric, value]) => sumS1.addRow({ metric, value }));

  const sumS2 = sumWb.addWorksheet('Module Pass Rate');
  sumS2.columns = s7.columns.map((c) => ({ header: c.header, key: c.key, width: c.width }));
  styleHeader(sumS2);
  modStats.forEach((m) => sumS2.addRow({ ...m, durationMs: Number(m.durationMs.toFixed(2)) }));
  await sumWb.xlsx.writeFile(path.join(excelDir, 'Execution_Summary.xlsx'));

  return { mainPath, appiumReportPath, modStats };
}

module.exports = { generateAllExcelReports, buildModuleBreakdown };
