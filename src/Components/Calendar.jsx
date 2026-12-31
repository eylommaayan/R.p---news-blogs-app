import React, { useEffect, useState } from 'react'
import './Calendar.css'

const Calendar = () => {
  const daysOfWeek = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳']
  const monthsOfYear = [
    'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר',
  ]

  const currentDate = new Date()

  // useState שומר את החודש והשנה שמוצגים ואת תוצאת ה-API לחגים.
  // setCurrentMonth/setCurrentYear נקראים בכפתורי החודש; שינוי בהם מפעיל את ה-effect.
  const [currentMonth, setCurrentMonth] = useState(currentDate.getMonth())
  const [currentYear, setCurrentYear] = useState(currentDate.getFullYear())
  const [holidays, setHolidays] = useState([])
  const [holidayError, setHolidayError] = useState(false)
  const [selectedHoliday, setSelectedHoliday] = useState('')

  // useEffect מביא מידע מחוץ ל-React. הוא רץ בטעינה ושוב רק כשהחודש/שנה משתנים.
  useEffect(() => {
    setSelectedHoliday('')
    const month = String(currentMonth + 1).padStart(2, '0')
    const start = `${currentYear}-${month}-01`
    const lastDay = new Date(currentYear, currentMonth + 1, 0).getDate()
    const end = `${currentYear}-${month}-${String(lastDay).padStart(2, '0')}`
    // URLSearchParams בונה מחרוזת query תקינה; i=on מבקש את לוח ישראל ו-lg=he כותרות בעברית.
    const params = new URLSearchParams({ v: '1', cfg: 'json', start, end, maj: 'on', min: 'on', mod: 'on', nx: 'on', mf: 'on', i: 'on', lg: 'he' })
    let active = true
    // fetch מביא JSON; משאירים רק אירועים מסוג holiday כדי לסמן ימי חג.
    fetch(`https://www.hebcal.com/hebcal?${params}`)
      .then((response) => {
        if (!response.ok) throw new Error('Holiday calendar request failed')
        return response.json()
      })
      .then((data) => {
        if (!active) return
        setHolidays((data.items || []).filter((item) => item.category === 'holiday'))
        setHolidayError(false)
      })
      .catch(() => {
        if (active) { setHolidays([]); setHolidayError(true) }
      })
    // ניקוי ה-effect מונע מתשובת חודש ישן לדרוס נתונים של החודש החדש.
    return () => { active = false }
  }, [currentMonth, currentYear])

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate()
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay()

  // מעדכן חודש ושנה בנפרד; אם עוברים מינואר לדצמבר, מקטינים שנה.
  const prevMonth = () => {
    setCurrentMonth((prevMonth) => (prevMonth === 0 ? 11 : prevMonth - 1))
    setCurrentYear((prevYear) => (currentMonth === 0 ? prevYear - 1 : prevYear))
  }

  // אם עוברים מדצמבר לינואר, מגדילים שנה.
  const nextMonth = () => {
    setCurrentMonth((prevMonth) => (prevMonth === 11 ? 0 : prevMonth + 1))
    setCurrentYear((prevYear) => (currentMonth === 11 ? prevYear + 1 : prevYear))
  }

  return (
    <div className="calendar">
      <div className="navigate-date">
        <h2 className="month">{monthsOfYear[currentMonth]}</h2>
        <h2 className="year">{currentYear}</h2>
        <div className="buttons">
          <i className="bx bx-chevron-left" onClick={prevMonth}></i>
          <i className="bx bx-chevron-right" onClick={nextMonth}></i>
        </div>
      </div>
      <div className="weekdays">
        {daysOfWeek.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="days">
        {[...Array(firstDayOfMonth).keys()].map((_, index) => (
          <span key={`empty-${index}`}></span>
        ))}
        {[...Array(daysInMonth).keys()].map((day) => {
          const dayNumber = day + 1
          const dayKey = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')}`
          const dayHolidays = holidays.filter((holiday) => holiday.date.slice(0, 10) === dayKey)
          return <span
            key={day + 1}
            title={dayHolidays.map((holiday) => holiday.hebrew || holiday.title).join(', ') || undefined}
            onClick={() => setSelectedHoliday(dayHolidays.map((holiday) => holiday.hebrew || holiday.title).join(' · '))}
            aria-label={`${dayNumber}${dayHolidays.length ? `, ${dayHolidays.map((holiday) => holiday.hebrew || holiday.title).join(', ')}` : ''}`}
            className={
              day + 1 === currentDate.getDate() &&
              currentMonth === currentDate.getMonth() &&
              currentYear === currentDate.getFullYear()
                ? `current-day ${dayHolidays.length ? 'holiday-day' : ''}`
                : dayHolidays.length ? 'holiday-day' : ''
            }
          >
            {dayNumber}
          </span>
        })}
      </div>
      <div className="calendar-holiday-info" aria-live="polite">
        {selectedHoliday || (holidayError ? 'לא ניתן לטעון חגים כרגע' : 'נקודה מסמנת חג')}
      </div>
      <a className="calendar-credit" href="https://www.hebcal.com/" target="_blank" rel="noreferrer">נתוני חגים: Hebcal</a>
    </div>
  )
}

export default Calendar
