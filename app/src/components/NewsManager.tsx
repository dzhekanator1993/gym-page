import { useEffect, useState } from 'react'
import Icon from './Icon.tsx'
import { apiRequest } from '../api.ts'
import { mapNewsItem, type NewsItem, type PlanRequest } from '../utils.ts'

interface NewsManagerProps {
  news: NewsItem[]
  onChange: (news: NewsItem[]) => void
  onClose: () => void
  planRequests: PlanRequest[]
  onPlanRequest: (id: string, status: 'approved' | 'rejected') => void
  initialItem?: NewsItem | null
}

const NewsManager = ({ news, onChange, onClose, planRequests, onPlanRequest, initialItem = null }: NewsManagerProps) => {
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

  const editNews = (item: NewsItem) => {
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
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!draft.title.trim() || !draft.text.trim()) return
    setSaving(true)
    setError('')
    try {
      const data = await apiRequest<{ data: Record<string, unknown> }>(editingId ? `/api/news/${editingId}` : '/api/news', {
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
      const savedItem = mapNewsItem(data.data as Record<string, unknown>)
      onChange(editingId
        ? news.map((item) => item.id === editingId ? savedItem : item)
        : [savedItem, ...news])
      resetDraft()
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : 'Помилка збереження')
    } finally {
      setSaving(false)
    }
  }
  const upload = async (event: React.ChangeEvent<HTMLInputElement>) => {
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

      const compressed = await new Promise<Blob | null>((resolve, reject) => {
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error('Не вдалося стиснути зображення.'))),
          'image/webp',
          0.82,
        )
      })
      if (!compressed || compressed.size > 3 * 1024 * 1024) {
        throw new Error('Стиснене зображення має бути меншим за 3 МБ.')
      }

      const reader = new FileReader()
      const imageData = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(new Error('Не вдалося підготувати зображення.'))
        reader.readAsDataURL(compressed)
      })
      setDraft((current: { type: string; date: string; title: string; text: string; image: string }) => ({ ...current, image: imageData }))
    } catch (uploadError: unknown) {
      setError(uploadError instanceof Error ? uploadError.message : 'Помилка завантаження')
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
            <label>Тип<select value={draft.type} onChange={(event: React.ChangeEvent<HTMLSelectElement>) => setDraft({ ...draft, type: event.target.value })}><option>Новини</option><option>Змагання</option><option>Графік</option><option>Клуб</option></select></label>
            <label>Дата публікації<input type="date" value={draft.date} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setDraft({ ...draft, date: event.target.value })}/></label>
          </div>
          <label>Заголовок<input value={draft.title} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setDraft({ ...draft, title: event.target.value })}/></label>
          <label>Текст<textarea value={draft.text} onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) => setDraft({ ...draft, text: event.target.value })}/></label>
          <label>Фото або афіша<input type="file" accept="image/*" onChange={upload}/></label>
          {draft.image && <img className="news-preview" src={draft.image} alt="Попередній перегляд"/>}
          {error && <p className="form-error">{error}</p>}
          <button className="primary-button" type="submit" disabled={saving}>{saving ? 'Збереження...' : editingId ? 'Зберегти зміни' : 'Опублікувати новину'}</button>
          {editingId && <button className="secondary-button cancel-edit-button" type="button" disabled={saving} onClick={resetDraft}>Скасувати редагування</button>}
        </form>
        <div className="manager-list">{news.map((item: NewsItem) => (
          <article key={item.id}><div>{item.image ? <img src={item.image} alt=""/> : <Icon name="news"/>}</div><span><small>{item.type} · {item.date}</small><strong>{item.title}</strong></span><button className="edit-news-button" type="button" onClick={() => editNews(item)}>Редагувати</button><button type="button" onClick={async () => {
            try {
              if (/^[a-f\d]{24}$/i.test(String(item.id))) await apiRequest(`/api/news/${item.id}`, { method: 'DELETE' })
              onChange(news.filter((entry: NewsItem) => entry.id !== item.id))
              if (editingId === item.id) resetDraft()
            } catch (requestError: unknown) {
              setError(requestError instanceof Error ? requestError.message : 'Помилка видалення')
            }
          }}>Видалити</button></article>
        ))}</div>
        <div className="manager-requests">
          <div className="manager-section-head"><span className="public-kicker">ТРЕНУВАЛЬНИЙ ПЛАН</span><h3>Побажання учнів</h3></div>
          {planRequests.length === 0 ? <p className="empty-request">Нових запитів немає.</p> : planRequests.map((request: PlanRequest) => (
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

export default NewsManager
