const redis = require('redis');
const crypto = require('crypto');
const { getLogger } = require('../config/logger');
const { REDIS_CONFIG } = require('../config/redis');

const logger = getLogger('redis-cache');

let client;
let connectPromise = null;
let isConnecting = false;
let reconnectTimeout = null;

async function getClient() {
  if (client?.isOpen) {
    return client;
  }

  // 如果正在连接，等待连接完成
  if (connectPromise) {
    try {
      return await connectPromise;
    } catch (error) {
      // 连接失败，重置状态以便重试
      connectPromise = null;
      isConnecting = false;
    }
  }

  // 如果正在连接中，等待一下再重试
  if (isConnecting) {
    await new Promise(resolve => setTimeout(resolve, 100));
    return getClient();
  }

  isConnecting = true;
  connectPromise = connectToRedis();

  try {
    return await connectPromise;
  } catch (error) {
    connectPromise = null;
    isConnecting = false;
    throw error;
  }
}

async function connectToRedis() {
  try {
    // 如果已有客户端但未打开，先关闭
    if (client && !client.isOpen) {
      try {
        await client.quit();
      } catch (e) {
        // 忽略关闭错误
      }
      client = null;
    }

    // 合并配置，确保重连策略生效
    const clientConfig = {
      ...REDIS_CONFIG,
      socket: {
        ...REDIS_CONFIG.socket,
        reconnectStrategy: (retries) => {
          if (retries > 10) {
            logger.error('Redis重连次数过多，停止重连');
            return new Error('Redis重连失败');
          }
          // 指数退避：100ms, 200ms, 400ms, 800ms, 1600ms, 3200ms, 5000ms...
          const delay = Math.min(100 * Math.pow(2, retries), 5000);
          logger.info(`Redis将在 ${delay}ms 后重连 (第 ${retries} 次)`);
          return delay;
        }
      }
    };
    client = redis.createClient(clientConfig);

    client.on('error', error => {
      logger.error('Redis连接错误', error);
      // 连接错误时，重置连接状态以便重连
      if (client && !client.isOpen) {
        connectPromise = null;
        isConnecting = false;
      }
    });

    client.on('connect', () => {
      logger.info('Redis正在连接...');
    });

    client.on('ready', () => {
      logger.info('Redis连接成功');
      isConnecting = false;
      if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
        reconnectTimeout = null;
      }
    });

    client.on('end', () => {
      logger.warn('Redis连接已关闭');
      isConnecting = false;
      connectPromise = null;
    });

    client.on('reconnecting', () => {
      logger.info('Redis正在重连...');
    });

    await client.connect();
    return client;
  } catch (error) {
    logger.error('Redis连接失败', error);
    isConnecting = false;
    connectPromise = null;
    
    // 延迟重连，避免频繁重试
    if (!reconnectTimeout) {
      reconnectTimeout = setTimeout(() => {
        reconnectTimeout = null;
      }, 5000);
    }
    
    throw error;
  }
}

function normalizeObject(obj = {}) {
  const sortedKeys = Object.keys(obj || {}).sort();
  const normalized = {};
  sortedKeys.forEach(key => {
    normalized[key] = obj[key];
  });
  return normalized;
}

function buildCacheKey(prefix = 'cache', req, options = {}) {
  const { includeQuery = true, includeParams = true, varyByUser = false, extraIdentifiers = [] } = options;
  const parts = [req.method, req.baseUrl || '', req.path || ''];

  if (includeQuery && req.query && Object.keys(req.query).length > 0) {
    parts.push(`query=${JSON.stringify(normalizeObject(req.query))}`);
  }

  if (includeParams && req.params && Object.keys(req.params).length > 0) {
    parts.push(`params=${JSON.stringify(normalizeObject(req.params))}`);
  }

  if (req.language) {
    parts.push(`lang=${req.language}`);
  }

  if (varyByUser && req.user?.id) {
    parts.push(`user=${req.user.id}`);
  }

  if (extraIdentifiers.length > 0) {
    parts.push(...extraIdentifiers);
  }

  const rawKey = parts.filter(Boolean).join('|');
  const hashed = crypto.createHash('sha1').update(rawKey).digest('hex');
  return `${prefix}:${hashed}`;
}

async function getCache(key) {
  try {
    const redisClient = await getClient();
    if (!redisClient || !redisClient.isOpen) {
      logger.warn('Redis客户端未连接，跳过缓存获取', { key });
      return null;
    }
    const cached = await redisClient.get(key);
    if (!cached) {
      return null;
    }
    return JSON.parse(cached);
  } catch (error) {
    // 连接错误时，优雅降级，不阻塞请求
    if (error?.code === 'ECONNRESET' || error?.code === 'ECONNREFUSED' || error?.message?.includes('Connection')) {
      logger.warn('Redis连接问题，跳过缓存获取', { key, error: error.message });
    } else {
      logger.error('获取缓存失败', { key, error });
    }
    // 重置连接状态以便重连
    if (client && !client.isOpen) {
      connectPromise = null;
      isConnecting = false;
    }
    return null;
  }
}

async function setCache(key, data, ttl = 300) {
  try {
    const redisClient = await getClient();
    if (!redisClient || !redisClient.isOpen) {
      logger.warn('Redis客户端未连接，跳过缓存设置', { key });
      return;
    }
    await redisClient.set(key, JSON.stringify(data), {
      EX: ttl
    });
  } catch (error) {
    // 连接错误时，优雅降级，不阻塞请求
    if (error?.code === 'ECONNRESET' || error?.code === 'ECONNREFUSED' || error?.message?.includes('Connection')) {
      logger.warn('Redis连接问题，跳过缓存设置', { key, error: error.message });
    } else {
      logger.error('设置缓存失败', { key, error });
    }
    // 重置连接状态以便重连
    if (client && !client.isOpen) {
      connectPromise = null;
      isConnecting = false;
    }
  }
}

async function deleteByPattern(pattern) {
  try {
    const redisClient = await getClient();
    if (!redisClient || !redisClient.isOpen) {
      logger.warn('Redis客户端未连接，跳过缓存删除', { pattern });
      return;
    }
    for await (const key of redisClient.scanIterator({
      MATCH: pattern,
      COUNT: 100
    })) {
      await redisClient.del(key);
    }
  } catch (error) {
    // 连接错误时，优雅降级，不阻塞请求
    if (error?.code === 'ECONNRESET' || error?.code === 'ECONNREFUSED' || error?.message?.includes('Connection')) {
      logger.warn('Redis连接问题，跳过缓存删除', { pattern, error: error.message });
    } else {
      logger.error('删除缓存失败', { pattern, error });
    }
    // 重置连接状态以便重连
    if (client && !client.isOpen) {
      connectPromise = null;
      isConnecting = false;
    }
  }
}

function cacheMiddleware(options = {}) {
  const { keyPrefix = 'cache', ttl = 300, includeQuery = true, varyByUser = false } = options;

  return async function cacheHandler(req, res, next) {
    if (req.method !== 'GET') {
      return next();
    }

    const cacheKey = buildCacheKey(keyPrefix, req, { includeQuery, varyByUser });
    const cachedResponse = await getCache(cacheKey);
    if (cachedResponse) {
      return res.json(cachedResponse);
    }

    const originalJson = res.json.bind(res);
    res.json = body => {
      if (res.statusCode >= 200 && res.statusCode < 400) {
        setCache(cacheKey, body, ttl);
      }
      return originalJson(body);
    };

    return next();
  };
}

function invalidateCache(patterns = []) {
  return function invalidateHandler(req, res, next) {
    if (!Array.isArray(patterns) || patterns.length === 0) {
      return next();
    }

    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 400) {
        patterns.forEach(pattern => deleteByPattern(pattern));
      }
    });

    return next();
  };
}

module.exports = {
  cacheMiddleware,
  invalidateCache,
  deleteByPattern,
  getCache,
  setCache,
  buildCacheKey,
  getClient
};

