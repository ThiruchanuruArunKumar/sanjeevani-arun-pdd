const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { performance } = require('perf_hooks');
const ExcelJS = require('exceljs');

const TARGET_URL = process.env.LOAD_TARGET_URL || 'http://127.0.0.1:5000';
const VIRTUAL_USERS = parseInt(process.env.VIRTUAL_USERS || '100', 10);
const DURATION_SECONDS = parseInt(process.env.DURATION_SECONDS || '60', 10);
const REPORT_DIR = path.join(__dirname, 'reports');
const REPORT_PATH = path.join(REPORT_DIR, 'Load_Test_Results.xlsx');

const parsedBase = new URL(TARGET_URL);
const isHttps = parsedBase.protocol === 'https:';
const clientLib = isHttps ? https : http;
const agent = new clientLib.Agent({ keepAlive: true, maxSockets: VIRTUAL_USERS + 50 });

const SCENARIOS = [
  { name: 'GET /api/health', method: 'GET', path: '/api/health', weight: 40 },
  { name: 'GET /api/departments', method: 'GET', path: '/api/departments', weight: 30 },
  { name: 'GET /api/departments/1/doctors', method: 'GET', path: '/api/departments/1/doctors', weight: 20 },
  {
    name: 'POST /api/auth/login',
    method: 'POST',
    path: '/api/auth/login',
    body: JSON.stringify({ email: 'p1@sanjeevani.com', password: 'password123' }),
    weight: 10
  }
];

function pickScenario(seq) {
  const r = seq % 100;
  let acc = 0;
  for (const s of SCENARIOS) {
    acc += s.weight;
    if (r < acc) return s;
  }
  return SCENARIOS[0];
}

function sendRequest(scenario) {
  return new Promise((resolve) => {
    const start = performance.now();
    const headers = { 'Content-Type': 'application/json' };
    if (scenario.body) headers['Content-Length'] = Buffer.byteLength(scenario.body);

    const req = clientLib.request(
      {
        hostname: parsedBase.hostname,
        port: parsedBase.port || (isHttps ? 443 : 80),
        path: `${parsedBase.pathname.replace(/\/$/, '')}${scenario.path}`,
        method: scenario.method,
        headers,
        agent,
        timeout: 15000
      },
      (res) => {
        res.on('data', () => {});
        res.on('end', () => {
          const durationMs = performance.now() - start;
          resolve({
            endpoint: scenario.name,
            method: scenario.method,
            statusCode: res.statusCode,
            success: res.statusCode >= 200 && res.statusCode < 400,
            durationMs,
            error: null
          });
        });
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('Request timeout (15000ms)'));
    });

    req.on('error', (err) => {
      const durationMs = performance.now() - start;
      resolve({
        endpoint: scenario.name,
        method: scenario.method,
        statusCode: 0,
        success: false,
        durationMs,
        error: err.message
      });
    });

    if (scenario.body) req.write(scenario.body);
    req.end();
  });
}

function percentile(sortedArr, p) {
  if (sortedArr.length === 0) return 0;
  const idx = Math.min(sortedArr.length - 1, Math.floor((p / 100) * sortedArr.length));
  return sortedArr[idx];
}

function calcStats(durations) {
  if (durations.length === 0) {
    return { min: 0, avg: 0, max: 0, p50: 0, p90: 0, p95: 0, p99: 0 };
  }
  const sorted = [...durations].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  return {
    min: sorted[0],
    avg: sum / sorted.length,
    max: sorted[sorted.length - 1],
    p50: percentile(sorted, 50),
    p90: percentile(sorted, 90),
    p95: percentile(sorted, 95),
    p99: percentile(sorted, 99)
  };
}

async function exportExcel(report) {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Sanjeevani AI QA Automation';
  workbook.created = new Date();

  const headerStyle = {
    font: { bold: true, color: { argb: 'FFFFFFFF' } },
    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } },
    alignment: { vertical: 'middle', horizontal: 'center' }
  };

  // Sheet 1: Summary
  const summarySheet = workbook.addWorksheet('Summary');
  summarySheet.columns = [
    { header: 'Metric', key: 'metric', width: 34 },
    { header: 'Value', key: 'value', width: 28 },
    { header: 'Notes', key: 'notes', width: 52 }
  ];
  summarySheet.getRow(1).eachCell((c) => Object.assign(c, headerStyle));

  const summaryRows = [
    ['Target Base URL', report.targetUrl, 'Tested backend API base URL'],
    ['Test Type', 'Baseline / Load Test', 'Steady concurrent virtual user execution'],
    ['Virtual Users (Concurrency)', report.virtualUsers, 'Simultaneous active user loops'],
    ['Configured Duration (s)', report.durationSeconds, 'Target continuous load window'],
    ['Actual Elapsed Time (s)', Number(report.elapsedSeconds.toFixed(2)), 'Wall-clock test runtime'],
    ['Started At (ISO)', report.startedAt, 'Execution start timestamp'],
    ['Completed At (ISO)', report.completedAt, 'Execution end timestamp'],
    ['Total Requests Sent', report.totalRequests, 'Completed HTTP requests in window'],
    ['Successful Requests (2xx/3xx)', report.successCount, 'HTTP 200-399 responses'],
    ['Failed Requests (4xx/5xx/Err)', report.failCount, 'HTTP >=400 or socket errors'],
    ['Error Rate (%)', Number(report.errorRate.toFixed(2)), 'Failed / Total * 100'],
    ['Throughput (Requests / sec)', Number(report.rps.toFixed(2)), 'Average RPS across test duration'],
    ['Min Response Time (ms)', Number(report.stats.min.toFixed(2)), 'Fastest response observed'],
    ['Average Response Time (ms)', Number(report.stats.avg.toFixed(2)), 'Mean response time'],
    ['Median Response Time p50 (ms)', Number(report.stats.p50.toFixed(2)), '50th percentile latency'],
    ['p90 Response Time (ms)', Number(report.stats.p90.toFixed(2)), '90th percentile latency'],
    ['p95 Response Time (ms)', Number(report.stats.p95.toFixed(2)), '95th percentile latency'],
    ['p99 Response Time (ms)', Number(report.stats.p99.toFixed(2)), '99th percentile latency'],
    ['Max Response Time (ms)', Number(report.stats.max.toFixed(2)), 'Slowest response observed']
  ];
  summaryRows.forEach(([metric, value, notes]) => summarySheet.addRow({ metric, value, notes }));

  // Sheet 2: Endpoint Breakdown
  const epSheet = workbook.addWorksheet('Endpoint Breakdown');
  epSheet.columns = [
    { header: 'Endpoint', key: 'endpoint', width: 34 },
    { header: 'Total Requests', key: 'total', width: 16 },
    { header: 'Success', key: 'success', width: 12 },
    { header: 'Failed', key: 'failed', width: 12 },
    { header: 'Error Rate (%)', key: 'errorRate', width: 15 },
    { header: 'RPS', key: 'rps', width: 12 },
    { header: 'Min (ms)', key: 'min', width: 12 },
    { header: 'Avg (ms)', key: 'avg', width: 12 },
    { header: 'p95 (ms)', key: 'p95', width: 12 },
    { header: 'Max (ms)', key: 'max', width: 12 }
  ];
  epSheet.getRow(1).eachCell((c) => Object.assign(c, headerStyle));
  for (const ep of report.endpoints) {
    epSheet.addRow({
      endpoint: ep.endpoint,
      total: ep.total,
      success: ep.success,
      failed: ep.failed,
      errorRate: Number(ep.errorRate.toFixed(2)),
      rps: Number(ep.rps.toFixed(2)),
      min: Number(ep.stats.min.toFixed(2)),
      avg: Number(ep.stats.avg.toFixed(2)),
      p95: Number(ep.stats.p95.toFixed(2)),
      max: Number(ep.stats.max.toFixed(2))
    });
  }

  // Sheet 3: Per-Second Time Series
  const tsSheet = workbook.addWorksheet('Per-Second Time Series');
  tsSheet.columns = [
    { header: 'Second', key: 'second', width: 10 },
    { header: 'Requests', key: 'requests', width: 14 },
    { header: 'Success', key: 'success', width: 12 },
    { header: 'Failed', key: 'failed', width: 12 },
    { header: 'Min (ms)', key: 'min', width: 12 },
    { header: 'Avg (ms)', key: 'avg', width: 12 },
    { header: 'Max (ms)', key: 'max', width: 12 }
  ];
  tsSheet.getRow(1).eachCell((c) => Object.assign(c, headerStyle));
  for (const row of report.timeSeries) {
    tsSheet.addRow({
      second: row.second,
      requests: row.requests,
      success: row.success,
      failed: row.failed,
      min: Number(row.min.toFixed(2)),
      avg: Number(row.avg.toFixed(2)),
      max: Number(row.max.toFixed(2))
    });
  }

  // Sheet 4: Sample Request Logs
  const logSheet = workbook.addWorksheet('Sample Request Logs');
  logSheet.columns = [
    { header: 'Seq #', key: 'seq', width: 10 },
    { header: 'Second', key: 'second', width: 10 },
    { header: 'VU ID', key: 'vu', width: 10 },
    { header: 'Endpoint', key: 'endpoint', width: 32 },
    { header: 'HTTP Status', key: 'statusCode', width: 14 },
    { header: 'Success', key: 'success', width: 10 },
    { header: 'Response Time (ms)', key: 'durationMs', width: 20 },
    { header: 'Error', key: 'error', width: 32 }
  ];
  logSheet.getRow(1).eachCell((c) => Object.assign(c, headerStyle));
  for (const sample of report.samples) {
    logSheet.addRow(sample);
  }

  await workbook.xlsx.writeFile(REPORT_PATH);
  return REPORT_PATH;
}

async function runLoadTest() {
  console.log(`Starting Baseline/Load Test against ${TARGET_URL}`);
  console.log(`Virtual Users: ${VIRTUAL_USERS} | Duration: ${DURATION_SECONDS}s`);

  const startedAt = new Date();
  const startTimeMs = performance.now();
  const endTimeMs = startTimeMs + DURATION_SECONDS * 1000;

  let seqCounter = 0;
  const allDurations = [];
  const byEndpoint = new Map();
  const bySecond = new Map();
  const samples = [];
  let successCount = 0;
  let failCount = 0;

  async function worker(vuId) {
    while (performance.now() < endTimeMs) {
      const seq = seqCounter++;
      const scenario = pickScenario(seq);
      const res = await sendRequest(scenario);
      const sec = Math.max(1, Math.min(DURATION_SECONDS, Math.ceil((performance.now() - startTimeMs) / 1000)));

      allDurations.push(res.durationMs);
      if (res.success) successCount++;
      else failCount++;

      if (!byEndpoint.has(res.endpoint)) {
        byEndpoint.set(res.endpoint, { durations: [], success: 0, failed: 0 });
      }
      const ep = byEndpoint.get(res.endpoint);
      ep.durations.push(res.durationMs);
      if (res.success) ep.success++;
      else ep.failed++;

      if (!bySecond.has(sec)) {
        bySecond.set(sec, { durations: [], success: 0, failed: 0 });
      }
      const ts = bySecond.get(sec);
      ts.durations.push(res.durationMs);
      if (res.success) ts.success++;
      else ts.failed++;

      if (samples.length < 1000 && (seq % 5 === 0 || !res.success)) {
        samples.push({
          seq: seq + 1,
          second: sec,
          vu: vuId,
          endpoint: res.endpoint,
          statusCode: res.statusCode,
          success: res.success ? 'PASS' : 'FAIL',
          durationMs: Number(res.durationMs.toFixed(2)),
          error: res.error || ''
        });
      }
    }
  }

  const workers = Array.from({ length: VIRTUAL_USERS }, (_, idx) => worker(idx + 1));
  await Promise.all(workers);

  const completedAt = new Date();
  const elapsedSeconds = (performance.now() - startTimeMs) / 1000;
  const totalRequests = successCount + failCount;
  const rps = totalRequests / elapsedSeconds;
  const errorRate = totalRequests > 0 ? (failCount / totalRequests) * 100 : 0;
  const stats = calcStats(allDurations);

  const endpoints = Array.from(byEndpoint.entries()).map(([endpoint, data]) => {
    const total = data.success + data.failed;
    return {
      endpoint,
      total,
      success: data.success,
      failed: data.failed,
      errorRate: total > 0 ? (data.failed / total) * 100 : 0,
      rps: total / elapsedSeconds,
      stats: calcStats(data.durations)
    };
  });

  const timeSeries = Array.from(bySecond.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([second, data]) => {
      const s = calcStats(data.durations);
      return {
        second,
        requests: data.success + data.failed,
        success: data.success,
        failed: data.failed,
        min: s.min,
        avg: s.avg,
        max: s.max
      };
    });

  const report = {
    targetUrl: TARGET_URL,
    virtualUsers: VIRTUAL_USERS,
    durationSeconds: DURATION_SECONDS,
    elapsedSeconds,
    startedAt: startedAt.toISOString(),
    completedAt: completedAt.toISOString(),
    totalRequests,
    successCount,
    failCount,
    errorRate,
    rps,
    stats,
    endpoints,
    timeSeries,
    samples
  };

  const outFile = await exportExcel(report);
  fs.writeFileSync(
    path.join(REPORT_DIR, 'load-summary.json'),
    JSON.stringify({
      targetUrl: report.targetUrl,
      virtualUsers: report.virtualUsers,
      durationSeconds: report.durationSeconds,
      elapsedSeconds: Number(report.elapsedSeconds.toFixed(2)),
      totalRequests: report.totalRequests,
      successCount: report.successCount,
      failCount: report.failCount,
      errorRate: Number(report.errorRate.toFixed(2)),
      rps: Number(report.rps.toFixed(2)),
      minMs: Number(report.stats.min.toFixed(2)),
      avgMs: Number(report.stats.avg.toFixed(2)),
      p95Ms: Number(report.stats.p95.toFixed(2)),
      maxMs: Number(report.stats.max.toFixed(2))
    }, null, 2),
    'utf8'
  );
  agent.destroy();

  console.log('\n=== LOAD TEST SUMMARY ===');
  console.log(`Total Requests : ${totalRequests}`);
  console.log(`Success / Fail : ${successCount} / ${failCount} (${errorRate.toFixed(2)}% error)`);
  console.log(`RPS            : ${rps.toFixed(2)} req/sec`);
  console.log(`Response Time  : Min=${stats.min.toFixed(2)}ms | Avg=${stats.avg.toFixed(2)}ms | p95=${stats.p95.toFixed(2)}ms | Max=${stats.max.toFixed(2)}ms`);
  console.log(`Excel Report   : ${outFile}`);
}

runLoadTest().catch((err) => {
  console.error('Load test failed:', err);
  process.exit(1);
});
