'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'

interface FocusTimerProps {
  durationMinutes: number
  onComplete: (actualDurationMinutes: number) => void
  onCancel?: () => void
}

type TimerState = 'idle' | 'running' | 'paused' | 'finished'

export default function FocusTimer({ durationMinutes, onComplete, onCancel }: FocusTimerProps) {
  const [timerState, setTimerState] = useState<TimerState>('idle')
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState(durationMinutes * 60)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  // Cleanup interval on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [])

  // Format time as MM:SS
  const formatTime = (totalSeconds: number): string => {
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  }

  // Start the timer
  const startTimer = () => {
    setTimerState('running')
    
    intervalRef.current = setInterval(() => {
      setTimeRemainingSeconds(prev => {
        if (prev <= 1) {
          // Timer finished
          if (intervalRef.current) {
            clearInterval(intervalRef.current)
            intervalRef.current = null
          }
          setTimerState('finished')
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  // Pause the timer
  const pauseTimer = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    setTimerState('paused')
  }

  // Resume the timer
  const resumeTimer = () => {
    setTimerState('running')
    
    intervalRef.current = setInterval(() => {
      setTimeRemainingSeconds(prev => {
        if (prev <= 1) {
          if (intervalRef.current) {
            clearInterval(intervalRef.current)
            intervalRef.current = null
          }
          setTimerState('finished')
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  // Handle manual complete
  const handleComplete = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    
    const actualDuration = durationMinutes - Math.ceil(timeRemainingSeconds / 60)
    onComplete(actualDuration > 0 ? actualDuration : durationMinutes)
  }

  // Handle timer auto-finish
  useEffect(() => {
    if (timerState === 'finished') {
      // Auto-complete when timer hits zero
      onComplete(durationMinutes)
    }
  }, [timerState, durationMinutes, onComplete])

  // Calculate progress percentage
  const progressPercent = ((durationMinutes * 60 - timeRemainingSeconds) / (durationMinutes * 60)) * 100

  return (
    <div className="text-center">
      {/* Timer Display */}
      <div className="mb-8">
        <div className="text-7xl font-mono font-bold text-gray-900 mb-4">
          {formatTime(timeRemainingSeconds)}
        </div>
        
        {/* Simple progress bar */}
        <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
          <div 
            className="bg-blue-600 h-2 rounded-full transition-all duration-1000"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Timer State Buttons */}
      <div className="space-y-3">
        {timerState === 'idle' && (
          <Button 
            size="lg" 
            onClick={startTimer}
            className="w-full text-lg py-6"
          >
            ▶ Start Session
          </Button>
        )}

        {timerState === 'running' && (
          <div className="flex gap-3">
            <Button 
              size="lg" 
              onClick={pauseTimer}
              variant="outline"
              className="flex-1 text-lg py-6"
            >
              ⏸ Pause
            </Button>
            <Button 
              size="lg" 
              onClick={handleComplete}
              className="flex-1 text-lg py-6 bg-green-600 hover:bg-green-700"
            >
              ✓ Complete
            </Button>
          </div>
        )}

        {timerState === 'paused' && (
          <div className="flex gap-3">
            <Button 
              size="lg" 
              onClick={resumeTimer}
              className="flex-1 text-lg py-6"
            >
              ▶ Resume
            </Button>
            <Button 
              size="lg" 
              onClick={handleComplete}
              className="flex-1 text-lg py-6 bg-green-600 hover:bg-green-700"
            >
              ✓ Complete
            </Button>
          </div>
        )}

        {timerState === 'finished' && (
          <Button 
            size="lg" 
            onClick={handleComplete}
            className="w-full text-lg py-6 bg-green-600 hover:bg-green-700 animate-pulse"
          >
            ✨ Complete Session
          </Button>
        )}
      </div>

      {/* Cancel/Back button (only if not completed) */}
      {timerState !== 'finished' && onCancel && (
        <Button 
          variant="ghost" 
          onClick={onCancel}
          className="mt-4 text-gray-500"
        >
          Cancel Session
        </Button>
      )}
    </div>
  )
}