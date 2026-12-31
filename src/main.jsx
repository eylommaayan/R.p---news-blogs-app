import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// ReactDOM מחבר את רכיב השורש של האפליקציה לאלמנט #root שב-index.html.
ReactDOM.createRoot(document.getElementById('root')).render(
  // StrictMode עוזר לזהות בעיות נפוצות בפיתוח; הוא לא מוסיף ממשק למסך.
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
