'use client'

import { TodaySession } from '@/lib/actions/sessions'
import { completeSession } from '@/lib/actions/sessions'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'

interface SessionCardProps {
  session: TodaySession
  onRefresh?: () => Promise<void>  // ADD THIS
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

function getSessionStatus(scheduledTime: string, durationMinutes: number): 'upcoming' | 'in-progress' | 'completed' {
  const now = new Date()
  const [hours, minutes] = scheduledTime.split(':').map(Number)
  const sessionStart = new Date()
  sessionStart.setHours(hours, minutes, 0, 0)
  
  const sessionEnd = new Date(sessionStart)
  sessionEnd.setMinutes(sessionEnd.getMinutes() + durationMinutes)
  
  if (now < sessionStart) return 'upcoming'
  if (now >= sessionStart && now <= sessionEnd) return 'in-progress'
  return 'completed'
}

const statusConfig = {
  'upcoming': { label: 'Upcoming', color: 'bg-gray-100 text-gray-700' },
  'in-progress': { label: 'In Progress', color: 'bg-blue-100 text-blue-800' },
  'completed': { label: 'Completed', color: 'bg-green-100 text-green-800' },
}

function formatTimeDisplay(time: string): string {
  if (!time || time === '00:00:00') return 'Not scheduled'
  const [hours, minutes] = time.split(':').map(Number)
  const period = hours >= 12 ? 'PM' : 'AM'
  const displayHour = hours % 12 || 12
  return `${displayHour}:${minutes.toString().padStart(2, '0')} ${period}`
}

export default function SessionCard({ session, onRefresh }: SessionCardProps) {  // ADD onRefresh
  const router = useRouter()
  const [status, setStatus] = useState<'upcoming' | 'in-progress' | 'completed'>(() => 
    session.completed ? 'completed' : getSessionStatus(session.scheduled_time, session.duration_minutes)
  )
  const [completing, setCompleting] = useState(false)

  useEffect(() => {
    if (!session.completed) {
      const interval = setInterval(() => {
        const newStatus = getSessionStatus(session.scheduled_time, session.duration_minutes)
        setStatus(newStatus)
      }, 60000) // Check every minute
      
      return () => clearInterval(interval)
    }
  }, [session.scheduled_time, session.duration_minutes, session.completed])

  const handleComplete = async (e: React.MouseEvent) => {
    e.stopPropagation()
    setCompleting(true)
    const result = await completeSession(session.id)
    
    if (result?.error) {
      toast.error(result.error)
    } else {
      toast.success(`Completed: ${session.subject}`)
      setStatus('completed')
      await onRefresh?.()  // ADD THIS - call refresh if provided
      router.refresh()  // Keep as fallback
    }
    setCompleting(false)
  }

  const handleCardClick = () => {
    router.push(`/dashboard/today/${session.id}`)
  }

  const isCompleted = status === 'completed' || session.completed

  return (
    <Card 
      className={`hover:shadow-md transition-shadow cursor-pointer ${isCompleted ? 'opacity-75' : ''}`}
      onClick={handleCardClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <span className="text-xl">{typeIcons[session.type as keyof typeof typeIcons] || '📌'}</span>
              <h3 className="font-semibold text-lg">{session.subject}</h3>
              <span className={`text-xs px-2 py-1 rounded-full ${typeColors[session.type as keyof typeof typeColors]}`}>
                {session.type}
              </span>
              <span className={`text-xs px-2 py-1 rounded-full ${statusConfig[status].color}`}>
                {isCompleted ? 'Completed' : statusConfig[status].label}
              </span>
              {isCompleted && <span className="text-green-600 text-sm">✓</span>}
            </div>
            
            <div className="space-y-1 text-sm text-gray-600">
              <div>🕐 {formatTimeDisplay(session.scheduled_time)}</div>
              <div>⏱️ {session.duration_minutes} minutes</div>
              {session.overflow && (
                <div className="text-orange-600">⚠️ Overflow — no time slot found today</div>
              )}
            </div>
          </div>
          
          {!isCompleted && status === 'in-progress' && (
            <Button
              size="sm"
              onClick={handleComplete}
              disabled={completing}
              className="ml-4 bg-green-600 hover:bg-green-700"
            >
              {completing ? '...' : 'Complete'}
            </Button>
          )}
          
          {!isCompleted && status === 'upcoming' && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleComplete}
              disabled={completing}
              className="ml-4"
            >
              {completing ? '...' : 'Mark Complete'}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}