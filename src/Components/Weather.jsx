import React, { useEffect, useState } from 'react'
import './Weather.css'

// Open-Meteo מחזיר קוד מספרי; המילון מתרגם אותו לתיאור בעברית.
const weatherLabels = { 0: 'בהיר', 1: 'בהיר ברובו', 2: 'מעונן חלקית', 3: 'מעונן', 45: 'ערפל', 48: 'ערפל', 51: 'טפטוף קל', 53: 'טפטוף', 55: 'טפטוף כבד', 61: 'גשם קל', 63: 'גשם', 65: 'גשם חזק', 71: 'שלג קל', 73: 'שלג', 75: 'שלג כבד', 80: 'ממטרים', 81: 'ממטרים', 82: 'ממטרים חזקים', 95: 'סופת רעמים' }

const Weather = () => {
  // useState שומר את העיר ואת נתוני מזג האוויר וגם את מצב הטעינה/שגיאה.
  // setQuery מופעל בכל הקלדה; שאר פונקציות set מופעלות מתוך loadWeather.
  const [city, setCity] = useState('תל אביב')
  const [query, setQuery] = useState('')
  const [weather, setWeather] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  // קודם ממירים שם עיר לקואורדינטות, ואז מבקשים תחזית עבור המיקום שמצאנו.
  const loadWeather = async (name) => {
    setLoading(true)
    setError('')
    try {
      // fetch שולח בקשת HTTP; encodeURIComponent מתאים שם עיר לכתובת URL.
      const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=he&format=json`)
      if (!geoResponse.ok) throw new Error()
      const geo = await geoResponse.json()
      const place = geo.results?.[0]
      if (!place) throw new Error('לא מצאנו עיר בשם הזה')
      // בקשה שנייה מחזירה טמפרטורה וקוד מזג אוויר עכשוויים.
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code&timezone=auto`)
      if (!response.ok) throw new Error()
      const data = await response.json()
      setWeather(data.current)
      setCity(place.name)
    } catch (e) {
      setError(e.message || 'לא ניתן לטעון את מזג האוויר כרגע')
    } finally {
      setLoading(false)
    }
  }

  // useEffect מופעל אחרי הציור הראשון. [] אומר שהטעינה הראשונית תקרה פעם אחת.
  useEffect(() => { loadWeather('Tel Aviv') }, [])

  // onSubmit בטופס מופעל ב-Enter או בלחיצה על כפתור החיפוש.
  // הוא מונע רענון דף ואז קורא ל-loadWeather עם העיר שהוקלדה.
  const search = (e) => {
    e.preventDefault()
    if (query.trim()) loadWeather(query.trim())
    setQuery('')
  }

  return <section className="weather" aria-label="מזג האוויר">
    <form className="search" onSubmit={search}>
      <div className="search-top"><i className="fa-solid fa-location-dot" /><div className="location">{city}</div></div>
      <div className="search-location"><input aria-label="חיפוש עיר" placeholder="חיפוש עיר..." value={query} onChange={e => setQuery(e.target.value)} /><button aria-label="חיפוש" type="submit"><i className="fa-solid fa-magnifying-glass" /></button></div>
    </form>
    {error ? <div className="not-found">{error}</div> : loading ? <div className="weather-type">טוען מזג אוויר...</div> : <div className="weather-data">
      <i className={`bx ${weather.weather_code <= 1 ? 'bxs-sun' : weather.weather_code >= 61 ? 'bxs-cloud-rain' : 'bxs-cloud'}`} />
      <div className="weather-type">{weatherLabels[weather.weather_code] || 'מזג אוויר משתנה'}</div>
      <div className="temp">{Math.round(weather.temperature_2m)}°</div>
    </div>}
  </section>
}

export default Weather
