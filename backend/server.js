require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(express.json({ limit: '10mb' }));
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('CORS origin is not allowed'));
  },
}));

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;
const JWT_SECRET = process.env.JWT_SECRET;

if (!MONGO_URI) {
  console.error('MONGO_URI is required');
  process.exit(1);
}

if (!JWT_SECRET) {
  console.error('JWT_SECRET is required');
  process.exit(1);
}

if (Buffer.byteLength(JWT_SECRET, 'utf8') < 32) {
  console.error('JWT_SECRET must be at least 32 bytes');
  process.exit(1);
}


//Підключення роутів auth
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);
//Підключення роута news
const newsRoutes = require('./routes/news');
app.use('/api/news', newsRoutes);
//Підключення роута courses
const coursesRoutes = require('./routes/courses');
app.use('/api/courses', coursesRoutes);
//Підключення роута lessons
const lessonsRoutes = require('./routes/lessons');
app.use('/api/lessons', lessonsRoutes);
//Підключення роута progress
const progressRoutes = require('./routes/progress');
app.use('/api/progress', progressRoutes);
const planRequestRoutes = require('./routes/planRequests');
app.use('/api/plan-requests', planRequestRoutes);
const adminRoutes = require('./routes/admin');
app.use('/api/admin', adminRoutes);
const workoutRoutes = require('./routes/workouts');
app.use('/api/workouts', workoutRoutes);
const planRoutes = require('./routes/plans');
app.use('/api/plans', planRoutes);
const profileRoutes = require('./routes/profile');
app.use('/api/profile', profileRoutes);


// Підключення до бази даних
mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => console.log('MongoDB Connected'))
  .catch(err => console.log(err));

app.get('/', (req, res) => {
  res.send('Server is running...');
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));