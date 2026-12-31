import React, { useEffect, useState } from 'react'
import Weather from './Weather'
import Calendar from './Calendar'
import './News.css'
import userImg from '../assets/images/user.jpg'
import noImg from '../assets/images/no-img.png'
import axios from 'axios'
import NewsModal from './NewsModal'
import Bookmarks from './Bookmarks'
import BlogsModal from './BlogsModal'

const categories = [
  ['כללי', 'GENERAL'], ['ישראל', 'NATION'], ['עולם', 'WORLD'], ['עסקים', 'BUSINESS'],
  ['טכנולוגיה', 'TECHNOLOGY'], ['בידור', 'ENTERTAINMENT'], ['ספורט', 'SPORTS'], ['מדע', 'SCIENCE'], ['בריאות', 'HEALTH'],
]

// תמונות Unsplash משמשות כגיבוי כאשר פיד החדשות אינו מספק תמונה לכתבה.
// Google News RSS לא תמיד כולל תמונה, לכן תמונות הגיבוי נשארות זמינות.
const fallbackPhotos = [
  'photo-1495020689067-958852a7765e',
  'photo-1529107386315-e1a2ed48a620',
  'photo-1516321318423-f06f85e504b3',
  'photo-1504384308090-c894fdcc538d',
  'photo-1517649763962-0c623066013b',
  'photo-1532094349884-543bc11b234d',
]
const getPhoto = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=80`
// מחפש תמונה בשדות הנפוצים של RSS; אם אין, בוחר תמונת גיבוי.
const findImage = (item, index) => {
  const enclosure = typeof item.enclosure === 'string' ? item.enclosure : item.enclosure?.link
  const html = `${item.content || ''} ${item.description || ''}`
  const embedded = html.match(/<img[^>]+(?:src|data-src)=["']([^"']+)/i)?.[1]
  const remote = item.thumbnail || enclosure || embedded
  return remote && /^https?:\/\//i.test(remote) ? remote : getPhoto(fallbackPhotos[index % fallbackPhotos.length])
}

// מנסה קודם RSS2JSON. אם השירות לא עונה, מבקש את אותו RSS דרך AllOrigins
// ומפרש את ה-XML בדפדפן, כדי שהחיפוש לא יהיה תלוי בממיר יחיד.
const fetchRssItems = async (rss, signal) => {
  try {
    const { data } = await axios.get(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rss)}`, { signal })
    if (data.status !== 'ok') throw new Error(data.message || 'RSS2JSON failed')
    return data.items || []
  } catch (rss2jsonError) {
    // אם React ביטל את הבקשה הישנה, לא שולחים בקשת גיבוי מיותרת.
    if (signal?.aborted) throw rss2jsonError
    const response = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(rss)}`, { signal })
    if (!response.ok) throw rss2jsonError
    const xml = new DOMParser().parseFromString(await response.text(), 'application/xml')
    if (xml.querySelector('parsererror')) throw rss2jsonError
    return Array.from(xml.querySelectorAll('item')).map((item) => {
      const getText = (tag) => item.getElementsByTagName(tag)[0]?.textContent || ''
      const enclosure = item.getElementsByTagName('enclosure')[0]?.getAttribute('url')
      const thumbnail = item.getElementsByTagName('media:thumbnail')[0]?.getAttribute('url')
      return {
        title: getText('title'),
        link: getText('link'),
        guid: getText('guid'),
        description: getText('description'),
        pubDate: getText('pubDate'),
        author: getText('source'),
        enclosure,
        thumbnail,
      }
    })
  }
}

const News = ({ onShowBlogs, blogs, onEditBlog, onDeleteBlog }) => {
  // useState מחזיר ערך ופונקציית set. שינוי דרך set... מצייר מחדש את הרכיב.
  // הכותרת והרשימה שומרות תוצאות API; השאר שומרים חיפוש, בחירות ומצבי חלונות.
  const [headline, setHeadline] = useState(null)
  const [news, setNews] = useState([])
  const [selectedCategory, setSelectedCategory] = useState('GENERAL')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [newsError, setNewsError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [showModal, setShowModal] = useState(false)
  const [selectedArticle, setSelectedArticle] = useState(null)
  const [bookmarks, setBookmarks] = useState(() => JSON.parse(localStorage.getItem('bookmarks') || '[]'))
  const [showBookmarksModal, setShowBookmarksModal] = useState(false)
  const [selectedPost, setSelectedPost] = useState(null)
  const [showBlogModal, setShowBlogModal] = useState(false)

  // useEffect הוא hook לפעולות חיצוניות כמו בקשת רשת. הוא רץ בטעינה,
  // ואז שוב כשאחד מהערכים שבמערך התלויות למטה משתנה.
  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const fetchNews = async () => {
      setLoading(true)
      setNewsError('')
      try {
        // בוחרים פיד RSS בעברית: חיפוש, כותרות כלליות או מדור מסוים.
        const rss = searchQuery
          ? `https://news.google.com/rss/search?q=${encodeURIComponent(searchQuery)}&hl=he&gl=IL&ceid=IL:he`
          : selectedCategory === 'GENERAL'
            ? 'https://news.google.com/rss?hl=he&gl=IL&ceid=IL:he'
            : `https://news.google.com/rss/headlines/section/topic/${selectedCategory}?hl=he&gl=IL&ceid=IL:he`
        // הפונקציה מנסה שני מתווכים כדי להביא את פיד ה-RSS לדפדפן.
        const items = await fetchRssItems(rss, controller.signal)
        // map ממיר כל פריט מה-API למבנה שהממשק משתמש בו.
        const articles = items.slice(0, 12).map((item, i) => {
          return { title: item.title, image: findImage(item, i), url: item.link, content: (item.description || '').replace(/<[^>]*>/g, '').trim(), publishedAt: item.pubDate, source: { name: item.author || 'Google News' }, id: item.guid || item.link || i }
        })
        if (active) { setHeadline(articles[0] || null); setNews(articles.slice(1, 7)) }
      } catch {
        if (active) { setHeadline(null); setNews([]); setNewsError('לא הצלחנו לטעון חדשות כרגע. אפשר לנסות שוב בעוד רגע.') }
      } finally { if (active) setLoading(false) }
    }
    fetchNews()
    // מונע מתשובה ישנה לעדכן את המסך אחרי שהמשתמש עבר למדור אחר.
    return () => { active = false; controller.abort() }
  }, [selectedCategory, searchQuery, reloadKey])

  // מונע רענון דפדפן רגיל של הטופס ושולח את הביטוי לטעינת החדשות.
  const handleSearch = (e) => {
    e.preventDefault() // מונע מהדפדפן לטעון את כל הדף מחדש אחרי שליחת הטופס.
    const query = searchInput.trim()
    if (!query) return // שדה החיפוש ריק, לכן אין מה לשלוח ל-API.
    if (query === searchQuery) setReloadKey((key) => key + 1) // חיפוש זהה עדיין מפעיל בקשה חדשה.
    setSearchQuery(query)
    setSearchInput('')
  }
  // שומר כתבה נבחרת ופותח חלון פרטים.
  const handleArticleClick = (article) => { setSelectedArticle(article); setShowModal(true) }
  // מוסיף או מסיר סימנייה; localStorage שומר אותה גם אחרי סגירת הדפדפן.
  const handleBookmarkClick = (article) => setBookmarks(prev => {
    const updated = prev.some(item => item.url === article.url) ? prev.filter(item => item.url !== article.url) : [...prev, article]
    localStorage.setItem('bookmarks', JSON.stringify(updated))
    return updated
  })
  // בחירת מדור מבטלת חיפוש קודם כדי להציג את הפיד של המדור.
  const handleCategoryClick = (e, category) => { e.preventDefault(); setSearchQuery(''); setSelectedCategory(category) }

  return <div className="news" dir="rtl">
    <header className="news-header"><h1 className="logo">חדשות ובלוגים</h1>
      {/* onChange מפעיל עדכון לכל הקלדה; Enter או לחיצה על הכפתור מפעילים onSubmit. */}
      <form className="search-bar" onSubmit={handleSearch}><input required aria-label="חיפוש חדשות" placeholder="חיפוש חדשות..." value={searchInput} onChange={e => setSearchInput(e.target.value)} /><button type="submit" aria-label="חיפוש"><i className="fa-solid fa-magnifying-glass" /></button></form>
    </header>
    <div className="news-content">
      {/* לחיצה על כרטיס המשתמש מפעילה את onShowBlogs שהתקבל מ-App כ-prop. */}
      <aside className="navbar"><button className="user" onClick={onShowBlogs}><img src={userImg} alt="תמונת משתמש לדוגמה" /><p>הבלוג שלי</p></button>
        <nav className="categories"><h2 className="nav-heading">קטגוריות</h2><div className="nav-links">
          {/* map יוצר קישור לכל קטגוריה; לחיצה מעבירה את הערך ל-handler. */}
          {categories.map(([label, value]) => <a href="#" key={value} className={`nav-link ${selectedCategory === value && !searchQuery ? 'active' : ''}`} onClick={e => handleCategoryClick(e, value)}>{label}</a>)}
          <button className="nav-link" onClick={() => setShowBookmarksModal(true)}>שמורים <i className="fa-solid fa-bookmark" /></button>
        </div></nav>
      </aside>
      <main className="news-section">
        {loading ? <div className="news-message">טוען חדשות בעברית...</div> : newsError ? <div className="news-message" role="alert">{newsError}<button onClick={() => setReloadKey(key => key + 1)}>רענון</button></div> : !headline ? <div className="news-message">לא נמצאו כתבות. כדאי לנסות חיפוש אחר.</div> : <>
          <article className="headline" onClick={() => handleArticleClick(headline)}><img src={headline.image} alt="" onError={e => { e.currentTarget.onerror = null; e.currentTarget.src = getPhoto(fallbackPhotos[0]) }} /><h2 className="headline-title">{headline.title}<i className={`${bookmarks.some(b => b.url === headline.url) ? 'fa-solid' : 'fa-regular'} fa-bookmark bookmark`} onClick={e => { e.stopPropagation(); handleBookmarkClick(headline) }} /></h2></article>
          <div className="news-grid">{news.map((article, index) => <article key={article.id} className="news-grid-item" onClick={() => handleArticleClick(article)}><img src={article.image} alt="" onError={e => { e.currentTarget.onerror = null; e.currentTarget.src = getPhoto(fallbackPhotos[(index + 1) % fallbackPhotos.length]) }} /><h3>{article.title}<i className={`${bookmarks.some(b => b.url === article.url) ? 'fa-solid' : 'fa-regular'} fa-bookmark bookmark`} onClick={e => { e.stopPropagation(); handleBookmarkClick(article) }} /></h3></article>)}</div>
        </>}
      </main>
      <section className="my-blogs"><h2 className="my-blogs-heading">הבלוג שלי <button className="create-blog" onClick={onShowBlogs}>＋ כתיבת פוסט</button></h2><div className="blog-posts">{blogs.map((blog, index) => <article key={index} className="blog-post" onClick={() => { setSelectedPost(blog); setShowBlogModal(true) }}><img src={blog.image || noImg} alt="" /><h3>{blog.title}</h3><div className="post-buttons"><button aria-label="עריכת פוסט" className="edit-post" onClick={e => { e.stopPropagation(); onEditBlog(blog) }}><i className="bx bxs-edit" /></button><button aria-label="מחיקת פוסט" className="delete-post" onClick={e => { e.stopPropagation(); onDeleteBlog(blog) }}><i className="bx bxs-x-circle" /></button></div></article>)}</div>{!blogs.length && <p className="empty-blogs">עדיין אין פוסטים. אפשר להתחיל לכתוב.</p>}</section>
      <aside className="weather-calendar"><Weather /><Calendar /></aside>
    </div>
    <NewsModal show={showModal} article={selectedArticle} onClose={() => setShowModal(false)} />
    <Bookmarks show={showBookmarksModal} bookmarks={bookmarks} onClose={() => setShowBookmarksModal(false)} onSelectArticle={handleArticleClick} onDeleteBookmark={handleBookmarkClick} />
    {selectedPost && showBlogModal && <BlogsModal show={showBlogModal} blog={selectedPost} onClose={() => { setShowBlogModal(false); setSelectedPost(null) }} />}
    <footer className="news-footer"><p><span>חדשות ובלוגים</span></p><p>פרויקט לימודי · כל הזכויות שמורות</p></footer>
  </div>
}

export default News
