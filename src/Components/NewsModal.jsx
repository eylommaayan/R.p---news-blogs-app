import React from 'react'
import './NewsModal.css'
import './Modal.css'

const NewsModal = ({ show, article, onClose }) => {
  if (!show) {
    return null
  }
  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <span className="close-button" onClick={onClose}>
          <i className="fa-solid fa-xmark"></i>
        </span>
        {article && (
          <>
            <img src={article.image} alt={article.title} className="modal-image" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = 'https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=1000&q=80' }} />
            <h2 className="modal-title">{article.title}</h2>
            <p className="modal-source">מקור: {article.source?.name || 'חדשות'}</p>
            <p className="modal-date">
              {article.publishedAt ? new Date(article.publishedAt).toLocaleString('he-IL') : ''}
            </p>
            <p className="modal-content-text">{article.content}</p>
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="read-more-link"
            >
              לכתבה המלאה
            </a>
          </>
        )}
      </div>
    </div>
  )
}

export default NewsModal
