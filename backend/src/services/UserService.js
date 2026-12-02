/**
 * 用户服务接口
 * 定义用户相关的业务逻辑方法
 */
class UserService {
  /**
   * 根据用户ID获取用户信息
   * @param {number} userId - 用户ID
   * @returns {Promise<Object>} 用户信息
   */
  async getUserById(userId) {
    throw new Error('方法未实现');
  }

  /**
   * 获取所有用户列表
   * @returns {Promise<Object>} 用户列表
   */
  async getAllUsers() {
    throw new Error('方法未实现');
  }

  /**
   * 注册新用户
   * @param {Object} userData - 用户数据
   * @returns {Promise<Object>} 注册的用户信息
   */
  async createUser(userData) {
    throw new Error('方法未实现');
  }

  /**
   * 更新用户信息
   * @param {number} userId - 用户ID
   * @param {Object} userData - 更新的用户数据
   * @returns {Promise<Object>} 更新后的用户信息
   */
  async updateUser(userData) {
    throw new Error('方法未实现');
  }

  /**
   * 删除用户
   * @param {number} userId - 用户ID
   * @returns {Promise<Object>} 删除结果
   */
  async deleteUser(userId) {
    throw new Error('方法未实现');
  }

  /**
   * 根据用户名查找用户
   * @param {string} username - 用户名
   * @returns {Promise<Object>} 用户信息
   */
  async getUserByUsername(username) {
    throw new Error('方法未实现');
  }

  /**
   * 根据手机号查找用户
   * @param {string} phone - 手机号
   * @returns {Promise<Object>} 用户信息
   */
  async getUserByPhone(phone) {
    throw new Error('方法未实现');
  }

  /**
   * 根据邮箱查找用户
   * @param {string} email - 邮箱
   * @returns {Promise<Object>} 用户信息
   */
  async getUserByEmail(email) {
    throw new Error('方法未实现');
  }

  /**
   * 根据UUID查找用户
   * @param {string} userUuid - 用户UUID
   * @returns {Promise<Object>} 用户信息
   */
  async getUserByUuid(userUuid) {
    throw new Error('方法未实现');
  }

  /**
   * 验证用户密码
   * @param {string} password - 明文密码
   * @param {string} hashedPassword - 加密后的密码
   * @returns {Promise<boolean>} 验证结果
   */
  async validatePassword(password, hashedPassword) {
    throw new Error('方法未实现');
  }

  /**
   * 用户登录
   * @param {string} identifier - 用户名/手机号/邮箱
   * @param {string} password - 密码
   * @returns {Promise<Object>} 登录结果
   */
  async login(identifier, password) {
    throw new Error('方法未实现');
  }

  /**
   * 更新用户token
   * @param {number} userId - 用户ID
   * @param {string} token - 新token
   * @returns {Promise<boolean>} 更新结果
   */
  async updateToken(userId, token) {
    throw new Error('方法未实现');
  }

  /**
   * 清除用户token
   * @param {number} userId - 用户ID
   * @returns {Promise<boolean>} 清除结果
   */
  async clearToken(userId) {
    throw new Error('方法未实现');
  }

  /**
   * 验证token
   * @param {string} token - 用户token
   * @returns {Promise<Object>} 用户信息
   */
  async validateToken(token) {
    throw new Error('方法未实现');
  }

  /**
   * 生成用户UUID
   * @returns {string} 用户UUID
   */
  generateUserUuid() {
    throw new Error('方法未实现');
  }

  /**
   * 生成JWT token
   * @param {Object} userData - 用户数据
   * @returns {string} JWT token
   */
  generateJwtToken(userData) {
    throw new Error('方法未实现');
  }

  /**
   * 发送邮箱验证码
   * @param {string} email - 邮箱地址
   * @param {string} language - 语言代码
   * @returns {Promise<Object>} 发送结果
   */
  async sendEmailVerificationCode(email, language = 'zh-CN') {
    throw new Error('方法未实现');
  }

  /**
   * 验证邮箱验证码
   * @param {string} email - 邮箱地址
   * @param {string} code - 验证码
   * @returns {Promise<boolean>} 验证结果
   */
  async verifyEmailCode(email, code) {
    throw new Error('方法未实现');
  }

  /**
   * 发送重置密码验证码
   * @param {string} email - 邮箱地址
   * @param {string} language - 语言代码
   * @returns {Promise<Object>} 发送结果
   */
  async sendResetPasswordCode(email, language = 'zh-CN') {
    throw new Error('方法未实现');
  }

  /**
   * 验证重置密码验证码
   * @param {string} email - 邮箱地址
   * @param {string} code - 验证码
   * @returns {Promise<boolean>} 验证结果
   */
  async verifyResetPasswordCode(email, code) {
    throw new Error('方法未实现');
  }

  /**
   * 重置密码
   * @param {string} email - 邮箱地址
   * @param {string} code - 验证码
   * @param {string} newPassword - 新密码
   * @returns {Promise<Object>} 重置结果
   */
  async resetPassword(email, code, newPassword) {
    throw new Error('方法未实现');
  }

  /**
   * 验证前端输入的验证码
   * @param {string} email - 邮箱地址
   * @param {string} code - 验证码
   * @param {string} type - 验证码类型 (register|reset_password)
   * @returns {Promise<boolean>} 验证结果
   */
  async verifyCode(email, code, type = 'register') {
    throw new Error('方法未实现');
  }

  /**
   * 修改密码（需要提供当前密码）
   * @param {number} userId
   * @param {string} currentPassword
   * @param {string} newPassword
   * @returns {Promise<Object>}
   */
  async changePassword(userId, currentPassword, newPassword) {
    throw new Error('方法未实现');
  }

  /**
   * 发送修改邮箱验证码（第一步：验证当前邮箱）
   * @param {number} userId
   * @param {string} email 当前邮箱
   */
  async sendChangeEmailCode(userId, email) {
    throw new Error('方法未实现');
  }

  /**
   * 验证修改邮箱验证码（第一步）
   * @param {number} userId
   * @param {string} email 当前邮箱
   * @param {string} code 验证码
   */
  async verifyChangeEmailCode(userId, email, code) {
    throw new Error('方法未实现');
  }

  /**
   * 发送新的邮箱验证码（第二步：向新邮箱发送）
   * @param {number} userId
   * @param {string} newEmail 新邮箱
   */
  async sendNewEmailConfirmCode(userId, newEmail) {
    throw new Error('方法未实现');
  }

  /**
   * 确认新邮箱并更新
   * @param {number} userId
   * @param {string} newEmail
   * @param {string} code 验证码
   */
  async confirmAndUpdateEmail(userId, newEmail, code) {
    throw new Error('方法未实现');
  }

  /**
   * 发送用户注销验证码
   * @param {string} email - 邮箱地址
   * @param {string} language - 语言代码
   * @returns {Promise<Object>} 发送结果
   */
  async sendAccountDeletionCode(email, language = 'zh-CN') {
    throw new Error('方法未实现');
  }


  /**
   * 执行用户注销（删除用户及其相关数据）
   * @param {string} email - 邮箱地址
   * @param {string} code - 验证码
   * @returns {Promise<Object>} 注销结果
   */
  async deleteAccount(email, code) {
    throw new Error('方法未实现');
  }
}

module.exports = UserService; 