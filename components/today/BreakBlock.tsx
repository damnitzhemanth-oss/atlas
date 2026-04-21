'use client'

import { Card, CardContent } from '@/components/ui/card'

interface BreakBlockProps {
  name: string
  start_time: string
  end_time: string
}

function formatTimeDisplay(time: string): string {
  const [hours, minutes] = time.split(':').map(Number)
  const period = hours >= 12 ? 'PM' : 'AM'
  const displayHour = hours % 12 || 12
  return `${displayHour}:${minutes.toString().padStart(2, '0')} ${period}`
}

export default function BreakBlock({ name, start_time, end_time }: BreakBlockProps) {
  return (
    <Card className="bg-gray-100 border-gray-200">
      <CardContent className="p-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">🍽️</span>
          <div>
            <p className="font-medium text-gray-700">{name}</p>
            <p className="text-xs text-gray-500">
              {formatTimeDisplay(start_time)} → {formatTimeDisplay(end_time)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}