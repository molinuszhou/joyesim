const express = require('express');
const UserController = require('../controllers/UserController');
const AuthMiddleware = require('../middleware/AuthMiddleware');
const { cacheMiddleware, invalidateCache } = require('../redis/RedisCache');

/**
 * 用户路由
 * 定义用户相关的API端点
 */
class UserRoutes {
  constructor() {
    this.router = express.Router();
    this.userController = new UserController();
    this.authMiddleware = new AuthMiddleware();
    this.setupRoutes();
  }

  /**
   * 设置路由
   */
  setupRoutes() {
    // ==================== 公开路由（无需认证） ====================
    
    // 邮箱验证码相关
    this.router.post('/send-verification-code', 
      invalidateCache(['users:verification:*']),
      this.userController.sendEmailVerificationCode.bind(this.userController)
    );
    this.router.post('/send-reset-password-code', 
      invalidateCache(['users:verification:*']),
      this.userController.sendResetPasswordCode.bind(this.userController)
    );
    this.router.post('/verify-code', 
      invalidateCache(['users:verification:*']),
      this.userController.verifyCode.bind(this.userController)
    );
    
    // 用户注册和登录
    this.router.post('/register', 
      invalidateCache(['users:*']),
      this.userController.register.bind(this.userController)
    );
    this.router.post('/login', 
      invalidateCache(['users:sessions:*']),
      this.userController.login.bind(this.userController)
    );
    
    // 密码重置
    this.router.post('/reset-password', 
      invalidateCache(['users:*']),
      this.userController.resetPassword.bind(this.userController)
    );
    
    
    this.router.get('/uuid/:uuid', 
      cacheMiddleware({ keyPrefix: 'users:uuid', ttl: 30 }),
      this.userController.getUserByUuid.bind(this.userController)
    );

    // ==================== 需要认证的路由 ====================
    
    this.router.get('/profile', 
      this.authMiddleware.authenticateToken.bind(this.authMiddleware),
      cacheMiddleware({ keyPrefix: 'users:profile', ttl: 20, varyByUser: true }),
      this.userController.getProfile.bind(this.userController)
    );
    this.router.put('/profile', 
      this.authMiddleware.authenticateToken.bind(this.authMiddleware),
      invalidateCache(['users:profile:*', 'users:all:*']),
      this.userController.updateUser.bind(this.userController)
    );
    
    // 用户会话管理
    this.router.post('/logout', 
      this.authMiddleware.authenticateToken.bind(this.authMiddleware),
      invalidateCache(['users:sessions:*', 'users:profile:*']),
      this.userController.logout.bind(this.userController)
    );

    // ==================== 需要管理员权限的路由 ====================
    
    this.router.get('/all', 
      this.authMiddleware.authenticateToken.bind(this.authMiddleware),
      this.authMiddleware.requireAdmin.bind(this.authMiddleware),
      cacheMiddleware({ keyPrefix: 'users:all', ttl: 20, includeQuery: true }),
      this.userController.getAllUsers.bind(this.userController)
    );
    this.router.delete('/delete', 
      this.authMiddleware.authenticateToken.bind(this.authMiddleware),
      this.authMiddleware.requireAdmin.bind(this.authMiddleware),
      invalidateCache(['users:*']),
      this.userController.deleteUser.bind(this.userController)
    );
  }

  /**
   * 获取路由实例
   * @returns {Object} Express路由实例
   */
  getRouter() {
    return this.router;
  }
}

module.exports = UserRoutes; 