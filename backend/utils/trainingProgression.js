function setReachedTarget(exercise, history, session) {
  const completedExercise = history.exercises.find((item) => {
    const samePlanExercise = item.planExerciseId?.toString() === exercise._id.toString();
    return samePlanExercise || (!item.planExerciseId && item.name === exercise.name);
  });
  if (!completedExercise || !Array.isArray(completedExercise.sets) || completedExercise.sets.length !== exercise.sets) return false;
  return completedExercise.sets.every((set) => (
    history.trainingSession === session
    && set.actualReps >= exercise.reps
    && set.weight >= exercise.weight
  ));
}

function nextWeekExercise(exercise, histories, daysPerWeek) {
  const result = { ...exercise };
  const sessions = exercise.session === 0
    ? Array.from({ length: daysPerWeek }, (_, index) => index + 1)
    : [exercise.session];
  const completedAllSessions = sessions.every((session) => {
    const latestSession = histories.find((history) => history.trainingSession === session);
    return latestSession && setReachedTarget(exercise, latestSession, session);
  });
  if (!completedAllSessions) return result;

  if (exercise.weightMode === 'dumbbell') result.weight = Math.round((exercise.weight + 1) * 100) / 100;
  else if (exercise.weightMode !== 'bodyweight') result.weight = Math.round((exercise.weight + 2.5) * 100) / 100;
  return result;
}

module.exports = { nextWeekExercise };
