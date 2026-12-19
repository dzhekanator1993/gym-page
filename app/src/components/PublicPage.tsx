import { useState } from 'react'
import Icon from './Icon.tsx'
import { type NewsItem } from '../utils.ts'
import type { SessionUser } from '../App.tsx'

interface PublicPageProps {
  news: NewsItem[]
  newsError: string
  session: SessionUser | null
  onLogin: (role: 'student' | 'admin') => void
  onCabinet: () => void
  onTheme: () => void
  onNewsOpen: (item: NewsItem) => void
}

const PublicPage = ({ news, newsError, session, onLogin, onCabinet, onTheme, onNewsOpen }: PublicPageProps) => {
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
            <button className="public-menu" type="button" onClick={() => setMenuOpen((value: boolean) => !value)} aria-label="Відкрити меню"><Icon name={menuOpen ? 'close' : 'menu'}/></button>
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
            <div className="public-news-grid">{news.map((item: NewsItem) => (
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

export default PublicPage
