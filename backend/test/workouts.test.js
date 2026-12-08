const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const TrainingDiary = require('../models/TrainingDiary');
const WorkoutHistory = require('../models/WorkoutHistory');
const workoutRouter = require('../routes/workouts');

const postWorkout = workoutRouter.stack.find((layer) => layer.route?.methods.post).route.stack[0].handle;

function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function mockPlan() {
  const planExerciseId = new mongoose.Types.ObjectId();
  const plan = {
    _id: new mongoose.Types.ObjectId(),
    daysPerWeek: 3,
    exercises: [{
      _id: planExerciseId,
      session: 0,
      name: 'Жим гантелей',
      muscleGroup: 'Груди',
      sets: 2,
      reps: 10,
      weight: 12,
      weightMode: 'dumbbell',
    }],
  };
  const findOne = TrainingDiary.findOne;
  const create = WorkoutHistory.create;
  TrainingDiary.findOne = () => ({ sort: async () => plan });
  let created;
  WorkoutHistory.create = async (data) => {
    created = data;
    return data;
  };
  return {
    planExerciseId,
    plan,
    getCreated: () => created,
    restore: () => {
      TrainingDiary.findOne = findOne;
      WorkoutHistory.create = create;
    },
  };
}

test('workout API persists actual repetitions, weights, and comments for each prescribed set', async () => {
  const mocks = mockPlan();
  const res = response();
  try {
    await postWorkout({
      user: { id: new mongoose.Types.ObjectId().toString() },
      body: {
        trainingSession: 1,
        exercises: [{
          planExerciseId: mocks.planExerciseId.toString(),
          sets: [
            { actualReps: 10, weight: 12, comment: '' },
            { actualReps: 8, weight: 10, comment: 'Зменшив вагу' },
          ],
        }],
      },
    }, res);
  } finally {
    mocks.restore();
  }

  assert.equal(res.statusCode, 201);
  assert.equal(mocks.getCreated().exercises[0].sets[0].targetReps, 10);
  assert.equal(mocks.getCreated().exercises[0].sets[1].targetWeight, 12);
  assert.equal(mocks.getCreated().exercises[0].sets[1].actualReps, 8);
  assert.equal(mocks.getCreated().exercises[0].sets[1].weight, 10);
  assert.equal(mocks.getCreated().exercises[0].sets[1].comment, 'Зменшив вагу');
  assert.equal(mocks.getCreated().exercises[0].weightMode, 'dumbbell');
});

test('workout API rejects a set count that differs from the assigned plan', async () => {
  const mocks = mockPlan();
  const res = response();
  try {
    await postWorkout({
      user: { id: new mongoose.Types.ObjectId().toString() },
      body: {
        trainingSession: 1,
        exercises: [{
          planExerciseId: mocks.planExerciseId.toString(),
          sets: [{ actualReps: 10, weight: 12 }],
        }],
      },
    }, res);
  } finally {
    mocks.restore();
  }

  assert.equal(res.statusCode, 400);
  assert.equal(mocks.getCreated(), undefined);
});
