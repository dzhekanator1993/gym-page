export interface NutritionInput {
  sex: 'male' | 'female'
  age: number
  height: number
  weight: number
  activity: number
  goal: 'lose' | 'maintain' | 'gain'
}

export interface NutritionTargets {
  bmr: number
  maintenance: number
  calories: number
  protein: number
  fat: number
  carbs: number
}

export interface NewsItem {
  id: string
  type: string
  date: string
  publishedAt: string | null
  title: string
  text: string
  image: string
}

export interface PlanRequest {
  id: string
  name: string
  text: string
  status: string
  answer?: string
}

export interface ExerciseItem {
  _id: string | number
  name: string
  muscleGroup: string
  sets: number
  reps: number
  weight: number
  weightMode: 'barbell' | 'dumbbell' | 'bodyweight' | 'machine'
  session: number
}

export interface StudentPlan {
  _id?: string
  title?: string
  programType?: string
  daysPerWeek?: number
  trainingDays?: number[]
  exercises?: ExerciseItem[]
}

export interface WorkoutEntry {
  _id?: string
  date?: string
  calories?: number
  kbju?: { calories?: number; protein?: number; fat?: number; carbs?: number }
  trainingSession?: number
  exercises?: { planExerciseId?: string | number; completed?: boolean }[]
  progressNote?: string
}

export interface Client {
  _id: string
  username: string
  email?: string
  role?: string
  approvalStatus?: string
  tariff?: string
  trainerId?: { _id: string; username: string } | string | null
  trainerName?: string
  age?: number
  birthYear?: number
  nutrition?: { weight?: number; height?: number; age?: number; sex?: string; activity?: number; goal?: string }
  plans?: { _id?: string; title?: string; programType?: string; daysPerWeek?: number }[]
  history?: WorkoutEntry[]
  createdAt?: string
}

export function loadLegacyNutrition(userId: string): NutritionInput | null {
  try {
    const value = localStorage.getItem(`terny-nutrition:${userId}`)
    const parsed = value ? JSON.parse(value) : null
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as NutritionInput : null
  } catch {
    return null
  }
}

export function mapNewsItem(item: Record<string, unknown>): NewsItem {
  const publishedAt = (item.publishedAt as string) || ''
  return {
    id: (item._id || item.id) as string,
    type: ((item.tags as string[] | undefined)?.[0]) || 'Новини',
    date: publishedAt
      ? new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long' }).format(new Date(publishedAt))
      : '',
    publishedAt,
    title: (item.title as string) || '',
    text: ((item.content as string) ?? (item.text as string) ?? ''),
    image: ((item.imageUrl as string) ?? (item.image as string) ?? ''),
  }
}

export const weekdays: { value: number; label: string }[] = [
  { value: 1, label: 'Пн' },
  { value: 2, label: 'Вт' },
  { value: 3, label: 'Ср' },
  { value: 4, label: 'Чт' },
  { value: 5, label: 'Пт' },
  { value: 6, label: 'Сб' },
  { value: 7, label: 'Нд' },
]

export const muscleGroups: string[] = ['Спина', 'Ноги', 'Груди', 'Плечі', 'Біцепс', 'Трицепс', 'Прес']

export function defaultPlanExercises(): ExerciseItem[] {
  return [
    { _id: 'default-0', name: 'Тяга горизонтального блока', muscleGroup: 'Спина', sets: 4, reps: 8, weight: 48, weightMode: 'machine', session: 0 },
    { _id: 'default-1', name: 'Присідання зі штангою', muscleGroup: 'Ноги', sets: 4, reps: 8, weight: 82, weightMode: 'barbell', session: 0 },
    { _id: 'default-2', name: 'Жим штанги лежачи', muscleGroup: 'Груди', sets: 4, reps: 8, weight: 72, weightMode: 'barbell', session: 0 },
    { _id: 'default-3', name: 'Жим гантелей сидячи', muscleGroup: 'Плечі', sets: 3, reps: 10, weight: 12, weightMode: 'dumbbell', session: 0 },
    { _id: 'default-4', name: 'Згинання на біцепс', muscleGroup: 'Біцепс', sets: 3, reps: 12, weight: 10, weightMode: 'dumbbell', session: 0 },
    { _id: 'default-5', name: 'Французький жим', muscleGroup: 'Трицепс', sets: 3, reps: 10, weight: 14, weightMode: 'dumbbell', session: 0 },
    { _id: 'default-6', name: 'Підйом ніг у висі', muscleGroup: 'Прес', sets: 3, reps: 12, weight: 0, weightMode: 'bodyweight', session: 0 },
  ]
}

export const initialNutrition: NutritionInput = { sex: 'male', age: 30, height: 178, weight: 82, activity: 1.55, goal: 'maintain' }

export const navItems: { id: string; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Огляд', icon: 'grid' },
  { id: 'nutrition', label: 'КБЖУ', icon: 'leaf' },
  { id: 'plan', label: 'План тренувань', icon: 'dumbbell' },
]
