'use client'

import { deleteActivity } from '@/lib/actions/timetable'
import { Timetable } from '@/lib/supabase/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { format, differenceInDays } from 'date-fns'

interface TimetableCardProps {
  activity: Timetable
}

const typeColors = {
  study: 'bg-blue-100 text-blue-800',
  exercise: 'bg-green-100 text-green-800',
  personal: 'bg-purple-100 text-purple-800',
  hobby: 'bg-orange-100 text-orange-800',
  other: 'bg-gray-100 text-gray-800',
}

const priorityColors = {
  1: 'bg-gray-200 text-gray-700',
  2: 'bg-gray-200 text-gray-700',
  3: 'bg-yellow-100 text-yellow-800',
  4: 'bg-red-100 text-red-800',
  5: 'bg-red-100 text-red-800',
}

const typeIcons = {
  study: '📚',
  exercise: '💪',
  personal: '🧘',
  hobby: '🎨',
  other: '📌',
}

const timeSlotLabels = {
  morning: '🌅 Morning',
  afternoon: '☀️ Afternoon',
  evening: '🌙 Evening',
}

export default function TimetableCard({ activity }: TimetableCardProps) {
  const router = useRouter()

  const handleDelete = async () => {
    const confirmed = confirm(`Delete "${activity.subject}"? This cannot be undone.`)
    if (!confirmed) return

    const result = await deleteActivity(activity.id)
    if (result?.error) {
      toast.error(result.error)
    } else {
      toast.success(`Deleted: ${activity.subject}`)
      router.refresh()
    }
  }

  const getExamInfo = () => {
    if (!activity.exam_date) return null
    const examDate = new Date(activity.exam_date)
    const today = new Date()
    const daysLeft = differenceInDays(examDate, today)
    
    if (daysLeft < 0) return { text: 'Exam passed', color: 'text-gray-500' }
    if (daysLeft === 0) return { text: 'Exam TODAY!', color: 'text-red-600 font-bold' }
    if (daysLeft <= 3) return { text: `Exam in ${daysLeft} days`, color: 'text-red-600' }
    if (daysLeft <= 7) return { text: `Exam in ${daysLeft} days`, color: 'text-orange-600' }
    return { text: `Exam: ${format(examDate, 'MMM d, yyyy')}`, color: 'text-gray-600' }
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
              <div>⏱️ {activity.duration_minutes} minutes</div>
              {activity.preferred_time_slot && (
                <div>🕐 {timeSlotLabels[activity.preferred_time_slot as keyof typeof timeSlotLabels]}</div>
              )}
              {activity.type === 'study' && examInfo && (
                <div className={examInfo.color}>📅 {examInfo.text}</div>
              )}
            </div>
          </div>
          
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDelete}
            className="ml-4"
          >
            Delete
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}