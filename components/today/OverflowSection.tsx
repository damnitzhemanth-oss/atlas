'use client'

import { TodaySession } from '@/lib/actions/sessions'
import { Card, CardContent } from '@/components/ui/card'

interface OverflowSectionProps {
  sessions: TodaySession[]
}

const typeIcons = {
  study: '📚',
  exercise: '💪',
  personal: '🧘',
  hobby: '🎨',
  other: '📌',
}

export default function OverflowSection({ sessions }: OverflowSectionProps) {
  if (sessions.length === 0) return null

  return (
    <div className="mt-6">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-lg">⚠️</span>
        <h3 className="font-semibold text-gray-700">Couldn't fit today:</h3>
      </div>
      <div className="space-y-2">
        {sessions.map((session) => (
          <Card key={session.id} className="bg-orange-50 border-orange-200">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <span className="text-lg">{typeIcons[session.type as keyof typeof typeIcons] || '📌'}</span>
                <div>
                  <p className="font-medium text-gray-900">{session.subject}</p>
                  <p className="text-xs text-orange-600">
                    {session.duration_minutes} minutes - No time slot available
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <p className="text-xs text-gray-500 mt-2">
        These activities didn't fit in your schedule today. Consider adjusting your daily window or breaks.
      </p>
    </div>
  )
}