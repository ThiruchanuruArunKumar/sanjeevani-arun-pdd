const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');

async function generateSeleniumExcelReport(results, meta, outPath) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Sanjeevani AI Selenium E2E Suite';
  workbook.created = new Date();

  const headerStyle = {
    font: { bold: true, color: { argb: 'FFFFFFFF' } },
    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } },
    alignment: { vertical: 'middle', horizontal: 'center' }
  };

  const total = results.length;
  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  const skipped = results.filter((r) => r.status === 'SKIP').length;
  const passRate = total > 0 ? Number(((passed / total) * 100).toFixed(2)) : 0;

  // Sheet 1: Summary
  const summary = workbook.addWorksheet('Summary');
  summary.columns = [
    { header: 'Metric', key: 'metric', width: 32 },
    { header: 'Value', key: 'value', width: 34 },
    { header: 'Description', key: 'desc', width: 50 }
  ];
  summary.getRow(1).eachCell((c) => Object.assign(c, headerStyle));

  [
    ['Application', 'Sanjeevani AI Web Frontend (React + Vite)', 'Target web application under test'],
    ['Frontend URL', meta.baseUrl, 'Base URL tested by Selenium WebDriver'],
    ['Browser / Driver', meta.browser, 'Headless Chrome via Selenium WebDriver 4'],
    ['Started At', meta.startedAt, 'Execution start timestamp (ISO)'],
    ['Completed At', meta.completedAt, 'Execution end timestamp (ISO)'],
    ['Total Duration (s)', Number(meta.durationSeconds.toFixed(2)), 'Total suite execution duration'],
    ['Total Test Cases', total, 'Minimum requirement: 300 test cases'],
    ['Passed', passed, 'Test cases passed'],
    ['Failed', failed, 'Test cases failed'],
    ['Skipped', skipped, 'Test cases skipped'],
    ['Pass Rate (%)', passRate, '(Passed / Total) * 100']
  ].forEach(([metric, value, desc]) => summary.addRow({ metric, value, desc }));

  // Sheet 2: Module Breakdown
  const modSheet = workbook.addWorksheet('Module Breakdown');
  modSheet.columns = [
    { header: 'Module', key: 'module', width: 28 },
    { header: 'Total', key: 'total', width: 12 },
    { header: 'Passed', key: 'passed', width: 12 },
    { header: 'Failed', key: 'failed', width: 12 },
    { header: 'Pass Rate (%)', key: 'passRate', width: 15 },
    { header: 'Total Time (ms)', key: 'timeMs', width: 18 }
  ];
  modSheet.getRow(1).eachCell((c) => Object.assign(c, headerStyle));

  const modMap = new Map();
  for (const r of results) {
    if (!modMap.has(r.module)) {
      modMap.set(r.module, { total: 0, passed: 0, failed: 0, timeMs: 0 });
    }
    const m = modMap.get(r.module);
    m.total++;
    if (r.status === 'PASS') m.passed++;
    else if (r.status === 'FAIL') m.failed++;
    m.timeMs += r.durationMs;
  }
  for (const [module, m] of modMap.entries()) {
    modSheet.addRow({
      module,
      total: m.total,
      passed: m.passed,
      failed: m.failed,
      passRate: m.total > 0 ? Number(((m.passed / m.total) * 100).toFixed(2)) : 0,
      timeMs: Number(m.timeMs.toFixed(2))
    });
  }

  // Sheet 3: Test Details
  const details = workbook.addWorksheet('Test Details');
  details.columns = [
    { header: 'Test Case ID', key: 'id', width: 18 },
    { header: 'Module', key: 'module', width: 24 },
    { header: 'Test Name', key: 'name', width: 42 },
    { header: 'Priority', key: 'priority', width: 12 },
    { header: 'Preconditions', key: 'preconditions', width: 32 },
    { header: 'Test Steps', key: 'steps', width: 46 },
    { header: 'Test Data', key: 'testData', width: 32 },
    { header: 'Expected Result', key: 'expected', width: 38 },
    { header: 'Actual Result', key: 'actual', width: 42 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Execution Time (ms)', key: 'durationMs', width: 18 }
  ];
  details.getRow(1).eachCell((c) => Object.assign(c, headerStyle));

  for (const r of results) {
    const row = details.addRow({
      ...r,
      durationMs: Number(r.durationMs.toFixed(2))
    });
    const statusCell = row.getCell('status');
    statusCell.font = { bold: true, color: { argb: r.status === 'PASS' ? 'FF15803D' : 'FFB91C1C' } };
  }

  // Sheet 4: Failed Tests
  const failedSheet = workbook.addWorksheet('Failed Tests');
  failedSheet.columns = [
    { header: 'Test Case ID', key: 'id', width: 18 },
    { header: 'Module', key: 'module', width: 24 },
    { header: 'Test Name', key: 'name', width: 42 },
    { header: 'Expected Result', key: 'expected', width: 38 },
    { header: 'Actual Result', key: 'actual', width: 52 },
    { header: 'Execution Time (ms)', key: 'durationMs', width: 18 }
  ];
  failedSheet.getRow(1).eachCell((c) => Object.assign(c, headerStyle));
  for (const r of results.filter((x) => x.status === 'FAIL')) {
    failedSheet.addRow({
      id: r.id,
      module: r.module,
      name: r.name,
      expected: r.expected,
      actual: r.actual,
      durationMs: Number(r.durationMs.toFixed(2))
    });
  }

  await workbook.xlsx.writeFile(outPath);
  return { total, passed, failed, skipped, passRate, outPath };
}

module.exports = { generateSeleniumExcelReport };
