const { executeQuery } = require('../config/database');
const {
  OPERATOR_QUERIES,
  PACKAGE_QUERIES,
  PRICE_QUERIES,
  COVERAGE_QUERIES,
  NETWORK_QUERIES
} = require('../sql/operatorPackageQueries');
const OperatorCacheService = require('../services/OperatorCacheService');

const operatorCacheService = new OperatorCacheService();

class OperatorPackageDb {
  static async getOperatorsByCitySlug(citySlug) {
    return executeQuery(OPERATOR_QUERIES.getByCitySlug, [citySlug]);
  }

  static async getOperatorById(id) {
    const result = await executeQuery(OPERATOR_QUERIES.getById, [id]);
    return result[0] || null;
  }

  static async getPackageByPackageId(packageId) {
    const result = await executeQuery(PACKAGE_QUERIES.getByPackageId, [packageId]);
    return result[0] || null;
  }

  static async getPackageByPackageIdWithOperator(packageId) {
    const result = await executeQuery(PACKAGE_QUERIES.getByPackageIdWithOperator, [packageId]);
    return result[0] || null;
  }

  static async getPackagesByOperatorIdAndType(operatorId, packageType) {
    return executeQuery(PACKAGE_QUERIES.getByOperatorIdAndType, [operatorId, packageType]);
  }

  static async getPackagesByOperatorIdAndTypeWithOperator(operatorId, packageType) {
    return executeQuery(PACKAGE_QUERIES.getByOperatorIdAndTypeWithOperator, [operatorId, packageType]);
  }

  static async getPackagesByOperatorIdsAndType(operatorIds, packageType) {
    if (operatorIds.length === 0) return [];
    const query = PACKAGE_QUERIES.getByOperatorIdsAndType(operatorIds, packageType);
    return executeQuery(query.sql, query.params);
  }

  static async getPricesByPackageId(packageId) {
    return executeQuery(PRICE_QUERIES.getByPackageId, [packageId]);
  }

  static async getPricesByPackageIds(packageIds) {
    if (packageIds.length === 0) return [];
    const query = PRICE_QUERIES.getByPackageIds(packageIds);
    return executeQuery(query.sql, query.params);
  }

  static buildPriceData(prices) {
    const priceData = {};
    for (const price of prices) {
      if (!priceData[price.price_type]) {
        priceData[price.price_type] = {};
      }
      priceData[price.price_type][price.currency] = parseFloat(price.amount);
    }
    return priceData;
  }

  static async getCountriesByOperatorId(operatorId, citySlug = null) {
    if (citySlug && operatorCacheService.isGlobalOrRegional(citySlug)) {
      const cached = await operatorCacheService.getCountriesFromCache(operatorId);
      if (cached) {
        return cached;
      }
    }
    return executeQuery(COVERAGE_QUERIES.getCountriesByOperatorId, [operatorId]);
  }

  static async getCountriesByOperatorIds(operatorIds) {
    if (operatorIds.length === 0) return [];
    const query = COVERAGE_QUERIES.getCountriesByOperatorIds(operatorIds);
    return executeQuery(query.sql, query.params);
  }

  static async getCoveragesByOperatorId(operatorId, citySlug = null) {
    if (citySlug && operatorCacheService.isGlobalOrRegional(citySlug)) {
      const cached = await operatorCacheService.getCoveragesFromCache(operatorId);
      if (cached) {
        return cached;
      }
    }
    return executeQuery(COVERAGE_QUERIES.getByOperatorId, [operatorId]);
  }

  static async getCoveragesByOperatorIds(operatorIds) {
    if (operatorIds.length === 0) return [];
    const query = COVERAGE_QUERIES.getByOperatorIds(operatorIds);
    return executeQuery(query.sql, query.params);
  }

  static async getNetworksByCoverageId(coverageId) {
    return executeQuery(NETWORK_QUERIES.getByCoverageId, [coverageId]);
  }

  static async getNetworksByCoverageIds(coverageIds) {
    if (coverageIds.length === 0) return [];
    const query = NETWORK_QUERIES.getByCoverageIds(coverageIds);
    return executeQuery(query.sql, query.params);
  }

  static groupByOperatorId(items, key = 'operator_id') {
    const grouped = {};
    for (const item of items) {
      const id = item[key];
      if (!grouped[id]) {
        grouped[id] = [];
      }
      grouped[id].push(item);
    }
    return grouped;
  }

  static groupByPackageId(prices) {
    const grouped = {};
    for (const price of prices) {
      const packageId = price.package_id;
      if (!grouped[packageId]) {
        grouped[packageId] = {};
      }
      if (!grouped[packageId][price.price_type]) {
        grouped[packageId][price.price_type] = {};
      }
      grouped[packageId][price.price_type][price.currency] = parseFloat(price.amount);
    }
    return grouped;
  }

  static groupByCoverageId(networks) {
    const grouped = {};
    for (const network of networks) {
      const coverageId = network.coverage_id;
      if (!grouped[coverageId]) {
        grouped[coverageId] = [];
      }
      grouped[coverageId].push(network);
    }
    return grouped;
  }
}

module.exports = OperatorPackageDb;

