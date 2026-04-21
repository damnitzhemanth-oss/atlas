'use client'

import { Timetable } from '@/lib/supabase/types'
import ActivityCard from './ActivityCard'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'

interface DayViewProps {
  dayOfWeek: string
  activities: Timetable[]
  onAddActivity: () => void
  onEditActivity: (activity: Timetable) => void
  onDeleteActivity: (id: string) => void
}

const dayLabels: Record<string, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
  holiday: 'Holiday',
}

export default function DayView({
  dayOfWeek,
  activities,
  onAddActivity,
  onEditActivity,
  onDeleteActivity,
}: DayViewProps) {
  const dayLabel = dayLabels[dayOfWeek] || dayOfWeek

  if (activities.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">
          {dayOfWeek === 'holiday' ? '🏖️' : '📅'}
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          No activities for {dayLabel} yet
        </h3>
        <p className="text-gray-500 mb-4">
          {dayOfWeek === 'holiday'
            ? 'This schedule is used on holidays and days off.'
            : 'Add your first activity to start building your week.'}
        </p>
        <Button onClick={onAddActivity}>
          <Plus className="h-4 w-4 mr-2" />
          Add Activity
        </Button>
      </div>
    )
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2">
          <h2 className="text-xl font-semibold text-gray-900">
            {dayLabel}
          </h2>
          <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full">
            {activities.length} {activities.length === 1 ? 'activity' : 'activities'}
          </span>
        </div>
        <Button onClick={onAddActivity} size="sm">
          <Plus className="h-4 w-4 mr-1" />
          Add
        </Button>
      </div>
      
      <div className="space-y-3">
        {activities.map((activity) => (
          <ActivityCard
            key={activity.id}
            activity={activity}
            onEdit={onEditActivity}
            onDelete={onDeleteActivity}
          />
        ))}
      </div>
    </div>
  )
}
