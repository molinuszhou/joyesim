const PackageSyncService = require('../services/PackageSyncService');
const { getLogger } = require('../config/logger');

/**
 * 套餐同步控制器
 * 提供手动触发套餐同步的API接口
 */
class PackageSyncController {
  constructor() {
    this.logger = getLogger('package-sync-controller');
    this.syncService = new PackageSyncService();
  }

  /**
   * 手动触发套餐同步
   */
  async manualSync(req, res) {
    try {
      this.logger.info('手动触发套餐同步...');
      
      // 执行同步
      await this.syncService.syncPackages();
      
      res.i18nSuccess('manual_sync_success', {
        message: '套餐数据同步完成',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      this.logger.error('手动同步失败:', error);
      res.i18nError('manual_sync_failed', 500);
    }
  }

  /**
   * 获取同步服务状态
   */
  async getSyncStatus(req, res) {
    try {
      const status = {
        isRunning: this.syncService.isRunning,
        lastSyncTime: this.syncService.lastSyncTime,
        nextSyncTime: this.syncService.nextSyncTime,
        syncInterval: this.syncService.syncInterval ? '12小时' : '未设置',
        imageDownloadQueue: this.syncService.imageDownloadQueue.length,
        isDownloadingImages: this.syncService.isDownloadingImages
      };

      res.i18nSuccess('get_sync_status_success', status);
    } catch (error) {
      this.logger.error('获取同步状态失败:', error);
      res.i18nError('get_sync_status_failed', 500);
    }
  }

  /**
   * 启动同步服务
   */
  async startSync(req, res) {
    try {
      const { intervalHours = 12 } = req.body;
      
      await this.syncService.start(intervalHours);
      
      res.i18nSuccess('start_sync_success', {
        message: '套餐同步服务已启动',
        intervalHours: intervalHours,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      this.logger.error('启动同步服务失败:', error);
      res.i18nError('start_sync_failed', 500);
    }
  }

  /**
   * 停止同步服务
   */
  async stopSync(req, res) {
    try {
      this.syncService.stopSync();
      
      res.i18nSuccess('stop_sync_success', {
        message: '套餐同步服务已停止',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      this.logger.error('停止同步服务失败:', error);
      res.i18nError('stop_sync_failed', 500);
    }
  }
}

module.exports = PackageSyncController; 