import Icon from './Icon.tsx'
import { type NewsItem } from '../utils.ts'

interface NewsDetailModalProps {
  item: NewsItem
  canEdit: boolean
  onClose: () => void
  onEdit: (item: NewsItem) => void
}

const NewsDetailModal = ({ item, canEdit, onClose, onEdit }: NewsDetailModalProps) => {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event: React.MouseEvent) => event.target === event.currentTarget && onClose()}>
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

export default NewsDetailModal
