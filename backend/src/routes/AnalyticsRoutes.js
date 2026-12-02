const express = require('express');
const AnalyticsController = require('../controllers/AnalyticsController');

class AnalyticsRoutes {
  constructor() {
    this.router = express.Router();
    this.analyticsController = new AnalyticsController();
    this.setupRoutes();
  }

  setupRoutes() {
    this.router.post('/events', (req, res, next) => this.analyticsController.trackEvents(req, res, next));
  }

  getRouter() {
    return this.router;
  }
}

module.exports = AnalyticsRoutes;

