import Icon from './Icon.tsx'
import ExerciseTracker from './ExerciseTracker.tsx'
import WorkoutResults from './WorkoutResults.tsx'
import type { WorkoutExercise } from './WorkoutResults.tsx'
import { type ExerciseItem, type NutritionInput, type NutritionTargets, type StudentPlan } from '../utils.ts'

interface WorkoutSetEntry {
  actualReps: string
  weight: string
  comment: string
}

interface ExerciseValue {
  comment: string
  sets: WorkoutSetEntry[]
}

interface DashboardPageProps {
  planLoading: boolean
  targets: NutritionTargets
  studentPlan: StudentPlan | null
  trainingSessions: number
  weeklyActivity: { label: string; height: number; count: number; today: boolean }[]
  weeklyWorkoutCount: number
  weeklyPercent: number
  setActive: (id: string) => void
  dismissClubBanner: () => void
  clubBannerVisible: boolean
}

function DashboardPage({ planLoading, targets, studentPlan, trainingSessions, weeklyActivity, weeklyWorkoutCount, weeklyPercent, setActive, dismissClubBanner, clubBannerVisible }: DashboardPageProps) {
  return (
    <div className="page dashboard-page">
      {clubBannerVisible && <section className="club-banner" role="status"><img src="/assets/about.JPG" alt="TernyGym"/><div><span>Ласкаво просимо до TernyGym</span><strong>Радий бачити тебе в клубі!</strong><p>Індивідуальний підхід, правильна техніка та прогрес у зручному для тебе темпі.</p></div><button type="button" onClick={dismissClubBanner} aria-label="Закрити привітання"><Icon name="close"/></button></section>}
      <section className="notice"><div className="notice-icon"><Icon name="dumbbell" size={22}/></div><div><small>ТРЕНУВАННЯ СЬОГОДНІ · 18:30</small><strong>{studentPlan?.title || (planLoading ? 'Завантажуємо щоденник тренувань' : 'Тренер ще не призначив план')}</strong></div><button type="button" className="text-button" onClick={() => setActive('plan')}>Відкрити план <Icon name="chevron" size={16}/></button></section>
      <div className="stats-grid"><article className="stat-card"><small>Ціль калорій</small><strong>{targets.calories}</strong><span>ккал / день</span></article><article className="stat-card"><small>Тренувань цього тижня</small><strong>{weeklyWorkoutCount} <span>/ {trainingSessions}</span></strong><div className="progress"><i style={{width:`${weeklyPercent}%`}}/></div></article><article className="stat-card"><small>Активність</small><strong>{weeklyPercent}%</strong><div className="progress"><i style={{width:`${weeklyPercent}%`}}/></div></article></div>
      <div className="dashboard-grid"><section className="panel weekly-panel"><div className="panel-head"><div><small>ЦЬОГО ТИЖНЯ</small><h2>Прогрес тренувань</h2></div><b>{weeklyPercent}%</b></div><div className="bars">{weeklyActivity.map((day: { label: string; height: number; count: number; today: boolean }) => <div className="bar-column" key={day.label}><i style={{height:`${day.height}%`}} className={day.today?'today':''}/><small>{day.label}</small></div>)}</div></section><section className="panel macro-panel"><div className="panel-head"><div><small>ПОТРЕБА НА ДЕНЬ</small><h2>КБЖУ</h2></div></div><div className="macro-ring"><strong>{targets.calories}</strong><span>ккал</span></div><div className="macro-list"><div><i className="protein"/><span>Білки</span><strong>{targets.protein} г</strong></div><div><i className="fat"/><span>Жири</span><strong>{targets.fat} г</strong></div><div><i className="carbs"/><span>Вуглеводи</span><strong>{targets.carbs} г</strong></div></div></section></div>
    </div>
  )
}

interface NutritionPageProps {
  nutrition: NutritionInput
  profileLoading: boolean
  nutritionSaving: boolean
  nutritionSaved: boolean
  nutritionNeedsSave: boolean
  profileError: string
  updateNutrition: (key: string, value: string | number) => void
  saveNutrition: () => void
  targets: NutritionTargets
}

function NutritionPage({ nutrition, profileLoading, nutritionSaving, nutritionSaved, nutritionNeedsSave, profileError, updateNutrition, saveNutrition, targets }: NutritionPageProps) {
  return (
    <div className="page nutrition-page">
      <section className="panel calculator-panel"><div className="panel-head"><div><small>РОЗРАХУНОК</small><h2>Персональне КБЖУ</h2></div></div><div className="form-grid">
        <label>Стать<select value={nutrition.sex} onChange={(event: React.ChangeEvent<HTMLSelectElement>)=>updateNutrition('sex',event.target.value)}><option value="male">Чоловіча</option><option value="female">Жіноча</option></select></label>
        <label>Вік<input type="number" min="14" max="100" value={nutrition.age} onChange={(event: React.ChangeEvent<HTMLInputElement>)=>updateNutrition('age',event.target.value)}/></label>
        <label>Зріст, см<input type="number" min="120" max="230" value={nutrition.height} onChange={(event: React.ChangeEvent<HTMLInputElement>)=>updateNutrition('height',event.target.value)}/></label>
        <label>Вага, кг<input type="number" min="35" max="250" value={nutrition.weight} onChange={(event: React.ChangeEvent<HTMLInputElement>)=>updateNutrition('weight',event.target.value)}/></label>
        <label>Активність<select value={String(nutrition.activity)} onChange={(event: React.ChangeEvent<HTMLSelectElement>)=>updateNutrition('activity',Number(event.target.value))}><option value="1.2">Мінімальна</option><option value="1.375">Легка</option><option value="1.55">Помірна</option><option value="1.725">Висока</option><option value="1.9">Дуже висока</option></select></label>
        <label>Ціль<select value={nutrition.goal} onChange={(event: React.ChangeEvent<HTMLSelectElement>)=>updateNutrition('goal',event.target.value)}><option value="lose">Скинути вагу</option><option value="maintain">Підтримка ваги</option><option value="gain">Набір маси</option></select></label>
      </div><button className="primary-button" type="button" disabled={profileLoading || nutritionSaving} onClick={saveNutrition}>{nutritionSaving ? 'Збереження...' : 'Зберегти КБЖУ'}</button>{profileLoading && <p className="form-status">Завантаження профілю...</p>}{nutritionNeedsSave && <p className="form-status">Знайдено локальні дані. Збережіть їх у профілі, щоб синхронізувати між пристроями.</p>}{profileError && <p className="form-error" role="alert">{profileError}</p>}{nutritionSaved && <p className="form-status" role="status">Дані КБЖУ збережено в профілі.</p>}</section>
      <section className="panel targets-panel"><div className="target-total"><span>Денна норма</span><strong>{targets.calories}</strong><small>ккал</small></div><div className="target-row"><div><i className="protein"/><span>Білки</span></div><strong>{targets.protein} г</strong></div><div className="target-row"><div><i className="fat"/><span>Жири</span></div><strong>{targets.fat} г</strong></div><div className="target-row"><div><i className="carbs"/><span>Вуглеводи</span></div><strong>{targets.carbs} г</strong></div><div className="formula-note"><strong>Формула Міффліна — Сан Жеора</strong><span>Базовий метаболізм: {targets.bmr} ккал · Підтримка: {targets.maintenance} ккал</span></div></section>
    </div>
  )
}

interface PlanPageProps {
  studentPlan: StudentPlan | null
  planLoading: boolean
  trainingSessions: number
  selectedWorkoutSession: number
  setSelectedWorkoutSession: (val: number) => void
  sessionExercises: ExerciseItem[]
  getExerciseLog: (exercise: ExerciseItem) => { comment: string; sets: WorkoutSetEntry[] }
  updateSetResult: (exercise: ExerciseItem, setIndex: number, key: string, value: string) => void
  updateExerciseComment: (exercise: ExerciseItem, comment: string) => void
  requestStatus: string
  editRequest: string
  setEditRequest: (val: string) => void
  apiError: string
  submitRequest: (event: React.FormEvent) => void
  setRequestStatus: (val: string) => void
  workoutCalories: string
  setWorkoutCalories: (val: string) => void
  foodCalories: string
  setFoodCalories: (val: string) => void
  foodProtein: string
  setFoodProtein: (val: string) => void
  foodFat: string
  setFoodFat: (val: string) => void
  foodCarbs: string
  setFoodCarbs: (val: string) => void
  progressNote: string
  setProgressNote: (val: string) => void
  workoutMessage: string
  submitWorkout: (event: React.FormEvent) => void
  workoutHistory: { _id?: string; date?: string; calories?: number; kbju?: { calories?: number }; trainingSession?: number; exercises?: { completed?: boolean }[]; progressNote?: string }[]
}

function PlanPage({ studentPlan, planLoading, trainingSessions, selectedWorkoutSession, setSelectedWorkoutSession, sessionExercises, getExerciseLog, updateSetResult, updateExerciseComment, requestStatus, editRequest, setEditRequest, apiError, submitRequest, setRequestStatus, workoutCalories, setWorkoutCalories, foodCalories, setFoodCalories, foodProtein, setFoodProtein, foodFat, setFoodFat, foodCarbs, setFoodCarbs, progressNote, setProgressNote, workoutMessage, submitWorkout, workoutHistory }: PlanPageProps) {
  const weekdays = [
    { value: 1, label: 'Пн' },
    { value: 2, label: 'Вт' },
    { value: 3, label: 'Ср' },
    { value: 4, label: 'Чт' },
    { value: 5, label: 'Пт' },
    { value: 6, label: 'Сб' },
    { value: 7, label: 'Нд' },
  ]
  return (
    <div className="page plan-page">
      <section className="panel training-plan">
        <div className="panel-head"><div><small>{studentPlan?.programType === 'custom' ? 'ІНДИВІДУАЛЬНА ПРОГРАМА' : 'ТИЖНЕВИЙ ЩОДЕННИК'}</small><h2>{studentPlan?.title || (planLoading ? 'Завантаження...' : 'План ще не призначено')}</h2></div><span className="status-badge"><Icon name="clock" size={14}/>{trainingSessions} трен. / тиждень</span></div>
        {studentPlan && <div className="training-schedule"><span>Розклад:</span> {(studentPlan.trainingDays || [1, 3, 5]).map((day: number) => weekdays.find((item) => item.value === day)?.label).join(' · ')}</div>}
        {studentPlan && <label className="session-select">Тренування<select value={selectedWorkoutSession} onChange={(event: React.ChangeEvent<HTMLSelectElement>) => setSelectedWorkoutSession(Number(event.target.value))}>{Array.from({ length: trainingSessions }, (_, index: number) => {
          const day = studentPlan.trainingDays?.[index] || weekdays[index]?.value
          const weekday = weekdays.find((item) => item.value === day)?.label
          return <option value={index + 1} key={index}>День {index + 1}{weekday ? ` · ${weekday}` : ''}</option>
        })}</select></label>}
        <div className="exercise-trackers">{sessionExercises.length
          ? sessionExercises.map((exercise: ExerciseItem) => <ExerciseTracker key={String(exercise._id)} exercise={exercise} value={getExerciseLog(exercise)} onSetChange={(setIndex: number, key: string, value: string) => updateSetResult(exercise, setIndex, key, value)} onCommentChange={(value: string) => updateExerciseComment(exercise, value)}/>)
          : <p className="form-status">{planLoading ? 'Завантажуємо вправи...' : 'Тренер ще не призначив вправи на цей день.'}</p>}</div>
      </section>
      <section className="panel request-panel"><div className="panel-head"><div><small>ПОБАЖАННЯ</small><h2>Запропонувати зміну плану</h2></div></div>{requestStatus==='approved'?<div className="request-result success"><Icon name="check"/><div><strong>Зміни перевірено тренером</strong><p>Пропозицію схвалено та додано до плану.</p></div></div>:<form onSubmit={submitRequest}><label htmlFor="plan-request">Що ви хочете змінити або додати?</label><textarea id="plan-request" value={editRequest} onChange={(event: React.ChangeEvent<HTMLTextAreaElement>)=>{setEditRequest(event.target.value);if(requestStatus!=='none')setRequestStatus('none')}} placeholder="Наприклад, хочу замінити вправу через дискомфорт..." />{apiError && <p className="form-error">{apiError}</p>}{requestStatus==='pending'?<div className="pending-message"><Icon name="clock"/><span>Запит надіслано тренеру. План змінюється тільки після перевірки.</span></div>:<button className="primary-button" type="submit" disabled={!editRequest.trim()}>Надіслати тренеру</button>}</form>}</section>
      <section className="panel workout-log">
        <div className="panel-head"><div><small>ЩОДЕННИЙ ЖУРНАЛ</small><h2>Зберегти тренування та харчування</h2></div></div>
        <form onSubmit={submitWorkout}>
          <div className="workout-fields">
            <label>Витрачено калорій<input type="number" min="0" value={workoutCalories} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setWorkoutCalories(event.target.value)} placeholder="Наприклад, 420"/></label>
            <label>Їжа: ккал<input type="number" min="0" value={foodCalories} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setFoodCalories(event.target.value)} placeholder="За сьогодні"/></label>
            <label>Білки, г<input type="number" min="0" value={foodProtein} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setFoodProtein(event.target.value)}/></label>
            <label>Жири, г<input type="number" min="0" value={foodFat} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setFoodFat(event.target.value)}/></label>
            <label>Вуглеводи, г<input type="number" min="0" value={foodCarbs} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setFoodCarbs(event.target.value)}/></label>
          </div>
          <label>Примітка до тренування<textarea value={progressNote} onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) => setProgressNote(event.target.value)} placeholder="Загальна примітка до тренування"/></label>
          {apiError && <p className="form-error" role="alert">{apiError}</p>}
          {workoutMessage && <p className="form-status" role="status">{workoutMessage}</p>}
          <button className="primary-button" type="submit" disabled={planLoading}>{planLoading ? 'Завантаження плану...' : 'Зберегти щоденник'}</button>
        </form>
        <div className="workout-history"><h3>Останні записи</h3>{workoutHistory.length
          ? <div className="history-list">{workoutHistory.slice(0, 5).map((item: { _id?: string; date?: string; calories?: number; kbju?: { calories?: number }; trainingSession?: number; exercises?: { completed?: boolean }[]; progressNote?: string }) => <article key={item._id}><time>{new Date(item.date as string).toLocaleDateString('uk-UA')}</time><div><strong>{item.kbju?.calories || 0} ккал їжі · тренування {item.trainingSession || 1}</strong><small>{item.exercises?.filter((exercise: { completed?: boolean }) => exercise.completed).length || 0} виконаних вправ · {item.progressNote || 'Без примітки'}</small><WorkoutResults exercises={(item.exercises || []) as WorkoutExercise[]}/></div><b>{item.calories || 0} ккал</b></article>)}</div>
          : <p className="admin-empty">Записів поки немає.</p>}</div>
      </section>
    </div>
  )
}

export { DashboardPage, NutritionPage, PlanPage }
