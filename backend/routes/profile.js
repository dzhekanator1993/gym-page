const express = require('express');
const StudentProfile = require('../models/StudentProfile');
const { authMiddleware, requireRoles } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware, requireRoles('student'));

router.get('/mine', async (req, res) => {
  const profile = await StudentProfile.findOne({ user: req.user.id });
  if (!profile) {
    return res.status(404).json({ message: 'Профіль не знайдено. Потрібна міграція профілів.' });
  }
  res.json({ success: true, data: profile });
});

router.patch('/mine', async (req, res) => {
  const source = req.body?.nutrition;
  if (!source || typeof source !== 'object' || Array.isArray(source)) {
    return res.status(400).json({ message: 'Передайте дані КБЖУ' });
  }

  const nutrition = {};
  for (const key of ['sex', 'age', 'height', 'weight', 'activity', 'goal']) {
    if (source[key] !== undefined) nutrition[`nutrition.${key}`] = source[key];
  }
  if (Object.keys(nutrition).length === 0) {
    return res.status(400).json({ message: 'Немає даних КБЖУ для збереження' });
  }

  const profile = await StudentProfile.findOneAndUpdate(
    { user: req.user.id },
    { $set: nutrition },
    { new: true, runValidators: true },
  );
  if (!profile) {
    return res.status(404).json({ message: 'Профіль не знайдено. Потрібна міграція профілів.' });
  }
  res.json({ success: true, data: profile });
});

module.exports = router;
