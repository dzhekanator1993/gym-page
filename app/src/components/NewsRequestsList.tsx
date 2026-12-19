import { type NewsItem, type PlanRequest } from '../utils.ts'

interface NewsRequestsListProps {
  news: NewsItem[]
  planRequests: PlanRequest[]
  onPlanRequest: (id: string, status: 'approved' | 'rejected') => void
  showNews?: boolean
}

const NewsRequestsList = ({ news, planRequests, onPlanRequest, showNews = true }: NewsRequestsListProps) => {
  return (
    <div className="admin-news-content">
      {showNews && (
        <section className="admin-card">
          <div className="admin-card-head"><div><span>ОПУБЛІКОВАНО</span><h2>Новини клубу</h2></div></div>
          <div className="admin-news-list">
            {news.map((item: NewsItem) => (
              <article key={item.id}><div><strong>{item.title}</strong><small>{item.type} · {item.date}</small></div></article>
            ))}
          </div>
        </section>
      )}
      <section className="admin-card"><div className="admin-card-head"><div><span>ПЕРЕВІРКА ПЛАНІВ</span><h2>Запити учнів</h2></div></div><div className="admin-news-list">{planRequests.map((request: PlanRequest) => <article key={request.id}><div><strong>{request.name}</strong><p>{request.text}</p><small>{request.status}</small></div>{request.status === 'pending' && <div className="request-actions"><button type="button" onClick={() => onPlanRequest(request.id, 'approved')}>Схвалити</button><button type="button" onClick={() => onPlanRequest(request.id, 'rejected')}>Відхилити</button></div>}</article>)}</div></section>
    </div>
  )
}

export default NewsRequestsList
