function assertJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    const error = new Error('JWT_SECRET must be at least 32 bytes');
    error.name = 'ServerConfigurationError';
    error.code = 'SERVER_CONFIGURATION_ERROR';
    error.statusCode = 503;
    throw error;
  }
}

module.exports = { assertJwtSecret };
