const express = require('express');
const TrainingDiary = require('../models/TrainingDiary');
const { authMiddleware, requireRoles } = require('../middleware/authMiddleware');

const router = express.Router();

function startOfWeek(value = new Date()) {
  const date = new Date(value);
  const day = date.getDay();
  const difference = date.getDate() - day + (day === 0 ? -6 : 1);
  date.setHours(0, 0, 0, 0);
  date.setDate(difference);
  return date;
}

router.get('/mine', authMiddleware, requireRoles('student'), async (req, res) => {
  const weekStart = startOfWeek();
  const plan = await TrainingDiary.findOne({
    student: req.user.id,
    weekStart: { $lte: weekStart },
    status: 'active',
  }).sort({ weekStart: -1 });

  res.json({ success: true, data: plan });
});

module.exports = router;
