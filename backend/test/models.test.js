const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const News = require('../models/News');
const PlanChangeRequest = require('../models/PlanChangeRequest');
const StudentProfile = require('../models/StudentProfile');
const TrainingDiary = require('../models/TrainingDiary');
const User = require('../models/User');
const WorkoutHistory = require('../models/WorkoutHistory');

test('renamed models keep existing MongoDB collections', () => {
  assert.equal(TrainingDiary.collection.collectionName, 'trainingplans');
  assert.equal(PlanChangeRequest.collection.collectionName, 'planrequests');
  assert.equal(News.collection.collectionName, 'news');
});

test('student profile validates and stores centralized membership and nutrition data', () => {
  const profile = new StudentProfile({
    user: new mongoose.Types.ObjectId(),
    tariff: 'VIP',
    age: 24,
    birthYear: 2002,
    trainerId: new mongoose.Types.ObjectId(),
    nutrition: {
      sex: 'female',
      age: 24,
      height: 168,
      weight: 62,
      activity: 1.55,
      goal: 'maintain',
    },
  });

  assert.equal(profile.validateSync(), undefined);
  assert.equal(profile.nutrition.height, 168);
  assert.equal(profile.tariff, 'VIP');
  assert.equal(profile.birthYear, 2002);
});

test('new registrations can remain pending while existing account model defaults to approved', () => {
  const existing = new User({ username: 'Coach', email: 'coach@example.com', password: 'hashed' });
  const hydrated = User.hydrate({ username: 'Legacy', email: 'legacy@example.com', password: 'hashed' });
  const pending = new User({
    username: 'New member',
    email: 'new@example.com',
    password: 'hashed',
    approvalStatus: 'pending',
  });

  assert.equal(existing.approvalStatus, 'approved');
  assert.equal(hydrated.approvalStatus, 'approved');
  assert.equal(pending.approvalStatus, 'pending');
});

test('training plans and workout history store program schedules and set-level results', () => {
  const student = new mongoose.Types.ObjectId();
  const plan = new TrainingDiary({
    student,
    weekStart: new Date('2026-12-07'),
    programType: 'full_body_3',
    daysPerWeek: 3,
    trainingDays: [1, 3, 5],
    exercises: [{ name: 'Тяга', muscleGroup: 'Спина', sets: 2, reps: 8, weight: 40 }],
  });
  const workout = new WorkoutHistory({
    student,
    plan: plan._id,
    trainingSession: 1,
    exercises: [{
      planExerciseId: plan.exercises[0]._id,
      name: 'Тяга',
      reps: 15,
      weight: 40,
      sets: [
        { targetReps: 8, targetWeight: 40, actualReps: 8, weight: 40 },
        { targetReps: 8, targetWeight: 40, actualReps: 7, weight: 40, comment: 'Зупинився раніше' },
      ],
    }],
  });

  assert.equal(plan.validateSync(), undefined);
  assert.equal(workout.validateSync(), undefined);
  assert.equal(workout.exercises[0].sets[1].actualReps, 7);
  assert.equal(workout.exercises[0].sets[1].comment, 'Зупинився раніше');
});
