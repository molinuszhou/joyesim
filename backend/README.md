# The Official Airalo Partner API NodeJS SDK
Airalo's Node.js SDK provides extremely simple integration with the RESTful API and adds extra layer of security on top.

The SDK supports:
- Auto authentication and encryption
- Auto caching and rate limit handling
- Packages fetching of local, global, country and all combined
- Packages auto pagination on endpoints
- Compatible with Unix, macOS, Windows operating systems

# Requirements
- Node.js version >= `18.x`
- NPM or Yarn package manager

# Installation
Install the Airalo SDK using npm:
`npm install airalo-sdk`

OR

Install the Airalo SDK using yarn: `yarn add airalo-sdk`

# Initialization
The SDK provides two ways to interact with the API:

- Object usage:
```javascript
const { Airalo } = require('airalo-sdk');

const airalo = new Airalo({
    client_id: '<YOUR_API_CLIENT_ID>',              // mandatory
    client_secret: '<YOUR_API_CLIENT_SECRET>',      // mandatory
    env: 'sandbox',                                 // optional, defaults to `production`
});

// Must initialize before using
await airalo.initialize();

const allPackages = await airalo.getAllPackages(true);
```

- Static usage:
```javascript
const { AiraloStatic } = require('airalo-sdk');

// `init` must be called before using any of the methods
await AiraloStatic.init({
    client_id: '<YOUR_API_CLIENT_ID>',              // mandatory
    client_secret: '<YOUR_API_CLIENT_SECRET>',      // mandatory
    env: 'sandbox',                                 // optional, defaults to `production`
});

const allPackages = await AiraloStatic.getAllPackages(true);
```

## Cache Configuration

The SDK caches API responses to improve performance. By default, cache files are stored in `.cache` directory relative to your current working directory.

### Custom Cache Location

You can specify a custom cache directory using either of these methods:

**Programmatically:**
```javascript
const Cached = require("../helpers/Cached");

// Set custom cache path
Cached.setCachePath("./my-custom-cache");
```

**Environment Variable:**
```bash
AIRALO_SDK_CACHE_PATH="/path/to/cache"
```

**IMPORTANT: Cache path priority order**

1. Programmatically set path (via `setCachePath()` method)
2. Environment variable (`AIRALO_SDK_CACHE_PATH`)
3. Default path (`.cache` in current working directory)

Both absolute and relative paths are supported. The SDK will automatically create the cache directory if it doesn't exist.