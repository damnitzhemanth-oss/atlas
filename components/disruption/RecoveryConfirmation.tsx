'use client'

import { DisruptionReason } from '@/lib/actions/disruptions'
import { useState, useEffect } from 'react'

interface RecoveryConfirmationProps {
  reason: DisruptionReason
}

const recoveryMessages: Record<DisruptionReason, { emoji: string; title: string; message: string }> = {
  tired: {
    emoji: '😴',
    title: 'Rest is part of the process.',
    message: 'We\'ll protect what matters most and adjust your plan.',
  },
  phone: {
    emoji: '📱',
    title: 'Happens to everyone.',
    message: 'Let\'s get back on track together.',
  },
  outing: {
    emoji: '🚗',
    title: 'Life happens.',
    message: 'Atlas has got you. Rebuilding your schedule now.',
  },
  sick: {
    emoji: '🤒',
    title: 'Take care of yourself first.',
    message: 'We\'ll adjust your plan while you recover.',
  },
  family: {
    emoji: '👨‍👩‍👧',
    title: 'Family comes first.',
    message: 'We\'ll work around what matters.',
  },
  other: {
    emoji: '✨',
    title: 'No worries at all.',
    message: 'Let\'s recover together and keep moving forward.',
  },
}

export default function RecoveryConfirmation({ reason }: RecoveryConfirmationProps) {
  const [showButton, setShowButton] = useState(false)
  const { emoji, title, message } = recoveryMessages[reason] || recoveryMessages.other

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowButton(true)
    }, 1500)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="text-center py-8">
      <div className="text-7xl mb-4 animate-bounce">
        {emoji}
      </div>
      
      <h2 className="text-2xl font-bold text-gray-900 mb-2">
        {title}
      </h2>
      
      <div className="mt-4 p-4 bg-amber-50 rounded-lg">
        <p className="text-lg text-amber-800 mb-1">
          {message}
        </p>
      </div>
      
      <div className="mt-6">
        {!showButton ? (
          <div className="flex justify-center gap-1">
            <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" style={{ animationDelay: '0s' }}></span>
            <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></span>
            <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></span>
            <span className="ml-2 text-sm text-gray-500">Rebuilding your schedule...</span>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-green-600 font-semibold">✓ Your plan has been updated.</p>
          </div>
        )}
      </div>
    </div>
  )
}