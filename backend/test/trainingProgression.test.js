const test = require('node:test');
const assert = require('node:assert/strict');
const { nextWeekExercise } = require('../utils/trainingProgression');

function sessionResult(session, actualReps = [8, 8], weight = 50) {
  return {
    trainingSession: session,
    exercises: [{
      planExerciseId: 'exercise-1',
      name: 'Тяга',
      sets: actualReps.map((reps) => ({ actualReps: reps, weight })),
    }],
  };
}

test('progresses only after every set in every scheduled session reaches its target', () => {
  const exercise = {
    _id: 'exercise-1',
    name: 'Тяга',
    session: 0,
    sets: 2,
    reps: 8,
    weight: 50,
    weightMode: 'barbell',
  };

  assert.equal(nextWeekExercise(exercise, [sessionResult(1), sessionResult(2)], 3).weight, 50);
  assert.equal(nextWeekExercise(exercise, [sessionResult(1), sessionResult(2), sessionResult(3, [8, 7])], 3).weight, 50);
  assert.equal(nextWeekExercise(exercise, [sessionResult(1), sessionResult(2), sessionResult(3)], 3).weight, 52.5);
});

test('dumbbell progression increases per-dumbbell load by one kilogram', () => {
  const exercise = {
    _id: 'exercise-1',
    name: 'Жим гантелей',
    session: 1,
    sets: 2,
    reps: 10,
    weight: 12,
    weightMode: 'dumbbell',
  };

  assert.equal(nextWeekExercise(exercise, [sessionResult(1, [10, 10], 12)], 3).weight, 13);
  assert.equal(nextWeekExercise(exercise, [sessionResult(1, [10, 10], 10)], 3).weight, 12);
});
