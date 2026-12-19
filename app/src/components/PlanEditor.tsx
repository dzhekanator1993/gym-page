import { useState } from 'react'
import { weekdays, muscleGroups, defaultPlanExercises, type ExerciseItem } from '../utils.ts'

interface PlanEditorProps {
  plan?: {
    _id?: string
    programType?: string
    daysPerWeek?: number
    trainingDays?: number[]
    title?: string
    exercises?: ExerciseItem[]
  }
  onSave: (plan: {
    weekStart: Date
    title: string
    programType: string
    daysPerWeek: number
    trainingDays: number[]
    exercises: ExerciseItem[]
  }) => void
  saving: boolean
}

const PlanEditor = ({ plan, onSave, saving }: PlanEditorProps) => {
  const [programType, setProgramType] = useState(plan?.programType || 'full_body_3')
  const [daysPerWeek, setDaysPerWeek] = useState(plan?.daysPerWeek || 3)
  const [trainingDays, setTrainingDays] = useState(plan?.trainingDays || [1, 3, 5])
  const [title, setTitle] = useState(plan?.title || 'Full-body · 3 дні')
  const [exercises, setExercises] = useState<ExerciseItem[]>(() => (
    plan?.exercises?.map((item) => ({
      _id: item._id,
      clientKey: String(item._id),
      name: item.name,
      muscleGroup: item.muscleGroup,
      sets: item.sets,
      reps: item.reps,
      weight: item.weight,
      weightMode: item.weightMode,
      session: item.session || 0,
    })) || defaultPlanExercises()
  ))

  const update = (index: number, key: string, value: string | number) => setExercises((current: ExerciseItem[]) => current.map((item, itemIndex: number) => (
    itemIndex === index
      ? { ...item, [key]: ['sets', 'reps', 'weight', 'session'].includes(key) ? Number(value) : value }
      : item
  )))
  const updateDayCount = (value: string) => {
    const count = Number(value)
    setDaysPerWeek(count)
    setTrainingDays((current: number[]) => {
      const retained = current.slice(0, count)
      for (let day = 1; retained.length < count; day += 1) {
        if (!retained.includes(day)) retained.push(day)
      }
      return retained
    })
  }
  const changeProgram = (value: string) => {
    setProgramType(value)
    if (value === 'full_body_3') {
      setDaysPerWeek(3)
      setTrainingDays([1, 3, 5])
      setTitle('Full-body · 3 дні')
      setExercises((current: ExerciseItem[]) => current.map((item) => ({ ...item, session: 0 })))
    } else {
      setTitle('Індивідуальна програма')
    }
  }
  const toggleTrainingDay = (day: number) => {
    setTrainingDays((current: number[]) => current.includes(day)
      ? current.filter((v: number) => v !== day)
      : [...current, day].sort((left: number, right: number) => left - right))
  }
  const canSave = exercises.length > 0
    && exercises.every((exercise: ExerciseItem) => (
      exercise.name.trim()
      && exercise.muscleGroup
      && Number.isInteger(exercise.sets)
      && exercise.sets >= 1
      && exercise.sets <= 10
      && Number.isInteger(exercise.reps)
      && exercise.reps >= 1
      && exercise.reps <= 50
      && Number.isFinite(exercise.weight)
      && exercise.weight >= 0
      && exercise.session >= 0
      && exercise.session <= daysPerWeek
    ))
    && trainingDays.length === daysPerWeek

  return (
    <div className="plan-editor">
      <div className="program-fields">
        <label>Програма<select value={programType} onChange={(event: React.ChangeEvent<HTMLSelectElement>) => changeProgram(event.target.value)}><option value="full_body_3">Full-body · 3 дні</option><option value="custom">Індивідуальна</option></select></label>
        <label>Назва програми<input value={title} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setTitle(event.target.value)}/></label>
        {programType === 'custom' && <label>Тренувань на тиждень<select value={daysPerWeek} onChange={(event: React.ChangeEvent<HTMLSelectElement>) => updateDayCount(event.target.value)}>{Array.from({ length: 7 }, (_, index) => index + 1).map((count: number) => <option value={count} key={count}>{count}</option>)}</select></label>}
      </div>
      <fieldset className="training-days">
        <legend>Дні тренувань — оберіть {daysPerWeek}</legend>
        {weekdays.map((day) => <label key={day.value}><input type="checkbox" checked={trainingDays.includes(day.value)} disabled={!trainingDays.includes(day.value) && trainingDays.length >= daysPerWeek} onChange={() => toggleTrainingDay(day.value)}/>{day.label}</label>)}
      </fieldset>
      {exercises.map((exercise: ExerciseItem, index: number) => (
        <div className="plan-exercise-row" key={exercise.clientKey || index}>
          <label>Вправа<input value={exercise.name} onChange={(event: React.ChangeEvent<HTMLInputElement>) => update(index, 'name', event.target.value)}/></label>
          <label>Група<select value={exercise.muscleGroup} onChange={(event: React.ChangeEvent<HTMLSelectElement>) => update(index, 'muscleGroup', event.target.value)}>{muscleGroups.map((group: string) => <option key={group}>{group}</option>)}</select></label>
          <label>Підходи<input type="number" min="1" max="10" value={exercise.sets} onChange={(event: React.ChangeEvent<HTMLInputElement>) => update(index, 'sets', event.target.value)}/></label>
          <label>Повтори<input type="number" min="1" max="50" value={exercise.reps} onChange={(event: React.ChangeEvent<HTMLInputElement>) => update(index, 'reps', event.target.value)}/></label>
          <label>{exercise.weightMode === 'dumbbell' ? 'Кожна гантель, кг' : 'Вага, кг'}<input type="number" min="0" step="0.5" value={exercise.weight} onChange={(event: React.ChangeEvent<HTMLInputElement>) => update(index, 'weight', event.target.value)}/></label>
          <label>Тип<select value={exercise.weightMode} onChange={(event: React.ChangeEvent<HTMLSelectElement>) => update(index, 'weightMode', event.target.value)}><option value="barbell">Штанга</option><option value="dumbbell">Гантелі</option><option value="machine">Тренажер</option><option value="bodyweight">Вага тіла</option></select></label>
          {programType === 'custom' && <label>Тренування<select value={exercise.session} onChange={(event: React.ChangeEvent<HTMLSelectElement>) => update(index, 'session', event.target.value)}><option value="0">Кожне</option>{Array.from({ length: daysPerWeek }, (_, day: number) => <option value={day + 1} key={day}>День {day + 1}</option>)}</select></label>}
          <button type="button" className="remove-exercise" aria-label={`Видалити ${exercise.name}`} onClick={() => setExercises((current: ExerciseItem[]) => current.filter((_, itemIndex: number) => itemIndex !== index))}>Видалити</button>
        </div>
      ))}
      <div className="plan-editor-actions">
        <button type="button" className="secondary-button" onClick={() => setExercises((current: ExerciseItem[]) => [...current, { clientKey: crypto.randomUUID(), name: '', muscleGroup: 'Спина', sets: 3, reps: 10, weight: 0, weightMode: 'barbell', session: 0 }])}>Додати вправу</button>
        <button className="primary-button" type="button" disabled={saving || !canSave} onClick={() => onSave({
          weekStart: new Date(),
          title,
          programType,
          daysPerWeek,
          trainingDays,
          exercises: exercises.map((exercise: ExerciseItem) => {
            const savedExercise = { ...exercise }
            delete savedExercise.clientKey
            return savedExercise
          }),
        })}>{saving ? 'Збереження...' : 'Зберегти план'}</button>
      </div>
    </div>
  )
}

export default PlanEditor
