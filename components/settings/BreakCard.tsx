'use client'

import { Break } from '@/lib/supabase/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useState } from 'react'

interface BreakCardProps {
  breakItem: Break
  onDelete: () => void
}

const dayOfWeekLabels: Record<string, string> = {
  all: 'Every day',
  weekdays: 'Weekdays (Mon-Fri)',
  weekends: 'Weekends (Sat-Sun)',
  mon: 'Mondays',
  tue: 'Tuesdays',
  wed: 'Wednesdays',
  thu: 'Thursdays',
  fri: 'Fridays',
  sat: 'Saturdays',
  sun: 'Sundays',
}

function formatTime(time: string): string {
  const [hours, minutes] = time.split(':').map(Number)
  const period = hours >= 12 ? 'PM' : 'AM'
  const displayHour = hours % 12 || 12
  return `${displayHour}:${minutes.toString().padStart(2, '0')} ${period}`
}

export default function BreakCard({ breakItem, onDelete }: BreakCardProps) {
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async () => {
    setDeleting(true)
    await onDelete()
    setDeleting(false)
  }

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-semibold text-gray-900">{breakItem.name}</h3>
            <p className="text-sm text-gray-600 mt-1">
              {formatTime(breakItem.start_time)} - {formatTime(breakItem.end_time)}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {dayOfWeekLabels[breakItem.day_of_week] || breakItem.day_of_week}
            </p>
          </div>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? '...' : 'Delete'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}