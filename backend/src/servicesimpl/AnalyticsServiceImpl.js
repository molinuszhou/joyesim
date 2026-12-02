const { executeQuery, pool } = require('../config/database');
const AnalyticsService = require('../services/AnalyticsService');
const { getLogger } = require('../config/logger');

class AnalyticsServiceImpl extends AnalyticsService {
  constructor() {
    super();
    this.logger = getLogger('analytics-service');
  }

  async trackEvents(events, userId, sessionId, timestamp) {
    if (!Array.isArray(events) || events.length === 0) {
      return { success: false, message: 'events_array_empty', data: null };
    }

    if (events.length > 100) {
      return { success: false, message: 'events_count_exceeded', data: null };
    }

    let connection = null;
    try {
      const promisePool = pool.promise();
      connection = await promisePool.getConnection();
      await connection.beginTransaction();

      let count = 0;
      const sessionStartTime = new Date(timestamp);

      for (const event of events) {
          try {
            if (!event.event_type || !event.timestamp) {
              this.logger.warn('事件数据不完整，跳过:', event);
              continue;
            }

            const eventTime = new Date(event.timestamp);
            const eventData = { ...event };
            delete eventData.user_id;
            delete eventData.session_id;
            delete eventData.event_type;
            delete eventData.page_path;
            delete eventData.page_title;
            delete eventData.previous_page;
            delete eventData.action_name;
            delete eventData.duration;
            delete eventData.device_info;
            delete eventData.app_info;
            delete eventData.timestamp;

            const cleanedEventData = Object.keys(eventData).length > 0 ? eventData : null;

            await connection.execute(
              `INSERT INTO analytics_events (
                user_id, session_id, event_type, page_path, page_title, previous_page,
                action_name, duration, event_data, device_info, app_info, timestamp
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                event.user_id || userId,
                event.session_id || sessionId,
                event.event_type,
                event.page_path || null,
                event.page_title || null,
                event.previous_page || null,
                event.action_name || null,
                event.duration || null,
                cleanedEventData ? JSON.stringify(cleanedEventData) : null,
                event.device_info ? JSON.stringify(event.device_info) : null,
                event.app_info ? JSON.stringify(event.app_info) : null,
                event.timestamp
              ]
            );

            const finalUserId = event.user_id || userId;
            const finalSessionId = event.session_id || sessionId;

            if (event.event_type === 'page_view') {
              await this.upsertUserJourney(connection, event, eventTime, finalUserId, finalSessionId);
            } else if (event.event_type === 'page_hide') {
              await this.updateUserJourney(connection, event, eventTime, finalSessionId);
            }

            count++;
          } catch (error) {
            this.logger.error('处理单个事件失败:', error, event);
          }
        }

      await this.upsertSession(connection, userId, sessionId, sessionStartTime, events);

      await connection.commit();
      connection.release();

      return {
        success: true,
        message: 'events_tracked_success',
        data: {
          received_count: events.length,
          processed_count: count
        }
      };
    } catch (error) {
      if (connection) {
        await connection.rollback();
        connection.release();
      }
      this.logger.error('批量上报事件失败:', error);
      return {
        success: false,
        message: 'events_track_failed',
        data: null
      };
    }
  }

  async upsertSession(connection, userId, sessionId, startTime, events) {
    const deviceInfo = events[0]?.device_info || null;
    const appInfo = events[0]?.app_info || null;

    await connection.execute(
      `INSERT INTO analytics_sessions (
        session_id, user_id, start_time, device_info, app_info
      ) VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        updated_at = CURRENT_TIMESTAMP`,
      [
        sessionId,
        userId,
        startTime,
        deviceInfo ? JSON.stringify(deviceInfo) : null,
        appInfo ? JSON.stringify(appInfo) : null
      ]
    );
  }

  async upsertUserJourney(connection, event, enterTime, userId, sessionId) {
    const [results] = await connection.execute(
      `SELECT MAX(page_order) as max_order FROM analytics_user_journeys WHERE session_id = ?`,
      [sessionId]
    );

    const pageOrder = (results[0]?.max_order || 0) + 1;

    await connection.execute(
      `INSERT INTO analytics_user_journeys (
        user_id, session_id, page_path, page_title, enter_time, previous_page, page_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        sessionId,
        event.page_path,
        event.page_title,
        enterTime,
        event.previous_page || null,
        pageOrder
      ]
    );
  }

  async updateUserJourney(connection, event, leaveTime, sessionId) {
    await connection.execute(
      `UPDATE analytics_user_journeys 
       SET leave_time = ?, duration = ?
       WHERE session_id = ? AND page_path = ? AND leave_time IS NULL
       ORDER BY enter_time DESC
       LIMIT 1`,
      [
        leaveTime,
        event.duration || null,
        sessionId,
        event.page_path
      ]
    );
  }
}

module.exports = AnalyticsServiceImpl;

