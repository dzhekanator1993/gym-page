const express = require('express');
const WorkoutHistory = require('../models/WorkoutHistory');
const TrainingDiary = require('../models/TrainingDiary');
const { authMiddleware, requireRoles } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware, requireRoles('student'));

function startOfWeek(value = new Date()) {
  const date = new Date(value);
  const difference = date.getDate() - ((date.getDay() + 6) % 7);
  date.setHours(0, 0, 0, 0);
  date.setDate(difference);
  return date;
}

router.get('/mine', async (req, res) => {
  const history = await WorkoutHistory.find({ student: req.user.id }).sort({ date: -1 }).limit(60);
  res.json({ success: true, data: history });
});

router.post('/', async (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const plan = await TrainingDiary.findOne({
    student: req.user.id,
    weekStart: { $lte: startOfWeek() },
    status: 'active',
  }).sort({ weekStart: -1 });
  const trainingSession = Number(body.trainingSession || 1);
  if (!Number.isInteger(trainingSession) || trainingSession < 1 || trainingSession > (plan?.daysPerWeek || 7)) {
    return res.status(400).json({ message: 'Оберіть тренувальний день із призначеної програми' });
  }

  const submittedExercises = Array.isArray(body.exercises) ? body.exercises : [];
  if (submittedExercises.some((exercise) => !exercise || typeof exercise !== 'object' || Array.isArray(exercise))) {
    return res.status(400).json({ message: 'Перевірте дані вправ' });
  }
  const plannedExercises = plan?.exercises.filter((exercise) => exercise.session === 0 || exercise.session === trainingSession) || [];
  if (submittedExercises.length !== plannedExercises.length) {
    return res.status(400).json({ message: 'Запис не відповідає вправам призначеного тренування' });
  }

  const exercises = [];
  for (const planned of plannedExercises) {
    const submitted = submittedExercises.find((item) => String(item.planExerciseId) === String(planned._id));
    if (!submitted || !Array.isArray(submitted.sets) || submitted.sets.length !== planned.sets) {
      return res.status(400).json({ message: `Заповніть ${planned.sets} підходи для вправи «${planned.name}»` });
    }

    const sets = [];
    for (const set of submitted.sets) {
      if (!set || typeof set !== 'object' || Array.isArray(set)) {
        return res.status(400).json({ message: 'Перевірте дані підходу' });
      }
      const actualReps = Number(set.actualReps);
      const weight = Number(set.weight);
      const comment = typeof set.comment === 'string' ? set.comment.trim() : '';
      if (!Number.isInteger(actualReps) || actualReps < 0 || actualReps > 50 || !Number.isFinite(weight) || weight < 0 || weight > 1000 || comment.length > 500) {
        return res.status(400).json({ message: 'Перевірте повторення, вагу та коментар до підходу' });
      }
      sets.push({
        targetReps: planned.reps,
        targetWeight: planned.weight,
        actualReps,
        weight,
        comment,
      });
    }

    const comment = typeof submitted.comment === 'string' ? submitted.comment.trim() : '';
    if (comment.length > 500) return res.status(400).json({ message: 'Коментар до вправи має бути до 500 символів' });
    exercises.push({
      planExerciseId: planned._id,
      session: planned.session,
      name: planned.name,
      weightMode: planned.weightMode,
      reps: sets.reduce((sum, set) => sum + set.actualReps, 0),
      weight: sets.at(-1)?.weight ?? planned.weight,
      sets,
      comment,
      completed: sets.some((set) => set.actualReps > 0),
    });
  }

  const workout = await WorkoutHistory.create({
    student: req.user.id,
    plan: plan?._id,
    trainingSession,
    date: body.date || new Date(),
    calories: body.calories || 0,
    kbju: body.kbju || {},
    exercises,
    progressNote: body.progressNote || '',
  });
  res.status(201).json({ success: true, data: workout });
});

module.exports = router;
