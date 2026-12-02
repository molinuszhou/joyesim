const jwt = require('jsonwebtoken');
const jwksClient = require('jwks-rsa');

const APPLE_ISSUER = 'https://appleid.apple.com';
const APPLE_JWKS_URI = 'https://appleid.apple.com/auth/keys';

class AppleAuthService {
  constructor() {
    this.client = jwksClient({
      jwksUri: APPLE_JWKS_URI,
      cache: true,
      cacheMaxAge: 86400000
    });
  }

  getKey(header, callback) {
    this.client.getSigningKey(header.kid, (err, key) => {
      if (err) {
        return callback(err);
      }
      const signingKey = key.publicKey || key.rsaPublicKey;
      callback(null, signingKey);
    });
  }

  async verifyIdentityToken(identityToken, clientId) {
    return new Promise((resolve, reject) => {
      jwt.verify(
        identityToken,
        (header, callback) => {
          this.getKey(header, callback);
        },
        {
          audience: clientId,
          issuer: APPLE_ISSUER,
          algorithms: ['RS256']
        },
        (err, decoded) => {
          if (err) {
            return reject(err);
          }
          resolve(decoded);
        }
      );
    });
  }

  async verifyAppleLogin(identityToken, clientId) {
    try {
      const decoded = await this.verifyIdentityToken(identityToken, clientId);
      
      return {
        success: true,
        data: {
          sub: decoded.sub,
          email: decoded.email || null,
          email_verified: decoded.email_verified === 'true' || decoded.email_verified === true,
          iss: decoded.iss,
          aud: decoded.aud,
          exp: decoded.exp,
          iat: decoded.iat,
          nonce: decoded.nonce || null
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = new AppleAuthService();

