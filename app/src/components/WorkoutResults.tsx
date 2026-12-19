import Icon from './Icon.tsx'
import { type ExerciseItem } from '../utils.ts'

interface WorkoutSet {
  actualReps: number
  targetReps?: number
  weight: number
  targetWeight?: number
  comment?: string
}

export interface WorkoutExercise {
  _id?: string
  name: string
  muscleGroup: string
  sets: number
  reps: number
  weight: number
  weightMode: string
  session?: number
  setsData?: WorkoutSet[]
  completed?: boolean
  planExerciseId?: string | number
  comment?: string
}

interface WorkoutResultsProps {
  exercises?: WorkoutExercise[]
}

const WorkoutResults = ({ exercises = [] }: WorkoutResultsProps) => {
  if (!exercises.length) return null
  return (
    <details className="workout-results">
      <summary>Показати фактичні підходи</summary>
      {exercises.map((exercise, index) => (
        <div className="workout-result-exercise" key={`${exercise.planExerciseId || exercise.name}-${index}`}>
          <strong>{exercise.name}</strong>
          {exercise.setsData?.length
            ? <ol>{exercise.setsData.map((set, setIndex) => (
              <li key={setIndex}>
                Підхід {setIndex + 1}: {set.actualReps}/{set.targetReps ?? set.actualReps} повт. · {exercise.weightMode === 'dumbbell' ? `2 × ${set.weight}/${set.targetWeight ?? set.weight} кг` : `${set.weight}/${set.targetWeight ?? set.weight} кг`}
                {set.comment && <span> · {set.comment}</span>}
              </li>
            ))}</ol>
            : <small>{exercise.reps} повторень · {exercise.weight} кг</small>}
          {exercise.comment && <p>{exercise.comment}</p>}
        </div>
      ))}
    </details>
  )
}

export default WorkoutResults
