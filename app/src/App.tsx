import { useEffect, useMemo, useState } from 'react'
import { apiRequest, setToken } from './api.ts'
import { initialNutrition, navItems, type NewsItem, type NutritionInput, type NutritionTargets, type PlanRequest, type StudentPlan, type WorkoutEntry } from './utils.ts'
import Icon from './components/Icon.tsx'
import PublicPage from './components/PublicPage.tsx'
import LoginModal from './components/LoginModal.tsx'
import NewsDetailModal from './components/NewsDetailModal.tsx'
import NewsManager from './components/NewsManager.tsx'
import AdminDashboard from './components/AdminDashboard.tsx'
import { DashboardPage, NutritionPage, PlanPage } from './components/CabinetPages.tsx'

export interface SessionUser {
  id: string
  role: string
  name: string
  email: string
  token?: string
}

function App() {
  const [view, setView] = useState<'public' | 'cabinet' | 'admin' | 'trainer'>('public')
  const [dark, setDark] = useState(false)
  const [clubBannerVisible, setClubBannerVisible] = useState(() => localStorage.getItem('terny-club-banner-dismissed') !== 'true')
  const [loginMode, setLoginMode] = useState<'student' | 'admin' | 'register' | null>(null)
  const [newsManager, setNewsManager] = useState(false)
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null)
  const [newsEditingItem, setNewsEditingItem] = useState<NewsItem | null>(null)
  const [apiError, setApiError] = useState('')
  const [newsError, setNewsError] = useState('')
  const [profileError, setProfileError] = useState('')
  const [nutritionSaving, setNutritionSaving] = useState(false)
  const [nutritionSaved, setNutritionSaved] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [active, setActive] = useState('dashboard')
  const [session, setSession] = useState<SessionUser | null>(null)
  const [profileLoadedId, setProfileLoadedId] = useState<string | null>(null)
  const [planLoadedId, setPlanLoadedId] = useState<string | null>(null)
  const [nutrition, setNutrition] = useState<NutritionInput>(initialNutrition)
  const [nutritionNeedsSave, setNutritionNeedsSave] = useState(false)
  const [editRequest, setEditRequest] = useState('')
  const [requestStatus, setRequestStatus] = useState('none')
  const [planRequests, setPlanRequests] = useState<PlanRequest[]>([])
  const [studentPlan, setStudentPlan] = useState<StudentPlan | null>(null)
  const [selectedWorkoutSession, setSelectedWorkoutSession] = useState(1)
  const [workoutEntries, setWorkoutEntries] = useState<Record<string, { comment: string; sets: { actualReps: string; weight: string; comment: string }[] }>>({})
  const [workoutHistory, setWorkoutHistory] = useState<WorkoutEntry[]>([])
  const [workoutMessage, setWorkoutMessage] = useState('')
  const [news, setNews] = useState<NewsItem[]>([])
  const [workoutCalories, setWorkoutCalories] = useState('')
  const [foodCalories, setFoodCalories] = useState('')
  const [foodProtein, setFoodProtein] = useState('')
  const [foodFat, setFoodFat] = useState('')
  const [foodCarbs, setFoodCarbs] = useState('')
  const [progressNote, setProgressNote] = useState('')
  const sessionId = session?.id
  const sessionRole = session?.role
  const profileLoading = sessionRole === 'student' && profileLoadedId !== sessionId
  const planLoading = sessionRole === 'student' && planLoadedId !== sessionId

  useEffect(() => { document.documentElement.lang = 'uk' }, [])

  useEffect(() => {
    apiRequest<{ data: unknown[] }>('/api/news?limit=20')
      .then((data) => {
        setNewsError('')
        setNews((Array.isArray(data.data) ? data.data : []).map((item: unknown) => ({
          id: (item as { _id?: string; id?: string })._id || (item as { _id?: string; id?: string }).id || '',
          type: ((item as { tags?: string[] }).tags?.[0]) || 'Новини',
          date: (item as { publishedAt?: string }).publishedAt ? new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long' }).format(new Date((item as { publishedAt?: string }).publishedAt as string)) : '',
          publishedAt: (item as { publishedAt?: string }).publishedAt || null,
          title: (item as { title?: string }).title || '',
          text: ((item as { content?: string; text?: string }).content ?? (item as { content?: string; text?: string }).text ?? ''),
          image: ((item as { imageUrl?: string; image?: string }).imageUrl ?? (item as { imageUrl?: string; image?: string }).image ?? ''),
        })))
      })
      .catch(() => {
        setNews([])
        setNewsError('Не вдалося завантажити новини. Спробуйте пізніше.')
      })
  }, [])

  useEffect(() => {
    if (!localStorage.getItem('terny-token')) return
    apiRequest<{ valid: boolean; user: { id: string; role: string; username: string; email: string } }>('/api/auth/check-token')
      .then((data) => {
        if (!data.valid) throw new Error('Сесію завершено')
        const authenticatedUser: SessionUser = {
          id: data.user.id,
          role: data.user.role,
          name: data.user.username,
          email: data.user.email,
        }
        setSession(authenticatedUser)
        setView(authenticatedUser.role === 'admin' || authenticatedUser.role === 'trainer' ? authenticatedUser.role : 'cabinet')
      })
      .catch(() => {
        localStorage.removeItem('terny-token')
      })
  }, [])

  useEffect(() => {
    if (!sessionId || sessionRole !== 'student') return undefined
    let active = true
    apiRequest<{ data: { nutrition?: NutritionInput } }>('/api/profile/mine')
      .then((data) => {
        if (!active) return
        const storedNutrition = (data.data.nutrition || {}) as { height?: number; weight?: number; [key: string]: unknown }
        const legacyNutrition = !storedNutrition.height || !storedNutrition.weight
          ? (() => {
            try {
              const value = localStorage.getItem(`terny-nutrition:${sessionId}`)
              const parsed = value ? JSON.parse(value) : null
              return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as NutritionInput : null
            } catch { return null }
          })()
          : null
        setNutrition({ ...initialNutrition, ...legacyNutrition, ...storedNutrition })
        setNutritionNeedsSave(Boolean(legacyNutrition))
        if (!legacyNutrition) localStorage.removeItem(`terny-nutrition:${sessionId}`)
        setProfileError('')
        setNutritionSaved(false)
        setProfileLoadedId(sessionId)
      })
      .catch((requestError: unknown) => {
        if (!active) return
        setProfileError(requestError instanceof Error ? requestError.message : 'Помилка завантаження профілю')
        setProfileLoadedId(sessionId)
      })
    return () => { active = false }
  }, [sessionId, sessionRole])

  useEffect(() => {
    if (!sessionId || !sessionRole) return undefined
    let active = true
    const isStaff = sessionRole === 'admin' || sessionRole === 'trainer'
    apiRequest<{ data: unknown[] }>(`/api/plan-requests${isStaff ? '' : '/mine'}`)
      .then((data) => {
        if (!active) return
        if (isStaff) {
          setPlanRequests(data.data.map((item: unknown) => ({
            id: (item as { _id?: string })._id || '',
            name: ((item as { student?: { username?: string } }).student?.username) || 'Учасник',
            text: (item as { text?: string }).text || '',
            status: (item as { status?: string }).status || '',
            answer: (item as { trainerResponse?: string }).trainerResponse || '',
          })))
          return
        }
        const latest = data.data?.[0]
        if (!latest) return
        setRequestStatus(((latest as { status?: string }).status === 'pending') ? 'pending' : ((latest as { status?: string }).status as string))
        setEditRequest((latest as { text?: string }).text || '')
      })
      .catch((requestError: unknown) => {
        if (active) setApiError(requestError instanceof Error ? requestError.message : 'Помилка завантаження запитів')
      })
    return () => { active = false }
  }, [sessionId, sessionRole])

  useEffect(() => {
    if (sessionRole !== 'student') return undefined
    let active = true
    apiRequest<{ data: StudentPlan | null }>('/api/plans/mine')
      .then((data) => {
        if (active) {
          setStudentPlan(data.data)
          setPlanLoadedId(sessionId ?? null)
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setApiError(requestError instanceof Error ? requestError.message : 'Помилка завантаження плану')
          setPlanLoadedId(sessionId ?? null)
        }
      })
    return () => { active = false }
  }, [sessionId, sessionRole])

  useEffect(() => {
    if (!sessionId || sessionRole !== 'student') return undefined
    let active = true
    apiRequest<{ data: WorkoutEntry[] }>('/api/workouts/mine')
      .then((data) => {
        if (!active) return
        const history = Array.isArray(data.data) ? data.data : []
        setWorkoutHistory(history)
        const today = history.find((item) => new Date(item.date as string).toDateString() === new Date().toDateString())
        if (today) {
          setWorkoutCalories(String(today.calories || ''))
          setFoodCalories(String(today.kbju?.calories || ''))
          setFoodProtein(String(today.kbju?.protein || ''))
          setFoodFat(String(today.kbju?.fat || ''))
          setFoodCarbs(String(today.kbju?.carbs || ''))
          setProgressNote(today.progressNote || '')
          setSelectedWorkoutSession(today.trainingSession || 1)
          setWorkoutEntries(Object.fromEntries((today.exercises || [])
            .filter((exercise) => exercise.planExerciseId)
            .map((exercise) => [String(exercise.planExerciseId), {
              comment: '',
              sets: (exercise as { sets?: { actualReps?: number; weight?: number; comment?: string }[] }).sets?.map((set) => ({
                actualReps: String(set.actualReps ?? ''),
                weight: String(set.weight ?? ''),
                comment: set.comment || '',
              })) || [],
            }])))
        }
      })
      .catch((requestError: unknown) => {
        if (active) setApiError(requestError instanceof Error ? requestError.message : 'Помилка завантаження історії')
      })
    return () => { active = false }
  }, [sessionId, sessionRole])

  const targets = useMemo((): NutritionTargets => {
    const weight = Math.min(250, Math.max(35, Number(nutrition.weight) || 0))
    const height = Math.min(230, Math.max(120, Number(nutrition.height) || 0))
    const age = Math.min(100, Math.max(14, Number(nutrition.age) || 0))
    const activity = Number(nutrition.activity) || 1.2
    const base = 10 * weight + 6.25 * height - 5 * age + (nutrition.sex === 'male' ? 5 : -161)
    const maintenance = Math.round(base * activity)
    const calories = Math.round(
      nutrition.goal === 'lose'
        ? maintenance - 350
        : nutrition.goal === 'gain'
          ? maintenance + 300
          : maintenance,
    )
    const protein = Math.round(weight * (nutrition.goal === 'gain' ? 2 : 1.8))
    const fat = Math.round(weight * 0.9)
    const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4))
    return {
      bmr: Math.round(base),
      maintenance,
      calories,
      protein,
      fat,
      carbs,
    }
  }, [nutrition])

  const firstName = session?.name?.split(/\s+/)[0] || ''
  const trainingSessions = studentPlan?.daysPerWeek || 3
  const sessionExercises = (studentPlan?.exercises || []).filter((exercise) => (
    exercise.session === 0 || exercise.session === selectedWorkoutSession
  ))
  const getExerciseLog = (exercise: { _id?: string | number; sets: number; weight: number }) => {
    const stored = workoutEntries[String(exercise._id)] || { comment: '', sets: [] }
    return {
      comment: stored.comment,
      sets: Array.from({ length: exercise.sets }, (_, index) => stored.sets?.[index] || ({
        actualReps: '',
        weight: String(exercise.weight),
        comment: '',
      })),
    }
  }
  const updateSetResult = (exercise: { _id?: string | number }, setIndex: number, key: string, value: string) => {
    const id = String(exercise._id)
    setWorkoutEntries((entries) => ({
      ...entries,
      [id]: {
        ...(entries[id] || { comment: '', sets: [] }),
        sets: (entries[id] || { comment: '', sets: [] }).sets.map((set, index) => index === setIndex ? { ...set, [key]: value } : set),
      },
    }))
  }
  const updateExerciseComment = (exercise: { _id?: string | number }, comment: string) => {
    const id = String(exercise._id)
    setWorkoutEntries((entries) => ({
      ...entries,
      [id]: { ...(entries[id] || { comment: '', sets: [] }), comment },
    }))
  }
  useEffect(() => {
    if (selectedWorkoutSession > trainingSessions) setSelectedWorkoutSession(1)
  }, [selectedWorkoutSession, trainingSessions])

  const today = new Date()
  const monday = new Date(today)
  monday.setHours(0, 0, 0, 0)
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7))
  const weeklyActivity = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday)
    date.setDate(monday.getDate() + index)
    const count = workoutHistory.filter((item: WorkoutEntry) => (
      new Date(item.date as string).toDateString() === date.toDateString()
      && item.exercises?.some((exercise: { sets?: { actualReps?: number }[] | null | undefined; completed?: boolean | null | undefined } | null | undefined) => (
        (exercise?.sets ?? []).some((set) => Number((set as { actualReps?: number }).actualReps) > 0)
        || (exercise.completed && !(exercise.sets?.length ?? 0))
      ))
    )).length
    return {
      label: new Intl.DateTimeFormat('uk-UA', { weekday: 'short' }).format(date),
      height: count ? Math.min(95, 48 + count * 22) : 14,
      count,
      today: date.toDateString() === today.toDateString(),
    }
  })
  const weeklyWorkoutCount = weeklyActivity.reduce((sum: number, day: { count: number }) => sum + day.count, 0)
  const weeklyPercent = Math.min(100, Math.round(weeklyWorkoutCount / trainingSessions * 100))

  const clearPrivateData = () => {
    for (const key of [
      'terny-session',
      'terny-plan-request',
      'terny-plan-status',
      'terny-plan-requests',
    ]) localStorage.removeItem(key)
    setNutrition(initialNutrition)
    setProfileLoadedId(null)
    setPlanLoadedId(null)
    setProfileError('')
    setNutritionNeedsSave(false)
    setNutritionSaved(false)
    setNutritionSaving(false)
    setEditRequest('')
    setRequestStatus('none')
    setPlanRequests([])
    setStudentPlan(null)
    setSelectedWorkoutSession(1)
    setWorkoutEntries({})
    setWorkoutHistory([])
    setWorkoutCalories('')
    setFoodCalories('')
    setFoodProtein('')
    setFoodFat('')
    setFoodCarbs('')
    setProgressNote('')
    setWorkoutMessage('')
    setApiError('')
  }
  const login = (next: SessionUser) => {
    clearPrivateData()
    setSession(next)
    setLoginMode(null)
    setToken(next.token || null)
    if (next.role === 'admin' || next.role === 'trainer') {
      setView(next.role as 'admin' | 'trainer')
    } else if (next.role === 'student') {
      setView('cabinet')
    }
  }
  const logout = () => { setToken(null); clearPrivateData(); setSession(null); setView('public') }
  const submitRequest = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!editRequest.trim()) return
    setApiError('')
    try {
      await apiRequest('/api/plan-requests', {
        method: 'POST',
        body: JSON.stringify({ text: editRequest }),
      })
      setRequestStatus('pending')
    } catch (requestError: unknown) {
      setRequestStatus('error')
      setApiError(requestError instanceof Error ? requestError.message : 'Помилка надсилання запиту')
    }
  }
  const reviewPlanRequest = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await apiRequest(`/api/plan-requests/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, trainerResponse: status === 'approved' ? 'Зміну схвалено тренером.' : 'Запит потребує коригування.' }),
      })
      setPlanRequests((current) => current.map((request) => request.id === id
        ? { ...request, status, answer: status === 'approved' ? 'Зміну схвалено тренером.' : 'Запит потребує коригування.' }
        : request))
    } catch (error: unknown) {
      setApiError(error instanceof Error ? error.message : 'Помилка оновлення запиту')
    }
  }
  const updateNutrition = (key: string, value: string | number) => {
    setNutrition((current: NutritionInput) => ({ ...current, [key]: value as unknown as NutritionInput[keyof NutritionInput] }))
    setNutritionSaved(false)
    setProfileError('')
  }
  const saveNutrition = async () => {
    setNutritionSaving(true)
    setProfileError('')
    try {
      const data = await apiRequest<{ data: { nutrition: NutritionInput } }>('/api/profile/mine', {
        method: 'PATCH',
        body: JSON.stringify({ nutrition }),
      })
      setNutrition({ ...initialNutrition, ...data.data.nutrition })
      localStorage.removeItem(`terny-nutrition:${sessionId}`)
      setNutritionNeedsSave(false)
      setNutritionSaved(true)
    } catch (requestError: unknown) {
      setProfileError(requestError instanceof Error ? requestError.message : 'Помилка збереження')
    } finally {
      setNutritionSaving(false)
    }
  }
  const submitWorkout = async (event: React.FormEvent) => {
    event.preventDefault()
    setApiError('')
    setWorkoutMessage('')
    const plannedExercises = (studentPlan?.exercises || []).filter((exercise) => (
      exercise.session === 0 || exercise.session === selectedWorkoutSession
    ))
    try {
      const data = await apiRequest<{ data: WorkoutEntry }>('/api/workouts', {
        method: 'POST',
        body: JSON.stringify({
          date: new Date(),
          trainingSession: selectedWorkoutSession,
          calories: Number(workoutCalories) || 0,
          kbju: {
            calories: Number(foodCalories) || 0,
            protein: Number(foodProtein) || 0,
            fat: Number(foodFat) || 0,
            carbs: Number(foodCarbs) || 0,
          },
          exercises: plannedExercises.map((exercise) => {
            const entry = getExerciseLog(exercise)
            return {
              planExerciseId: exercise._id,
              comment: entry.comment,
              sets: entry.sets.map((set) => ({
                actualReps: Number(set.actualReps) || 0,
                weight: set.weight === '' ? exercise.weight : Number(set.weight),
                comment: set.comment || '',
              })),
            }
          }),
          progressNote,
        }),
      })
      setWorkoutHistory((current: WorkoutEntry[]) => [data.data, ...current.filter((item: WorkoutEntry) => item._id !== data.data._id)])
      setWorkoutMessage('Запис тренування збережено.')
    } catch (requestError: unknown) {
      setApiError(requestError instanceof Error ? requestError.message : 'Помилка збереження тренування')
    }
  }
  const dismissClubBanner = () => {
    localStorage.setItem('terny-club-banner-dismissed', 'true')
    setClubBannerVisible(false)
  }
  const updateNews = (nextNews: NewsItem[]) => {
    setNews(nextNews)
    setNewsError('')
  }
  const editPublicNews = (item: NewsItem) => {
    setSelectedNews(null)
    setNewsEditingItem(item)
    setNewsManager(true)
  }
  const closePublicNewsManager = () => {
    setNewsManager(false)
    setNewsEditingItem(null)
  }

  const renderPublicPage = () => (
    <div className={dark ? 'app-shell dark' : 'app-shell'}>
      <PublicPage
        news={news}
        newsError={newsError}
        session={session}
        onLogin={setLoginMode}
        onCabinet={() => setView(session?.role === 'admin' || session?.role === 'trainer' ? (session.role as 'admin' | 'trainer') : 'cabinet')}
        onTheme={() => setDark((value: boolean) => !value)}
        onNewsOpen={setSelectedNews}
      />
      {loginMode && <LoginModal mode={loginMode} onClose={() => setLoginMode(null)} onLogin={login} onSwitch={setLoginMode}/>}
      {selectedNews && <NewsDetailModal item={selectedNews} canEdit={session?.role === 'admin'} onClose={() => setSelectedNews(null)} onEdit={editPublicNews}/>}
      {newsManager && session?.role === 'admin' && <NewsManager news={news} initialItem={newsEditingItem} onChange={updateNews} onClose={closePublicNewsManager} planRequests={planRequests} onPlanRequest={reviewPlanRequest}/>}
    </div>
  )

  if (view === 'public') {
    return renderPublicPage()
  }

  if (view === 'admin' || view === 'trainer') {
    if (session?.role === view) {
      return <AdminDashboard role={session.role} onPublic={() => setView('public')} onLogout={logout} news={news} onNews={updateNews} planRequests={planRequests} onPlanRequest={reviewPlanRequest}/>
    }
    return renderPublicPage()
  }

  if (!session || session.role !== 'student' || view !== 'cabinet') return renderPublicPage()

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
    <div className={dark ? 'app-shell dark' : 'app-shell'}>
      <aside className={menuOpen ? 'sidebar open' : 'sidebar'}>
        <button className="brand dashboard-brand" type="button" onClick={() => setView('public')}>
          <img src="/assets/terny-logo.jpg" alt=""/><div><strong>Terny<span>Gym</span></strong><small>Особистий кабінет</small></div>
        </button>
        <button className="sidebar-close" type="button" onClick={() => setMenuOpen(false)} aria-label="Закрити меню"><Icon name="close"/></button>
        <nav className="side-nav" aria-label="Навігація кабінету">{navItems.map((item) => <button type="button" key={item.id} className={active === item.id ? 'active' : ''} aria-current={active === item.id ? 'page' : undefined} onClick={() => { setActive(item.id); setMenuOpen(false) }}><Icon name={item.icon}/><span>{item.label}</span></button>)}</nav>
        <div className="side-profile"><div className="avatar">{firstName.slice(0,1).toUpperCase()}</div><div><strong>{firstName}</strong><button type="button" onClick={logout}>Вийти</button></div></div>
      </aside>
      {menuOpen && <button className="menu-backdrop" type="button" aria-label="Закрити меню" onClick={() => setMenuOpen(false)}/>}
      <main className="main">
        <header className="topbar"><button className="menu-button" type="button" onClick={() => setMenuOpen(true)} aria-label="Відкрити меню"><Icon name="menu"/></button><div><small>{navItems.find((item) => item.id === active)?.label}</small><h1>{active === 'dashboard' ? `Добрий ранок, ${firstName}` : navItems.find((item) => item.id === active)?.label}</h1></div><button className="theme-button" type="button" onClick={() => setDark((value: boolean) => !value)} aria-label="Змінити тему"><Icon name="moon"/></button></header>
        {active === 'dashboard' && <DashboardPage
          planLoading={planLoading}
          targets={targets}
          studentPlan={studentPlan}
          trainingSessions={trainingSessions}
          weeklyActivity={weeklyActivity}
          weeklyWorkoutCount={weeklyWorkoutCount}
          weeklyPercent={weeklyPercent}
          setActive={setActive}
          dismissClubBanner={dismissClubBanner}
          clubBannerVisible={clubBannerVisible}
        />}
        {active === 'nutrition' && <NutritionPage
          nutrition={nutrition}
          profileLoading={profileLoading}
          nutritionSaving={nutritionSaving}
          nutritionSaved={nutritionSaved}
          nutritionNeedsSave={nutritionNeedsSave}
          profileError={profileError}
          updateNutrition={updateNutrition}
          saveNutrition={saveNutrition}
          targets={targets}
        />}
        {active === 'plan' && <PlanPage
          studentPlan={studentPlan}
          planLoading={planLoading}
          trainingSessions={trainingSessions}
          selectedWorkoutSession={selectedWorkoutSession}
          setSelectedWorkoutSession={setSelectedWorkoutSession}
          sessionExercises={sessionExercises}
          getExerciseLog={getExerciseLog}
          updateSetResult={updateSetResult}
          updateExerciseComment={updateExerciseComment}
          requestStatus={requestStatus}
          editRequest={editRequest}
          setEditRequest={setEditRequest}
          apiError={apiError}
          submitRequest={submitRequest}
          setRequestStatus={setRequestStatus}
          workoutCalories={workoutCalories}
          setWorkoutCalories={setWorkoutCalories}
          foodCalories={foodCalories}
          setFoodCalories={setFoodCalories}
          foodProtein={foodProtein}
          setFoodProtein={setFoodProtein}
          foodFat={foodFat}
          setFoodFat={setFoodFat}
          foodCarbs={foodCarbs}
          setFoodCarbs={setFoodCarbs}
          progressNote={progressNote}
          setProgressNote={setProgressNote}
          workoutMessage={workoutMessage}
          submitWorkout={submitWorkout}
          workoutHistory={workoutHistory}
        />}
      </main>
    </div>
  )
}

export default App
