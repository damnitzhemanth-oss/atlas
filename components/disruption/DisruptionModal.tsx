'use client'

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { getDisruptionContext, logDisruption, type DisruptionReason, type TimeLost } from '@/lib/actions/disruptions'
import { getSettings } from '@/lib/actions/settings'
import { useRouter } from 'next/navigation'
import RecoveryConfirmation from './RecoveryConfirmation'

interface DisruptionModalProps {
  open: boolean
  onClose: () => void
  onRefresh: () => void  // ADD THIS
}

type SessionOption = {
  id: string
  subject: string
  scheduled_time: string
}

function formatTimeDisplay(time: string): string {
  const [hours, minutes] = time.split(':').map(Number)
  const period = hours >= 12 ? 'PM' : 'AM'
  const displayHour = hours % 12 || 12
  return `${displayHour}:${minutes.toString().padStart(2, '0')} ${period}`
}

const reasonButtons: { value: DisruptionReason; label: string; emoji: string }[] = [
  { value: 'tired', label: 'Tired / Low energy', emoji: '😴' },
  { value: 'phone', label: 'Phone / Social media', emoji: '📱' },
  { value: 'outing', label: 'Had to go out', emoji: '🚗' },
  { value: 'sick', label: 'Feeling sick', emoji: '🤒' },
  { value: 'family', label: 'Family / Unexpected work', emoji: '👨‍👩‍👧' },
  { value: 'other', label: 'Something else', emoji: '✨' },
]

const timeLostButtons: { value: TimeLost; label: string }[] = [
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 60, label: '1 hour' },
  { value: 120, label: '2+ hours' },
]

export default function DisruptionModal({ open, onClose, onRefresh }: DisruptionModalProps) {
  const router = useRouter()
  const [step, setStep] = useState<'select' | 'confirming'>('select')
  const [loading, setLoading] = useState(false)
  const [sessions, setSessions] = useState<SessionOption[]>([])
  const [activeSession, setActiveSession] = useState<SessionOption | null>(null)
  const [selectedSessionIds, setSelectedSessionIds] = useState<string[]>([])
  const [selectedReason, setSelectedReason] = useState<DisruptionReason | null>(null)
  const [selectedTimeLost, setSelectedTimeLost] = useState<TimeLost | null>(null)
  const [dayEndTime, setDayEndTime] = useState('22:00')

  // Load disruption context when modal opens
  useEffect(() => {
    if (open) {
      const loadContext = async () => {
        const context = await getDisruptionContext()
        if (context.sessions) {
          setSessions(context.sessions)
        }
        if (context.activeSession) {
          setActiveSession(context.activeSession)
          setSelectedSessionIds([context.activeSession.id])
        }
        
        // Get user settings for day end time
        const settings = await getSettings()
        if (settings?.day_end_time) {
          setDayEndTime(settings.day_end_time.slice(0, 5))
        }
      }
      loadContext()
      
      // Reset state
      setStep('select')
      setSelectedReason(null)
      setSelectedTimeLost(null)
      if (!activeSession) {
        setSelectedSessionIds([])
      }
    }
  }, [open, activeSession])

  const toggleSessionSelection = (sessionId: string) => {
    setSelectedSessionIds(prev =>
      prev.includes(sessionId)
        ? prev.filter(id => id !== sessionId)
        : [...prev, sessionId]
    )
  }

  const handleSubmit = async () => {
    if (!selectedReason || !selectedTimeLost || selectedSessionIds.length === 0) return

    setLoading(true)
    setStep('confirming')

    const result = await logDisruption(selectedSessionIds, selectedReason, selectedTimeLost, dayEndTime)
    
    if (result?.error) {
      console.error('Disruption error:', result.error)
      setLoading(false)
      onClose()
    } else {
      // Show recovery confirmation for 1.5 seconds then close and refresh
      setTimeout(() => {
        onClose()
        onRefresh()
        router.refresh()
        setLoading(false)
        setStep('select')
      }, 1500)
    }
  }

  const isValid = selectedReason && selectedTimeLost && selectedSessionIds.length > 0

  // Format session display
  const getSessionDisplay = (session: SessionOption) => {
    return `${session.subject} at ${formatTimeDisplay(session.scheduled_time)}`
  }

  // Show recovery confirmation screen
  if (step === 'confirming') {
    return (
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-md">
          <RecoveryConfirmation reason={selectedReason || 'other'} />
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl text-center">
            🌿 It's okay. What happened?
          </DialogTitle>
          <DialogDescription className="text-center">
            Atlas will rebuild your day around it. No judgment.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Session Selection */}
          {sessions.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Which session was affected? (select one or more)
              </label>
              {activeSession ? (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-2">
                  <p className="text-sm text-amber-800 font-medium">Currently active:</p>
                  <p className="text-lg font-semibold">{getSessionDisplay(activeSession)}</p>
                  <p className="text-xs text-gray-500 mt-1">✓ Auto-selected</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {sessions.map((session) => (
                    <button
                      key={session.id}
                      onClick={() => toggleSessionSelection(session.id)}
                      className={`w-full text-left p-3 rounded-lg border transition-all ${
                        selectedSessionIds.includes(session.id)
                          ? 'border-amber-500 bg-amber-50 ring-2 ring-amber-200'
                          : 'border-gray-200 hover:border-amber-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectedSessionIds.includes(session.id)}
                          onChange={() => toggleSessionSelection(session.id)}
                          className="w-4 h-4 text-amber-500"
                          onClick={(e) => e.stopPropagation()}
                        />
                        <span>{getSessionDisplay(session)}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Reason Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              What got in the way?
            </label>
            <div className="grid grid-cols-2 gap-3">
              {reasonButtons.map((reason) => (
                <button
                  key={reason.value}
                  onClick={() => setSelectedReason(reason.value)}
                  className={`p-3 rounded-lg border text-center transition-all ${
                    selectedReason === reason.value
                      ? 'border-amber-500 bg-amber-50 ring-2 ring-amber-200'
                      : 'border-gray-200 hover:border-amber-300'
                  }`}
                >
                  <div className="text-2xl mb-1">{reason.emoji}</div>
                  <div className="text-sm font-medium">{reason.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Time Lost Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              How much time did you lose?
            </label>
            <div className="grid grid-cols-2 gap-3">
              {timeLostButtons.map((time) => (
                <button
                  key={time.value}
                  onClick={() => setSelectedTimeLost(time.value)}
                  className={`p-3 rounded-lg border text-center transition-all ${
                    selectedTimeLost === time.value
                      ? 'border-amber-500 bg-amber-50 ring-2 ring-amber-200'
                      : 'border-gray-200 hover:border-amber-300'
                  }`}
                >
                  <div className="text-lg font-semibold">{time.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 space-y-3">
            <Button
              onClick={handleSubmit}
              disabled={!isValid || loading}
              className="w-full bg-amber-500 hover:bg-amber-600 text-white font-semibold py-6 text-lg"
            >
              {loading ? 'Processing...' : 'Got it — let\'s recover'}
            </Button>
            
            <button
              onClick={onClose}
              className="w-full text-center text-sm text-gray-500 hover:text-gray-700 py-2"
            >
              Never mind, I'm back on track
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}