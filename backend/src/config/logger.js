const log4js = require('log4js');
const path = require('path');
const fs = require('fs');

const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

log4js.configure({
  appenders: {
    console: {
      type: 'console',
      layout: {
        type: 'pattern',
        pattern: '%[%d{yyyy-MM-dd hh:mm:ss.SSS} [%p] %c - %m%]'
      }
    },
    file: {
      type: 'dateFile',
      filename: path.join(logsDir, 'app.log'),
      pattern: '-yyyy-MM-dd',
      alwaysIncludePattern: true,
      keepFileExt: true,
      compress: true,
      backups: 5,
      layout: {
        type: 'pattern',
        pattern: '%d{yyyy-MM-dd hh:mm:ss.SSS} [%p] %c - %m'
      }
    },
    errorFile: {
      type: 'dateFile',
      filename: path.join(logsDir, 'error.log'),
      pattern: '-yyyy-MM-dd',
      alwaysIncludePattern: true,
      keepFileExt: true,
      compress: true,
      backups: 5,
      layout: {
        type: 'pattern',
        pattern: '%d{yyyy-MM-dd hh:mm:ss.SSS} [%p] %c - %m'
      }
    },
    syncFile: {
      type: 'dateFile',
      filename: path.join(logsDir, 'sync.log'),
      pattern: '-yyyy-MM-dd',
      alwaysIncludePattern: true,
      keepFileExt: true,
      compress: true,
      backups: 5,
      layout: {
        type: 'pattern',
        pattern: '%d{yyyy-MM-dd hh:mm:ss.SSS} [%p] %c - %m'
      }
    }
  },
  categories: {
    default: {
      appenders: ['console', 'file'],
      level: 'info'
    },
    error: {
      appenders: ['console', 'errorFile'],
      level: 'error'
    },
    sync: {
      appenders: ['console', 'syncFile'],
      level: 'info'
    }
  }
});

function getLogger(category = 'default') {
  return log4js.getLogger(category);
}

module.exports = { getLogger };

