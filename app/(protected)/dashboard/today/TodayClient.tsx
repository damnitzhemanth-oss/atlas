'use client'

import { useState, useMemo, useEffect } from 'react'
import { TodaySession } from '@/lib/actions/sessions'
import { getBreaksForDay } from '@/lib/logic/planGenerator'
import SessionCard from '@/components/today/SessionCard'
import BreakBlock from '@/components/today/BreakBlock'
import OverflowSection from '@/components/today/OverflowSection'
import TodayHeader from '@/components/today/TodayHeader'
import SmartGenerateModal from '@/components/today/SmartGenerateModal'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface TodayClientProps {
  initialSessions: TodaySession[]
  hasTimetableEntries: boolean
  dayOfWeek: string
  dayStartTime: string
  dayEndTime: string
  breaks: any[]
}

export default function TodayClient({
  initialSessions,
  hasTimetableEntries,
  dayOfWeek,
  dayStartTime,
  dayEndTime,
  breaks,
}: TodayClientProps) {
  const router = useRouter()
  const [sessions, setSessions] = useState(initialSessions)
  const [modalOpen, setModalOpen] = useState(false)
  const [isRegenerating, setIsRegenerating] = useState(false)

  // Refresh sessions when modal closes
  useEffect(() => {
    if (!modalOpen) {
      router.refresh()
    }
  }, [modalOpen, router])

  // Get today's date
  const today = new Date()

  // Get breaks that apply today
  const applicableBreaks = getBreaksForDay(breaks, dayOfWeek)

  // Filter breaks that are within our time window
  const timeToMinutes = (time: string): number => {
    const [hours, minutes] = time.split(':').map(Number)
    return hours * 60 + minutes
  }

  const windowStart = timeToMinutes(dayStartTime)
  const windowEnd = timeToMinutes(dayEndTime)

  const visibleBreaks = applicableBreaks.filter(b => {
    const breakStart = timeToMinutes(b.start_time)
    const breakEnd = timeToMinutes(b.end_time)
    return breakEnd > windowStart && breakStart < windowEnd
  })

  // Split sessions into normal and overflow
  const normalSessions = sessions.filter(s => !s.overflow)
  const overflowSessions = sessions.filter(s => s.overflow)

  // Create a combined timeline with breaks inserted at correct positions
  const timelineItems = useMemo(() => {
    const items: Array<{ type: 'session' | 'break'; data: any }> = []
    
    const sortedSessions = [...normalSessions].sort((a, b) => 
      a.scheduled_time.localeCompare(b.scheduled_time)
    )
    
    const sortedBreaks = [...visibleBreaks].sort((a, b) => 
      a.start_time.localeCompare(b.start_time)
    )
    
    let sessionIndex = 0
    let breakIndex = 0
    
    while (sessionIndex < sortedSessions.length || breakIndex < sortedBreaks.length) {
      const nextSession = sortedSessions[sessionIndex]
      const nextBreak = sortedBreaks[breakIndex]
      
      if (!nextSession) {
        items.push({ type: 'break', data: nextBreak })
        breakIndex++
        continue
      }
      
      if (!nextBreak) {
        items.push({ type: 'session', data: nextSession })
        sessionIndex++
        continue
      }
      
      if (nextSession.scheduled_time < nextBreak.start_time) {
        items.push({ type: 'session', data: nextSession })
        sessionIndex++
      } else {
        items.push({ type: 'break', data: nextBreak })
        breakIndex++
      }
    }
    
    return items
  }, [normalSessions, visibleBreaks])

  const handleRegenerate = () => {
    setIsRegenerating(true)
    setModalOpen(true)
  }

  const handleModalClose = () => {
    setModalOpen(false)
    setIsRegenerating(false)
    setTimeout(() => {
      router.refresh()
    }, 100)
  }

  // Empty state - no timetable entries for today
  if (!hasTimetableEntries) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <TodayHeader
          dayOfWeek={dayOfWeek}
          date={today}
          startTime={dayStartTime}
          endTime={dayEndTime}
          hasPlan={false}
        />
        <div className="text-center py-12">
          <div className="text-6xl mb-4">📅</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No activities set for {dayOfWeek.charAt(0).toUpperCase() + dayOfWeek.slice(1)}
          </h3>
          <p className="text-gray-500 mb-4">
            Add activities for {dayOfWeek.charAt(0).toUpperCase() + dayOfWeek.slice(1)} in your timetable
            and Atlas will build your plan automatically.
          </p>
          <Link href="/dashboard/timetable">
            <Button>Go to Timetable</Button>
          </Link>
        </div>
      </div>
    )
  }

  // No sessions after generation attempt
  if (sessions.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <TodayHeader
          dayOfWeek={dayOfWeek}
          date={today}
          startTime={dayStartTime}
          endTime={dayEndTime}
          hasPlan={false}
        />
        <div className="text-center py-12">
          <div className="text-6xl mb-4">⚙️</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Your plan for today isn't ready
          </h3>
          <p className="text-gray-500 mb-4">
            Generate your daily plan based on your activities and preferences.
          </p>
          <Button onClick={() => setModalOpen(true)}>
            Generate Today's Plan
          </Button>
        </div>
        <SmartGenerateModal
          open={modalOpen}
          onClose={handleModalClose}
          isRegenerating={false}
          dayEndTime={dayEndTime}
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <TodayHeader
        dayOfWeek={dayOfWeek}
        date={today}
        startTime={dayStartTime}
        endTime={dayEndTime}
        hasPlan={true}
      />

      <div className="space-y-3">
        {timelineItems.map((item, index) => (
          <div key={index}>
            {item.type === 'session' ? (
              <SessionCard session={item.data} />
            ) : (
              <BreakBlock
                name={item.data.name}
                start_time={item.data.start_time}
                end_time={item.data.end_time}
              />
            )}
          </div>
        ))}
      </div>

      <OverflowSection sessions={overflowSessions} />

      <div className="mt-8 flex justify-center">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleRegenerate}
          className="text-gray-500"
        >
          Regenerate Plan
        </Button>
      </div>

      <SmartGenerateModal
        open={modalOpen}
        onClose={handleModalClose}
        isRegenerating={isRegenerating}
        dayEndTime={dayEndTime}
      />
    </div>
  )
}