const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const { authMiddleware } = require('../middleware/authMiddleware');
const { authLimiter } = require('../middleware/rateLimiter');

const router = express.Router();
const getRole = (role) => role === 'user' ? 'student' : role;

const TOKEN_VERSION = 1;

router.post('/register', authLimiter, async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Заповніть усі поля' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Пароль повинен містити мінімум 8 символів' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(409).json({ message: 'Email вже використовується' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({
      username,
      email,
      password: hashedPassword,
      role: 'student',
      approvalStatus: 'pending',
    });
    await newUser.save();
    try {
      await StudentProfile.create({ user: newUser._id });
    } catch (error) {
      await User.deleteOne({ _id: newUser._id });
      throw error;
    }

    res.status(201).json({ message: 'Реєстрацію створено. Дочекайтеся підтвердження адміністратора.' });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'Email або імʼя вже використовується' });
    throw error;
  }
});

router.post('/login', authLimiter, async (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const user = await User.findOne({ email });
  if (!user || !password || !await bcrypt.compare(password, user.password)) {
    return res.status(401).json({ message: 'Невірний email або пароль' });
  }
  if (user.approvalStatus !== 'approved') {
    return res.status(403).json({ message: 'Обліковий запис очікує підтвердження адміністратора' });
  }

  const token = jwt.sign(
    { sub: user._id.toString(), tv: user.tokenVersion },
    process.env.JWT_SECRET,
    { expiresIn: '1h', algorithm: 'HS256' }
  );

  return res.status(200).json({
    token,
    user: {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      role: getRole(user.role)
    }
  });
});

router.get('/check-token', authMiddleware, (req, res) => {
  res.json({
    valid: true,
    user: {
      id: req.user.id,
      username: req.user.username,
      email: req.user.email,
      role: req.user.role,
    },
  });
});



module.exports = router;
