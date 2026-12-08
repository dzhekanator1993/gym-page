const test = require('node:test');
const assert = require('node:assert/strict');
const { arrangeFullBodyExercises } = require('../utils/trainingPrograms');

test('full-body plans are ordered by the required muscle-group sequence', () => {
  const exercises = ['Прес', 'Трицепс', 'Біцепс', 'Плечі', 'Груди', 'Ноги', 'Спина']
    .map((muscleGroup) => ({ muscleGroup, name: muscleGroup }));

  const result = arrangeFullBodyExercises(exercises);

  assert.deepEqual(result.missingGroups, []);
  assert.deepEqual(result.exercises.map((exercise) => exercise.muscleGroup), [
    'Спина', 'Ноги', 'Груди', 'Плечі', 'Біцепс', 'Трицепс', 'Прес',
  ]);
});

test('full-body plans report missing muscle groups rather than saving an incomplete split', () => {
  const result = arrangeFullBodyExercises([{ muscleGroup: 'Спина', name: 'Тяга' }]);

  assert.deepEqual(result.missingGroups, ['Ноги', 'Груди', 'Плечі', 'Біцепс', 'Трицепс', 'Прес']);
});
