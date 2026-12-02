const express = require('express');
const cors = require('cors');
const bodyParser = require("body-parser");
const { testConnection } = require('./config/database');
const { getLogger } = require('./config/logger');
const UserRoutesI18n = require('./routes/UserRoutesI18n');
const AiraloRoutesI18n = require('./routes/AiraloRoutesI18n');
const CityRoutesI18n = require('./routes/CityRoutesI18n');
const PackageSyncRoutes = require('./routes/PackageSyncRoutes');
const OperatorRoutesI18n = require('./routes/OperatorRoutesI18n');
const PaymentRoutes = require('./routes/PaymentRoutes');
const QuestionRoutes = require('./routes/QuestionRoutes');
const AnalyticsRoutes = require('./routes/AnalyticsRoutes');
const GlobalDiscountRoutes = require('./routes/GlobalDiscountRoutes');
const I18nMiddleware = require('./middleware/I18nMiddleware');
const { airalo, API_REQUEST_URL, API_ENDPOINTS, Cached, tokenManager } = require('./config/airalo');
const PackageSyncService = require('./services/PackageSyncService');
const DiscountService = require('./services/DiscountService');
const EmailServiceImpl = require('./servicesimpl/EmailServiceImpl');
const { BASE_URL } = require('./config/other');
const HttpClient = require('../utils/httpClient');
const { initializeStripe } = require('./config/stripe');
const responseLogger = require('./middleware/ResponseLogger');

/**
 * 主服务器类（国际化版本）
 * 负责启动和管理Express应用，支持多语言
 */
class ServerI18n {
  constructor() {
    this.logger = getLogger('server');
    this.app = express();
    this.port = process.env.PORT || 3000;
    this.i18nMiddleware = new I18nMiddleware();
    this.packageSyncService = new PackageSyncService();
    this.emailService = new EmailServiceImpl();
    this.setupMiddleware();
    this.setupRoutes();
  }

  /**
   * 设置中间件
   */
  setupMiddleware() {
    // CORS中间件
    this.app.use(cors({
      origin: process.env.CORS_ORIGIN || '*',
      credentials: true
    }));

    // Stripe Webhook 路由需要原始 body（在 JSON 解析之前）
    // 使用 express.raw() 来获取原始请求体，用于签名验证
    this.app.use('/api/payment/webhook/stripe', express.raw({ type: 'application/json' }));

    // JSON解析中间件
    this.app.use(bodyParser.json({ limit: '10mb' }));
    this.app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

    // 静态文件服务中间件 - 用于提供图片文件
    this.app.use('/images', express.static('public/image'));
    // 提供静态html文件
    this.app.use('/policy', express.static('public/policy'));
    // 前端静态页面
    this.app.use('/h5', express.static('public/h5'));

    // 国际化中间件
    this.app.use(this.i18nMiddleware.detectLanguage.bind(this.i18nMiddleware));

    // 请求日志中间件
    this.app.use((req, res, next) => {
      this.logger.info(`${new Date().toISOString()} - ${req.method} ${req.path} - Language: ${req.language}`);
      next();
    });

    // 接口响应日志
    this.app.use(responseLogger);
  }

  /**
   * 设置路由
   */
  setupRoutes() {
    // 根路径
    this.app.get("/", (req, res) => {
      res.i18nSuccess('server_running', {
        message: 'Welcome to esim backend',
        timestamp: new Date().toISOString()
      });
    });

    // Webhook 校验与接收（根路径）
    this.app.head('/api/v1/airalo/webhook', (req, res) => {
      res.status(200).end();
    });
    this.app.post('/api/v1/airalo/webhook', async (req, res) => {
      try {
        this.logger.info('Webhook payload received', { body: req.body });
        await this.emailService.sendWebhookNotification(req.body);
      } catch (error) {
        this.logger.error('处理 Webhook 请求失败:', error);
      }
      res.status(200).json({ message: 'ok' });
    });

    // 健康检查端点
    this.app.get('/health', (req, res) => {
      res.i18nSuccess('server_running', {
        timestamp: new Date().toISOString()
      });
    });

    // API版本前缀
    const apiPrefix = '/api';

    // 用户路由
    const userRoutes = new UserRoutesI18n();
    this.app.use(`${apiPrefix}/users`, userRoutes.getRouter());

    // Airalo路由
    const airaloRoutes = new AiraloRoutesI18n();
    this.app.use(`${apiPrefix}/airalo`, airaloRoutes.getRouter());

    // 城市路由
    const cityRoutes = new CityRoutesI18n();
    this.app.use(`${apiPrefix}/cities`, cityRoutes.getRouter());

    // 套餐同步路由
    const packageSyncRoutes = new PackageSyncRoutes();
    this.app.use(`${apiPrefix}/package-sync`, packageSyncRoutes.getRouter());

    // 运营商路由
    const operatorRoutes = new OperatorRoutesI18n();
    this.app.use(`${apiPrefix}/operators`, operatorRoutes.getRouter());

    // 支付路由
    const paymentRoutes = new PaymentRoutes();
    this.app.use(`${apiPrefix}/payment`, paymentRoutes.getRouter());

    // 常见问题路由
    const questionRoutes = new QuestionRoutes();
    this.app.use(`${apiPrefix}/questions`, questionRoutes.getRouter());

    // 用户行为分析路由
    const analyticsRoutes = new AnalyticsRoutes();
    this.app.use(`${apiPrefix}/analytics`, analyticsRoutes.getRouter());

    // 全局折扣路由
    const globalDiscountRoutes = new GlobalDiscountRoutes();
    this.app.use(`${apiPrefix}/global-discount`, globalDiscountRoutes.getRouter());

    // 404处理
    this.app.use(this.i18nMiddleware.notFoundHandler.bind(this.i18nMiddleware));
 
    // 错误处理中间件
    this.app.use(this.i18nMiddleware.errorHandler.bind(this.i18nMiddleware));
  }

  /**
   * 启动服务器
   */
  async start() {
    try {
      try {
        await Cached.clearCache();
        // 使用TokenManager初始化，它会自动管理token的刷新
        await tokenManager.initialize();
        this.logger.info('Airalo SDK initialized successfully');
      } catch (error) {
        this.logger.error('Failed to initialize Airalo SDK:', error);
        throw error;
      }

      try {
        initializeStripe();
        this.logger.info('Stripe initialized successfully');
      } catch (error) {
        this.logger.error('Failed to initialize Stripe:', error);
        throw error;
      }
      
      this.logger.info('数据库连接成功');

      this.app.listen(this.port, async () => {
        this.logger.info(`服务器已启动，端口: ${this.port}, API文档: ${BASE_URL}/api/v1, 健康检查: ${BASE_URL}/health, 支持的语言: zh-CN, zh-TW, en`);
        try {
          const discountService = new DiscountService();
          await discountService.loadDiscountsToRedis();
          this.logger.info('Package discounts loaded to Redis successfully');
        } catch (error) {
          this.logger.error('Failed to load package discounts to Redis:', error);
        }
        // 等项目部署完成后再进行通知订阅（低数据Webhook）
          try {
            const webhookUrl = `${BASE_URL}/api/v1/airalo/webhook`;
            const apiUrl = API_REQUEST_URL + API_ENDPOINTS.NOTIFICATIONS_OPT_IN;
            const token = await tokenManager.getToken();
            await HttpClient.post(apiUrl, {
              headers: {
                Authorization: 'Bearer ' + token,
                'Accept': 'application/json'
              },
              json: {
                type: 'webhook_low_data',
                webhook_url: webhookUrl
              }
            });
            this.logger.info('Airalo notifications opt-in successful', { webhookUrl });
          } catch (error) {
            this.logger.error('Airalo notifications opt-in failed', { error: error?.response?.data || error });
          }
      });

      // await this.packageSyncService.startSync(1);
      // this.logger.info('套餐同步服务已启动');

      const AiraloControllerI18n = require('./controllers/AiraloControllerI18n');
      const airaloController = new AiraloControllerI18n();
      airaloController.startPackageHistorySyncTask();
      this.logger.info('套餐历史记录同步任务已启动');

      // 优雅关闭处理
      process.on('SIGTERM', () => {
        this.logger.info('收到SIGTERM信号，正在关闭服务器...');
        this.stop();
      });

      process.on('SIGINT', () => {
        this.logger.info('收到SIGINT信号，正在关闭服务器...');
        this.stop();
      });

    } catch (error) {
      this.logger.error('服务器启动失败:', error);
      process.exit(1);
    }
  }

  stop() {
    this.logger.info('服务器正在关闭...');
    
    if (this.packageSyncService) {
      this.packageSyncService.stopSync();
      this.logger.info('套餐同步服务已停止');
    }
    
    process.exit(0);
  }
}

// 如果直接运行此文件，启动服务器
if (require.main === module) {
  const server = new ServerI18n();
  const logger = getLogger('server');
  server.start().catch((error) => {
    logger.error('服务器启动失败:', error);
  });
}

module.exports = ServerI18n; 