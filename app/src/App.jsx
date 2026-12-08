import { useCallback, useEffect, useMemo, useState } from 'react'
import './App.css'
import { calculateNutrition } from './nutrition.js'

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('terny-token')
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || 'Помилка сервера')
  return data
}

function mapNewsItem(item) {
  const publishedAt = item.publishedAt || ''
  return {
    id: item._id || item.id,
    type: item.tags?.[0] || 'Новини',
    date: publishedAt
      ? new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long' }).format(new Date(publishedAt))
      : '',
    publishedAt,
    title: item.title,
    text: item.content ?? item.text ?? '',
    image: item.imageUrl ?? item.image ?? '',
  }
}

const Icon = ({ name, size = 20 }) => {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
    leaf: <><path d="M12 22V12"/><path d="M12 12C7 12 5 9 5 5c4 0 7 2 7 7ZM12 12c5 0 7-3 7-7-4 0-7 2-7 7Z"/></>,
    dumbbell: <path d="M6.5 6v12M17.5 6v12M3 9v6M21 9v6M6.5 12h11"/>,
    chevron: <path d="m9 18 6-6-6-6"/>,
    moon: <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/>,
    menu: <path d="M4 7h16M4 12h16M4 17h16"/>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
    check: <path d="m5 12 4 4L19 6"/>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    news: <><path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5M8 17h8"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

const navItems = [
  { id: 'dashboard', label: 'Огляд', icon: 'grid' },
  { id: 'nutrition', label: 'КБЖУ', icon: 'leaf' },
  { id: 'plan', label: 'План тренувань', icon: 'dumbbell' },
]

const initialNutrition = { sex: 'male', age: 30, height: 178, weight: 82, activity: 1.55, goal: 'maintain' }

function loadLegacyNutrition(userId) {
  try {
    const value = localStorage.getItem(`terny-nutrition:${userId}`)
    const parsed = value ? JSON.parse(value) : null
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

function PublicPage({ news, newsError, session, onLogin, onCabinet, onTheme, onNewsOpen }) {
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <div className="public-page">
      <header className="public-header">
        <div className="public-container public-nav">
          <button className="public-brand" type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <img src="/assets/terny-logo.jpg" alt="" /><strong>Terny<span>Gym</span></strong>
          </button>
          <nav className={menuOpen ? 'public-links open' : 'public-links'} aria-label="Головна навігація">
            <a href="#about" onClick={() => setMenuOpen(false)}>Про клуб</a>
            <a href="#schedule" onClick={() => setMenuOpen(false)}>Розклад</a>
            <a href="#news" onClick={() => setMenuOpen(false)}>Новини</a>
            <a href="#contacts" onClick={() => setMenuOpen(false)}>Контакти</a>
          </nav>
          <div className="public-actions">
            <button className="theme-button public-theme" type="button" onClick={onTheme} aria-label="Змінити тему"><Icon name="moon"/></button>
            {session
              ? <button className="public-login" type="button" onClick={onCabinet}>Особистий кабінет</button>
              : <button className="public-login" type="button" onClick={() => onLogin('student')}>Увійти</button>}
            <button className="public-menu" type="button" onClick={() => setMenuOpen((value) => !value)} aria-label="Відкрити меню"><Icon name={menuOpen ? 'close' : 'menu'}/></button>
          </div>
        </div>
      </header>
      <main>
        <section className="public-hero" id="about">
          <div className="public-container public-hero-grid">
            <div>
              <span className="public-kicker">TernyGym · простір спорту</span>
              <h1>Сила починається<br/>з <em>правильного плану</em></h1>
              <p>Тренування, харчування та прогрес в одному зрозумілому кабінеті для кожного учасника клубу.</p>
              <div className="public-hero-actions">
                <button type="button" className="primary-button" onClick={() => onLogin('student')}>Увійти до кабінету</button>
                <a className="secondary-button" href="#news">Дізнатися новини</a>
              </div>
            </div>
            <div className="public-hero-card">
              <div className="hero-card-top"><span>Сьогодні · тренування</span><strong>18:30</strong></div>
              <h2>Силове тренування</h2>
              <div className="hero-card-list"><span><i>01</i>Спина</span><span><i>02</i>Ноги</span><span><i>03</i>Груди</span></div>
              <div className="hero-card-progress"><div><span>Прогрес тижня</span><strong>80%</strong></div><progress value="80" max="100"/></div>
            </div>
          </div>
        </section>
        <section className="public-section" id="schedule">
          <div className="public-container">
            <div className="public-section-heading"><div><span className="public-kicker">РОЗКЛАД ТА ТРЕНУВАННЯ</span><h2>Тренуйтеся у <em>зручний час</em></h2></div><p>Розклад індивідуально узгоджується під формат занять та цілі учасника.</p></div>
            <div className="schedule-preview">
              <article><span>ПН-ПТ</span><div><small>Робочий графік залу</small><strong>09:00 — 20:00</strong></div><time>Тренування</time></article>
              <article><span>СБ</span><div><small>Графік вихідного дня</small><strong>09:00 — 14:00</strong></div><time>Тренування</time></article>
              <article><span>НД</span><div><small>Вихідний</small><strong>Зал не працює</strong></div><time>Відпочинок</time></article>
            </div>
          </div>
        </section>
        <section className="public-section price-section">
          <div className="public-container">
            <div className="public-section-heading"><div><span className="public-kicker">ФОРМАТИ ТРЕНУВАНЬ</span><h2>Оберіть свій <em>формат</em></h2></div></div>
            <div className="price-grid">
              <article><img src="/assets/basic-class.jpeg" alt="Basic class"/><div><h3>Basic class</h3><strong>від 200 грн / заняття</strong><p>Малокомплектні силові класи до 2–5 людей. Особистий супровід і план харчування входять у формат.</p></div></article>
              <article><img src="/assets/vip-class.jpeg" alt="Vip class"/><div><h3>VIP class</h3><strong>500 грн / заняття</strong><p>Індивідуальне заняття в закритому залі. Час узгоджується персонально та повністю підлаштовується під вас.</p></div></article>
              <article><img src="/assets/free-class.jpeg" alt="Free class"/><div><h3>Free class для молоді</h3><strong>Безкоштовно до 18 років</strong><p>Безпечне тренування для молоді з акцентом на дисципліну, мотивацію та командну роботу.</p></div></article>
            </div>
          </div>
        </section>
        <section className="public-section news-public" id="news">
          <div className="public-container">
            <div className="public-section-heading"><div><span className="public-kicker">НОВИНИ КЛУБУ</span><h2>Актуально для <em>усіх</em></h2></div></div>
            {newsError
              ? <p className="public-news-status" role="status">{newsError}</p>
              : news.length === 0 && <p className="public-news-status">Поки що новин немає.</p>}
            <div className="public-news-grid">{news.map((item) => (
              <button className="public-news-card" type="button" key={item.id} onClick={() => onNewsOpen(item)} aria-label={`Відкрити новину: ${item.title}`}>
                <div className={item.image ? 'public-news-image has-image' : 'public-news-image'}>
                  {item.image ? <img src={item.image} alt={item.title}/> : <Icon name={item.type === 'Змагання' ? 'dumbbell' : item.type === 'Графік' ? 'clock' : 'news'} size={48}/>}
                  <span>{item.type}</span>
                </div>
                <div className="public-news-body"><small>{item.date}</small><h3>{item.title}</h3><p>{item.text}</p><span className="news-card-more">{session?.role === 'admin' ? 'Відкрити новину · адміністрування' : 'Відкрити новину'}</span></div>
              </button>
            ))}</div>
          </div>
        </section>
      </main>
      <footer className="public-footer" id="contacts">
        <div className="public-container public-footer-grid"><div><strong>TernyGym</strong><p>Простір сили, руху та впевненості.</p></div><div><strong>Контакти</strong><a href="tel:+380961737528">+38 (096) 173-75-28</a><a href="https://t.me/+380961737528" target="_blank" rel="noreferrer">Telegram: @ternygym</a><a href="mailto:dzhekanator1993@gmail.com">dzhekanator1993@gmail.com</a></div><div><strong>Адреса</strong><p>Кривий Ріг, вул. Ухтомського, 26а</p></div><button type="button" onClick={() => onLogin('admin')}>Керувати новинами</button></div>
      </footer>
    </div>
  )
}

function LoginModal({ mode, onClose, onLogin, onSwitch }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    setError('')
    setSuccess('')
  }, [mode])
  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)
    try {
      if (mode === 'register') {
        if (!name.trim()) throw new Error('Вкажіть імʼя')
        const data = await apiRequest('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ username: name.trim(), email: email.trim(), password }),
        })
        setSuccess(data.message)
        return
      }
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      })
      const user = data.user
      if (mode === 'admin' && user.role !== 'admin') throw new Error('Цей акаунт не має прав адміністратора')
      localStorage.setItem('terny-token', data.token)
      onLogin({
        id: user.id,
        role: user.role,
        name: user.username,
        email: user.email,
      })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="login-modal" role="dialog" aria-modal="true" aria-labelledby="login-title">
        <button className="modal-close" type="button" onClick={onClose} aria-label="Закрити"><Icon name="close"/></button>
        <span className="public-kicker">{mode === 'admin' ? 'КЕРУВАННЯ КЛУБОМ' : mode === 'register' ? 'РЕЄСТРАЦІЯ' : 'ОСОБИСТИЙ ПРОСТІР'}</span>
        <h2 id="login-title">{mode === 'admin' ? 'Вхід адміністратора' : mode === 'register' ? 'Створити акаунт' : 'Вітаємо в TernyGym'}</h2>
        <form onSubmit={submit}>
          {mode === 'register' && <label>Імʼя<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Наприклад, Дмитро"/></label>}
          <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com"/></label>
          <label>Пароль<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Введіть пароль"/></label>
          {error && <p className="form-error">{error}</p>}
          {success && <p className="form-status" role="status">{success}</p>}
          <button className="primary-button" type="submit" disabled={loading}>{loading ? 'Обробка...' : mode === 'admin' ? 'Увійти для керування' : mode === 'register' ? 'Створити акаунт' : 'Увійти до кабінету'}</button>
          {mode === 'student' && <button className="link-button" type="button" onClick={() => onSwitch('register')}>Немає акаунта? Зареєструватися</button>}
          {mode === 'register' && <button className="link-button" type="button" onClick={() => onSwitch('student')}>Вже є акаунт? Увійти</button>}
        </form>
      </section>
    </div>
  )
}

function NewsDetailModal({ item, canEdit, onClose, onEdit }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <article className="news-detail-modal" role="dialog" aria-modal="true" aria-labelledby="news-detail-title">
        <button className="modal-close" type="button" onClick={onClose} aria-label="Закрити"><Icon name="close"/></button>
        {item.image && <img className="news-detail-image" src={item.image} alt={item.title}/>}
        <div className="news-detail-content">
          <div className="news-detail-meta"><span>{item.type}</span>{item.date && <time>{item.date}</time>}</div>
          <h2 id="news-detail-title">{item.title}</h2>
          <p>{item.text}</p>
          <div className="news-detail-actions">
            {canEdit && <button className="primary-button" type="button" onClick={() => onEdit(item)}>Редагувати новину</button>}
            <button className="secondary-button" type="button" onClick={onClose}>Закрити</button>
          </div>
        </div>
      </article>
    </div>
  )
}

function NewsRequestsList({ news, planRequests, onPlanRequest, showNews = true }) {
  return (
    <div className="admin-news-content">
      {showNews && (
        <section className="admin-card">
          <div className="admin-card-head"><div><span>ОПУБЛІКОВАНО</span><h2>Новини клубу</h2></div></div>
          <div className="admin-news-list">
            {news.map((item) => (
              <article key={item.id}><div><strong>{item.title}</strong><small>{item.type} · {item.date}</small></div></article>
            ))}
          </div>
        </section>
      )}
      <section className="admin-card"><div className="admin-card-head"><div><span>ПЕРЕВІРКА ПЛАНІВ</span><h2>Запити учнів</h2></div></div><div className="admin-news-list">{planRequests.map((request) => <article key={request.id}><div><strong>{request.name}</strong><p>{request.text}</p><small>{request.status}</small></div>{request.status === 'pending' && <div className="request-actions"><button type="button" onClick={() => onPlanRequest(request.id, 'approved')}>Схвалити</button><button type="button" onClick={() => onPlanRequest(request.id, 'rejected')}>Відхилити</button></div>}</article>)}</div></section>
    </div>
  )
}

const weekdays = [
  { value: 1, label: 'Пн' },
  { value: 2, label: 'Вт' },
  { value: 3, label: 'Ср' },
  { value: 4, label: 'Чт' },
  { value: 5, label: 'Пт' },
  { value: 6, label: 'Сб' },
  { value: 7, label: 'Нд' },
]
const muscleGroups = ['Спина', 'Ноги', 'Груди', 'Плечі', 'Біцепс', 'Трицепс', 'Прес']

function defaultPlanExercises() {
  return [
    { name: 'Тяга горизонтального блока', muscleGroup: 'Спина', sets: 4, reps: 8, weight: 48, weightMode: 'machine', session: 0 },
    { name: 'Присідання зі штангою', muscleGroup: 'Ноги', sets: 4, reps: 8, weight: 82, weightMode: 'barbell', session: 0 },
    { name: 'Жим штанги лежачи', muscleGroup: 'Груди', sets: 4, reps: 8, weight: 72, weightMode: 'barbell', session: 0 },
    { name: 'Жим гантелей сидячи', muscleGroup: 'Плечі', sets: 3, reps: 10, weight: 12, weightMode: 'dumbbell', session: 0 },
    { name: 'Згинання на біцепс', muscleGroup: 'Біцепс', sets: 3, reps: 12, weight: 10, weightMode: 'dumbbell', session: 0 },
    { name: 'Французький жим', muscleGroup: 'Трицепс', sets: 3, reps: 10, weight: 14, weightMode: 'dumbbell', session: 0 },
    { name: 'Підйом ніг у висі', muscleGroup: 'Прес', sets: 3, reps: 12, weight: 0, weightMode: 'bodyweight', session: 0 },
  ].map((exercise, index) => ({ ...exercise, clientKey: `default-${index}` }))
}

function PlanEditor({ plan, onSave, saving }) {
  const [programType, setProgramType] = useState(plan?.programType || 'full_body_3')
  const [daysPerWeek, setDaysPerWeek] = useState(plan?.daysPerWeek || 3)
  const [trainingDays, setTrainingDays] = useState(plan?.trainingDays || [1, 3, 5])
  const [title, setTitle] = useState(plan?.title || 'Full-body · 3 дні')
  const [exercises, setExercises] = useState(() => (
    plan?.exercises?.map((item) => ({
      _id: item._id,
      clientKey: String(item._id),
      name: item.name,
      muscleGroup: item.muscleGroup,
      sets: item.sets,
      reps: item.reps,
      weight: item.weight,
      weightMode: item.weightMode || 'barbell',
      session: item.session || 0,
    })) || defaultPlanExercises()
  ))

  const update = (index, key, value) => setExercises((current) => current.map((item, itemIndex) => (
    itemIndex === index
      ? { ...item, [key]: ['sets', 'reps', 'weight', 'session'].includes(key) ? Number(value) : value }
      : item
  )))
  const updateDayCount = (value) => {
    const count = Number(value)
    setDaysPerWeek(count)
    setTrainingDays((current) => {
      const retained = current.slice(0, count)
      for (let day = 1; retained.length < count; day += 1) {
        if (!retained.includes(day)) retained.push(day)
      }
      return retained
    })
  }
  const changeProgram = (value) => {
    setProgramType(value)
    if (value === 'full_body_3') {
      setDaysPerWeek(3)
      setTrainingDays([1, 3, 5])
      setTitle('Full-body · 3 дні')
      setExercises((current) => current.map((item) => ({ ...item, session: 0 })))
    } else {
      setTitle('Індивідуальна програма')
    }
  }
  const toggleTrainingDay = (day) => {
    setTrainingDays((current) => current.includes(day)
      ? current.filter((value) => value !== day)
      : [...current, day].sort((left, right) => left - right))
  }
  const canSave = exercises.length > 0
    && exercises.every((exercise) => (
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
        <label>Програма<select value={programType} onChange={(event) => changeProgram(event.target.value)}><option value="full_body_3">Full-body · 3 дні</option><option value="custom">Індивідуальна</option></select></label>
        <label>Назва програми<input value={title} onChange={(event) => setTitle(event.target.value)}/></label>
        {programType === 'custom' && <label>Тренувань на тиждень<select value={daysPerWeek} onChange={(event) => updateDayCount(event.target.value)}>{Array.from({ length: 7 }, (_, index) => index + 1).map((count) => <option value={count} key={count}>{count}</option>)}</select></label>}
      </div>
      <fieldset className="training-days">
        <legend>Дні тренувань — оберіть {daysPerWeek}</legend>
        {weekdays.map((day) => <label key={day.value}><input type="checkbox" checked={trainingDays.includes(day.value)} disabled={!trainingDays.includes(day.value) && trainingDays.length >= daysPerWeek} onChange={() => toggleTrainingDay(day.value)}/>{day.label}</label>)}
      </fieldset>
      {exercises.map((exercise, index) => (
        <div className="plan-exercise-row" key={exercise.clientKey}>
          <label>Вправа<input value={exercise.name} onChange={(event) => update(index, 'name', event.target.value)}/></label>
          <label>Група<select value={exercise.muscleGroup} onChange={(event) => update(index, 'muscleGroup', event.target.value)}>{muscleGroups.map((group) => <option key={group}>{group}</option>)}</select></label>
          <label>Підходи<input type="number" min="1" max="10" value={exercise.sets} onChange={(event) => update(index, 'sets', event.target.value)}/></label>
          <label>Повтори<input type="number" min="1" max="50" value={exercise.reps} onChange={(event) => update(index, 'reps', event.target.value)}/></label>
          <label>{exercise.weightMode === 'dumbbell' ? 'Кожна гантель, кг' : 'Вага, кг'}<input type="number" min="0" step="0.5" value={exercise.weight} onChange={(event) => update(index, 'weight', event.target.value)}/></label>
          <label>Тип<select value={exercise.weightMode} onChange={(event) => update(index, 'weightMode', event.target.value)}><option value="barbell">Штанга</option><option value="dumbbell">Гантелі</option><option value="machine">Тренажер</option><option value="bodyweight">Вага тіла</option></select></label>
          {programType === 'custom' && <label>Тренування<select value={exercise.session} onChange={(event) => update(index, 'session', event.target.value)}><option value="0">Кожне</option>{Array.from({ length: daysPerWeek }, (_, day) => <option value={day + 1} key={day}>День {day + 1}</option>)}</select></label>}
          <button type="button" className="remove-exercise" aria-label={`Видалити ${exercise.name}`} onClick={() => setExercises((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Видалити</button>
        </div>
      ))}
      <div className="plan-editor-actions">
        <button type="button" className="secondary-button" onClick={() => setExercises((current) => [...current, { clientKey: crypto.randomUUID(), name: '', muscleGroup: 'Спина', sets: 3, reps: 10, weight: 0, weightMode: 'barbell', session: 0 }])}>Додати вправу</button>
        <button className="primary-button" type="button" disabled={saving || !canSave} onClick={() => onSave({
          weekStart: new Date(),
          title,
          programType,
          daysPerWeek,
          trainingDays,
          exercises: exercises.map((exercise) => {
            const savedExercise = { ...exercise }
            delete savedExercise.clientKey
            return savedExercise
          }),
        })}>{saving ? 'Збереження...' : 'Зберегти план'}</button>
      </div>
    </div>
  )
}

function ExerciseTracker({ exercise, value, onSetChange, onCommentChange }) {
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

function WorkoutResults({ exercises = [] }) {
  if (!exercises.length) return null
  return (
    <details className="workout-results">
      <summary>Показати фактичні підходи</summary>
      {exercises.map((exercise, index) => (
        <div className="workout-result-exercise" key={`${exercise.planExerciseId || exercise.name}-${index}`}>
          <strong>{exercise.name}</strong>
          {exercise.sets?.length
            ? <ol>{exercise.sets.map((set, setIndex) => (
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

function AdminDashboard({ role, onPublic, onLogout, news, onNews, planRequests, onPlanRequest }) {
  const isAdmin = role === 'admin'
  const [tab, setTab] = useState('clients')
  const [clients, setClients] = useState([])
  const [registrations, setRegistrations] = useState([])
  const [registrationsLoading, setRegistrationsLoading] = useState(false)
  const [trainers, setTrainers] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [details, setDetails] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [newsOpen, setNewsOpen] = useState(false)

  const loadClients = useCallback(async () => {
    setError('')
    try {
      const data = await apiRequest('/api/admin/clients')
      setClients(data.data)
      if (!selectedId && data.data.length) setSelectedId(data.data[0]._id)
    } catch (requestError) {
      setError(requestError.message)
    }
  }, [selectedId])

  const loadDetails = useCallback(async (id) => {
    if (!id) return
    setError('')
    try {
      const data = await apiRequest(`/api/admin/clients/${id}/details`)
      setDetails(data.data)
    } catch (requestError) {
      setError(requestError.message)
    }
  }, [])

  const loadRegistrations = useCallback(async () => {
    setRegistrationsLoading(true)
    try {
      const data = await apiRequest('/api/admin/registrations')
      setRegistrations(data.data)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setRegistrationsLoading(false)
    }
  }, [])

  useEffect(() => { loadClients() }, [loadClients])
  useEffect(() => { loadDetails(selectedId) }, [loadDetails, selectedId])
  useEffect(() => {
    if (isAdmin) loadRegistrations()
  }, [isAdmin, loadRegistrations])
  useEffect(() => {
    if (!isAdmin) return
    apiRequest('/api/admin/trainers')
      .then((data) => setTrainers(data.data))
      .catch((requestError) => setError(requestError.message))
  }, [isAdmin])

  const updateClient = async (patch) => {
    if (!selectedId) return
    setSaving(true)
    setError('')
    try {
      const data = await apiRequest(`/api/admin/clients/${selectedId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      })
      setDetails((current) => ({ ...current, client: data.data }))
      setClients((current) => current.map((client) => client._id === selectedId ? data.data : client))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  const savePlan = async (plan) => {
    if (!selectedId) return
    setSaving(true)
    setError('')
    try {
      const data = await apiRequest(`/api/admin/clients/${selectedId}/plan`, {
        method: 'PUT',
        body: JSON.stringify(plan),
      })
      setDetails((current) => ({ ...current, plans: [data.data, ...current.plans.filter((item) => item._id !== data.data._id)] }))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  const createNextWeek = async () => {
    if (!selectedId) return
    setSaving(true)
    setError('')
    try {
      const data = await apiRequest(`/api/admin/clients/${selectedId}/plan/next-week`, { method: 'POST' })
      setDetails((current) => ({ ...current, plans: [data.data, ...current.plans.filter((item) => item._id !== data.data._id)] }))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  const deleteClient = async () => {
    if (!selectedId || !window.confirm(`Видалити акаунт «${details?.client?.username || 'користувача'}» разом із профілем та історією?`)) return
    setSaving(true)
    setError('')
    try {
      await apiRequest(`/api/admin/clients/${selectedId}`, { method: 'DELETE' })
      const remaining = clients.filter((item) => item._id !== selectedId)
      setClients(remaining)
      setSelectedId(remaining[0]?._id || '')
      setDetails(null)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  const approveRegistration = async (id, roleToAssign) => {
    setSaving(true)
    setError('')
    try {
      await apiRequest(`/api/admin/registrations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ role: roleToAssign }),
      })
      setRegistrations((current) => current.filter((registration) => registration._id !== id))
      const data = await apiRequest('/api/admin/clients')
      setClients(data.data)
      if (selectedId === id && roleToAssign === 'trainer') {
        setSelectedId(data.data[0]?._id || '')
        if (!data.data.length) setDetails(null)
      } else if (selectedId === id) {
        await loadDetails(id)
      }
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  const client = details?.client
  const activePlan = details?.plans?.[0]
  const history = details?.history || []
  const caloriesTarget = client?.nutrition
    ? Math.round((10 * (client.nutrition.weight || 82) + 6.25 * (client.nutrition.height || 178) - 5 * (client.nutrition.age || 30) + (client.nutrition.sex === 'male' ? 5 : -161)) * (client.nutrition.activity || 1.55))
    : 0

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <button className="brand dashboard-brand" type="button" onClick={onPublic}><img src="/assets/terny-logo.jpg" alt="" /><div><strong>Terny<span>Gym</span></strong><small>Кабінет адміністратора</small></div></button>
        <nav className="side-nav">
          <button type="button" className={tab === 'clients' ? 'active' : ''} onClick={() => setTab('clients')}><Icon name="grid"/><span>Клієнти</span></button>
          {isAdmin ? (
            <button type="button" className={tab === 'registrations' ? 'active' : ''} onClick={() => setTab('registrations')}><Icon name="users"/><span>Реєстрації</span>{registrations.length > 0 && <b className="nav-count">{registrations.length}</b>}</button>
          ) : null}
          {isAdmin
            ? <button type="button" className={tab === 'news' ? 'active' : ''} onClick={() => setTab('news')}><Icon name="news"/><span>Новини</span></button>
            : <button type="button" className={tab === 'requests' ? 'active' : ''} onClick={() => setTab('requests')}><Icon name="news"/><span>Запити на план</span></button>}
        </nav>
        <div className="side-profile"><div className="avatar">{role === 'admin' ? 'A' : 'T'}</div><div><strong>{role === 'admin' ? 'Адміністратор' : 'Тренер'}</strong><button type="button" onClick={onLogout}>Вийти</button></div></div>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar"><div><small>{role === 'admin' ? 'КЕРУВАННЯ КЛУБОМ' : 'КАБІНЕТ ТРЕНЕРА'}</small><h1>{tab === 'clients' ? 'Клієнти залу' : tab === 'registrations' ? 'Заявки на реєстрацію' : isAdmin ? 'Новини й запити' : 'Запити на план'}</h1></div><button type="button" onClick={onPublic}>На сайт</button></header>
        {error && <div className="admin-error">{error}</div>}
        {tab === 'registrations' && isAdmin ? (
          <div className="admin-content registration-content">
            <div className="registration-heading"><div><span>НОВІ КОРИСТУВАЧІ</span><h2>Очікують підтвердження</h2></div><strong>{registrations.length}</strong></div>
            {registrationsLoading
              ? <p className="admin-empty">Завантаження заявок...</p>
              : registrations.length
                ? <div className="registration-list">{registrations.map((registration) => (
                  <article className="registration-card" key={registration._id}>
                    <div className="registration-person">
                      <span className="registration-avatar">{registration.username?.slice(0, 1).toUpperCase()}</span>
                      <div><h3>{registration.username}</h3><p>{registration.email}</p><small>{registration.createdAt ? new Date(registration.createdAt).toLocaleDateString('uk-UA') : 'Дата невідома'}</small></div>
                    </div>
                    <div className="registration-actions">
                      <button className="primary-button" type="button" disabled={saving} onClick={() => approveRegistration(registration._id, 'student')}>Підтвердити як студента</button>
                      <button className="secondary-button" type="button" disabled={saving} onClick={() => approveRegistration(registration._id, 'trainer')}>Підтвердити як тренера</button>
                    </div>
                  </article>
                ))}</div>
                : <p className="admin-empty">Нових заявок немає.</p>}
          </div>
        ) : tab === 'clients' ? (
          <div className="admin-layout">
            <aside className="client-list">
              <div className="admin-section-title"><span>ЗАРЕЄСТРОВАНІ</span><strong>{clients.length}</strong></div>
              {clients.map((item) => (
                <button type="button" key={item._id} className={selectedId === item._id ? 'active' : ''} onClick={() => setSelectedId(item._id)}>
                  <span className="client-avatar">{item.username?.slice(0, 1).toUpperCase()}</span>
                  <span><strong>{item.username}</strong><small>{item.tariff || 'Basic'} · {item.trainerId?.username || item.trainerName || 'Тренер не призначений'}</small>{item.approvalStatus === 'pending' && <small className="account-status pending">Очікує перевірки</small>}</span>
                </button>
              ))}
              {clients.length === 0 && <p className="admin-empty">Клієнтів ще немає.</p>}
            </aside>
            {client ? (
              <div className="client-workspace">
                <section className="admin-card profile-card">
                  <div className="admin-card-head"><div><span>ПРОФІЛЬ КЛІЄНТА</span><h2>{client.username}</h2><small className={client.approvalStatus === 'pending' ? 'account-status pending' : 'account-status'}>{client.approvalStatus === 'pending' ? 'Очікує підтвердження' : 'Підтверджений акаунт'}</small></div><b>{client.tariff || 'Basic'}</b></div>
                  {isAdmin && <div className="client-actions">
                    {client.approvalStatus === 'pending' && <button className="primary-button" type="button" onClick={() => setTab('registrations')}>Обрати роль і підтвердити</button>}
                    <button className="danger-button" type="button" disabled={saving} onClick={deleteClient}>Видалити користувача</button>
                  </div>}
                  <div className="profile-fields">
                    <label>Імʼя<input disabled={!isAdmin || saving} defaultValue={client.username} key={`name-${client._id}`} onBlur={(event) => event.target.value !== client.username && updateClient({ username: event.target.value })}/></label>
                    <label>Тариф<select disabled={!isAdmin || saving} defaultValue={client.tariff || 'Basic'} key={`tariff-${client._id}`} onChange={(event) => updateClient({ tariff: event.target.value })}><option>Basic</option><option>VIP</option><option>Free</option></select></label>
                    <label>Рік народження<input disabled={!isAdmin || saving} type="number" min="1900" max={new Date().getFullYear()} defaultValue={client.birthYear || ''} key={`birth-year-${client._id}`} onBlur={(event) => event.target.value !== String(client.birthYear || '') && updateClient({ birthYear: Number(event.target.value) })}/></label>
                    <label>Вік<input disabled={!isAdmin || saving} type="number" min="14" max="100" defaultValue={client.age || ''} key={`age-${client._id}`} onBlur={(event) => event.target.value !== String(client.age || '') && updateClient({ age: Number(event.target.value) })}/></label>
                    <label>Тренер<select disabled={!isAdmin || saving} value={client.trainerId?._id || ''} onChange={(event) => updateClient({ trainerId: event.target.value })}><option value="">Не призначений</option>{trainers.map((trainer) => <option value={trainer._id} key={trainer._id}>{trainer.username}</option>)}</select></label>
                  </div>
                </section>
                <section className="admin-card nutrition-admin">
                  <div className="admin-card-head"><div><span>ХАРЧУВАННЯ</span><h2>{caloriesTarget} ккал / день</h2></div></div>
                  <div className="nutrition-mini"><div><small>Білки</small><strong>{client.nutrition?.weight ? Math.round(client.nutrition.weight * 1.8) : 0} г</strong></div><div><small>Жири</small><strong>{client.nutrition?.weight ? Math.round(client.nutrition.weight * 0.9) : 0} г</strong></div><div><small>Вуглеводи</small><strong>{client.nutrition?.weight ? Math.max(0, Math.round((caloriesTarget - Math.round(client.nutrition.weight * 1.8) * 4 - Math.round(client.nutrition.weight * 0.9) * 9) / 4)) : 0} г</strong></div></div>
                </section>
                <section className="admin-card plan-admin">
                  <div className="admin-card-head"><div><span>{activePlan?.programType === 'custom' ? 'ІНДИВІДУАЛЬНА ПРОГРАМА' : `ПЛАН · ${activePlan?.daysPerWeek || 3} ДНІ НА ТИЖДЕНЬ`}</span><h2>{activePlan?.title || 'Немає активного плану'}</h2></div><button type="button" disabled={saving} onClick={createNextWeek}>Створити план на наступний тиждень</button></div>
                  <p className="progression-note">Навантаження збільшиться лише після виконання цільових повторень у кожному підході кожної запланованої сесії.</p>
                  <PlanEditor key={activePlan?._id || client._id} plan={activePlan} onSave={savePlan} saving={saving}/>
                </section>
                <section className="admin-card history-admin">
                  <div className="admin-card-head"><div><span>ІСТОРІЯ ТА ПРОГРЕС</span><h2>Останні тренування</h2></div></div>
                  {history.length ? <div className="history-list">{history.map((item) => (
                    <article key={item._id}><time>{new Date(item.date).toLocaleDateString('uk-UA')}</time><div><strong>{item.kbju?.calories || 0} ккал їжі · тренування {item.trainingSession || 1}</strong><small>{item.exercises?.filter((exercise) => exercise.completed).length || 0} виконаних вправ · {item.progressNote || 'Без примітки'}</small><WorkoutResults exercises={item.exercises}/></div><b>{item.kbju?.calories ? `${item.kbju.calories}/${caloriesTarget}` : '—'} ккал</b></article>
                  ))}</div> : <p className="admin-empty">Історії тренувань і харчування ще немає.</p>}
                </section>
              </div>
            ) : <div className="client-workspace"><p className="admin-empty">Оберіть зареєстрованого користувача.</p></div>}
          </div>
        ) : isAdmin ? (
          <div className="admin-content"><button className="primary-button" type="button" onClick={() => setNewsOpen(true)}>Додати новину або афішу</button><NewsRequestsList news={news} planRequests={planRequests} onPlanRequest={onPlanRequest} /></div>
        ) : (
          <div className="admin-content"><NewsRequestsList news={news} planRequests={planRequests} onPlanRequest={onPlanRequest} showNews={false}/></div>
        )}
      </main>
      {isAdmin && newsOpen && <NewsManager news={news} onChange={onNews} onClose={() => setNewsOpen(false)} planRequests={planRequests} onPlanRequest={onPlanRequest}/>}
    </div>
  )
}

function NewsManager({ news, onChange, onClose, planRequests, onPlanRequest, initialItem = null }) {
  const [draft, setDraft] = useState({ type: 'Новини', date: '', title: '', text: '', image: '' })
  const [editingId, setEditingId] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!initialItem) return
    setEditingId(String(initialItem.id))
    setDraft({
      type: initialItem.type || 'Новини',
      date: initialItem.publishedAt ? new Date(initialItem.publishedAt).toISOString().slice(0, 10) : '',
      title: initialItem.title || '',
      text: initialItem.text || '',
      image: initialItem.image || '',
    })
    setError('')
  }, [initialItem])

  const editNews = (item) => {
    setEditingId(String(item.id))
    setDraft({
      type: item.type || 'Новини',
      date: item.publishedAt ? new Date(item.publishedAt).toISOString().slice(0, 10) : '',
      title: item.title,
      text: item.text,
      image: item.image || '',
    })
    setError('')
  }
  const resetDraft = () => {
    setEditingId('')
    setDraft({ type: 'Новини', date: '', title: '', text: '', image: '' })
    setError('')
  }
  const submit = async (event) => {
    event.preventDefault()
    if (!draft.title.trim() || !draft.text.trim()) return
    setSaving(true)
    setError('')
    try {
      const data = await apiRequest(editingId ? `/api/news/${editingId}` : '/api/news', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify({
          title: draft.title.trim(),
          content: draft.text.trim(),
          imageUrl: draft.image,
          category: 'fitness',
          tags: [draft.type],
          isPublished: true,
          publishedAt: draft.date ? `${draft.date}T00:00:00.000Z` : null,
        }),
      })
      const savedItem = mapNewsItem(data.data)
      onChange(editingId
        ? news.map((item) => item.id === editingId ? savedItem : item)
        : [savedItem, ...news])
      resetDraft()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }
  const upload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Завантажуйте фото у форматі JPEG, PNG або WebP.')
      return
    }
    if (file.size > 20 * 1024 * 1024) {
      setError('Вихідний файл має бути меншим за 20 МБ.')
      return
    }

    setError('')
    const objectUrl = URL.createObjectURL(file)
    try {
      const image = new Image()
      await new Promise((resolve, reject) => {
        image.onload = resolve
        image.onerror = () => reject(new Error('Не вдалося прочитати зображення.'))
        image.src = objectUrl
      })

      const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Браузер не підтримує обробку зображень.')
      context.drawImage(image, 0, 0, canvas.width, canvas.height)

      const compressed = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error('Не вдалося стиснути зображення.'))),
          'image/webp',
          0.82,
        )
      })
      if (compressed.size > 3 * 1024 * 1024) {
        throw new Error('Стиснене зображення має бути меншим за 3 МБ.')
      }

      const reader = new FileReader()
      const imageData = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(new Error('Не вдалося підготувати зображення.'))
        reader.readAsDataURL(compressed)
      })
      setDraft((current) => ({ ...current, image: imageData }))
    } catch (uploadError) {
      setError(uploadError.message)
    } finally {
      URL.revokeObjectURL(objectUrl)
    }
  }
  return (
    <div className="modal-backdrop">
      <section className="news-manager" role="dialog" aria-modal="true" aria-labelledby="news-manager-title">
        <div className="manager-head"><div><span className="public-kicker">КЕРУВАННЯ</span><h2 id="news-manager-title">Новини клубу</h2></div><button type="button" onClick={onClose} aria-label="Закрити"><Icon name="close"/></button></div>
        <form onSubmit={submit}>
          <div className="manager-fields">
            <label>Тип<select value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value })}><option>Новини</option><option>Змагання</option><option>Графік</option><option>Клуб</option></select></label>
            <label>Дата публікації<input type="date" value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })}/></label>
          </div>
          <label>Заголовок<input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })}/></label>
          <label>Текст<textarea value={draft.text} onChange={(event) => setDraft({ ...draft, text: event.target.value })}/></label>
          <label>Фото або афіша<input type="file" accept="image/*" onChange={upload}/></label>
          {draft.image && <img className="news-preview" src={draft.image} alt="Попередній перегляд"/>}
          {error && <p className="form-error">{error}</p>}
          <button className="primary-button" type="submit" disabled={saving}>{saving ? 'Збереження...' : editingId ? 'Зберегти зміни' : 'Опублікувати новину'}</button>
          {editingId && <button className="secondary-button cancel-edit-button" type="button" disabled={saving} onClick={resetDraft}>Скасувати редагування</button>}
        </form>
        <div className="manager-list">{news.map((item) => (
          <article key={item.id}><div>{item.image ? <img src={item.image} alt=""/> : <Icon name="news"/>}</div><span><small>{item.type} · {item.date}</small><strong>{item.title}</strong></span><button className="edit-news-button" type="button" onClick={() => editNews(item)}>Редагувати</button><button type="button" onClick={async () => {
            try {
              if (/^[a-f\d]{24}$/i.test(String(item.id))) await apiRequest(`/api/news/${item.id}`, { method: 'DELETE' })
              onChange(news.filter((entry) => entry.id !== item.id))
              if (editingId === item.id) resetDraft()
            } catch (requestError) {
              setError(requestError.message)
            }
          }}>Видалити</button></article>
        ))}</div>
        <div className="manager-requests">
          <div className="manager-section-head"><span className="public-kicker">ТРЕНУВАЛЬНИЙ ПЛАН</span><h3>Побажання учнів</h3></div>
          {planRequests.length === 0 ? <p className="empty-request">Нових запитів немає.</p> : planRequests.map((request) => (
            <article className="plan-request-row" key={request.id}>
              <div><small>{request.name} · {request.status === 'pending' ? 'Очікує перевірки' : request.status === 'approved' ? 'Схвалено' : 'Відхилено'}</small><strong>{request.text}</strong>{request.answer && <p>{request.answer}</p>}</div>
              {request.status === 'pending' && <div className="request-actions"><button type="button" onClick={() => onPlanRequest(request.id, 'approved')}>Схвалити</button><button type="button" onClick={() => onPlanRequest(request.id, 'rejected')}>Відхилити</button></div>}
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

function App() {
  const [view, setView] = useState('public')
  const [dark, setDark] = useState(false)
  const [clubBannerVisible, setClubBannerVisible] = useState(() => localStorage.getItem('terny-club-banner-dismissed') !== 'true')
  const [loginMode, setLoginMode] = useState(null)
  const [newsManager, setNewsManager] = useState(false)
  const [selectedNews, setSelectedNews] = useState(null)
  const [newsEditingItem, setNewsEditingItem] = useState(null)
  const [apiError, setApiError] = useState('')
  const [newsError, setNewsError] = useState('')
  const [profileError, setProfileError] = useState('')
  const [nutritionSaving, setNutritionSaving] = useState(false)
  const [nutritionSaved, setNutritionSaved] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [active, setActive] = useState('dashboard')
  const [session, setSession] = useState(null)
  const [profileLoadedId, setProfileLoadedId] = useState(null)
  const [planLoadedId, setPlanLoadedId] = useState(null)
  const [nutrition, setNutrition] = useState(initialNutrition)
  const [nutritionNeedsSave, setNutritionNeedsSave] = useState(false)
  const [editRequest, setEditRequest] = useState('')
  const [requestStatus, setRequestStatus] = useState('none')
  const [planRequests, setPlanRequests] = useState([])
  const [studentPlan, setStudentPlan] = useState(null)
  const [selectedWorkoutSession, setSelectedWorkoutSession] = useState(1)
  const [workoutEntries, setWorkoutEntries] = useState({})
  const [workoutHistory, setWorkoutHistory] = useState([])
  const [workoutMessage, setWorkoutMessage] = useState('')
  const [news, setNews] = useState([])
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
    apiRequest('/api/news?limit=20')
      .then((data) => {
        setNewsError('')
        setNews((Array.isArray(data.data) ? data.data : []).map(mapNewsItem))
      })
      .catch(() => {
        setNews([])
        setNewsError('Не вдалося завантажити новини. Спробуйте пізніше.')
      })
  }, [])

  useEffect(() => {
    if (!localStorage.getItem('terny-token')) return
    apiRequest('/api/auth/check-token')
      .then((data) => {
        if (!data.valid) throw new Error('Сесію завершено')
        const authenticatedUser = {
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
    apiRequest('/api/profile/mine')
      .then((data) => {
        if (!active) return
        const storedNutrition = data.data.nutrition || {}
        const legacyNutrition = !storedNutrition.height || !storedNutrition.weight
          ? loadLegacyNutrition(sessionId)
          : null
        setNutrition({ ...initialNutrition, ...legacyNutrition, ...storedNutrition })
        setNutritionNeedsSave(Boolean(legacyNutrition))
        if (!legacyNutrition) localStorage.removeItem(`terny-nutrition:${sessionId}`)
        setProfileError('')
        setNutritionSaved(false)
        setProfileLoadedId(sessionId)
      })
      .catch((requestError) => {
        if (!active) return
        setProfileError(requestError.message)
        setProfileLoadedId(sessionId)
      })
    return () => { active = false }
  }, [sessionId, sessionRole])

  useEffect(() => {
    if (!sessionId || !sessionRole) return undefined
    let active = true
    const isStaff = sessionRole === 'admin' || sessionRole === 'trainer'
    apiRequest(`/api/plan-requests${isStaff ? '' : '/mine'}`)
      .then((data) => {
        if (!active) return
        if (isStaff) {
          setPlanRequests(data.data.map((item) => ({
            id: item._id,
            name: item.student?.username || 'Учасник',
            text: item.text,
            status: item.status,
            answer: item.trainerResponse || '',
          })))
          return
        }

        const latest = data.data?.[0]
        if (!latest) return
        setRequestStatus(latest.status === 'pending' ? 'pending' : latest.status)
        setEditRequest(latest.text)
      })
      .catch((requestError) => {
        if (active) setApiError(requestError.message)
      })
    return () => { active = false }
  }, [sessionId, sessionRole])

  useEffect(() => {
    if (sessionRole !== 'student') return undefined

    let active = true
    apiRequest('/api/plans/mine')
      .then((data) => {
        if (active) {
          setStudentPlan(data.data)
          setPlanLoadedId(sessionId)
        }
      })
      .catch((requestError) => {
        if (active) {
          setApiError(requestError.message)
          setPlanLoadedId(sessionId)
        }
      })
    return () => { active = false }
  }, [sessionId, sessionRole])

  useEffect(() => {
    if (!sessionId || sessionRole !== 'student') return undefined
    let active = true
    apiRequest('/api/workouts/mine')
      .then((data) => {
        if (!active) return
        const history = Array.isArray(data.data) ? data.data : []
        setWorkoutHistory(history)
        const today = history.find((item) => new Date(item.date).toDateString() === new Date().toDateString())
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
              comment: exercise.comment || '',
              sets: (exercise.sets || []).map((set) => ({
                actualReps: String(set.actualReps ?? ''),
                weight: String(set.weight ?? exercise.weight ?? ''),
                comment: set.comment || '',
              })),
            }])))
        }
      })
      .catch((requestError) => {
        if (active) setApiError(requestError.message)
      })
    return () => { active = false }
  }, [sessionId, sessionRole])

  const targets = useMemo(() => {
    return calculateNutrition(nutrition)
  }, [nutrition])

  const firstName = session?.name?.split(/\s+/)[0] || ''
  const trainingSessions = studentPlan?.daysPerWeek || 3
  const sessionExercises = (studentPlan?.exercises || []).filter((exercise) => (
    exercise.session === 0 || exercise.session === selectedWorkoutSession
  ))
  const getExerciseLog = (exercise) => {
    const stored = workoutEntries[String(exercise._id)] || {}
    return {
      comment: stored.comment || '',
      sets: Array.from({ length: exercise.sets }, (_, index) => stored.sets?.[index] || ({
        actualReps: '',
        weight: String(exercise.weight),
        comment: '',
      })),
    }
  }
  const updateSetResult = (exercise, setIndex, key, value) => {
    const id = String(exercise._id)
    setWorkoutEntries((entries) => ({
      ...entries,
      [id]: {
        ...(entries[id] || getExerciseLog(exercise)),
        sets: (entries[id] || getExerciseLog(exercise)).sets.map((set, index) => index === setIndex ? { ...set, [key]: value } : set),
      },
    }))
  }
  const updateExerciseComment = (exercise, comment) => {
    const id = String(exercise._id)
    setWorkoutEntries((entries) => ({
      ...entries,
      [id]: { ...(entries[id] || getExerciseLog(exercise)), comment },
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
    const count = workoutHistory.filter((item) => (
      new Date(item.date).toDateString() === date.toDateString()
      && item.exercises?.some((exercise) => (
        exercise.sets?.some((set) => Number(set.actualReps) > 0)
        || (exercise.completed && !exercise.sets?.length)
      ))
    )).length
    return {
      label: new Intl.DateTimeFormat('uk-UA', { weekday: 'short' }).format(date),
      height: count ? Math.min(95, 48 + count * 22) : 14,
      count,
      today: date.toDateString() === today.toDateString(),
    }
  })
  const weeklyWorkoutCount = weeklyActivity.reduce((sum, day) => sum + day.count, 0)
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
  const login = (next) => {
    clearPrivateData()
    setSession(next)
    setLoginMode(null)
    if (next.role === 'admin' || next.role === 'trainer') {
      setView(next.role)
    } else if (next.role === 'student') {
      setView('cabinet')
    }
  }
  const logout = () => { localStorage.removeItem('terny-token'); clearPrivateData(); setSession(null); setView('public') }
  const submitRequest = async (event) => {
    event.preventDefault()
    if (!editRequest.trim()) return
    setApiError('')
    try {
      await apiRequest('/api/plan-requests', {
        method: 'POST',
        body: JSON.stringify({ text: editRequest }),
      })
      setRequestStatus('pending')
    } catch (requestError) {
      setRequestStatus('error')
      setApiError(requestError.message)
    }
  }
  const reviewPlanRequest = async (id, status) => {
    try {
      await apiRequest(`/api/plan-requests/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, trainerResponse: status === 'approved' ? 'Зміну схвалено тренером.' : 'Запит потребує коригування.' }),
      })
      setPlanRequests((current) => current.map((request) => request.id === id
        ? { ...request, status, answer: status === 'approved' ? 'Зміну схвалено тренером.' : 'Запит потребує коригування.' }
        : request))
    } catch (error) {
      setApiError(error.message)
    }
  }
  const updateNutrition = (key, value) => {
    setNutrition((current) => ({ ...current, [key]: value }))
    setNutritionSaved(false)
    setProfileError('')
  }
  const saveNutrition = async () => {
    setNutritionSaving(true)
    setProfileError('')
    try {
      const data = await apiRequest('/api/profile/mine', {
        method: 'PATCH',
        body: JSON.stringify({ nutrition }),
      })
      setNutrition({ ...initialNutrition, ...data.data.nutrition })
      localStorage.removeItem(`terny-nutrition:${sessionId}`)
      setNutritionNeedsSave(false)
      setNutritionSaved(true)
    } catch (requestError) {
      setProfileError(requestError.message)
    } finally {
      setNutritionSaving(false)
    }
  }
  const submitWorkout = async (event) => {
    event.preventDefault()
    setApiError('')
    setWorkoutMessage('')
    const plannedExercises = (studentPlan?.exercises || []).filter((exercise) => (
      exercise.session === 0 || exercise.session === selectedWorkoutSession
    ))
    try {
      const data = await apiRequest('/api/workouts', {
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
      setWorkoutHistory((current) => [data.data, ...current.filter((item) => item._id !== data.data._id)])
      setWorkoutMessage('Запис тренування збережено.')
    } catch (requestError) {
      setApiError(requestError.message)
    }
  }
  const dismissClubBanner = () => {
    localStorage.setItem('terny-club-banner-dismissed', 'true')
    setClubBannerVisible(false)
  }
  const updateNews = (nextNews) => {
    setNews(nextNews)
    setNewsError('')
  }
  const editPublicNews = (item) => {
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
        onNewsOpen={setSelectedNews}
        onCabinet={() => setView(session?.role === 'admin' || session?.role === 'trainer' ? session.role : 'cabinet')}
        onTheme={() => setDark((value) => !value)}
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

  return (
    <div className={dark ? 'app-shell dark' : 'app-shell'}>
      <aside className={menuOpen ? 'sidebar open' : 'sidebar'}>
        <button className="brand dashboard-brand" type="button" onClick={() => setView('public')}><img src="/assets/terny-logo.jpg" alt=""/><div><strong>Terny<span>Gym</span></strong><small>Особистий кабінет</small></div></button>
        <button className="sidebar-close" type="button" onClick={() => setMenuOpen(false)} aria-label="Закрити меню"><Icon name="close"/></button>
        <nav className="side-nav" aria-label="Навігація кабінету">{navItems.map((item) => <button type="button" key={item.id} className={active === item.id ? 'active' : ''} aria-current={active === item.id ? 'page' : undefined} onClick={() => { setActive(item.id); setMenuOpen(false) }}><Icon name={item.icon}/><span>{item.label}</span></button>)}</nav>
        <div className="side-profile"><div className="avatar">{firstName.slice(0,1).toUpperCase()}</div><div><strong>{firstName}</strong><button type="button" onClick={logout}>Вийти</button></div></div>
      </aside>
      {menuOpen && <button className="menu-backdrop" type="button" aria-label="Закрити меню" onClick={() => setMenuOpen(false)}/>}
      <main className="main">
        <header className="topbar"><button className="menu-button" type="button" onClick={() => setMenuOpen(true)} aria-label="Відкрити меню"><Icon name="menu"/></button><div><small>{navItems.find((item) => item.id === active)?.label}</small><h1>{active === 'dashboard' ? `Добрий ранок, ${firstName}` : navItems.find((item) => item.id === active)?.label}</h1></div><button className="theme-button" type="button" onClick={() => setDark((value) => !value)} aria-label="Змінити тему"><Icon name="moon"/></button></header>
        {active === 'dashboard' && <div className="page dashboard-page">
          {clubBannerVisible && <section className="club-banner" role="status"><img src="/assets/about.JPG" alt="TernyGym"/><div><span>Ласкаво просимо до TernyGym</span><strong>Радий бачити тебе в клубі!</strong><p>Індивідуальний підхід, правильна техніка та прогрес у зручному для тебе темпі.</p></div><button type="button" onClick={dismissClubBanner} aria-label="Закрити привітання"><Icon name="close"/></button></section>}
          <section className="notice"><div className="notice-icon"><Icon name="dumbbell" size={22}/></div><div><small>ТРЕНУВАННЯ СЬОГОДНІ · 18:30</small><strong>{studentPlan?.title || (planLoading ? 'Завантажуємо щоденник тренувань' : 'Тренер ще не призначив план')}</strong></div><button type="button" className="text-button" onClick={() => setActive('plan')}>Відкрити план <Icon name="chevron" size={16}/></button></section>
          <div className="stats-grid"><article className="stat-card"><small>Ціль калорій</small><strong>{targets.calories}</strong><span>ккал / день</span></article><article className="stat-card"><small>Тренувань цього тижня</small><strong>{weeklyWorkoutCount} <span>/ {trainingSessions}</span></strong><div className="progress"><i style={{width:`${weeklyPercent}%`}}/></div></article><article className="stat-card"><small>Активність</small><strong>{weeklyPercent}%</strong><div className="progress"><i style={{width:`${weeklyPercent}%`}}/></div></article></div>
          <div className="dashboard-grid"><section className="panel weekly-panel"><div className="panel-head"><div><small>ЦЬОГО ТИЖНЯ</small><h2>Прогрес тренувань</h2></div><b>{weeklyPercent}%</b></div><div className="bars">{weeklyActivity.map((day) => <div className="bar-column" key={day.label}><i style={{height:`${day.height}%`}} className={day.today?'today':''}/><small>{day.label}</small></div>)}</div></section><section className="panel macro-panel"><div className="panel-head"><div><small>ПОТРЕБА НА ДЕНЬ</small><h2>КБЖУ</h2></div></div><div className="macro-ring"><strong>{targets.calories}</strong><span>ккал</span></div><div className="macro-list"><div><i className="protein"/><span>Білки</span><strong>{targets.protein} г</strong></div><div><i className="fat"/><span>Жири</span><strong>{targets.fat} г</strong></div><div><i className="carbs"/><span>Вуглеводи</span><strong>{targets.carbs} г</strong></div></div></section></div>
        </div>}
        {active === 'nutrition' && <div className="page nutrition-page">
          <section className="panel calculator-panel"><div className="panel-head"><div><small>РОЗРАХУНОК</small><h2>Персональне КБЖУ</h2></div></div><div className="form-grid">
            <label>Стать<select value={nutrition.sex} onChange={(event)=>updateNutrition('sex',event.target.value)}><option value="male">Чоловіча</option><option value="female">Жіноча</option></select></label>
            <label>Вік<input type="number" min="14" max="100" value={nutrition.age} onChange={(event)=>updateNutrition('age',event.target.value)}/></label>
            <label>Зріст, см<input type="number" min="120" max="230" value={nutrition.height} onChange={(event)=>updateNutrition('height',event.target.value)}/></label>
            <label>Вага, кг<input type="number" min="35" max="250" value={nutrition.weight} onChange={(event)=>updateNutrition('weight',event.target.value)}/></label>
            <label>Активність<select value={nutrition.activity} onChange={(event)=>updateNutrition('activity',Number(event.target.value))}><option value="1.2">Мінімальна</option><option value="1.375">Легка</option><option value="1.55">Помірна</option><option value="1.725">Висока</option><option value="1.9">Дуже висока</option></select></label>
            <label>Ціль<select value={nutrition.goal} onChange={(event)=>updateNutrition('goal',event.target.value)}><option value="lose">Скинути вагу</option><option value="maintain">Підтримка ваги</option><option value="gain">Набір маси</option></select></label>
          </div><button className="primary-button" type="button" disabled={profileLoading || nutritionSaving} onClick={saveNutrition}>{nutritionSaving ? 'Збереження...' : 'Зберегти КБЖУ'}</button>{profileLoading && <p className="form-status">Завантаження профілю...</p>}{nutritionNeedsSave && <p className="form-status">Знайдено локальні дані. Збережіть їх у профілі, щоб синхронізувати між пристроями.</p>}{profileError && <p className="form-error" role="alert">{profileError}</p>}{nutritionSaved && <p className="form-status" role="status">Дані КБЖУ збережено в профілі.</p>}</section>
          <section className="panel targets-panel"><div className="target-total"><span>Денна норма</span><strong>{targets.calories}</strong><small>ккал</small></div><div className="target-row"><div><i className="protein"/><span>Білки</span></div><strong>{targets.protein} г</strong></div><div className="target-row"><div><i className="fat"/><span>Жири</span></div><strong>{targets.fat} г</strong></div><div className="target-row"><div><i className="carbs"/><span>Вуглеводи</span></div><strong>{targets.carbs} г</strong></div><div className="formula-note"><strong>Формула Міффліна — Сан Жеора</strong><span>Базовий метаболізм: {targets.bmr} ккал · Підтримка: {targets.maintenance} ккал</span></div></section>
        </div>}
        {active === 'plan' && <div className="page plan-page">
          <section className="panel training-plan">
            <div className="panel-head"><div><small>{studentPlan?.programType === 'custom' ? 'ІНДИВІДУАЛЬНА ПРОГРАМА' : 'ТИЖНЕВИЙ ЩОДЕННИК'}</small><h2>{studentPlan?.title || (planLoading ? 'Завантаження...' : 'План ще не призначено')}</h2></div><span className="status-badge"><Icon name="clock" size={14}/>{trainingSessions} трен. / тиждень</span></div>
            {studentPlan && <div className="training-schedule"><span>Розклад:</span> {(studentPlan.trainingDays || [1, 3, 5]).map((day) => weekdays.find((item) => item.value === day)?.label).join(' · ')}</div>}
            {studentPlan && <label className="session-select">Тренування<select value={selectedWorkoutSession} onChange={(event) => setSelectedWorkoutSession(Number(event.target.value))}>{Array.from({ length: trainingSessions }, (_, index) => {
              const day = studentPlan.trainingDays?.[index] || weekdays[index]?.value
              const weekday = weekdays.find((item) => item.value === day)?.label
              return <option value={index + 1} key={index}>День {index + 1}{weekday ? ` · ${weekday}` : ''}</option>
            })}</select></label>}
            <div className="exercise-trackers">{sessionExercises.length
              ? sessionExercises.map((exercise) => <ExerciseTracker key={exercise._id} exercise={exercise} value={getExerciseLog(exercise)} onSetChange={(setIndex, key, value) => updateSetResult(exercise, setIndex, key, value)} onCommentChange={(value) => updateExerciseComment(exercise, value)}/>)
              : <p className="form-status">{planLoading ? 'Завантажуємо вправи...' : 'Тренер ще не призначив вправи на цей день.'}</p>}</div>
          </section>
          <section className="panel request-panel"><div className="panel-head"><div><small>ПОБАЖАННЯ</small><h2>Запропонувати зміну плану</h2></div></div>{requestStatus==='approved'?<div className="request-result success"><Icon name="check"/><div><strong>Зміни перевірено тренером</strong><p>Пропозицію схвалено та додано до плану.</p></div></div>:<form onSubmit={submitRequest}><label htmlFor="plan-request">Що ви хочете змінити або додати?</label><textarea id="plan-request" value={editRequest} onChange={(event)=>{setEditRequest(event.target.value);if(requestStatus!=='none')setRequestStatus('none')}} placeholder="Наприклад, хочу замінити вправу через дискомфорт..." />{apiError && <p className="form-error">{apiError}</p>}{requestStatus==='pending'?<div className="pending-message"><Icon name="clock"/><span>Запит надіслано тренеру. План змінюється тільки після перевірки.</span></div>:<button className="primary-button" type="submit" disabled={!editRequest.trim()}>Надіслати тренеру</button>}</form>}</section>
          <section className="panel workout-log">
            <div className="panel-head"><div><small>ЩОДЕННИЙ ЖУРНАЛ</small><h2>Зберегти тренування та харчування</h2></div></div>
            <form onSubmit={submitWorkout}>
              <div className="workout-fields">
                <label>Витрачено калорій<input type="number" min="0" value={workoutCalories} onChange={(event) => setWorkoutCalories(event.target.value)} placeholder="Наприклад, 420"/></label>
                <label>Їжа: ккал<input type="number" min="0" value={foodCalories} onChange={(event) => setFoodCalories(event.target.value)} placeholder="За сьогодні"/></label>
                <label>Білки, г<input type="number" min="0" value={foodProtein} onChange={(event) => setFoodProtein(event.target.value)}/></label>
                <label>Жири, г<input type="number" min="0" value={foodFat} onChange={(event) => setFoodFat(event.target.value)}/></label>
                <label>Вуглеводи, г<input type="number" min="0" value={foodCarbs} onChange={(event) => setFoodCarbs(event.target.value)}/></label>
              </div>
              <label>Примітка до тренування<textarea value={progressNote} onChange={(event) => setProgressNote(event.target.value)} placeholder="Загальна примітка до тренування"/></label>
              {apiError && <p className="form-error" role="alert">{apiError}</p>}
              {workoutMessage && <p className="form-status" role="status">{workoutMessage}</p>}
              <button className="primary-button" type="submit" disabled={planLoading}>{planLoading ? 'Завантаження плану...' : 'Зберегти щоденник'}</button>
            </form>
            <div className="workout-history"><h3>Останні записи</h3>{workoutHistory.length
              ? <div className="history-list">{workoutHistory.slice(0, 5).map((item) => <article key={item._id}><time>{new Date(item.date).toLocaleDateString('uk-UA')}</time><div><strong>{item.kbju?.calories || 0} ккал їжі · тренування {item.trainingSession || 1}</strong><small>{item.exercises?.filter((exercise) => exercise.completed).length || 0} виконаних вправ · {item.progressNote || 'Без примітки'}</small><WorkoutResults exercises={item.exercises}/></div><b>{item.calories || 0} ккал</b></article>)}</div>
              : <p className="admin-empty">Записів поки немає.</p>}</div>
          </section>
        </div>}
      </main>
    </div>
  )
}

export default App
