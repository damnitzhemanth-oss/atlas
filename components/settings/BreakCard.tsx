'use client'
import { useState } from 'react'

import { Break } from '@/lib/supabase/types'
import { deleteBreak } from '@/lib/actions/breaks'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

interface BreakCardProps {
  breakItem: Break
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

export default function BreakCard({ breakItem }: BreakCardProps) {
  const router = useRouter()
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async () => {
    if (!confirm(`Delete "${breakItem.name}" break?`)) return
    
    setDeleting(true)
    const result = await deleteBreak(breakItem.id)
    
    if (result?.error) {
      toast.error(result.error)
    } else {
      toast.success(`Deleted: ${breakItem.name}`)
      router.refresh()
    }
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