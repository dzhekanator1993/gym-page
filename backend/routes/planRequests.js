const express = require('express');
const PlanChangeRequest = require('../models/PlanChangeRequest');
const StudentProfile = require('../models/StudentProfile');
const { authMiddleware, requireRoles } = require('../middleware/authMiddleware');
const { getAccessibleStudent } = require('../middleware/studentAccess');

const router = express.Router();
router.use(authMiddleware);

router.post('/', requireRoles('student'), async (req, res) => {
  try {
    const text = String(req.body.text || '').trim();
    if (text.length < 3) {
      return res.status(400).json({ message: 'Опишіть побажання детальніше' });
    }

    const pending = await PlanChangeRequest.findOne({ student: req.user.id, status: 'pending' });
    if (pending) {
      return res.status(409).json({ message: 'У вас вже є запит на перевірці' });
    }

    const request = await PlanChangeRequest.create({ student: req.user.id, text });
    res.status(201).json({ success: true, data: request });
  } catch (error) {
    res.status(500).json({ message: 'Не вдалося надіслати запит' });
  }
});

router.get('/mine', requireRoles('student'), async (req, res) => {
  const requests = await PlanChangeRequest.find({ student: req.user.id }).sort({ createdAt: -1 });
  res.json({ success: true, data: requests });
});

router.get('/', requireRoles('admin', 'trainer'), async (req, res) => {
  const filter = {};
  if (req.user.role === 'trainer') {
    const students = await StudentProfile.find({ trainerId: req.user.id }).select('user');
    filter.student = { $in: students.map((student) => student.user) };
  }
  const requests = await PlanChangeRequest.find(filter)
    .populate('student', 'username email')
    .populate('reviewedBy', 'username')
    .sort({ createdAt: -1 });
  res.json({ success: true, data: requests });
});

router.patch('/:id', requireRoles('admin', 'trainer'), async (req, res) => {
  const { status, trainerResponse = '' } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ message: 'Неприпустимий статус' });
  }

  const request = await PlanChangeRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: 'Запит не знайдено' });
  if (req.user.role === 'trainer' && !await getAccessibleStudent(req.user, request.student)) {
    return res.status(403).json({ message: 'Немає доступу до цього запиту' });
  }
  if (request.status !== 'pending') return res.status(409).json({ message: 'Запит вже перевірено' });

  request.status = status;
  request.trainerResponse = String(trainerResponse).trim();
  request.reviewedBy = req.user.id;
  request.reviewedAt = new Date();
  await request.save();

  res.json({ success: true, data: request });
});

module.exports = router;
