const DeviceService = require('../services/DeviceService');
const { executeQuery, executeTransaction } = require('../config/database');

class DeviceServiceImpl extends DeviceService {
  async saveCompatibleDevices(devices) {
    if (!Array.isArray(devices) || devices.length === 0) {
      return { inserted: 0, total: 0 };
    }

    // 规范化与去重
    const normalized = devices
      .map(d => ({
        os: (d.os || '').toLowerCase(),
        brand: (d.brand || '').trim(),
        name: (d.name || '').trim()
      }))
      .filter(d => d.os && d.brand && d.name);

    if (normalized.length === 0) {
      return { inserted: 0, total: 0 };
    }

    // 批量插入，避免重复使用唯一索引 (os, brand, name)
    const values = normalized.map(d => [d.os, d.brand, d.name]);

    const sql = 'INSERT IGNORE INTO `compatible_devices` (`os`, `brand`, `name`) VALUES ?';
    const result = await executeQuery(sql, [values]);
    // mysql2 在 INSERT IGNORE 时返回 affectedRows，但被忽略的不会计入。这里估算：
    const inserted = result.affectedRows != null ? result.affectedRows : 0;
    return { inserted, total: normalized.length };
  }

  async getAllCompatibleDevices() {
    const rows = await executeQuery('SELECT `id`, `os`, `brand`, `name`, `created_at`, `updated_at` FROM `compatible_devices` ORDER BY `brand`, `name`');
    return rows;
  }
}

module.exports = DeviceServiceImpl; 