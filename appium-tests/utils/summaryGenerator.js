const fs = require('fs');
const path = require('path');

function generateJsonAndMarkdownSummary(results, metrics, meta, jsonDir, summaryDir) {
  fs.mkdirSync(jsonDir, { recursive: true });
  fs.mkdirSync(summaryDir, { recursive: true });

  const jsonPayload = { meta, metrics, results };
  fs.writeFileSync(path.join(jsonDir, 'execution-results.json'), JSON.stringify(jsonPayload, null, 2), 'utf8');

  const passedPreview = results
    .filter((r) => r.status === 'PASSED')
    .slice(0, 25)
    .map((r) => `✓ ${r.id} - ${r.name}`)
    .join('\n');

  const failedPreview = results
    .filter((r) => r.status === 'FAILED')
    .slice(0, 25)
    .map((r) => `✗ ${r.id} - ${r.name}\nReason: ${r.failureReason}`)
    .join('\n\n');

  const skippedPreview = results
    .filter((r) => r.status === 'SKIPPED' || r.status === 'BLOCKED')
    .slice(0, 25)
    .map((r) => `- ${r.id} (${r.status})\nReason: ${r.failureReason}`)
    .join('\n\n');

  const md = `# Android Appium E2E Execution Summary

- **Build Number:** ${meta.buildNumber}
- **Execution Date:** ${meta.executionDate}
- **Git Commit:** ${meta.gitCommit}
- **Branch:** ${meta.branch}
- **APK Version:** ${meta.apkVersion}
- **Device:** ${meta.device}
- **Android Version:** ${meta.androidVersion}

## Execution Metrics

- **Total Test Cases:** ${metrics.total}
- **Executed:** ${metrics.executed}
- **Passed:** ${metrics.passed}
- **Failed:** ${metrics.failed}
- **Skipped:** ${metrics.skipped}
- **Blocked:** ${metrics.blocked}
- **Pass Percentage:** ${metrics.passPercentage}%
- **Fail Percentage:** ${metrics.failPercentage}%
- **Execution Duration:** ${(metrics.totalDurationMs / 1000).toFixed(2)}s

## PASSED TESTS
${passedPreview || 'None'}

## FAILED TESTS
${failedPreview || 'None'}

## SKIPPED / BLOCKED TESTS
${skippedPreview || 'None'}
`;

  const mdPath = path.join(summaryDir, 'summary.md');
  fs.writeFileSync(mdPath, md, 'utf8');
  return { mdPath, md };
}

module.exports = { generateJsonAndMarkdownSummary };
