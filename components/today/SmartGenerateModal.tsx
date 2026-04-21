'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { generateDailyPlan } from '@/lib/actions/sessions'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

interface SmartGenerateModalProps {
  open: boolean
  onClose: () => void
  isRegenerating: boolean
  dayEndTime: string
  onRefresh?: () => Promise<void>  // ADD THIS
}

export default function SmartGenerateModal({
  open,
  onClose,
  isRegenerating,
  dayEndTime,
  onRefresh,  // ADD THIS
}: SmartGenerateModalProps) {
  const router = useRouter()
  const [step, setStep] = useState<'start' | 'end'>('start')
  const [startChoice, setStartChoice] = useState<string | null>(null)
  const [customStartTime, setCustomStartTime] = useState('')
  const [customEndTime, setCustomEndTime] = useState('')
  const [keepEndTime, setKeepEndTime] = useState<boolean>(true)
  const [loading, setLoading] = useState(false)

  const resetModal = () => {
    setStep('start')
    setStartChoice(null)
    setCustomStartTime('')
    setCustomEndTime('')
    setKeepEndTime(true)
    setLoading(false)
  }

  const handleStartChoice = (choice: string) => {
    setStartChoice(choice)
    setStep('end')
  }

  const getActualStartTime = (): string => {
    if (startChoice === 'now') {
      const now = new Date()
      const minutes = Math.ceil(now.getMinutes() / 5) * 5
      now.setMinutes(minutes)
      return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`
    }
    if (startChoice === '30min') {
      const now = new Date()
      now.setMinutes(now.getMinutes() + 30)
      const minutes = Math.ceil(now.getMinutes() / 5) * 5
      now.setMinutes(minutes)
      return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`
    }
    if (startChoice === '1hour') {
      const now = new Date()
      now.setHours(now.getHours() + 1)
      const minutes = Math.ceil(now.getMinutes() / 5) * 5
      now.setMinutes(minutes)
      return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`
    }
    return customStartTime
  }

  const handleGenerate = async () => {
    setLoading(true)
    
    const startTime = getActualStartTime()
    const endTime = keepEndTime ? dayEndTime : customEndTime
    
    const result = await generateDailyPlan(startTime, endTime, isRegenerating)
    
    if (result?.error) {
      toast.error(result.error)
    } else {
      toast.success(isRegenerating ? 'Plan regenerated!' : 'Plan generated!')
      await onRefresh?.()  // ADD THIS - call refresh if provided
      router.refresh()  // Keep as fallback
      onClose()
      resetModal()
    }
    
    setLoading(false)
  }

  const formatTimeDisplay = (time: string): string => {
    const [hours, minutes] = time.split(':').map(Number)
    const period = hours >= 12 ? 'PM' : 'AM'
    const displayHour = hours % 12 || 12
    return `${displayHour}:${minutes.toString().padStart(2, '0')} ${period}`
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) {
        resetModal()
        onClose()
      }
    }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl text-center">
            🌿 Let's build your day
          </DialogTitle>
          <DialogDescription className="text-center">
            {isRegenerating 
              ? 'Regenerating will replace incomplete sessions. Completed sessions will be kept.'
              : 'Tell Atlas when you want to start your day.'}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4">
          {step === 'start' && (
            <div className="space-y-3">
              <p className="text-sm font-medium text-gray-700 mb-2">
                When are you starting?
              </p>
              <button
                onClick={() => handleStartChoice('now')}
                className="w-full p-4 text-left rounded-lg border border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all"
              >
                <div className="font-semibold">Right now</div>
                <div className="text-sm text-gray-500">Start immediately</div>
              </button>
              <button
                onClick={() => handleStartChoice('30min')}
                className="w-full p-4 text-left rounded-lg border border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all"
              >
                <div className="font-semibold">In 30 minutes</div>
                <div className="text-sm text-gray-500">Give yourself a buffer</div>
              </button>
              <button
                onClick={() => handleStartChoice('1hour')}
                className="w-full p-4 text-left rounded-lg border border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all"
              >
                <div className="font-semibold">In 1 hour</div>
                <div className="text-sm text-gray-500">Take a moment to prepare</div>
              </button>
              <button
                onClick={() => handleStartChoice('custom')}
                className="w-full p-4 text-left rounded-lg border border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-all"
              >
                <div className="font-semibold">Custom time</div>
                <div className="text-sm text-gray-500">Choose a specific time</div>
              </button>
              
              {startChoice === 'custom' && (
                <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Start time
                  </label>
                  <input
                    type="time"
                    value={customStartTime}
                    onChange={(e) => setCustomStartTime(e.target.value)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2"
                  />
                </div>
              )}
            </div>
          )}

          {step === 'end' && (
            <div className="space-y-4">
              <p className="text-sm font-medium text-gray-700 mb-2">
                Your day ends at {formatTimeDisplay(dayEndTime)}
              </p>
              
              <div className="space-y-3">
                <button
                  onClick={() => setKeepEndTime(true)}
                  className={`w-full p-4 text-left rounded-lg border transition-all ${
                    keepEndTime
                      ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                      : 'border-gray-200 hover:border-blue-400'
                  }`}
                >
                  <div className="font-semibold">Yes, keep it</div>
                  <div className="text-sm text-gray-500">
                    End at {formatTimeDisplay(dayEndTime)}
                  </div>
                </button>
                
                <button
                  onClick={() => setKeepEndTime(false)}
                  className={`w-full p-4 text-left rounded-lg border transition-all ${
                    !keepEndTime
                      ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                      : 'border-gray-200 hover:border-blue-400'
                  }`}
                >
                  <div className="font-semibold">Change for today</div>
                  <div className="text-sm text-gray-500">
                    Set a different end time
                  </div>
                </button>
                
                {!keepEndTime && (
                  <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      End time
                    </label>
                    <input
                      type="time"
                      value={customEndTime}
                      onChange={(e) => setCustomEndTime(e.target.value)}
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>
                )}
              </div>

              <Button
                onClick={handleGenerate}
                disabled={loading || (!keepEndTime && !customEndTime)}
                className="w-full mt-4"
              >
                {loading ? 'Building your plan...' : 'Build My Plan'}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}