const path = require('node:path');

if (require.main === module) {
  require('dotenv').config({ path: path.resolve(__dirname, '.env') });
}

const app = require('./app');
const { connectToDatabase } = require('./utils/database');
const { assertJwtSecret } = require('./utils/runtimeConfig');

if (require.main === module) {
  const port = process.env.PORT || 5000;

  Promise.resolve()
    .then(assertJwtSecret)
    .then(connectToDatabase)
    .then(() => app.listen(port, () => console.log(`Server running on port ${port}`)))
    .catch((error) => {
      const cause = error.cause;
      console.error('Failed to start API server', {
        code: error.code || 'STARTUP_FAILED',
        name: error.name,
        causeName: cause && cause.name,
        causeCode: cause && cause.code,
      });
      process.exitCode = 1;
    });
}

module.exports = app;
