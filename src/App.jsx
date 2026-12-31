import React, { useEffect, useState } from 'react'
import News from './Components/News'
import Blogs from './Components/Blogs'

const App = () => {
  // useState מחזיר [ערך, פונקציית עדכון]. כאן הוא שומר איזה מסך פתוח,
  // את הפוסטים ואת מצב העריכה. קריאה ל-set... גורמת ל-React לצייר מחדש.
  const [showNews, setShowNews] = useState(true)
  const [showBlogs, setShowBlogs] = useState(false)
  const [blogs, setBlogs] = useState([])
  const [selectedPost, setSelectedPost] = useState(null)
  const [isEditing, setIsEditing] = useState(false)

  // useEffect מריץ פעולה צדדית אחרי ציור המסך. [] אומר להריץ פעם אחת
  // בטעינה; כאן קוראים את הפוסטים שנשמרו ב-localStorage.
  useEffect(() => {
    const savedBlogs = JSON.parse(localStorage.getItem('blogs')) || []
    setBlogs(savedBlogs)
  }, [])

  // מוסיף פוסט חדש או מחליף את הפוסט שנערך, ואז שומר את הרשימה ב-localStorage.
  const handleCreateBlog = (newBlog, isEdit) => {
    setBlogs((prevBlogs) => {
      const updatedBlogs = isEdit
        ? prevBlogs.map((blog) => (blog === selectedPost ? newBlog : blog))
        : [...prevBlogs, newBlog]
      localStorage.setItem('blogs', JSON.stringify(updatedBlogs))
      return updatedBlogs
    })
    setIsEditing(false)
    setSelectedPost(null)
  }

  // שומר איזה פוסט נבחר ומעביר את המשתמש למסך העריכה.
  const handleEditBlog = (blog) => {
    setSelectedPost(blog)
    setIsEditing(true)
    setShowNews(false)
    setShowBlogs(true)
  }

  // filter יוצר רשימה חדשה בלי הפוסט שנבחר למחיקה.
  const handleDeleteBlog = (blogToDelete) => {
    setBlogs((prevBlogs) => {
      const updatedBlogs = prevBlogs.filter((blog) => blog !== blogToDelete)
      localStorage.setItem('blogs', JSON.stringify(updatedBlogs))
      return updatedBlogs
    })
  }

  // מחליף מהמסך הראשי למסך הכתיבה.
  const handleShowBlogs = () => {
    setShowNews(false)
    setShowBlogs(true)
  }

  // חוזר למסך הראשי ומנקה את מצב העריכה.
  const handleBackToNews = () => {
    setShowNews(true)
    setShowBlogs(false)
    setIsEditing(false)
    setSelectedPost(null)
  }

  return (
    <div className="container">
      <div className="news-blogs-app">
        {showNews && (
          <News
            onShowBlogs={handleShowBlogs}
            blogs={blogs}
            onEditBlog={handleEditBlog}
            onDeleteBlog={handleDeleteBlog}
          />
        )}
        {showBlogs && (
          <Blogs
            onBack={handleBackToNews}
            onCreateBlog={handleCreateBlog}
            editPost={selectedPost}
            isEditing={isEditing}
          />
        )}
      </div>
    </div>
  )
}

export default App
