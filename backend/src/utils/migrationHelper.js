const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { executeQuery } = require('../config/database');
const { getLogger } = require('../config/logger');

/**
 * 数据库迁移辅助工具
 * 帮助从SQLite迁移到MySQL
 */
class MigrationHelper {
  constructor() {
    this.logger = getLogger('migration');
    this.sqlitePath = path.join(__dirname, '../../esim.db');
  }

  /**
   * 检查SQLite数据库是否存在
   */
  checkSqliteExists() {
    const fs = require('fs');
    return fs.existsSync(this.sqlitePath);
  }

  /**
   * 从SQLite读取数据
   */
  async readFromSqlite() {
    return new Promise((resolve, reject) => {
      const db = new sqlite3.Database(this.sqlitePath, (err) => {
        if (err) {
          reject(err);
          return;
        }

        db.all("SELECT name FROM sqlite_master WHERE type='table'", (err, tables) => {
          if (err) {
            reject(err);
            return;
          }

          const data = {};
          let completed = 0;

          tables.forEach(table => {
            db.all(`SELECT * FROM ${table.name}`, (err, rows) => {
              if (err) {
                reject(err);
                return;
              }
              data[table.name] = rows;
              completed++;

              if (completed === tables.length) {
                db.close();
                resolve(data);
              }
            });
          });
        });
      });
    });
  }

  /**
   * 迁移用户数据到MySQL
   */
  async migrateUsers(users) {
    this.logger.info('迁移用户数据...');
    
    for (const user of users) {
      try {
        // 检查用户是否已存在
        const existingUser = await executeQuery(
          'SELECT id FROM users WHERE username = ? OR email = ?',
          [user.username, user.email]
        );

        if (existingUser.length === 0) {
          await executeQuery(
            'INSERT INTO users (username, password, email, is_admin, created_at) VALUES (?, ?, ?, ?, ?)',
            [user.username, user.password, user.email, user.is_admin || false, user.created_at || new Date()]
          );
          this.logger.info(`用户 ${user.username} 迁移成功`);
        } else {
          this.logger.info(`用户 ${user.username} 已存在，跳过`);
        }
      } catch (error) {
        this.logger.error(`迁移用户 ${user.username} 失败:`, error);
      }
    }
  }

  /**
   * 迁移产品数据到MySQL
   */
  async migrateProducts(products) {
    this.logger.info('迁移产品数据...');
    
    for (const product of products) {
      try {
        // 检查产品是否已存在
        const existingProduct = await executeQuery(
          'SELECT id FROM products WHERE name = ?',
          [product.name]
        );

        if (existingProduct.length === 0) {
          await executeQuery(
            'INSERT INTO products (name, description, price, currency, category, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [
              product.name,
              product.description,
              product.price,
              product.currency || 'USD',
              product.category,
              product.is_active !== false,
              product.created_at || new Date()
            ]
          );
          this.logger.info(`产品 ${product.name} 迁移成功`);
        } else {
          this.logger.info(`产品 ${product.name} 已存在，跳过`);
        }
      } catch (error) {
        this.logger.error(`迁移产品 ${product.name} 失败:`, error);
      }
    }
  }

  /**
   * 迁移订单数据到MySQL
   */
  async migrateOrders(orders) {
    this.logger.info('迁移订单数据...');
    
    for (const order of orders) {
      try {
        // 检查订单是否已存在
        const existingOrder = await executeQuery(
          'SELECT id FROM orders WHERE order_number = ?',
          [order.order_number]
        );

        if (existingOrder.length === 0) {
          await executeQuery(
            'INSERT INTO orders (user_id, order_number, status, total_amount, currency, is_first_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [
              order.user_id,
              order.order_number,
              order.status || 'pending',
              order.total_amount,
              order.currency || 'USD',
              0, // 迁移数据默认为非第一次订单
              order.created_at || new Date()
            ]
          );
          this.logger.info(`订单 ${order.order_number} 迁移成功`);
        } else {
          this.logger.info(`订单 ${order.order_number} 已存在，跳过`);
        }
      } catch (error) {
        this.logger.error(`迁移订单 ${order.order_number} 失败:`, error);
      }
    }
  }

  /**
   * 执行完整迁移
   */
  async migrate() {
    try {
      if (!this.checkSqliteExists()) {
        this.logger.info('SQLite数据库文件不存在，跳过迁移');
        return;
      }

      this.logger.info('开始从SQLite迁移到MySQL...');
      
      // 读取SQLite数据
      const data = await this.readFromSqlite();
      
      // 迁移用户数据
      if (data.users) {
        await this.migrateUsers(data.users);
      }

      // 迁移产品数据
      if (data.products) {
        await this.migrateProducts(data.products);
      }

      // 迁移订单数据
      if (data.orders) {
        await this.migrateOrders(data.orders);
      }

      this.logger.info('数据迁移完成！');
    } catch (error) {
      this.logger.error('数据迁移失败:', error);
      throw error;
    }
  }
}

module.exports = MigrationHelper; 