const fs = require('fs');
const path = require('path');

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function generateHtmlReports(results, metrics, meta, modStats, htmlDir, historyList = []) {
  fs.mkdirSync(htmlDir, { recursive: true });

  const failedRows = results
    .filter((r) => r.status === 'FAILED')
    .map(
      (r) => `
      <tr>
        <td>${esc(r.id)}</td>
        <td>${esc(r.module)}</td>
        <td>${esc(r.name)}</td>
        <td style="color:#dc2626;font-weight:600">${esc(r.failureReason)}</td>
        <td><pre style="white-space:pre-wrap;font-size:11px;max-width:380px">${esc((r.stackTrace || '').slice(0, 400))}</pre></td>
        <td>${(r.screenshots || []).map((s) => `<a href="../Screenshots/${esc(path.basename(s))}">${esc(path.basename(s))}</a>`).join('<br/>') || 'N/A'}</td>
      </tr>`
    )
    .join('');

  const allRows = results
    .map(
      (r) => `
      <tr>
        <td>${esc(r.id)}</td>
        <td>${esc(r.module)}</td>
        <td>${esc(r.name)}</td>
        <td>${esc(r.priority)}</td>
        <td><span class="badge badge-${esc(r.status.toLowerCase())}">${esc(r.status)}</span></td>
        <td>${Number((r.durationMs || 0).toFixed(1))} ms</td>
      </tr>`
    )
    .join('');

  const moduleRows = modStats
    .map(
      (m) => `
      <tr>
        <td>${esc(m.module)}</td>
        <td>${m.total}</td>
        <td>${m.executed}</td>
        <td style="color:#16a34a;font-weight:600">${m.passed}</td>
        <td style="color:#dc2626;font-weight:600">${m.failed}</td>
        <td>${m.skipped + m.blocked}</td>
        <td>${m.passRate}%</td>
      </tr>`
    )
    .join('');

  const baseCss = `
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; background: #f8fafc; color: #0f172a; }
    .container { max-width: 1280px; margin: 0 auto; padding: 28px; }
    h1, h2 { margin-top: 0; }
    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 16px; margin-bottom: 24px; }
    .card { background: #fff; padding: 18px; border-radius: 12px; border: 1px solid #e2e8f0; box-shadow: 0 1px 2px rgba(0,0,0,.04); }
    .card .label { font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: .04em; }
    .card .val { font-size: 26px; font-weight: 700; margin-top: 6px; }
    table { width: 100%; border-collapse: collapse; background: #fff; border-radius: 10px; overflow: hidden; border: 1px solid #e2e8f0; margin-bottom: 28px; }
    th, td { padding: 10px 12px; text-align: left; border-bottom: 1px solid #f1f5f9; font-size: 13px; }
    th { background: #0f766e; color: #fff; font-weight: 600; }
    .badge { padding: 3px 8px; border-radius: 999px; font-size: 11px; font-weight: 700; }
    .badge-passed { background: #dcfce7; color: #166534; }
    .badge-failed { background: #fee2e2; color: #991b1b; }
    .badge-skipped { background: #fef3c7; color: #92400e; }
    .badge-blocked { background: #e2e8f0; color: #334155; }
    nav a { margin-right: 16px; color: #0f766e; font-weight: 600; text-decoration: none; }
  `;

  const navHtml = `
    <nav style="margin-bottom:20px">
      <a href="execution-report.html">Execution Report</a>
      <a href="dashboard.html">Dashboard</a>
      <a href="trends.html">Historical Trends</a>
    </nav>`;

  const executionHtml = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"/><title>Sanjeevani AI — Android Appium E2E Execution Report</title><style>${baseCss}</style></head>
<body><div class="container">
  ${navHtml}
  <h1>Sanjeevani AI — Android Appium E2E Execution Report</h1>
  <p style="color:#475569">Build #${esc(meta.buildNumber)} | Date: ${esc(meta.executionDate)} | Device: ${esc(meta.device)} (Android ${esc(meta.androidVersion)}) | APK: ${esc(meta.apkVersion)} | Commit: ${esc(meta.gitCommit)}</p>
  <div class="cards">
    <div class="card"><div class="label">Total Cases</div><div class="val">${metrics.total}</div></div>
    <div class="card"><div class="label">Executed</div><div class="val">${metrics.executed}</div></div>
    <div class="card"><div class="label">Passed</div><div class="val" style="color:#16a34a">${metrics.passed}</div></div>
    <div class="card"><div class="label">Failed</div><div class="val" style="color:#dc2626">${metrics.failed}</div></div>
    <div class="card"><div class="label">Skipped / Blocked</div><div class="val">${metrics.skipped + metrics.blocked}</div></div>
    <div class="card"><div class="label">Pass Rate</div><div class="val">${metrics.passPercentage}%</div></div>
    <div class="card"><div class="label">Duration</div><div class="val">${(metrics.totalDurationMs / 1000).toFixed(1)}s</div></div>
  </div>
  <h2>Module Summary</h2>
  <table><thead><tr><th>Module</th><th>Total</th><th>Executed</th><th>Passed</th><th>Failed</th><th>Skipped/Blocked</th><th>Pass Rate</th></tr></thead><tbody>${moduleRows}</tbody></table>
  <h2>Failure Details</h2>
  <table><thead><tr><th>Test ID</th><th>Module</th><th>Test Name</th><th>Failure Reason</th><th>Stack Trace</th><th>Screenshots</th></tr></thead><tbody>${failedRows || '<tr><td colspan="6">No failed tests recorded.</td></tr>'}</tbody></table>
  <h2>All Test Cases (${results.length})</h2>
  <table><thead><tr><th>Test ID</th><th>Module</th><th>Test Name</th><th>Priority</th><th>Status</th><th>Duration</th></tr></thead><tbody>${allRows}</tbody></table>
</div></body></html>`;

  const dashboardHtml = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"/><title>Sanjeevani AI — QA Dashboard</title><style>${baseCss}</style></head>
<body><div class="container">
  ${navHtml}
  <h1>Sanjeevani AI Mobile QA Dashboard</h1>
  <div class="cards">
    <div class="card"><div class="label">Pass Percentage</div><div class="val" style="color:#16a34a">${metrics.passPercentage}%</div></div>
    <div class="card"><div class="label">Fail Percentage</div><div class="val" style="color:#dc2626">${metrics.failPercentage}%</div></div>
    <div class="card"><div class="label">Executed / Total</div><div class="val">${metrics.executed} / ${metrics.total}</div></div>
    <div class="card"><div class="label">Critical Failures</div><div class="val">${metrics.criticalFailed} (${metrics.criticalFailPct}%)</div></div>
  </div>
  <h2>Module Coverage Breakdown</h2>
  <table><thead><tr><th>Module</th><th>Total</th><th>Executed</th><th>Passed</th><th>Failed</th><th>Skipped/Blocked</th><th>Pass Rate</th></tr></thead><tbody>${moduleRows}</tbody></table>
</div></body></html>`;

  const trendRows = (historyList.length > 0 ? historyList : [{
    buildNumber: meta.buildNumber,
    executionDate: meta.executionDate,
    total: metrics.total,
    passed: metrics.passed,
    failed: metrics.failed,
    passPercentage: metrics.passPercentage,
    durationSec: Number((metrics.totalDurationMs / 1000).toFixed(2))
  }])
    .map((h) => `<tr><td>#${esc(h.buildNumber)}</td><td>${esc(h.executionDate)}</td><td>${h.total}</td><td>${h.passed}</td><td>${h.failed}</td><td>${h.passPercentage}%</td><td>${h.durationSec}s</td></tr>`)
    .join('');

  const trendsHtml = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"/><title>Sanjeevani AI — Historical Trends</title><style>${baseCss}</style></head>
<body><div class="container">
  ${navHtml}
  <h1>Historical Execution Trends</h1>
  <table><thead><tr><th>Build</th><th>Date</th><th>Total</th><th>Passed</th><th>Failed</th><th>Pass %</th><th>Duration</th></tr></thead><tbody>${trendRows}</tbody></table>
</div></body></html>`;

  fs.writeFileSync(path.join(htmlDir, 'execution-report.html'), executionHtml, 'utf8');
  fs.writeFileSync(path.join(htmlDir, 'dashboard.html'), dashboardHtml, 'utf8');
  fs.writeFileSync(path.join(htmlDir, 'trends.html'), trendsHtml, 'utf8');
}

module.exports = { generateHtmlReports };
