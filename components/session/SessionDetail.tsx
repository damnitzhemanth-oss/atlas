'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { completeSession } from '@/lib/actions/sessions'
import { toast } from 'sonner'
import FocusTimer from './FocusTimer'
import CompletionScreen from './CompletionScreen'

interface SessionDetailProps {
  session: {
    id: string
    scheduled_time: string
    scheduled_date: string
    completed: boolean
    actual_duration: number | null
    timetable_id: string
    subject: string
    type: string
    priority: number
    duration_minutes: number
    preferred_time_slot: string | null
    exam_date: string | null
  }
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

function getSessionStatus(scheduledTime: string, durationMinutes: number, completed: boolean): 'upcoming' | 'in-progress' | 'completed' {
  if (completed) return 'completed'
  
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

function formatTimeDisplay(time: string): string {
  const [hours, minutes] = time.split(':').map(Number)
  const period = hours >= 12 ? 'PM' : 'AM'
  const displayHour = hours % 12 || 12
  return `${displayHour}:${minutes.toString().padStart(2, '0')} ${period}`
}

export default function SessionDetail({ session }: SessionDetailProps) {
  const router = useRouter()
  const [status, setStatus] = useState<'upcoming' | 'in-progress' | 'completed'>(() => 
    getSessionStatus(session.scheduled_time, session.duration_minutes, session.completed)
  )
  const [showTimer, setShowTimer] = useState(false)
  const [showCompletion, setShowCompletion] = useState(session.completed)
  const [isCompleting, setIsCompleting] = useState(false)

  // Warn before leaving if timer is active
  useEffect(() => {
    if (showTimer && !session.completed) {
      const handleBeforeUnload = (e: BeforeUnloadEvent) => {
        e.preventDefault()
        e.returnValue = 'Session in progress. Are you sure you want to leave?'
        return e.returnValue
      }
      
      window.addEventListener('beforeunload', handleBeforeUnload)
      
      return () => {
        window.removeEventListener('beforeunload', handleBeforeUnload)
      }
    }
  }, [showTimer, session.completed])

  const handleStartSession = () => {
    setShowTimer(true)
    setStatus('in-progress')
  }

  const handleTimerComplete = async (actualDurationMinutes: number) => {
    setIsCompleting(true)
    const result = await completeSession(session.id, actualDurationMinutes)
    
    if (result?.error) {
      toast.error(result.error)
      setIsCompleting(false)
    } else {
      toast.success(`Great job! You studied for ${actualDurationMinutes} minutes.`)
      setStatus('completed')
      setShowCompletion(true)
      setShowTimer(false)
      setIsCompleting(false)
      router.refresh()
    }
  }

  

  const handleCancelTimer = () => {
    if (confirm('Session in progress. Leave anyway? Your progress will not be saved.')) {
      setShowTimer(false)
      setStatus(getSessionStatus(session.scheduled_time, session.duration_minutes, false))
      toast.info('Session cancelled')
    }
  }

  const handleBack = () => {
    router.push('/dashboard/today')
    router.refresh()
  }

  // Show completion screen if session is completed
  if (showCompletion || session.completed) {
    return (
      <CompletionScreen 
        subject={session.subject}
        completedAt={new Date()}
        onBack={handleBack}
      />
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="p-6">
          {/* Back button */}
          <div className="text-left mb-4">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleBack}
              disabled={showTimer}
            >
              ← Back
            </Button>
          </div>

          {/* Icon and Activity Name */}
          <div className="text-center">
            <div className="text-6xl mb-4">
              {typeIcons[session.type as keyof typeof typeIcons] || '📌'}
            </div>
            
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {session.subject}
            </h1>
            
            <span className={`inline-block text-xs px-3 py-1 rounded-full ${typeColors[session.type as keyof typeof typeColors]}`}>
              {session.type}
            </span>

            {/* Show scheduled time and duration only if timer not active */}
            {!showTimer && (
              <div className="mt-6 space-y-2 text-gray-600">
                <p>🕐 {formatTimeDisplay(session.scheduled_time)}</p>
                <p>⏱️ {session.duration_minutes} minutes</p>
              </div>
            )}

            {/* Status Badge (only if not showing timer) */}
            {!showTimer && (
              <div className="mt-4">
                {status === 'upcoming' && (
                  <span className="inline-block px-3 py-1 rounded-full bg-gray-100 text-gray-700 text-sm">
                    ⏳ Upcoming
                  </span>
                )}
                {status === 'in-progress' && (
                  <span className="inline-block px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-sm">
                    🔵 In Progress
                  </span>
                )}
              </div>
            )}

            {/* Action Button or Timer */}
            <div className="mt-8">
              {!showTimer && status === 'upcoming' && (
                <Button 
                  size="lg" 
                  onClick={handleStartSession}
                  className="w-full text-lg py-6"
                >
                  Start Session
                </Button>
              )}
              
              {!showTimer && status === 'in-progress' && (
                <Button 
                  size="lg" 
                  onClick={handleStartSession}
                  className="w-full text-lg py-6 bg-green-600 hover:bg-green-700"
                >
                  Resume Session
                </Button>
              )}

              {showTimer && (
                <FocusTimer
                  durationMinutes={session.duration_minutes}
                  onComplete={handleTimerComplete}
                  onCancel={handleCancelTimer}
                />
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}