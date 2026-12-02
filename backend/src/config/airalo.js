const { Airalo,Cached  } = require('airalo-sdk');
const tokenManager = require('../services/TokenManager');
const { AIRALO_CLIENT_ID, AIRALO_CLIENT_SECRET } = require('./constant');
// 创建Airalo实例
const airalo = new Airalo({
    // production
    // client_id: "18312018e91d21bfb8ea49ea40eb4937",
    // client_secret: "ruZG1yK7QNPzLCY35tCHhGEkcV9O783Nm7F5vNkE",
    // sandbox 
    // client_id: "42f22bbe5d3ec274ea5fe3be8830479e",
    // client_secret: "OJGNOlMKeRyemeXKSN5dpTU3Io5pWev4g0eDcnvB",
    client_id: AIRALO_CLIENT_ID,
    client_secret: AIRALO_CLIENT_SECRET
});

// https://sandbox-partners-api.airalo.com/v2/

const API_REQUEST_URL = 'https://partners-api.airalo.com/v2/';
const API_ENDPOINTS = {
    TOKEN: "token",
    PACKAGES: "packages",
    ORDERS_SLUG: "orders",
    ASYNC_ORDERS_SLUG: "orders-async",
    SIMS: "sims",
    SIMS_USAGE: "usage",
    SIMS_TOPUPS: "topups",
    SIMS_PACKAGES: "packages",
    TOPUPS_SLUG: "orders/topups",
    VOUCHERS_SLUG: "voucher/airmoney",
    VOUCHERS_ESIM_SLUG: "voucher/esim",
    EXCHANGE_RATES_SLUG: "finance/exchange-rates",
    INSTRUCTIONS_SLUG: "instructions",
    FUTURE_ORDERS: "future-orders",
    CANCEL_FUTURE_ORDERS: "cancel-future-orders",
    COMPATIBLE_DEVICES_LITE: "compatible-devices-lite",
    // New: notifications opt-in endpoint
    NOTIFICATIONS_OPT_IN: "notifications/opt-in",
}

// Cached.setCachePath("./custom-cache");

module.exports = {airalo, API_REQUEST_URL, API_ENDPOINTS, Cached, tokenManager}