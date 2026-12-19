import { useCallback, useEffect, useState } from 'react'
import Icon from './Icon.tsx'
import PlanEditor from './PlanEditor.tsx'
import WorkoutResults from './WorkoutResults.tsx'
import NewsRequestsList from './NewsRequestsList.tsx'
import NewsManager from './NewsManager.tsx'
import { apiRequest } from '../api.ts'
import { type Client, type NewsItem, type PlanRequest } from '../utils.ts'
import type { WorkoutExercise } from './WorkoutResults.tsx'

interface AdminDashboardProps {
  role: 'admin' | 'trainer'
  onPublic: () => void
  onLogout: () => void
  news: NewsItem[]
  onNews: (news: NewsItem[]) => void
  planRequests: PlanRequest[]
  onPlanRequest: (id: string, status: 'approved' | 'rejected') => void
}

const AdminDashboard = ({ role, onPublic, onLogout, news, onNews, planRequests, onPlanRequest }: AdminDashboardProps) => {
  const isAdmin = role === 'admin'
  const [tab, setTab] = useState('clients')
  const [clients, setClients] = useState<Client[]>([])
  const [registrations, setRegistrations] = useState<Client[]>([])
  const [registrationsLoading, setRegistrationsLoading] = useState(false)
  const [trainers, setTrainers] = useState<{ _id: string; username: string }[]>([])
  const [selectedId, setSelectedId] = useState<string>('')
  const [details, setDetails] = useState<Client | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [trainerSelections, setTrainerSelections] = useState<Record<string, string>>({})
  const [newsOpen, setNewsOpen] = useState(false)

  const loadClients = useCallback(async () => {
    setError('')
    try {
      const data = await apiRequest('/api/admin/clients') as { data: Client[] }
      setClients(data.data)
      if (!selectedId && data.data.length) setSelectedId(data.data[0]._id)
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : 'Помилка завантаження клієнтів')
    }
  }, [selectedId])

  const loadDetails = useCallback(async (id: string) => {
    if (!id) return
    setError('')
    try {
      const data = await apiRequest(`/api/admin/clients/${id}/details`) as { data: Client }
      setDetails(data.data)
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : 'Помилка завантаження профілю')
    }
  }, [])

  const loadRegistrations = useCallback(async () => {
    setRegistrationsLoading(true)
    try {
      const data = await apiRequest('/api/admin/registrations') as { data: Client[] }
      setRegistrations(data.data)
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : 'Помилка завантаження заявок')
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
      .then((data: { data: { _id: string; username: string }[] }) => setTrainers(data.data))
      .catch((requestError: unknown) => setError(requestError instanceof Error ? requestError.message : 'Помилка завантаження тренерів'))
  }, [isAdmin])

  const updateClient = async (patch: Record<string, unknown>) => {
    if (!selectedId) return
    setSaving(true)
    setError('')
    try {
      const data = await apiRequest(`/api/admin/clients/${selectedId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }) as { data: Client }
      setDetails((current: Client | null) => ({ ...current, client: data.data }))
      setClients((current: Client[]) => current.map((client: Client) => client._id === selectedId ? data.data : client))
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : 'Помилка оновлення клієнта')
    } finally {
      setSaving(false)
    }
  }

  const savePlan = async (plan: { weekStart: Date; title: string; programType: string; daysPerWeek: number; trainingDays: number[]; exercises: unknown[] }) => {
    if (!selectedId) return
    setSaving(true)
    setError('')
    try {
      const data = await apiRequest(`/api/admin/clients/${selectedId}/plan`, {
        method: 'PUT',
        body: JSON.stringify(plan),
      }) as { data: Client }
      setDetails((current: Client | null) => ({ ...current, plans: [data.data, ...(current.plans || []).filter((item: { _id?: string }) => item._id !== data.data._id)] }))
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : 'Помилка збереження плану')
    } finally {
      setSaving(false)
    }
  }

  const createNextWeek = async () => {
    if (!selectedId) return
    setSaving(true)
    setError('')
    try {
      const data = await apiRequest(`/api/admin/clients/${selectedId}/plan/next-week`, { method: 'POST' }) as { data: Client }
      setDetails((current: Client | null) => ({ ...current, plans: [data.data, ...(current.plans || []).filter((item: { _id?: string }) => item._id !== data.data._id)] }))
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : 'Помилка створення плану')
    } finally {
      setSaving(false)
    }
  }

  const deleteClient = async () => {
    if (!selectedId || !window.confirm(`Видалити акаунт «${details?.username || 'користувача'}» разом із профілем та історією?`)) return
    setSaving(true)
    setError('')
    try {
      await apiRequest(`/api/admin/clients/${selectedId}`, { method: 'DELETE' })
      const remaining = clients.filter((item: Client) => item._id !== selectedId)
      setClients(remaining)
      setSelectedId(remaining[0]?._id || '')
      setDetails(null)
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : 'Помилка видалення')
    } finally {
      setSaving(false)
    }
  }

  const approveRegistration = async (id: string, roleToAssign: 'student' | 'trainer', trainerId?: string) => {
    setSaving(true)
    setError('')
    try {
      await apiRequest(`/api/admin/registrations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ role: roleToAssign, trainerId }),
      })
      setRegistrations((current: Client[]) => current.filter((registration: Client) => registration._id !== id))
      const data = await apiRequest('/api/admin/clients') as { data: Client[] }
      setClients(data.data)
      if (selectedId === id && roleToAssign === 'trainer') {
        setSelectedId(data.data[0]?._id || '')
        if (!data.data.length) setDetails(null)
      } else if (selectedId === id) {
        await loadDetails(id)
      }
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : 'Помилка схвалення')
    } finally {
      setSaving(false)
    }
  }

  const client = details
  const activePlan = client?.plans?.[0]
  const history = client?.history || []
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
                ? <div className="registration-list">{registrations.map((registration: Client) => (
                  <article className="registration-card" key={registration._id}>
                    <div className="registration-person">
                      <span className="registration-avatar">{registration.username?.slice(0, 1).toUpperCase()}</span>
                      <div><h3>{registration.username}</h3><p>{registration.email}</p><small>{registration.createdAt ? new Date(registration.createdAt as string).toLocaleDateString('uk-UA') : 'Дата невідома'}</small></div>
                    </div>
                    <div className="registration-actions">
                      <label style={{display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-start'}}>
                        <span style={{fontSize: '0.75rem', opacity: 0.8}}>Тренер (для учня)</span>
                        <select value={trainerSelections[registration._id] || ''} onChange={(event: React.ChangeEvent<HTMLSelectElement>) => setTrainerSelections((current: Record<string, string>) => ({ ...current, [registration._id]: event.target.value }))}>
                          <option value="">Не призначено</option>
                          {trainers.map((trainer: { _id: string; username: string }) => <option value={trainer._id} key={trainer._id}>{trainer.username}</option>)}
                        </select>
                      </label>
                      <button className="primary-button" type="button" disabled={saving} onClick={() => approveRegistration(registration._id, 'student', trainerSelections[registration._id] || undefined)}>Підтвердити як студента</button>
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
              {clients.map((item: Client) => (
                <button type="button" key={item._id} className={selectedId === item._id ? 'active' : ''} onClick={() => setSelectedId(item._id)}>
                  <span className="client-avatar">{item.username?.slice(0, 1).toUpperCase()}</span>
                  <span><strong>{item.username}</strong><small>{item.tariff || 'Basic'} · {item.trainerId && typeof item.trainerId !== 'string' ? item.trainerId.username : item.trainerName || 'Тренер не призначений'}</small>{item.approvalStatus === 'pending' && <small className="account-status pending">Очікує перевірки</small>}</span>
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
                    <label>Імʼя<input disabled={!isAdmin || saving} defaultValue={client.username} key={`name-${client._id}`} onBlur={(event: React.FocusEvent<HTMLInputElement>) => event.target.value !== client.username && updateClient({ username: event.target.value })}/></label>
                    <label>Тариф<select disabled={!isAdmin || saving} defaultValue={client.tariff || 'Basic'} key={`tariff-${client._id}`} onChange={(event: React.ChangeEvent<HTMLSelectElement>) => updateClient({ tariff: event.target.value })}><option>Basic</option><option>VIP</option><option>Free</option></select></label>
                    <label>Рік народження<input disabled={!isAdmin || saving} type="number" min="1900" max={new Date().getFullYear()} defaultValue={client.birthYear || ''} key={`birth-year-${client._id}`} onBlur={(event: React.FocusEvent<HTMLInputElement>) => event.target.value !== String(client.birthYear || '') && updateClient({ birthYear: Number(event.target.value) })}/></label>
                    <label>Вік<input disabled={!isAdmin || saving} type="number" min="14" max="100" defaultValue={client.age || ''} key={`age-${client._id}`} onBlur={(event: React.FocusEvent<HTMLInputElement>) => event.target.value !== String(client.age || '') && updateClient({ age: Number(event.target.value) })}/></label>
                    <label>Тренер<select disabled={!isAdmin || saving} value={client.trainerId && typeof client.trainerId !== 'string' ? client.trainerId._id : ''} onChange={(event: React.ChangeEvent<HTMLSelectElement>) => updateClient({ trainerId: event.target.value })}><option value="">Не призначений</option>{trainers.map((trainer: { _id: string; username: string }) => <option value={trainer._id} key={trainer._id}>{trainer.username}</option>)}</select></label>
                  </div>
                </section>
                <section className="admin-card nutrition-admin">
                  <div className="admin-card-head"><div><span>ХАРЧУВАННЯ</span><h2>{caloriesTarget} ккал / день</h2></div></div>
                  <div className="nutrition-mini"><div><small>Білки</small><strong>{client.nutrition?.weight ? Math.round(client.nutrition.weight * 1.8) : 0} г</strong></div><div><small>Жири</small><strong>{client.nutrition?.weight ? Math.round(client.nutrition.weight * 0.9) : 0} г</strong></div><div><small>Вуглеводи</small><strong>{client.nutrition?.weight ? Math.max(0, Math.round((caloriesTarget - Math.round(client.nutrition.weight * 1.8) * 4 - Math.round(client.nutrition.weight * 0.9) * 9) / 4)) : 0} г</strong></div></div>
                </section>
                <section className="admin-card plan-admin">
                  <div className="admin-card-head"><div><span>{activePlan?.programType === 'custom' ? 'ІНДИВІДУАЛЬНА ПРОГРАМА' : `ПЛАН · ${activePlan?.daysPerWeek || 3} ДНІ НА ТИЖДЕНЬ`}</span><h2>{activePlan?.title || 'Немає активного плану'}</h2></div><button type="button" disabled={saving} onClick={createNextWeek}>Створити план на наступний тиждень</button></div>
                  <p className="progression-note">Навантаження збільшиться лише після виконання цільових повторень у кожному підході кожної запланованої сесії.</p>
                  <PlanEditor key={activePlan?._id || client._id} plan={client?.plans?.[0] as any} onSave={savePlan} saving={saving}/>
                </section>
                <section className="admin-card history-admin">
                  <div className="admin-card-head"><div><span>ІСТОРІЯ ТА ПРОГРЕС</span><h2>Останні тренування</h2></div></div>
                  {history.length ? <div className="history-list">{history.map((item: { _id?: string; date?: string; calories?: number; kbju?: { calories?: number }; trainingSession?: number; exercises?: { completed?: boolean }[]; progressNote?: string }) => (
                    <article key={item._id}><time>{new Date(item.date as string).toLocaleDateString('uk-UA')}</time><div><strong>{item.kbju?.calories || 0} ккал їжі · тренування {item.trainingSession || 1}</strong><small>{item.exercises?.filter((exercise: { completed?: boolean }) => exercise.completed).length || 0} виконаних вправ · {item.progressNote || 'Без примітки'}</small><WorkoutResults exercises={(item.exercises || []) as WorkoutExercise[]}/></div><b>{item.kbju?.calories ? `${item.kbju.calories}/${caloriesTarget}` : '—'} ккал</b></article>
                  ))}</div> : <p className="admin-empty">Історії тренувань і харчування ще немає.</p>}
                </section>
              </div>
            ) : <div className="client-workspace"><p className="admin-empty">Оберіть зареєстрованого користувача.</p></div>}
          </div>
        ) : isAdmin ? (
          <div className="admin-content"><button className="primary-button" type="button" onClick={() => setNewsOpen(true)}>Додати новину або афішу</button><NewsRequestsList news={news} planRequests={planRequests} onPlanRequest={onPlanRequest} /></div>
        ) : (
          <div className="admin-content">
            <NewsRequestsList news={news} planRequests={planRequests} onPlanRequest={onPlanRequest} showNews={false}/>
            <section className="admin-card">
              <div className="admin-card-head"><div><span>МОЇ КЛІЄНТИ</span><h2>Учні, закріплені за вами</h2></div></div>
              {clients.length > 0 ? (
                <div className="client-list">
                  {clients.map((item: Client) => (
                    <button type="button" key={item._id} className={selectedId === item._id ? 'active' : ''} onClick={() => setSelectedId(item._id)}>
                      <span className="client-avatar">{item.username?.slice(0, 1).toUpperCase()}</span>
                      <span><strong>{item.username}</strong><small>{item.tariff || 'Basic'} · {item.trainerName || 'Тренер не призначений'}</small></span>
                    </button>
                  ))}
                </div>
              ) : <p className="admin-empty">У вас немає закріплених учнів.</p>}
            </section>
            {selectedId && client ? (
              <div className="client-workspace">
                <section className="admin-card profile-card">
                  <div className="admin-card-head"><div><span>ПРОФІЛЬ КЛІЄНТА</span><h2>{client.username}</h2><small className={client.approvalStatus === 'pending' ? 'account-status pending' : 'account-status'}>{client.approvalStatus === 'pending' ? 'Очікує підтвердження' : 'Підтверджений акаунт'}</small></div><b>{client.tariff || 'Basic'}</b></div>
                  <div className="profile-fields">
                    <label>Імʼя<input disabled defaultValue={client.username} key={`name-${client._id}`}/></label>
                    <label>Тариф<select disabled defaultValue={client.tariff || 'Basic'}><option>Basic</option><option>VIP</option><option>Free</option></select></label>
                  </div>
                </section>
                <section className="admin-card plan-admin">
                  <div className="admin-card-head"><div><span>{activePlan?.programType === 'custom' ? 'ІНДИВІДУАЛЬНА ПРОГРАМА' : `ПЛАН · ${activePlan?.daysPerWeek || 3} ДНІ НА ТИЖДЕНЬ`}</span><h2>{activePlan?.title || 'Немає активного плану'}</h2></div><button type="button" disabled={saving} onClick={createNextWeek}>Створити план на наступний тиждень</button></div>
                  <p className="progression-note">Навантаження збільшиться лише після виконання цільових повторень у кожному підході кожної запланованої сесії.</p>
                  <PlanEditor key={activePlan?._id || client._id} plan={client?.plans?.[0] as any} onSave={savePlan} saving={saving}/>
                </section>
                <section className="admin-card history-admin">
                  <div className="admin-card-head"><div><span>ІСТОРІЯ ТА ПРОГРЕС</span><h2>Останні тренування</h2></div></div>
                  {history.length ? <div className="history-list">{history.map((item: { _id?: string; date?: string; calories?: number; kbju?: { calories?: number }; trainingSession?: number; exercises?: { completed?: boolean }[]; progressNote?: string }) => (
                    <article key={item._id}><time>{new Date(item.date as string).toLocaleDateString('uk-UA')}</time><div><strong>{item.kbju?.calories || 0} ккал їжі · тренування {item.trainingSession || 1}</strong><small>{item.exercises?.filter((exercise: { completed?: boolean }) => exercise.completed).length || 0} виконаних вправ · {item.progressNote || 'Без примітки'}</small><WorkoutResults exercises={(item.exercises || []) as WorkoutExercise[]}/></div><b>{item.kbju?.calories ? `${item.kbju.calories}/${caloriesTarget}` : '—'} ккал</b></article>
                  ))}</div> : <p className="admin-empty">Історії тренувань і харчування ще немає.</p>}
                </section>
              </div>
            ) : selectedId ? <div className="client-workspace"><p className="admin-empty">Оберіть учня.</p></div> : null}
          </div>
        )}
        {isAdmin && newsOpen && <NewsManager news={news} onChange={onNews} onClose={() => setNewsOpen(false)} planRequests={planRequests} onPlanRequest={onPlanRequest}/>}
      </main>
    </div>
  )
}

export default AdminDashboard
