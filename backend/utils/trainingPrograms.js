const fullBodyGroups = ['Спина', 'Ноги', 'Груди', 'Плечі', 'Біцепс', 'Трицепс', 'Прес'];

function arrangeFullBodyExercises(exercises) {
  const missingGroups = fullBodyGroups.filter((group) => !exercises.some((exercise) => (
    exercise.muscleGroup.toLocaleLowerCase('uk').includes(group.toLocaleLowerCase('uk'))
  )));
  const orderedExercises = [...exercises].sort((left, right) => {
    const leftIndex = fullBodyGroups.findIndex((group) => left.muscleGroup.toLocaleLowerCase('uk').includes(group.toLocaleLowerCase('uk')));
    const rightIndex = fullBodyGroups.findIndex((group) => right.muscleGroup.toLocaleLowerCase('uk').includes(group.toLocaleLowerCase('uk')));
    return (leftIndex < 0 ? fullBodyGroups.length : leftIndex) - (rightIndex < 0 ? fullBodyGroups.length : rightIndex);
  });
  return { exercises: orderedExercises, missingGroups };
}

module.exports = { arrangeFullBodyExercises };
