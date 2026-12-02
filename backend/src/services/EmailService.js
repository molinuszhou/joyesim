/**
 * 邮件服务接口
 * 定义邮件相关的业务逻辑方法
 */
class EmailService {
  /**
   * 验证邮件传输对象连接
   * @returns {Promise<boolean>} 连接结果
   */
  async verifyConnection() {
    throw new Error('方法未实现');
  }

  /**
   * 发送验证码邮件
   * @param {string} email - 邮箱地址
   * @param {string} code - 验证码
   * @param {string} type - 验证码类型
   * @returns {Promise<boolean>} 发送结果
   */
  async sendVerificationCode(email, code, type = 'register') {
    throw new Error('方法未实现');
  }

  /**
   * 发送通用邮件
   * @param {string} to - 收件人邮箱
   * @param {string} subject - 邮件主题
   * @param {string} html - 邮件HTML内容
   * @param {string} text - 邮件纯文本内容（可选）
   * @param {Array} attachments - 附件数组（可选）
   * @returns {Promise<boolean>} 发送结果
   */
  async sendEmail(to, subject, html, text = null, attachments = []) {
    throw new Error('方法未实现');
  }

  /**
   * 发送批量邮件
   * @param {Array} recipients - 收件人数组，每个元素包含email和可选的name
   * @param {string} subject - 邮件主题
   * @param {string} html - 邮件HTML内容
   * @param {string} text - 邮件纯文本内容（可选）
   * @returns {Promise<Array>} 发送结果数组
   */
  async sendBulkEmail(recipients, subject, html, text = null) {
    throw new Error('方法未实现');
  }

  /**
   * 生成验证码
   * @param {number} length - 验证码长度
   * @returns {string} 验证码
   */
  generateVerificationCode(length = 6) {
    throw new Error('方法未实现');
  }

  /**
   * 验证邮箱格式
   * @param {string} email - 邮箱地址
   * @returns {boolean} 验证结果
   */
  validateEmail(email) {
    throw new Error('方法未实现');
  }

  /**
   * 保存验证码到数据库
   * @param {string} email - 邮箱地址
   * @param {string} code - 验证码
   * @param {string} type - 验证码类型
   * @returns {Promise<boolean>} 保存结果
   */
  async saveVerificationCode(email, code, type = 'register') {
    throw new Error('方法未实现');
  }

  /**
   * 验证邮箱验证码
   * @param {string} email - 邮箱地址
   * @param {string} code - 验证码
   * @param {string} type - 验证码类型
   * @returns {Promise<boolean>} 验证结果
   */
  async verifyCode(email, code, type = 'register') {
    throw new Error('方法未实现');
  }

  /**
   * 清理过期的验证码
   * @returns {Promise<number>} 清理数量
   */
  async cleanExpiredCodes() {
    throw new Error('方法未实现');
  }
}

module.exports = EmailService; 