const { getLogger } = require('../config/logger');

const logger = getLogger('http');

function safeSerialize(data) {
  try {
    const json = JSON.stringify(data);
    if (json.length > 2000) {
      return `${json.slice(0, 2000)}...`;
    }
    return json;
  } catch (error) {
    return '[unserializable]';
  }
}

module.exports = function responseLogger(req, res, next) {
  const start = Date.now();
  const { method } = req;
  const url = req.originalUrl || req.url;
  const requestId = req.headers['x-request-id'];
  let responseBody;
  let responseLogged = false;

  const originalJson = res.json.bind(res);
  res.json = function jsonWithLogging(body) {
    responseBody = body;
    return originalJson(body);
  };

  const logResponse = () => {
    if (responseLogged) {
      return;
    }
    responseLogged = true;
    const duration = Date.now() - start;
    const payload = {
      method,
      url,
      statusCode: res.statusCode,
      duration,
      ip: req.ip,
      language: req.language,
      userId: req.user?.id,
      query: req.query,
      params: req.params,
      requestId
    };
    if (responseBody !== undefined) {
      payload.response = safeSerialize(responseBody);
    }
    logger.info('接口响应', payload);
  };

  res.on('finish', logResponse);
  res.on('close', logResponse);

  next();
};

