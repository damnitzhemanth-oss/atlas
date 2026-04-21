'use client'

interface TodayHeaderProps {
  dayOfWeek: string
  date: Date
  startTime: string
  endTime: string
  hasPlan: boolean
}

const dayNames: Record<string, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
}

function formatTimeDisplay(time: string): string {
  const [hours, minutes] = time.split(':').map(Number)
  const period = hours >= 12 ? 'PM' : 'AM'
  const displayHour = hours % 12 || 12
  return `${displayHour}:${minutes.toString().padStart(2, '0')} ${period}`
}

export default function TodayHeader({ dayOfWeek, date, startTime, endTime, hasPlan }: TodayHeaderProps) {
  const formattedDate = date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold text-gray-900">Today — {formattedDate}</h1>
      <p className="text-gray-600 mt-1">
        Generated from your {dayNames[dayOfWeek] || dayOfWeek} timetable
      </p>
      {hasPlan && (
        <p className="text-sm text-gray-500 mt-2">
          ⏰ {formatTimeDisplay(startTime)} → {formatTimeDisplay(endTime)}
        </p>
      )}
    </div>
  )
}