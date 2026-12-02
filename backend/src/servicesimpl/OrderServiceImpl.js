const { executeQuery, executeTransaction } = require('../config/database');
const OrderService = require('../services/OrderService');
const { airalo, API_REQUEST_URL, API_ENDPOINTS } = require('../config/airalo');
const HttpClient = require('../../utils/httpClient');
const { BASE_URL, USE_SANDBOX , APPLE_PROD_URL, APPLE_SANDBOX_URL, SHARED_SECRET} = require('../config/other');
const axios = require('axios');
const { getLogger } = require('../config/logger');
const GlobalDiscountService = require('../services/GlobalDiscountService');
const globalDiscountService = new GlobalDiscountService();
/**
 * 订单服务实现类
 * 实现订单相关的业务逻辑
 */
class OrderServiceImpl extends OrderService {
  constructor() {
    super();
    this.logger = getLogger('order-service');
  }

  /**
   * 创建订单
   * @param {Object} orderData - 订单数据
   * @returns {Promise<Object>} 创建的订单信息
   */
  async createOrder(orderData) {
    try {
      const { userId, packageId, quantity, description , orderId} = orderData;

      // 验证用户是否存在
      const userExists = await this.validateUser(userId);
      if (!userExists) {
        return {
          success: false,
          message: 'user_not_found',
          data: null
        };
      }
      // 验证套餐是否存在
      const packageExists = await this.validatePackage(packageId);
      if (!packageExists || packageExists.length === 0) {
        return {
          success: false,
          message: 'package_not_found',
          data: null
        };
      }
      const packageData = packageExists[0];
      const packageTitleSnapshot = packageData.title || null;
      const operatorTitleSnapshot = packageData.operator_title || null;
      const operatorImageSnapshot = packageData.operator_image_url || null;

      // 查询数据库判断订单是否存在
      if(orderId){
        const query = 'SELECT id FROM orders WHERE id = ? AND user_id = ? AND status = ?';
        const orderExists = await executeQuery(query, [orderId, userId, 'pending']);
        if (orderExists.length > 0) {
          const order = await this.getOrderById(orderId);
          return {
            success: true,
            message: 'order_already_exists',
            data: order.data
          };
        }
      }
      const existingOrdersCount = await executeQuery(
        'SELECT COUNT(*) as count FROM orders WHERE user_id = ? AND status != ?',
        [userId, 'cancelled']
      );
      const isFirstOrder = existingOrdersCount[0].count === 0 ? 1 : 0;
      
      // 仅在本地创建"待支付/待验证"的订单记录，不立即调用 Airalo
      // 从packageExists获取data/price/day(对应orders表中的validity字段)/text/voice/net_price
      const insertOrderQuery = `
        INSERT INTO orders (
          user_id, is_archived, is_first_order, status, package_id, quantity, description,
          package, data, price, validity, text, voice, net_price, type,
          operator_title_snapshot, operator_image_snapshot
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      let finalPrice = packageData.discounted_price !== null && packageData.discounted_price !== undefined ? packageData.discounted_price : packageData.price;
      if (isFirstOrder === 1) {
        const globalDiscountResult = await globalDiscountService.getGlobalDiscount();
        if (globalDiscountResult.success && globalDiscountResult.data.discount > 0) {
          const discount = globalDiscountResult.data.discount;
          finalPrice = Math.round(finalPrice * discount * 100) / 100;
        }
      }
      const orderValues = [
        userId,
        2, // is_archived
        isFirstOrder, // 是否为第一次创建订单
        'pending', // 默认待处理状态
        packageId,
        quantity,
        description || null,
        packageTitleSnapshot,
        packageData.data,
        finalPrice,
        packageData.day,
        packageData.text,
        packageData.voice,
        packageData.net_price,
        packageData.type,
        operatorTitleSnapshot,
        operatorImageSnapshot
      ];

      const orderResult = await executeQuery(insertOrderQuery, orderValues);
      const orderInsertedId = orderResult.insertId;

      // 返回最简订单信息
      const completeOrder = await this.getOrderById(orderInsertedId);
      return {
        success: true,
        message: 'create_order_success',
        data: completeOrder.data
      };

    } catch (error) {
      this.logger.error('创建订单失败:', error);
      return {
        success: false,
        message: 'create_order_failed',
        data: null
      };
    }
  }

  /**
   * 根据订单ID获取订单信息
   * @param {number} orderId - 订单ID
   * @returns {Promise<Object>} 订单信息
   */
  async getOrderById(orderId) {
    try {
      const query = `
        SELECT 
          o.*, u.username, u.email,
          op.image_url AS operator_image_url,
          op.title AS operator_title,
          p.is_active AS package_is_active,
          p.discount_rate AS package_discount_rate,
          p.discounted_price AS package_discounted_price
        FROM orders o 
        LEFT JOIN users u ON o.user_id = u.id 
        LEFT JOIN packages p ON p.package_id = o.package_id
        LEFT JOIN operators op ON op.id = p.operator_id
        WHERE o.id = ?
      `;
      const result = await executeQuery(query, [orderId]);
      
      if (result.length > 0) {
        const order = result[0];
        
        // 获取SIM卡信息
        const sims = await this.getOrderSims(orderId);
        order.sims = sims;
        
        // 解析JSON字段
        if (order.installation_guides) {
          order.installation_guides = JSON.parse(order.installation_guides);
        }

        const operatorImageFile = order.operator_image_url || order.operator_image_snapshot;
        const operatorTitle = order.operator_title || order.operator_title_snapshot;
        order.operator_image_url = operatorImageFile;
        order.operator_title = operatorTitle;
        order.image_url = this.buildImageUrl(operatorImageFile, 'operators');
        
        // 添加套餐激活状态，用于前端判断是否可以充值
        // package_is_active为1表示激活，0表示已下架，null表示套餐不存在（都视为不可充值）
        order.package_is_active = order.package_is_active === 1;
        order.discount_rate = order.package_discount_rate ? parseFloat(order.package_discount_rate) : null;
        order.discounted_price = order.package_discounted_price ? parseFloat(order.package_discounted_price) : null;

        return {
          success: true,
          message: 'get_order_success',
          data: order
        };
      } else {
        return {
          success: false,
          message: 'order_not_found',
          data: null
        };
      }
    } catch (error) {
      this.logger.error('获取订单信息失败:', error);
      return {
        success: false,
        message: 'get_order_failed',
        data: null
      };
    }
  }

  /**
   * 根据订单编号获取订单信息
   * @param {string} orderCode - 订单编号
   * @returns {Promise<Object>} 订单信息
   */
  async getOrderByCode(orderCode) {
    try {
      const query = `
        SELECT 
          o.*, u.username, u.email,
          op.image_url AS operator_image_url,
          op.title AS operator_title,
          p.is_active AS package_is_active,
          p.discount_rate AS package_discount_rate,
          p.discounted_price AS package_discounted_price
        FROM orders o 
        LEFT JOIN users u ON o.user_id = u.id 
        LEFT JOIN packages p ON p.package_id = o.package_id
        LEFT JOIN operators op ON op.id = p.operator_id
        WHERE o.code = ?
      `;
      const result = await executeQuery(query, [orderCode]);
      
      if (result.length > 0) {
        const order = result[0];
        
        // 获取SIM卡信息
        const sims = await this.getOrderSims(order.id);
        order.sims = sims;
        
        // 解析JSON字段
        if (order.installation_guides) {
          order.installation_guides = JSON.parse(order.installation_guides);
        }

        const operatorImageFile = order.operator_image_url || order.operator_image_snapshot;
        const operatorTitle = order.operator_title || order.operator_title_snapshot;
        order.operator_image_url = operatorImageFile;
        order.operator_title = operatorTitle;
        order.image_url = this.buildImageUrl(operatorImageFile, 'operators');
        
        // 添加套餐激活状态，用于前端判断是否可以充值
        // package_is_active为1表示激活，0表示已下架，null表示套餐不存在（都视为不可充值）
        order.package_is_active = order.package_is_active === 1;
        order.discount_rate = order.package_discount_rate ? parseFloat(order.package_discount_rate) : null;
        order.discounted_price = order.package_discounted_price ? parseFloat(order.package_discounted_price) : null;

        return {
          success: true,
          message: 'get_order_success',
          data: order
        };
      } else {
        return {
          success: false,
          message: 'order_not_found',
          data: null
        };
      }
    } catch (error) {
      this.logger.error('获取订单信息失败:', error);
      return {
        success: false,
        message: 'get_order_failed',
        data: null
      };
    }
  }

  /**
   * 获取用户的所有订单
   * @param {number} userId - 用户ID
   * @param {Object} options - 查询选项
   * @returns {Promise<Object>} 订单列表
   */
  async getUserOrders(userId, options = {}) {
    try {
      const { page = 1, limit = 10, status, isArchived } = options;
      const offset = (page - 1) * limit;
      
      let whereClause = 'WHERE o.user_id = ?';
      const params = [userId];
      
      if (status) {
        whereClause += ' AND o.status = ?';
        params.push(status);
      }
      
      if(isArchived !== undefined){
        whereClause += ' AND o.is_archived = ?';
        params.push(Number(isArchived));
      }

      const query = `
        SELECT 
          o.*, u.username, u.email,
          p.discount_rate AS package_discount_rate,
          p.discounted_price AS package_discounted_price
        FROM orders o 
        LEFT JOIN users u ON o.user_id = u.id 
        LEFT JOIN packages p ON p.package_id = o.package_id
        ${whereClause}
        ORDER BY o.created_at DESC 
        LIMIT ? OFFSET ?
      `;
      
      params.push(limit, offset);
      const result = await executeQuery(query, params);

      // 获取总数
      const countQuery = `
        SELECT COUNT(*) as total 
        FROM orders o 
        ${whereClause}
      `;
      const countResult = await executeQuery(countQuery, params.slice(0, -2));
      const total = countResult[0].total;

      // 处理每个订单的SIM卡信息
      for (let order of result) {
        const sims = await this.getOrderSims(order.id);
        order.sims = sims;
        order.discount_rate = order.package_discount_rate ? parseFloat(order.package_discount_rate) : null;
        order.discounted_price = order.package_discounted_price ? parseFloat(order.package_discounted_price) : null;
        
        if (order.installation_guides) {
          order.installation_guides = JSON.parse(order.installation_guides);
        }
      }

      return {
        success: true,
        message: 'get_user_orders_success',
        data: {
          orders: result,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit)
          }
        }
      };
    } catch (error) {
      this.logger.error('获取用户订单失败:', error);
      return {
        success: false,
        message: 'get_user_orders_failed',
        data: null
      };
    }
  }

  /**
   * 检查用户是否存在订单
   * @param {number} userId - 用户ID
   * @returns {Promise<Object>} 是否存在订单
   */
  async hasOrdersByUserId(userId) {
    try {
      // 排除已取消的订单
      const countQuery = 'SELECT COUNT(*) as count FROM orders WHERE user_id = ? AND status != ?';
      const countResult = await executeQuery(countQuery, [userId, 'cancelled']);
      const count = countResult[0].count;
      const hasOrders = count > 0;

      return {
        success: true,
        message: 'check_user_orders_success',
        data: {
          hasOrders
        }
      };
    } catch (error) {
      this.logger.error('检查用户订单失败:', error);
      return {
        success: false,
        message: 'check_user_orders_failed',
        error: error.message
      };
    }
  }

  /**
   * 获取所有订单列表
   * @param {Object} options - 查询选项
   * @returns {Promise<Object>} 订单列表
   */
  async getAllOrders(options = {}) {
    try {
      const { page = 1, limit = 10, status, isArchived, userId } = options;
      const offset = (page - 1) * limit;
      
      let whereClause = 'WHERE 1=1';
      const params = [];
      
      if (status) {
        whereClause += ' AND o.status = ?';
        params.push(status);
      }
      
      if (isArchived !== undefined) {
        whereClause += ' AND o.is_archived = ?';
        params.push(isArchived ? 1 : 0);
      }

      if (userId) {
        whereClause += ' AND o.user_id = ?';
        params.push(userId);
      }

      const query = `
        SELECT 
          o.*, u.username, u.email,
          p.is_active AS package_is_active,
          p.discount_rate AS package_discount_rate,
          p.discounted_price AS package_discounted_price
        FROM orders o 
        LEFT JOIN users u ON o.user_id = u.id 
        LEFT JOIN packages p ON p.package_id = o.package_id
        ${whereClause}
        ORDER BY o.created_at DESC 
        LIMIT ? OFFSET ?
      `;
      
      params.push(limit, offset);
      const result = await executeQuery(query, params);

      // 获取总数
      const countQuery = `
        SELECT COUNT(*) as total 
        FROM orders o 
        ${whereClause}
      `;
      const countResult = await executeQuery(countQuery, params.slice(0, -2));
      const total = countResult[0].total;

      // 处理每个订单的SIM卡信息
      for (let order of result) {
        // 添加套餐激活状态，用于前端判断是否可以充值
        // package_is_active为1表示激活，0表示已下架，null表示套餐不存在（都视为不可充值）
        order.package_is_active = order.package_is_active === 1;
        order.discount_rate = order.package_discount_rate ? parseFloat(order.package_discount_rate) : null;
        order.discounted_price = order.package_discounted_price ? parseFloat(order.package_discounted_price) : null;
        
        const sims = await this.getOrderSims(order.id);
        order.sims = sims;
        
        if (order.installation_guides) {
          order.installation_guides = JSON.parse(order.installation_guides);
        }
      }

      return {
        success: true,
        message: 'get_all_orders_success',
        data: {
          orders: result,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit)
          }
        }
      };
    } catch (error) {
      this.logger.error('获取所有订单失败:', error);
      return {
        success: false,
        message: 'get_all_orders_failed',
        data: null
      };
    }
  }

  async getOrdersByUserId(userId, options = {}) {
    try {
      let whereClause = 'WHERE o.user_id = ?';
      const params = [userId];

      const query = `
        SELECT 
          o.*, u.username, u.email,
          op.image_url AS operator_image_url,
          op.title AS operator_title,
          p.is_active AS package_is_active,
          p.discount_rate AS package_discount_rate,
          p.discounted_price AS package_discounted_price
        FROM orders o
        LEFT JOIN users u ON o.user_id = u.id
        LEFT JOIN packages p ON p.package_id = o.package_id
        LEFT JOIN operators op ON op.id = p.operator_id
        ${whereClause}
        ORDER BY o.created_at DESC`;
      const rows = await executeQuery(query, params);

      // 附SIM卡信息与解析JSON
      for (const order of rows) {
        const operatorImageFile = order.operator_image_url || order.operator_image_snapshot;
        const operatorTitle = order.operator_title || order.operator_title_snapshot;

        order.operator_image_url = operatorImageFile;
        order.operator_title = operatorTitle;
        order.image_url = this.buildImageUrl(operatorImageFile, 'operators');
        
        // 添加套餐激活状态，用于前端判断是否可以充值
        // package_is_active为1表示激活，0表示已下架，null表示套餐不存在（都视为不可充值）
        order.package_is_active = order.package_is_active === 1;
        order.discount_rate = order.package_discount_rate ? parseFloat(order.package_discount_rate) : null;
        order.discounted_price = order.package_discounted_price ? parseFloat(order.package_discounted_price) : null;
        
        const sims = await this.getOrderSims(order.id);
        order.sims = sims;
        if (order.installation_guides) {
          try { order.installation_guides = JSON.parse(order.installation_guides); } catch (_) {}
        }
      }

      return {
        success: true,
        message: 'get_user_orders_success',
        data: rows
      };
    } catch (error) {
      this.logger.error('根据用户ID获取订单失败:', error);
      return { success: false, message: 'get_user_orders_failed', data: null };
    }
  }


  buildImageUrl(imageName, directoryName="city") {
    if (!imageName) {
      return null;
    }
    // 构建完整的图片URL
    return `${BASE_URL}/images/${directoryName}/${imageName}`;
  }


  /**
   * 更新订单状态
   * @param {number} orderId - 订单ID
   * @param {string} status - 新状态
   * @returns {Promise<Object>} 更新结果
   */
  async updateOrderStatus(orderId, status) {
    try {
      const query = 'UPDATE orders SET status = ? WHERE id = ?';
      const result = await executeQuery(query, [status, orderId]);
      
      if (result.affectedRows > 0) {
        return {
          success: true,
          message: 'update_order_status_success',
          data: { orderId, status }
        };
      } else {
        return {
          success: false,
          message: 'order_not_found',
          data: null
        };
      }
    } catch (error) {
      this.logger.error('更新订单状态失败:', error);
      return {
        success: false,
        message: 'update_order_status_failed',
        data: null
      };
    }
  }

  /**
   * 验证并履约（下单到 Airalo，更新订单为完成）
   * 仅允许对处于 pending 状态的订单执行
   * @param {number} orderId
   * @returns {Promise<Object>}
   */
  async verifyAndFulfillOrder(receipt, orderId) {
    if (!receipt) {
      return { success: false, message: 'receipt_required', data: null };
    }
    try {
      const url = USE_SANDBOX ? APPLE_SANDBOX_URL : APPLE_PROD_URL;
      const payload = {
        'receipt-data': receipt,
        'password': SHARED_SECRET
      };

      // 首次请求（根据环境）
      const response = await axios.post(url, payload, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 5000
      });
      const data = response && response.data ? response.data : {};

      if (data.status === 0) {
        return await this.updateOrderPayStatus(orderId);
      }

      // 21007：生产端点收到沙盒票据 → 切到沙盒端点重试一次
      if (data.status === 21007 && url !== APPLE_SANDBOX_URL) {
        const sandboxResp = await axios.post(APPLE_SANDBOX_URL, payload, {
          headers: { 'Content-Type': 'application/json' },
          timeout: 5000
        });
        const sandboxData = sandboxResp && sandboxResp.data ? sandboxResp.data : {};
        if (sandboxData.status === 0) {
          return await this.updateOrderPayStatus(orderId);
        }
      }
      // 其他状态码统一返回国际化key
      return { success: false, message: 'apple_receipt_invalid', data: { status: data.status } };
    } catch (err) {
      this.logger.error('苹果支付验证失败：', err);
      return { success: false, message: 'verify_order_failed', data: null };
    }
  }

  // 充值订单未处理
  async updateOrderPayStatus(orderId) {
    // 查询并校验订单
    const rows = await executeQuery('SELECT * FROM orders WHERE id = ? AND status = ? LIMIT 1', [orderId, 'pending']);
    if (!rows || rows.length === 0) {
      return { success: false, message: 'order_not_found_or_not_pending', data: null };
    }
    const order = rows[0];

    // 使用订单内保存的参数调用 Airalo 创建真实订单
    const apiUrl = API_REQUEST_URL + API_ENDPOINTS.ORDERS_SLUG;
    const { tokenManager } = require('../config/airalo');
    const token = await tokenManager.getToken();
    const formData = {
      quantity: String(order.quantity || 1),
      package_id: order.package_id,
      type: 'sim',
      description: order.description || ''
    };

    const apiRes = await HttpClient.post(apiUrl, {
      headers: {
        Authorization: 'Bearer ' + token,
        'Accept': 'application/json'
      },
      formData
    });

    if (!apiRes || !apiRes.data || !apiRes.data.data) {
      return { success: false, message: 'airalo_order_failed', data: null };
    }

    const airaloOrderData = apiRes.data.data;

    // 更新本地订单为已完成，并写入 Airalo 回传的关键字段
    const updateQuery = `
      UPDATE orders SET
        status = ?,
        airalo_id = ?,
        code = ?,
        currency = ?,
        type = ?,
        esim_type = ?,
        validity = ?,
        package = ?,
        data = ?,
        price = ?,
        manual_installation = ?,
        qrcode_installation = ?,
        installation_guides = ?,
        text = ?,
        voice = ?,
        net_price = ?,
        brand_settings_name = ?,
        is_archived = ?
      WHERE id = ?
    `;
    const updateParams = [
      'completed',
      airaloOrderData.id || null,
      airaloOrderData.code || null,
      airaloOrderData.currency || 'USD',
      airaloOrderData.type || null,
      airaloOrderData.esim_type || null,
      airaloOrderData.validity || null,
      airaloOrderData.package || null,
      airaloOrderData.data || null,
      order.price || (airaloOrderData.price != null ? airaloOrderData.price : null),
      airaloOrderData.manual_installation || null,
      airaloOrderData.qrcode_installation || null,
      airaloOrderData.installation_guides ? JSON.stringify(airaloOrderData.installation_guides) : null,
      airaloOrderData.text != null ? String(airaloOrderData.text) : null,
      airaloOrderData.voice != null ? String(airaloOrderData.voice) : null,
      airaloOrderData.net_price != null ? airaloOrderData.net_price : null,
      airaloOrderData.brand_settings_name || null,
      0,
      orderId
    ];
    await executeQuery(updateQuery, updateParams);

    // 保存 SIM 信息（如果有）
    if (airaloOrderData.sims && airaloOrderData.sims.length > 0) {
      await this.saveSims(orderId, airaloOrderData.sims);
    }

    const completeOrder = await this.getOrderById(orderId);
    return { success: true, message: 'verify_order_success', data: completeOrder.data };
  }

  /**
   * 归档订单
   * @param {number} orderId - 订单ID
   * @returns {Promise<Object>} 归档结果
   */
  async archiveOrder(orderId) {
    try {
      const query = 'UPDATE orders SET is_archived = 1 WHERE id = ?';
      const result = await executeQuery(query, [orderId]);
      
      if (result.affectedRows > 0) {
        return {
          success: true,
          message: 'archive_order_success',
          data: { orderId }
        };
      } else {
        return {
          success: false,
          message: 'order_not_found',
          data: null
        };
      }
    } catch (error) {
      this.logger.error('归档订单失败:', error);
      return {
        success: false,
        message: 'archive_order_failed',
        data: null
      };
    }
  }

  /**
   * 取消归档订单
   * @param {number} orderId - 订单ID
   * @returns {Promise<Object>} 取消归档结果
   */
  async unarchiveOrder(orderId) {
    try {
      const query = 'UPDATE orders SET is_archived = 0 WHERE id = ?';
      const result = await executeQuery(query, [orderId]);
      
      if (result.affectedRows > 0) {
        return {
          success: true,
          message: 'unarchive_order_success',
          data: { orderId }
        };
      } else {
        return {
          success: false,
          message: 'order_not_found',
          data: null
        };
      }
    } catch (error) {
      this.logger.error('取消归档订单失败:', error);
      return {
        success: false,
        message: 'unarchive_order_failed',
        data: null
      };
    }
  }

  /**
   * 删除订单
   * @param {number} orderId - 订单ID
   * @returns {Promise<Object>} 删除结果
   */
  async deleteOrder(orderId) {
    try {
      // 先检查订单是否存在
      const checkQuery = 'SELECT id FROM orders WHERE id = ?';
      const rows = await executeQuery(checkQuery, [orderId]);
      if (!rows || rows.length === 0) {
        return {
          success: false,
          message: 'order_not_found',
          data: null
        };
      }

      const queries = [
        { sql: 'DELETE FROM sims WHERE order_id = ?', params: [orderId] },
        { sql: 'DELETE FROM orders WHERE id = ?', params: [orderId] }
      ];
      const [simsResult, orderResult] = await executeTransaction(queries);

      if (orderResult.affectedRows > 0) {
        return {
          success: true,
          message: 'delete_order_success',
          data: { orderId, deletedSims: simsResult.affectedRows }
        };
      } else {
        return {
          success: false,
          message: 'order_not_found',
          data: null
        };
      }
    } catch (error) {
      this.logger.error('删除订单失败:', error);
      return {
        success: false,
        message: 'delete_order_failed',
        data: null
      };
    }
  }

  /**
   * 创建充值订单
   * @param {Object} topupData - 充值数据
   * @returns {Promise<Object>} 创建的充值订单信息
   */
  async createTopupOrder(topupData) {
    try {
      const { userId, packageId, iccid, description, topupId } = topupData;

      // 验证用户是否存在
      const userExists = await this.validateUser(userId);
      if (!userExists) {
        return {
          success: false,
          message: 'user_not_found',
          data: null
        };
      }

      // 验证套餐是否存在
      const packageExists = await this.validatePackage(packageId);
      if (!packageExists || packageExists.length === 0) {
        return {
          success: false,
          message: 'package_not_found',
          data: null
        };
      }
      const packageData = packageExists[0];
      const packageTitleSnapshot = packageData.title || null;
      const operatorTitleSnapshot = packageData.operator_title || null;
      const operatorImageSnapshot = packageData.operator_image_url || null;

      // 验证ICCID是否存在
      const simExists = await this.validateSimByIccid(iccid);
      if (!simExists) {
        return {
          success: false,
          message: 'sim_not_found',
          data: null
        };
      }

      // 查询数据库判断充值订单是否存在
      if (topupId) {
        const query = 'SELECT id FROM sim_topups WHERE id = ? AND user_id = ? AND status = ?';
        const topupExists = await executeQuery(query, [topupId, userId, 'pending']);
        if (topupExists.length > 0) {
          const topup = await this.getTopupById(topupId);
          return {
            success: true,
            message: 'topup_already_exists',
            data: topup.data
          };
        }
      }

      // 插入充值订单记录
      const insertTopupQuery = `
        INSERT INTO sim_topups (
          user_id, iccid, package_id, currency, quantity, type, description,
          package, data, price, validity, text, voice, net_price, status,
          operator_title_snapshot, operator_image_snapshot
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      const finalPrice = packageData.discounted_price !== null && packageData.discounted_price !== undefined ? packageData.discounted_price : packageData.price;
      const topupValues = [
        userId,
        iccid,
        packageId,
        'USD', // 默认货币
        1, // 默认数量
        'topup',
        description || null,
        packageTitleSnapshot,
        packageData.data,
        finalPrice,
        packageData.day,
        packageData.text,
        packageData.voice,
        packageData.net_price,
        'pending', // 默认待处理状态
        operatorTitleSnapshot,
        operatorImageSnapshot
      ];

      const topupResult = await executeQuery(insertTopupQuery, topupValues);
      const topupInsertedId = topupResult.insertId;

      // 返回充值订单信息
      const completeTopup = await this.getTopupById(topupInsertedId);
      return {
        success: true,
        message: 'create_topup_order_success',
        data: completeTopup.data
      };

    } catch (error) {
      this.logger.error('创建充值订单失败:', error);
      return {
        success: false,
        message: 'create_topup_order_failed',
        data: null
      };
    }
  }

  /**
   * 根据充值订单ID获取充值订单信息
   * @param {number} topupId - 充值订单ID
   * @returns {Promise<Object>} 充值订单信息
   */
  async getTopupById(topupId) {
    try {
      const query = `
        SELECT 
          t.*, u.username, u.email,
          op.image_url AS operator_image_url,
          op.title AS operator_title,
          p.is_active AS package_is_active,
          p.discount_rate AS package_discount_rate,
          p.discounted_price AS package_discounted_price
        FROM sim_topups t 
        LEFT JOIN users u ON t.user_id = u.id 
        LEFT JOIN packages p ON p.package_id = t.package_id
        LEFT JOIN operators op ON op.id = p.operator_id
        WHERE t.id = ?
      `;
      const result = await executeQuery(query, [topupId]);
      
      if (result.length > 0) {
        const topup = result[0];
        
        // 解析JSON字段
        if (topup.installation_guides) {
          topup.installation_guides = JSON.parse(JSON.stringify(topup.installation_guides));
        }

        const operatorImageFile = topup.operator_image_url || topup.operator_image_snapshot;
        const operatorTitle = topup.operator_title || topup.operator_title_snapshot;
        topup.operator_image_url = operatorImageFile;
        topup.operator_title = operatorTitle;
        topup.image_url = this.buildImageUrl(operatorImageFile, 'operators');
        
        // 添加套餐激活状态，用于前端判断是否可以充值
        // package_is_active为1表示激活，0表示已下架，null表示套餐不存在（都视为不可充值）
        topup.package_is_active = topup.package_is_active === 1;
        topup.discount_rate = topup.package_discount_rate ? parseFloat(topup.package_discount_rate) : null;
        topup.discounted_price = topup.package_discounted_price ? parseFloat(topup.package_discounted_price) : null;

        return {
          success: true,
          message: 'get_topup_success',
          data: topup
        };
      } else {
        return {
          success: false,
          message: 'topup_not_found',
          data: null
        };
      }
    } catch (error) {
      this.logger.error('获取充值订单信息失败:', error);
      return {
        success: false,
        message: 'get_topup_failed',
        data: null
      };
    }
  }

  /**
   * 验证并履约充值订单
   * @param {string} receipt - 苹果支付收据
   * @param {number} topupId - 充值订单ID
   * @returns {Promise<Object>} 验证结果
   */
  async verifyAndFulfillTopup(receipt, topupId) {
    if (!receipt) {
      return { success: false, message: 'receipt_required', data: null };
    }
    try {
      const url = USE_SANDBOX ? APPLE_SANDBOX_URL : APPLE_PROD_URL;
      const payload = {
        'receipt-data': receipt,
        'password': SHARED_SECRET
      };

      // 首次请求（根据环境）
      const response = await axios.post(url, payload, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 5000
      });
      const data = response && response.data ? response.data : {};

      if (data.status === 0) {
        return await this.updateTopupPayStatus(topupId);
      }

      // 21007：生产端点收到沙盒票据 → 切到沙盒端点重试一次
      if (data.status === 21007 && url !== APPLE_SANDBOX_URL) {
        const sandboxResp = await axios.post(APPLE_SANDBOX_URL, payload, {
          headers: { 'Content-Type': 'application/json' },
          timeout: 5000
        });
        const sandboxData = sandboxResp && sandboxResp.data ? sandboxResp.data : {};
        if (sandboxData.status === 0) {
          return await this.updateTopupPayStatus(topupId);
        }
      }
      // 其他状态码统一返回国际化key
      return { success: false, message: 'apple_receipt_invalid', data: { status: data.status } };
    } catch (err) {
      this.logger.error('苹果支付验证失败：', err);
      return { success: false, message: 'verify_topup_failed', data: null };
    }
  }

  /**
   * 更新充值订单支付状态
   * @param {number} topupId - 充值订单ID
   * @returns {Promise<Object>} 更新结果
   */
  async updateTopupPayStatus(topupId) {
    // 查询并校验充值订单
    const rows = await executeQuery('SELECT * FROM sim_topups WHERE id = ? AND status = ? LIMIT 1', [topupId, 'pending']);
    if (!rows || rows.length === 0) {
      return { success: false, message: 'topup_not_found_or_not_pending', data: null };
    }
    const topup = rows[0];

    // 使用充值订单内保存的参数调用 Airalo 创建真实充值
    const apiUrl = API_REQUEST_URL + API_ENDPOINTS.TOPUPS_SLUG;
    const { tokenManager } = require('../config/airalo');
    const token = await tokenManager.getToken();
    const formData = {
      package_id: topup.package_id,
      iccid: topup.iccid,
      description: topup.description || ''
    };

    const apiRes = await HttpClient.post(apiUrl, {
      headers: {
        Authorization: 'Bearer ' + token,
        'Accept': 'application/json'
      },
      formData
    });

    if (!apiRes || !apiRes.data || !apiRes.data.data) {
      return { success: false, message: 'airalo_topup_failed', data: null };
    }

    const airaloTopupData = apiRes.data.data;

    // 更新本地充值订单为已完成，并写入 Airalo 回传的关键字段
    const updateQuery = `
      UPDATE sim_topups SET
        status = ?,
        airalo_code = ?,
        currency = ?,
        type = ?,
        esim_type = ?,
        validity = ?,
        package = ?,
        data = ?,
        price = ?,
        manual_installation = ?,
        qrcode_installation = ?,
        installation_guides = ?,
        text = ?,
        voice = ?,
        net_price = ?,
        brand_settings_name = ?,
        airalo_created_at = ?
      WHERE id = ?
    `;
    const updateParams = [
      'completed',
      airaloTopupData.code || null,
      airaloTopupData.currency || 'USD',
      airaloTopupData.type || null,
      airaloTopupData.esim_type || null,
      airaloTopupData.validity || null,
      airaloTopupData.package || null,
      airaloTopupData.data || null,
      topup.price || (airaloTopupData.price != null ? airaloTopupData.price : null),
      airaloTopupData.manual_installation || null,
      airaloTopupData.qrcode_installation || null,
      airaloTopupData.installation_guides ? JSON.stringify(airaloTopupData.installation_guides) : null,
      airaloTopupData.text != null ? String(airaloTopupData.text) : null,
      airaloTopupData.voice != null ? String(airaloTopupData.voice) : null,
      airaloTopupData.net_price != null ? airaloTopupData.net_price : null,
      airaloTopupData.brand_settings_name || null,
      airaloTopupData.created_at ? new Date(airaloTopupData.created_at.replace(' ', 'T')) : null,
      topupId
    ];
    await executeQuery(updateQuery, updateParams);

    const completeTopup = await this.getTopupById(topupId);
    return { success: true, message: 'verify_topup_success', data: completeTopup.data };
  }

  /**
   * 更新充值订单状态
   * @param {number} topupId - 充值订单ID
   * @param {string} status - 新状态
   * @returns {Promise<Object>} 更新结果
   */
  async updateTopupStatus(topupId, status) {
    try {
      const query = 'UPDATE sim_topups SET status = ? WHERE id = ?';
      const result = await executeQuery(query, [status, topupId]);
      
      if (result.affectedRows > 0) {
        return {
          success: true,
          message: 'update_topup_status_success',
          data: { topupId, status }
        };
      } else {
        return {
          success: false,
          message: 'topup_not_found',
          data: null
        };
      }
    } catch (error) {
      this.logger.error('更新充值订单状态失败:', error);
      return {
        success: false,
        message: 'update_topup_status_failed',
        data: null
      };
    }
  }

  /**
   * 删除充值订单
   * @param {number} topupId - 充值订单ID
   * @returns {Promise<Object>} 删除结果
   */
  async deleteTopup(topupId) {
    try {
      // 先检查充值订单是否存在
      const checkQuery = 'SELECT id FROM sim_topups WHERE id = ?';
      const rows = await executeQuery(checkQuery, [topupId]);
      if (!rows || rows.length === 0) {
        return {
          success: false,
          message: 'topup_not_found',
          data: null
        };
      }

      const query = 'DELETE FROM sim_topups WHERE id = ?';
      const result = await executeQuery(query, [topupId]);

      if (result.affectedRows > 0) {
        return {
          success: true,
          message: 'delete_topup_success',
          data: { topupId }
        };
      } else {
        return {
          success: false,
          message: 'topup_not_found',
          data: null
        };
      }
    } catch (error) {
      this.logger.error('删除充值订单失败:', error);
      return {
        success: false,
        message: 'delete_topup_failed',
        data: null
      };
    }
  }

  /**
   * 获取用户的充值订单列表
   * @param {number} userId - 用户ID
   * @param {Object} options - 查询选项
   * @returns {Promise<Object>} 充值订单列表
   */
  async getUserTopups(userId, options = {}) {
    try {
      const { page = 1, limit = 10, status } = options;
      const offset = (page - 1) * limit;
      
      let whereClause = 'WHERE t.user_id = ?';
      const params = [userId];
      
      if (status) {
        whereClause += ' AND t.status = ?';
        params.push(status);
      }

      const query = `
        SELECT t.*, u.username, u.email,
          op.image_url AS operator_image_url,
          op.title AS operator_title,
          p.is_active AS package_is_active
        FROM sim_topups t
        LEFT JOIN users u ON t.user_id = u.id
        LEFT JOIN packages p ON p.package_id = t.package_id
        LEFT JOIN operators op ON op.id = p.operator_id
        ${whereClause}
        ORDER BY t.created_at DESC 
        LIMIT ? OFFSET ?
      `;
      
      params.push(limit, offset);
      const result = await executeQuery(query, params);
      // 处理每个充值订单的图片URL和JSON字段
      for (let topup of result) {
        const operatorImageFile = topup.operator_image_url || topup.operator_image_snapshot;
        const operatorTitle = topup.operator_title || topup.operator_title_snapshot;
        topup.operator_image_url = operatorImageFile;
        topup.operator_title = operatorTitle;
        topup.image_url = this.buildImageUrl(operatorImageFile, 'operators');
        
        // 添加套餐激活状态，用于前端判断是否可以充值
        // package_is_active为1表示激活，0表示已下架，null表示套餐不存在（都视为不可充值）
        topup.package_is_active = topup.package_is_active === 1;
        
        if (topup.installation_guides) {
          try { topup.installation_guides = JSON.parse(topup.installation_guides); } catch (_) {}
        }

        // 根据iccid
        const sims = await this.getSimInfoByIccid(topup.iccid);
        topup.sims = sims;
        if (topup.installation_guides) {
          try { topup.installation_guides = JSON.parse(topup.installation_guides); } catch (_) {}
        }
      }

      return {
        success: true,
        message: 'get_user_orders_success',
        data: result
      };
    } catch (error) {
      this.logger.error('获取用户充值订单失败:', error);
      return {
        success: false,
        message: 'get_user_topups_failed',
        data: null
      };
    }
  }

  async getSimInfoByIccid(iccid) {
    try {
      const query = 'SELECT * FROM sims WHERE iccid = ?';
      const result = await executeQuery(query, [iccid]);
      
      // 处理每个SIM卡的JSON字段
      for (let sim of result) {
        if (sim.apn) {
          sim.apn = JSON.parse(sim.apn);
        }
      }
      
      return result;
    } catch (error) {
      this.logger.error('获取SIM卡信息失败:', error);
      return [];
    }
  }

  /**
   * 验证SIM卡是否存在
   * @param {string} iccid - SIM卡ICCID
   * @returns {Promise<boolean>} SIM卡是否存在
   */
  async validateSimByIccid(iccid) {
    try {
      const query = 'SELECT id FROM sims WHERE iccid = ?';
      const result = await executeQuery(query, [iccid]);
      return result.length > 0;
    } catch (error) {
      this.logger.error('验证SIM卡失败:', error);
      return false;
    }
  }

  /**
   * 验证用户是否存在
   * @param {number} userId - 用户ID
   * @returns {Promise<boolean>} 用户是否存在
   */
  async validateUser(userId) {
    try {
      const query = 'SELECT id FROM users WHERE id = ? AND status = 1';
      const result = await executeQuery(query, [userId]);
      return result.length > 0;
    } catch (error) {
      this.logger.error('验证用户失败:', error);
      return false;
    }
  }

  /**
   * 验证套餐是否存在
   * @param {string} packageId - 套餐ID
   * @returns {Promise<boolean>} 套餐是否存在
   */
  async validatePackage(packageId) {
    try {
      const query = `
        SELECT 
          p.*,
          op.title AS operator_title,
          op.image_url AS operator_image_url,
          op.is_active AS operator_is_active
        FROM packages p
        LEFT JOIN operators op ON op.id = p.operator_id
        WHERE p.package_id = ? AND p.is_active = 1
      `;
      const result = await executeQuery(query, [packageId]);
      return result;
    } catch (error) {
      this.logger.error('验证套餐失败:', error);
      return null;
    }
  }

  /**
   * 保存SIM卡信息
   * @param {number} orderId - 订单ID
   * @param {Array} simsData - SIM卡数据数组
   * @returns {Promise<Object>} 保存结果
   */
  async saveSims(orderId, simsData) {
    try {
      const insertSimQuery = `
        INSERT INTO sims (
          order_id, airalo_id, iccid, lpa, imsis, matching_id, qrcode, 
          qrcode_url, airalo_code, apn_type, apn_value, 
          is_roaming, confirmation_code, apn, 
          msisdn, direct_apple_installation_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      for (const sim of simsData) {
        const simValues = [
          orderId,
          sim.id,
          sim.iccid,
          sim.lpa,
          sim.imsis,
          sim.matching_id,
          sim.qrcode,
          sim.qrcode_url,
          sim.airalo_code,
          sim.apn_type,
          sim.apn_value,
          sim.is_roaming ? 1 : 0,
          sim.confirmation_code,
          JSON.stringify(sim.apn),
          sim.msisdn,
          sim.direct_apple_installation_url
        ];

        await executeQuery(insertSimQuery, simValues);
      }

      // 异步调用套餐历史记录同步，不影响主流程
      this.syncPackageHistoryForSims(simsData).catch(error => {
        this.logger.error('异步同步套餐历史记录失败:', error);
      });

      return {
        success: true,
        message: 'save_sims_success',
        data: { orderId, simCount: simsData.length }
      };
    } catch (error) {
      this.logger.error('保存SIM卡信息失败:', error);
      return {
        success: false,
        message: 'save_sims_failed',
        data: null
      };
    }
  }

  /**
   * 异步同步SIM卡的套餐历史记录
   * @param {Array} simsData - SIM卡数据数组
   */
  async syncPackageHistoryForSims(simsData) {
    try {
      // 动态导入AiraloControllerI18n以避免循环依赖
      const AiraloControllerI18n = require('../controllers/AiraloControllerI18n');
      const airaloController = new AiraloControllerI18n();
      
      for (const sim of simsData) {
        if (sim.iccid) {
          try {
            this.logger.info(`开始同步SIM卡 ${sim.iccid} 的套餐历史记录...`);
            
            // 获取套餐历史记录
            const historyResult = await airaloController.getSimPackageHistory(sim.iccid);
            
            if (historyResult.success && historyResult.data) {
              // 保存到数据库
              const saveResult = await airaloController.savePackageHistory(historyResult.data, sim.iccid);
              
              if (saveResult.success) {
                this.logger.info(`SIM卡 ${sim.iccid} 套餐历史记录同步成功: 新增${saveResult.data.inserted}条, 更新${saveResult.data.updated}条`);
              } else {
                this.logger.error(`SIM卡 ${sim.iccid} 套餐历史记录保存失败:`, saveResult.message);
              }
            } else {
              this.logger.error(`SIM卡 ${sim.iccid} 获取套餐历史记录失败:`, historyResult.message);
            }
            
            // 添加延迟避免请求过于频繁
            await new Promise(resolve => setTimeout(resolve, 1000));
            
          } catch (error) {
            this.logger.error(`同步SIM卡 ${sim.iccid} 套餐历史记录时发生错误:`, error);
          }
        }
      }
    } catch (error) {
      this.logger.error('同步套餐历史记录失败:', error);
    }
  }

  /**
   * 获取订单的SIM卡信息
   * @param {number} orderId - 订单ID
   * @returns {Promise<Array>} SIM卡列表
   */
  async getOrderSims(orderId) {
    try {
      const query = 'SELECT * FROM sims WHERE order_id = ?';
      const result = await executeQuery(query, [orderId]);
      
      // 处理每个SIM卡的JSON字段
      for (let sim of result) {
        if (sim.apn) {
          sim.apn = JSON.parse(sim.apn);
        }
      }
      
      return result;
    } catch (error) {
      this.logger.error('获取SIM卡信息失败:', error);
      return [];
    }
  }
}

module.exports = OrderServiceImpl; 