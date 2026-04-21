'use client'

import { Timetable } from '@/lib/supabase/types'
import { formatTimeDisplay, formatDuration, calculateDuration } from '@/lib/logic/overlapChecker'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Pencil, Trash2 } from 'lucide-react'

interface ActivityCardProps {
  activity: Timetable
  onEdit: (activity: Timetable) => void
  onDelete: (id: string) => void
}

const typeColors = {
  study: 'bg-blue-100 text-blue-800',
  exercise: 'bg-green-100 text-green-800',
  personal: 'bg-purple-100 text-purple-800',
  hobby: 'bg-orange-100 text-orange-800',
  other: 'bg-gray-100 text-gray-800',
}

const typeIcons = {
  study: '📚',
  exercise: '💪',
  personal: '🧘',
  hobby: '🎨',
  other: '📌',
}

const priorityColors = {
  1: 'bg-gray-200 text-gray-700',
  2: 'bg-gray-200 text-gray-700',
  3: 'bg-yellow-100 text-yellow-800',
  4: 'bg-red-100 text-red-800',
  5: 'bg-red-100 text-red-800',
}

export default function ActivityCard({ activity, onEdit, onDelete }: ActivityCardProps) {
  const durationMinutes = calculateDuration(activity.start_time!, activity.end_time!)
  const durationFormatted = formatDuration(durationMinutes)

  const getExamInfo = () => {
    if (!activity.exam_date) return null
    const examDate = new Date(activity.exam_date)
    const today = new Date()
    const daysLeft = Math.ceil((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    
    if (daysLeft < 0) return { text: 'Exam passed', color: 'text-gray-500' }
    if (daysLeft === 0) return { text: 'Exam TODAY!', color: 'text-red-600 font-bold' }
    if (daysLeft <= 3) return { text: `Exam in ${daysLeft} days`, color: 'text-red-600' }
    if (daysLeft <= 7) return { text: `Exam in ${daysLeft} days`, color: 'text-orange-600' }
    return { text: `Exam: ${examDate.toLocaleDateString()}`, color: 'text-gray-600' }
  }

  const examInfo = getExamInfo()

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <span className="text-xl">{typeIcons[activity.type]}</span>
              <h3 className="font-semibold text-lg">{activity.subject}</h3>
              <span className={`text-xs px-2 py-1 rounded-full ${typeColors[activity.type]}`}>
                {activity.type}
              </span>
              {activity.type === 'study' && (
                <span className={`text-xs px-2 py-1 rounded-full ${priorityColors[activity.priority as keyof typeof priorityColors]}`}>
                  Priority {activity.priority}/5
                </span>
              )}
            </div>
            
            <div className="space-y-1 text-sm text-gray-600">
              <div>
                🕐 {formatTimeDisplay(activity.start_time!)} → {formatTimeDisplay(activity.end_time!)}
                {' '}<span className="text-gray-400">({durationFormatted})</span>
              </div>
              {activity.type === 'study' && examInfo && (
                <div className={examInfo.color}>📅 {examInfo.text}</div>
              )}
            </div>
          </div>
          
          <div className="flex gap-2 ml-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(activity)}
              className="text-blue-600 hover:text-blue-800"
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(activity.id)}
              className="text-red-600 hover:text-red-800"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}