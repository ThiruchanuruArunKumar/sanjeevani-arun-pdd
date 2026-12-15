const fs = require('fs');
const path = require('path');

class Logger {
  constructor(logDirs = []) {
    this.logDirs = logDirs;
    this.lines = [];
    for (const dir of this.logDirs) {
      fs.mkdirSync(dir, { recursive: true });
    }
    this.filePaths = this.logDirs.map((d) => path.join(d, `appium-execution-${Date.now()}.log`));
  }

  _write(level, msg) {
    const entry = `[${new Date().toISOString()}] [${level}] ${msg}`;
    this.lines.push(entry);
    for (const fp of this.filePaths) {
      fs.appendFileSync(fp, entry + '\n', 'utf8');
    }
  }

  info(msg) {
    this._write('INFO', msg);
  }

  warn(msg) {
    this._write('WARN', msg);
  }

  error(msg) {
    this._write('ERROR', msg);
  }

  getAllLogs() {
    return this.lines.join('\n');
  }
}

module.exports = { Logger };
