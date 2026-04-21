'use client'

import { TodaySession } from '@/lib/actions/sessions'
import { generateDailyPlan } from '@/lib/actions/sessions'
import SessionCard from './SessionCard'
import DisruptionButton from '@/components/disruption/DisruptionButton'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface TodayPlanViewProps {
  sessions: TodaySession[]
  hasTimetableEntries: boolean
}

export default function TodayPlanView({ sessions, hasTimetableEntries }: TodayPlanViewProps) {
  const router = useRouter()
  const [generating, setGenerating] = useState(false)

  const handleGeneratePlan = async () => {
    setGenerating(true)
    const result = await generateDailyPlan()
    
    if (result?.error) {
      toast.error(result.error)
    } else {
      toast.success('Today\'s plan generated!')
      router.refresh()
    }
    setGenerating(false)
  }

  // Check if there are incomplete sessions (for disruption button)
  const incompleteSessions = sessions.filter(s => !s.completed)
  const hasIncompleteSessions = incompleteSessions.length > 0

  // Case 1: No timetable entries at all
  if (!hasTimetableEntries) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">📋</div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">No activities added yet</h3>
        <p className="text-gray-500 mb-4">
          You haven't added any activities to your timetable.
        </p>
        <Link href="/dashboard/timetable">
          <Button>Add Activities</Button>
        </Link>
      </div>
    )
  }

  // Case 2: Timetable exists but no plan for today
  if (sessions.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">📅</div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Your plan for today isn't ready</h3>
        <p className="text-gray-500 mb-4">
          Generate your daily plan based on your activities and preferences.
        </p>
        <Button onClick={handleGeneratePlan} disabled={generating}>
          {generating ? 'Generating...' : 'Generate Today\'s Plan'}
        </Button>
      </div>
    )
  }

  // Case 3: Plan exists - show sessions
  const upcomingSessions = sessions.filter(s => !s.completed)
  const completedSessions = sessions.filter(s => s.completed)

  return (
    <div className="space-y-6">
      {/* Generate button (in case user wants to regenerate) */}
      <div className="flex justify-end">
        <Button
          variant="outline"
          size="sm"
          onClick={handleGeneratePlan}
          disabled={generating}
        >
          {generating ? 'Regenerating...' : 'Regenerate Plan'}
        </Button>
      </div>

      {/* Upcoming/In-progress sessions */}
      {upcomingSessions.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-700 mb-3 pb-2 border-b">
            Today's Schedule
          </h2>
          <div className="space-y-3">
            {upcomingSessions.map(session => (
              <SessionCard key={session.id} session={session} />
            ))}
          </div>
        </div>
      )}

      {/* Completed sessions */}
      {completedSessions.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-gray-700 mb-3 pb-2 border-b">
            Completed ✅
          </h2>
          <div className="space-y-3 opacity-75">
            {completedSessions.map(session => (
              <SessionCard key={session.id} session={session} />
            ))}
          </div>
        </div>
      )}

      {/* Disruption Button - shown only if there are incomplete sessions */}
      <div className="pt-6 border-t">
        <DisruptionButton hasIncompleteSessions={hasIncompleteSessions} />
      </div>
    </div>
  )
}