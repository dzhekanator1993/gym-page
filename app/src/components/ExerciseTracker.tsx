import { type ExerciseItem } from '../utils.ts'

interface ExerciseSet {
  actualReps: string
  weight: string
  comment: string
}

interface ExerciseValue {
  comment: string
  sets: ExerciseSet[]
}

interface ExerciseTrackerProps {
  exercise: ExerciseItem
  value: ExerciseValue
  onSetChange: (setIndex: number, key: string, value: string) => void
  onCommentChange: (value: string) => void
}

const ExerciseTracker = ({ exercise, value, onSetChange, onCommentChange }: ExerciseTrackerProps) => {
  const load = exercise.weightMode === 'bodyweight'
    ? 'Вага тіла'
    : exercise.weightMode === 'dumbbell'
      ? `2 × ${exercise.weight} кг`
      : `${exercise.weight} кг`
  return (
    <article className="exercise-tracker">
      <header><div><strong>{exercise.name}</strong><small>{exercise.muscleGroup} · ціль {exercise.sets} × {exercise.reps}</small></div><b>{load}</b></header>
      <div className="set-results">
        {Array.from({ length: exercise.sets }, (_, index) => {
          const set = value.sets[index] || { actualReps: '', weight: String(exercise.weight), comment: '' }
          return (
            <div className="set-result" key={index}>
              <strong>Підхід {index + 1} <small>Ціль: {exercise.reps}</small></strong>
              <label>Факт. повтори<input type="number" min="0" max="50" value={set.actualReps} onChange={(event) => onSetChange(index, 'actualReps', event.target.value)}/></label>
              <label>Факт. вага, кг<input type="number" min="0" step="0.5" value={set.weight} onChange={(event) => onSetChange(index, 'weight', event.target.value)}/></label>
              <label>Коментар<input value={set.comment || ''} maxLength="500" onChange={(event) => onSetChange(index, 'comment', event.target.value)} placeholder="Не зміг підняти, зменшив вагу..."/></label>
            </div>
          )
        })}
      </div>
      <label className="exercise-comment">Коментар до вправи<textarea maxLength="500" value={value.comment || ''} onChange={(event) => onCommentChange(event.target.value)} placeholder="Самопочуття, техніка або примітка тренеру"/></label>
    </article>
  )
}

export default ExerciseTracker
