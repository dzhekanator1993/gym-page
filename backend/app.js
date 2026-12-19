const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { connectToDatabase } = require('./utils/database');
const { assertJwtSecret } = require('./utils/runtimeConfig');
const { apiLimiter } = require('./middleware/rateLimiter');

const app = express();
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(express.json({ limit: '6mb' }));
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", 'https:'],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: true,
}));
app.use('/api', apiLimiter);
app.use('/api', async (req, res, next) => {
  try {
    assertJwtSecret();
    await connectToDatabase();
    next();
  } catch (error) {
    next(error);
  }
});

app.get('/', (req, res) => {
  res.send('Server is running...');
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', database: 'connected' });
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/news', require('./routes/news'));
app.use('/api/courses', require('./routes/courses'));
app.use('/api/lessons', require('./routes/lessons'));
app.use('/api/progress', require('./routes/progress'));
app.use('/api/plan-requests', require('./routes/planRequests'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/workouts', require('./routes/workouts'));
app.use('/api/plans', require('./routes/plans'));
app.use('/api/profile', require('./routes/profile'));

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  const statusCode = Number.isInteger(error.statusCode)
    ? error.statusCode
    : Number.isInteger(error.status) ? error.status : 500;
  const cause = error.cause;
  console.error('Request failed', {
    path: req.path,
    code: error.code || 'UNHANDLED_ERROR',
    causeName: cause && cause.name,
    causeCode: cause && cause.code,
    statusCode,
  });

  res.status(statusCode).json({
    message: statusCode >= 500 ? 'Service temporarily unavailable' : error.message,
  });
});

module.exports = app;
