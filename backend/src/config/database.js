const mysql = require('mysql2');
const { getLogger } = require('./logger');
const { DB_CONFIG } = require('./constant');
// MySQL连接配置
// Windows服务器 3.140.116.218  Linux服务器 13.238.182.222
const dbConfig = {
  ...DB_CONFIG,
  database: 'joyelle',
  waitForConnections: true,
  // 增加连接池大小以减少连接等待和死锁
  connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT) || 50,
  queueLimit: 0,
  acquireTimeout: 60000,
  timeout: 60000,
  reconnect: true
}

const logger = getLogger('database');
const pool = mysql.createPool(dbConfig);

// 测试数据库连接
async function testConnection() {
  try {
    pool.query('SELECT * FROM users', (error, results, fields) => {
      if (error) throw error;
      logger.info('测试数据库连接成功', { rows: results?.length });
    });
  } catch (error) {
    logger.error('MySQL数据库连接失败:', error);
    throw error;
  }
}

// 执行查询
async function executeQuery(sql, params = []) {
  try {
    const promisePool = pool.promise();
    const [rows] = await promisePool.query(sql, params);
    return rows;
  } catch (error) {
    logger.error('数据库查询错误:', error);
    throw error;
  }
}

// 执行事务
async function executeTransaction(queries) {
  let connection = null;
  try {
    const promisePool = pool.promise();
    connection = await promisePool.getConnection();
    await connection.beginTransaction();
    
    const results = [];
    for (const query of queries) {
      const [rows] = await connection.execute(query.sql, query.params || []);
      results.push(rows);
    }
    
    await connection.commit();
    return results;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// 获取连接
async function getConnection() {
  try {
    const promisePool = pool.promise();
    return await promisePool.getConnection();
  } catch (error) {
    logger.error('获取数据库连接失败:', error);
    throw error;
  }
}

module.exports = {
  pool,
  testConnection,
  executeQuery,
  executeTransaction,
  getConnection
}; 