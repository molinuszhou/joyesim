const jwt = require('jsonwebtoken');
const UserServiceImpl = require('../servicesimpl/UserServiceImpl');
const { JWT_SECRET } = require('../config/other');
const { getLogger } = require('../config/logger');
/**
 * 认证中间件
 * 验证JWT令牌并解析用户信息
 */
class AuthMiddleware {
  constructor() {
    this.logger = getLogger('auth-middleware');
    this.userService = new UserServiceImpl();
    this.SECRET_KEY = JWT_SECRET;
  }

  /**
   * 验证JWT令牌
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  async authenticateToken(req, res, next) {
    try {
      const authHeader = req.headers['authorization'];
      const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

      if (!token) {
        return res.status(401).json({
          success: false,
          message: '访问令牌缺失'
        });
      }

      // 验证令牌
      jwt.verify(token, this.SECRET_KEY, async (err, decoded) => {
        if (err) {
          return res.status(403).json({
            success: false,
            message: '访问令牌无效或已过期'
          });
        }

        try {
          // 验证用户是否仍然存在
          const user = await this.userService.getUserDataById(decoded.id);
          if (!user) {
            return res.status(403).json({
              success: false,
              message: '用户不存在'
            });
          }

          // 将用户信息添加到请求对象
          req.user = {
            id: user.id,
            username: user.username,
            is_admin: user.is_admin
          };

          next();
        } catch (error) {
          this.logger.error('验证用户失败:', error);
          return res.status(500).json({
            success: false,
            message: '服务器内部错误'
          });
        }
      });
    } catch (error) {
      this.logger.error('认证中间件错误:', error);
      return res.status(500).json({
        success: false,
        message: '服务器内部错误'
      });
    }
  }

  /**
   * 验证管理员权限
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  requireAdmin(req, res, next) {
    if (!req.user || !req.user.is_admin) {
      return res.status(403).json({
        success: false,
        message: '需要管理员权限'
      });
    }
    next();
  }

  /**
   * 可选认证中间件（不强制要求令牌）
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  optionalAuth(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      // 没有令牌，继续执行但不设置用户信息
      return next();
    }

    // 验证令牌
    jwt.verify(token, this.SECRET_KEY, async (err, decoded) => {
      if (err) {
        // 令牌无效，继续执行但不设置用户信息
        return next();
      }

      try {
        const user = await this.userService.getUserById(decoded.id);
        if (user) {
          req.user = {
            id: user.id,
            username: user.username,
            is_admin: user.is_admin
          };
        }
        next();
      } catch (error) {
        // 验证失败，继续执行但不设置用户信息
        next();
      }
    });
  }
}

module.exports = AuthMiddleware; 