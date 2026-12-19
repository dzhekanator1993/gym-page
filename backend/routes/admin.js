const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const TrainingDiary = require('../models/TrainingDiary');
const WorkoutHistory = require('../models/WorkoutHistory');
const PlanChangeRequest = require('../models/PlanChangeRequest');
const Progress = require('../models/Progress');
const { nextWeekExercise } = require('../utils/trainingProgression');
const { arrangeFullBodyExercises } = require('../utils/trainingPrograms');
const { authMiddleware, adminOnly, requireRoles } = require('../middleware/authMiddleware');
const { requireStudentAccess } = require('../middleware/studentAccess');

const router = express.Router();
router.use(authMiddleware, requireRoles('admin', 'trainer'));

router.get('/registrations', adminOnly, async (req, res) => {
  const registrations = await User.find({ approvalStatus: 'pending' })
    .select('_id username email role approvalStatus createdAt')
    .sort({ createdAt: 1 });
  res.json({ success: true, data: registrations });
});

router.patch('/registrations/:id', adminOnly, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Некоректний ідентифікатор користувача' });
  }
  if (!['student', 'trainer'].includes(req.body?.role)) {
    return res.status(400).json({ message: 'Оберіть роль студента або тренера' });
  }

  const user = await User.findOne({
    _id: req.params.id,
    approvalStatus: 'pending',
  }).select('_id username email role approvalStatus createdAt');
  if (!user) return res.status(404).json({ message: 'Заявку не знайдено або вже опрацьовано' });

  user.role = req.body.role;
  user.approvalStatus = 'approved';
  await user.save();

  let trainerSnapshot = null;
  if (req.body.role === 'student' && req.body.trainerId && mongoose.isValidObjectId(req.body.trainerId)) {
    const trainer = await User.findOne({ _id: req.body.trainerId, role: 'trainer', approvalStatus: 'approved' });
    if (trainer) {
      await StudentProfile.findOneAndUpdate(
        { user: user._id },
        { $set: { trainerId: trainer._id, trainerName: trainer.username } },
        { upsert: true, runValidators: true },
      );
      trainerSnapshot = { _id: trainer._id.toString(), username: trainer.username };
    }
  }

  res.json({
    success: true,
    data: {
      _id: user._id.toString(),
      username: user.username,
      email: user.email,
      role: user.role,
      approvalStatus: user.approvalStatus,
      createdAt: user.createdAt,
      trainer: trainerSnapshot,
    },
  });
});

const startOfWeek = (value) => {
  const date = value ? new Date(value) : new Date();
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  date.setHours(0, 0, 0, 0);
  date.setDate(diff);
  return date;
};

router.get('/clients', async (req, res) => {
  const filter = {};
  if (req.user.role === 'trainer') filter.trainerId = req.user.id;
  const profiles = await StudentProfile.find(filter)
    .populate('user', 'username email role approvalStatus createdAt')
    .populate('trainerId', 'username')
    .sort({ createdAt: -1 });
  const clients = profiles
    .filter((profile) => profile.user && ['student', 'user'].includes(profile.user.role))
    .map(serializeClient);
  res.json({ success: true, data: clients });
});

function serializeClient(profile) {
  const data = profile.toObject();
  const user = data.user && typeof data.user === 'object' && !Array.isArray(data.user) && !data.user.toString ? data.user : {};
  const userId = data.user && typeof data.user === 'object' && !Array.isArray(data.user) ? data.user._id : data.user;
  return {
    ...data,
    ...user,
    profileId: data._id,
    _id: userId,
    user: userId,
  };
}

router.get('/trainers', adminOnly, async (req, res) => {
  const trainers = await User.find({ role: 'trainer', approvalStatus: 'approved' }).select('_id username email').sort({ username: 1 });
  res.json({ success: true, data: trainers });
});

router.patch('/clients/:id', adminOnly, async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target || !['student', 'user'].includes(target.role)) {
    return res.status(404).json({ message: 'Клієнта не знайдено' });
  }
  const profile = await StudentProfile.findOne({ user: target._id });
  if (!profile) return res.status(404).json({ message: 'Профіль не знайдено. Потрібна міграція профілів.' });

  if (req.body.approvalStatus !== undefined) {
    if (!['pending', 'approved'].includes(req.body.approvalStatus)) {
      return res.status(400).json({ message: 'Невідомий статус облікового запису' });
    }
    target.approvalStatus = req.body.approvalStatus;
  }
  if (req.body.username !== undefined) {
    target.username = String(req.body.username).trim();
  }
  if (req.body.approvalStatus !== undefined || req.body.username !== undefined) await target.save();
  const update = {};
  for (const key of ['tariff', 'age', 'birthYear', 'nutrition']) {
    if (req.body[key] !== undefined) update[key] = req.body[key];
  }

  if (req.body.trainerId !== undefined) {
    const trainerId = req.body.trainerId || null;
    if (trainerId) {
      const trainer = await User.findOne({ _id: trainerId, role: 'trainer' });
      if (!trainer) return res.status(400).json({ message: 'Оберіть існуючого тренера' });
      update.trainerId = trainer._id;
      update.trainerName = trainer.username;
    } else {
      update.trainerId = null;
      update.trainerName = '';
    }
  }

  const updatedProfile = await StudentProfile.findOneAndUpdate(
    { user: target._id },
    { $set: update },
    { new: true, runValidators: true },
  )
    .populate('user', 'username email role approvalStatus createdAt')
    .populate('trainerId', 'username');
  if (!updatedProfile) return res.status(404).json({ message: 'Профіль не знайдено' });
  res.json({ success: true, data: serializeClient(updatedProfile) });
});

router.delete('/clients/:id', adminOnly, async (req, res) => {
  const user = await User.findById(req.params.id).select('_id role');
  if (!user || !['student', 'user'].includes(user.role)) {
    return res.status(404).json({ message: 'Користувача не знайдено' });
  }

  await Promise.all([
    StudentProfile.deleteOne({ user: user._id }),
    TrainingDiary.deleteMany({ student: user._id }),
    WorkoutHistory.deleteMany({ student: user._id }),
    PlanChangeRequest.deleteMany({ student: user._id }),
    Progress.deleteMany({ userId: user._id }),
  ]);
  await User.deleteOne({ _id: user._id });
  res.json({ success: true });
});

router.get('/clients/:id/details', async (req, res) => {
  const accessible = await requireStudentAccess(req, res, req.params.id);
  if (!accessible) return;
  const profile = await StudentProfile.findOne({ user: req.params.id })
    .populate('user', 'username email role approvalStatus createdAt')
    .populate('trainerId', 'username');
  if (!profile) return res.status(404).json({ message: 'Профіль не знайдено' });
  const client = serializeClient(profile);

  const plans = await TrainingDiary.find({ student: client._id }).sort({ weekStart: -1 }).limit(8);
  const history = await WorkoutHistory.find({ student: client._id }).sort({ date: -1 }).limit(30);
  res.json({ success: true, data: { client, plans, history } });
});

router.put('/clients/:id/plan', async (req, res) => {
  const client = await requireStudentAccess(req, res, req.params.id);
  if (!client) return;
  const weekStart = startOfWeek(req.body.weekStart);
  const programType = req.body.programType === 'custom' ? 'custom' : 'full_body_3';
  const daysPerWeek = programType === 'full_body_3' ? 3 : Number(req.body.daysPerWeek);
  const trainingDays = Array.isArray(req.body.trainingDays) ? req.body.trainingDays.map(Number) : [];
  if (!Number.isInteger(daysPerWeek) || daysPerWeek < 1 || daysPerWeek > 7) {
    return res.status(400).json({ message: 'Кількість тренувальних днів має бути від 1 до 7' });
  }
  if (trainingDays.length !== daysPerWeek || trainingDays.some((day) => !Number.isInteger(day) || day < 1 || day > 7) || new Set(trainingDays).size !== trainingDays.length) {
    return res.status(400).json({ message: 'Оберіть унікальний день тижня для кожного тренування' });
  }
  trainingDays.sort((left, right) => left - right);
  const requestedExercises = Array.isArray(req.body.exercises) ? req.body.exercises : [];
  if (requestedExercises.some((exercise) => !exercise || typeof exercise !== 'object' || Array.isArray(exercise))) {
    return res.status(400).json({ message: 'Перевірте дані вправ' });
  }
  const exercises = requestedExercises.map((exercise) => ({
    ...exercise,
    name: typeof exercise.name === 'string' ? exercise.name.trim() : '',
    muscleGroup: typeof exercise.muscleGroup === 'string' ? exercise.muscleGroup.trim() : '',
    sets: Number(exercise.sets),
    reps: Number(exercise.reps),
    weight: Number(exercise.weight),
    session: exercise.session === undefined ? 0 : Number(exercise.session),
  }));
  if (exercises.length === 0) return res.status(400).json({ message: 'Додайте хоча б одну вправу' });
  if (exercises.some((exercise) => !exercise.name || !exercise.muscleGroup)) {
    return res.status(400).json({ message: 'Вкажіть назву вправи та групу м’язів' });
  }
  if (exercises.some((exercise) => (
    !Number.isInteger(exercise.sets) || exercise.sets < 1 || exercise.sets > 10
    || !Number.isInteger(exercise.reps) || exercise.reps < 1 || exercise.reps > 50
    || !Number.isFinite(exercise.weight) || exercise.weight < 0 || exercise.weight > 1000
    || !['barbell', 'dumbbell', 'bodyweight', 'machine'].includes(exercise.weightMode)
    || !Number.isInteger(exercise.session) || exercise.session < 0 || exercise.session > daysPerWeek
  ))) {
    return res.status(400).json({ message: 'Перевірте підходи, повторення, вагу та призначене тренування' });
  }

  if (programType === 'full_body_3') {
    const { exercises: orderedExercises, missingGroups } = arrangeFullBodyExercises(exercises);
    if (missingGroups.length) {
      return res.status(400).json({ message: `Full-body має містити вправи для груп: ${missingGroups.join(', ')}` });
    }
    exercises.splice(0, exercises.length, ...orderedExercises);
  }

  const plan = await TrainingDiary.findOneAndUpdate(
    { student: client._id, weekStart },
    {
      student: client._id,
      weekStart,
      title: req.body.title || (programType === 'full_body_3' ? 'Full-body · 3 дні' : 'Індивідуальна програма'),
      programType,
      daysPerWeek,
      trainingDays,
      exercises,
      updatedBy: req.user.id,
      status: 'active',
    },
    { new: true, upsert: true, runValidators: true },
  );
  res.json({ success: true, data: plan });
});

router.post('/clients/:id/plan/next-week', async (req, res) => {
  const client = await requireStudentAccess(req, res, req.params.id);
  if (!client) return;

  const currentWeek = startOfWeek();
  const currentPlan = await TrainingDiary.findOne({
    student: client._id,
    weekStart: { $lte: currentWeek },
  }).sort({ weekStart: -1 });
  if (!currentPlan) return res.status(404).json({ message: 'Поточний план не знайдено' });

  const nextWeek = new Date(currentWeek);
  nextWeek.setDate(nextWeek.getDate() + 7);
  const histories = await WorkoutHistory.find({
    student: client._id,
    plan: currentPlan._id,
    date: { $gte: currentPlan.weekStart, $lt: nextWeek },
  }).sort({ date: -1 });
  const exercises = currentPlan.exercises.map((exercise) => (
    nextWeekExercise(exercise.toObject(), histories, currentPlan.daysPerWeek)
  ));
  const plan = await TrainingDiary.findOneAndUpdate(
    { student: client._id, weekStart: nextWeek },
    {
      student: client._id,
      weekStart: nextWeek,
      title: `${currentPlan.title} · наступний тиждень`,
      programType: currentPlan.programType,
      daysPerWeek: currentPlan.daysPerWeek,
      trainingDays: currentPlan.trainingDays,
      exercises,
      updatedBy: req.user.id,
      status: 'active',
    },
    { new: true, upsert: true, runValidators: true },
  );
  res.json({ success: true, data: plan });
});

module.exports = router;
