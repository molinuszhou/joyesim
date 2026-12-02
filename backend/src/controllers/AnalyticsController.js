const AnalyticsServiceImpl = require('../servicesimpl/AnalyticsServiceImpl');
const { getLogger } = require('../config/logger');

class AnalyticsController {
  constructor() {
    this.logger = getLogger('analytics-controller');
    this.analyticsService = new AnalyticsServiceImpl();
  }

  async trackEvents(req, res, next) {
    try {
      const { events, user_id, session_id, timestamp } = req.body;

      if (!events || !Array.isArray(events)) {
        return res.status(400).json({
          success: false,
          message: 'events_required',
          data: null
        });
      }

      if (!user_id) {
        return res.status(400).json({
          success: false,
          message: 'user_id_required',
          data: null
        });
      }

      if (!session_id) {
        return res.status(400).json({
          success: false,
          message: 'session_id_required',
          data: null
        });
      }

      if (!timestamp || typeof timestamp !== 'number') {
        return res.status(400).json({
          success: false,
          message: 'timestamp_required',
          data: null
        });
      }

      if (events.length > 100) {
        return res.status(400).json({
          success: false,
          message: 'events_count_exceeded',
          data: null
        });
      }

      const result = await this.analyticsService.trackEvents(events, user_id, session_id, timestamp);

      if (result.success) {
        return res.status(200).json(result);
      } else {
        return res.status(400).json(result);
      }
    } catch (error) {
      this.logger.error('上报事件失败:', error);
      return res.status(500).json({
        success: false,
        message: 'events_track_failed',
        data: null
      });
    }
  }
}

module.exports = AnalyticsController;

