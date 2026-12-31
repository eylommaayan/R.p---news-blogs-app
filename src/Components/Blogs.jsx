import React, { useEffect, useState } from 'react'
import userImg from '../assets/images/user.jpg'
import noImg from '../assets/images/no-img.png'
import './Blogs.css'

const Blogs = ({ onBack, onCreateBlog, editPost, isEditing }) => {
  // useState שומר את ערכי הטופס ואת מצב ההצגה/האימות שלו.
  // כל onChange בטופס מפעיל handler שקורא לפונקציית set המתאימה.
  const [showForm, setShowForm] = useState(false)
  const [image, setImage] = useState(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [titleValid, setTitleValid] = useState(true)
  const [contentValid, setContentValid] = useState(true)

  // useEffect מסנכרן את הטופס עם props מה-App. הוא רץ כשהפוסט או מצב העריכה משתנים.
  useEffect(() => {
    if (isEditing && editPost) {
      setImage(editPost.image)
      setTitle(editPost.title)
      setContent(editPost.content)
      setShowForm(true)
    } else {
      setImage(null)
      setTitle('')
      setContent('')
      setShowForm(false)
    }
  }, [isEditing, editPost])

  // FileReader קורא את התמונה וממיר אותה ל-data URL שאפשר להציג ולשמור.
  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]

      const maxSize = 1 * 1024 * 1024

      if (file.size > maxSize) {
        alert('גודל הקובץ חורג מ־1 מגה־בייט')
        return
      }

      const reader = new FileReader()
      reader.onloadend = () => {
        setImage(reader.result)
      }
      reader.readAsDataURL(file)
    }
  }

  // שדות הטופס נשלטים על ידי state; כל הקלדה מעדכנת את הערך.
  const handleTitleChange = (e) => {
    setTitle(e.target.value)
    setTitleValid(true)
  }

  const handleContentChange = (e) => {
    setContent(e.target.value)
    setContentValid(true)
  }

  // בודק שהכותרת והתוכן קיימים, ואז מעביר את הפוסט ל-App לשמירה.
  const handleSubmit = (e) => {
    e.preventDefault()

    if (!title || !content) {
      if (!title) setTitleValid(false)
      if (!content) setContentValid(false)
      return
    }

    const newBlog = {
      image: image || noImg,
      title,
      content,
    }
    onCreateBlog(newBlog, isEditing)
    setImage(null)
    setTitle('')
    setContent('')
    setShowForm(false)
    setSubmitted(true)
    setTimeout(() => {
      setSubmitted(false)
      onBack()
    }, 3000)
  }

  return (
    <div className="blogs">
      <div className="blogs-left">
        <img src={userImg} alt="User Image" />
      </div>
      <div className="blogs-right">
        {/* onClick מציג את טופס הפוסט. */}
        {!showForm && !submitted && (
          <button className="post-btn" onClick={() => setShowForm(true)}>
            כתיבת פוסט חדש
          </button>
        )}
        {submitted && <p className="submission-message">הפוסט נשמר בהצלחה!</p>}
        <div className={`blogs-right-form ${showForm ? 'visible' : 'hidden'}`}>
          <h1>{isEditing ? 'עריכת פוסט' : 'פוסט חדש'}</h1>
          {/* onSubmit מופעל בשליחת הטופס; handleSubmit בודק ושומר את הנתונים. */}
          <form onSubmit={handleSubmit}>
            <div className="img-upload">
              <label htmlFor="file-upload" className="file-upload">
                <i className="bx bx-upload"></i> העלאת תמונה
              </label>
              <input type="file" id="file-upload" onChange={handleImageChange} />
            </div>
            <input
              type="text"
              placeholder="כותרת (עד 60 תווים)"
              className={`title-input ${!titleValid ? 'invalid' : ''}`}
              value={title}
              onChange={handleTitleChange}
              maxLength={60}
            />
            <textarea
              className={`text-input ${!contentValid ? 'invalid' : ''}`}
              placeholder="תוכן הפוסט"
              value={content}
              onChange={handleContentChange}
            ></textarea>
            <button type="submit" className="submit-btn">
              {isEditing ? 'שמירת שינויים' : 'פרסום הפוסט'}
            </button>
          </form>
        </div>
        <button className="blogs-close-btn" onClick={onBack}>
          חזרה <i className="bx bx-chevron-right"></i>
        </button>
      </div>
    </div>
  )
}

export default Blogs
