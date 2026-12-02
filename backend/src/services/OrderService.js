/**
 * 订单服务接口
 * 定义订单相关的业务逻辑方法
 */
class OrderService {
  /**
   * 创建订单
   * @param {Object} orderData - 订单数据
   * @returns {Promise<Object>} 创建的订单信息
   */
  async createOrder(orderData) {
    throw new Error('方法未实现');
  }

  /**
   * 根据订单ID获取订单信息
   * @param {number} orderId - 订单ID
   * @returns {Promise<Object>} 订单信息
   */
  async getOrderById(orderId) {
    throw new Error('方法未实现');
  }

  /**
   * 根据订单编号获取订单信息
   * @param {string} orderCode - 订单编号
   * @returns {Promise<Object>} 订单信息
   */
  async getOrderByCode(orderCode) {
    throw new Error('方法未实现');
  }

  /**
   * 获取用户的所有订单
   * @param {number} userId - 用户ID
   * @param {Object} options - 查询选项
   * @returns {Promise<Object>} 订单列表
   */
  async getUserOrders(userId, options = {}) {
    throw new Error('方法未实现');
  }

  /**
   * 检查用户是否存在订单
   * @param {number} userId - 用户ID
   * @returns {Promise<Object>} 是否存在订单
   */
  async hasOrdersByUserId(userId) {
    throw new Error('方法未实现');
  }

  /**
   * 获取所有订单列表
   * @param {Object} options - 查询选项
   * @returns {Promise<Object>} 订单列表
   */
  async getAllOrders(options = {}) {
    throw new Error('方法未实现');
  }

  /**
   * 根据用户ID获取订单（联表包含套餐与运营商信息）
   * @param {number} userId - 用户ID
   * @param {Object} options - 查询选项
   * @returns {Promise<Object>} 订单列表
   */
  async getOrdersByUserId(userId, options = {}) {
    throw new Error('方法未实现');
  }

  /**
   * 更新订单状态
   * @param {number} orderId - 订单ID
   * @param {string} status - 新状态
   * @returns {Promise<Object>} 更新结果
   */
  async updateOrderStatus(orderId, status) {
    throw new Error('方法未实现');
  }



  /**
   * 归档订单
   * @param {number} orderId - 订单ID
   * @returns {Promise<Object>} 归档结果
   */
  async archiveOrder(orderId) {
    throw new Error('方法未实现');
  }

  /**
   * 取消归档订单
   * @param {number} orderId - 订单ID
   * @returns {Promise<Object>} 取消归档结果
   */
  async unarchiveOrder(orderId) {
    throw new Error('方法未实现');
  }

  /**
   * 删除订单
   * @param {number} orderId - 订单ID
   * @returns {Promise<Object>} 删除结果
   */
  async deleteOrder(orderId) {
    throw new Error('方法未实现');
  }



  /**
   * 验证用户是否存在
   * @param {number} userId - 用户ID
   * @returns {Promise<boolean>} 用户是否存在
   */
  async validateUser(userId) {
    throw new Error('方法未实现');
  }

  /**
   * 验证套餐是否存在
   * @param {string} packageId - 套餐ID
   * @returns {Promise<boolean>} 套餐是否存在
   */
  async validatePackage(packageId) {
    throw new Error('方法未实现');
  }

  /**
   * 保存SIM卡信息
   * @param {number} orderId - 订单ID
   * @param {Array} simsData - SIM卡数据数组
   * @returns {Promise<Object>} 保存结果
   */
  async saveSims(orderId, simsData) {
    throw new Error('方法未实现');
  }

  /**
   * 获取订单的SIM卡信息
   * @param {number} orderId - 订单ID
   * @returns {Promise<Array>} SIM卡列表
   */
  async getOrderSims(orderId) {
    throw new Error('方法未实现');
  }
}

module.exports = OrderService; 