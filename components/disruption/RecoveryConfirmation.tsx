'use client'

import { DisruptionReason } from '@/lib/actions/disruptions'

interface RecoveryConfirmationProps {
  reason: DisruptionReason
}

const recoveryMessages: Record<DisruptionReason, { title: string; message: string }> = {
  tired: {
    title: 'Rest is part of the process.',
    message: 'We\'ll protect what matters most and adjust your plan.',
  },
  phone: {
    title: 'Happens to everyone.',
    message: 'Let\'s get back on track together.',
  },
  outing: {
    title: 'Life happens.',
    message: 'Atlas has got you. Rebuilding your schedule now.',
  },
  sick: {
    title: 'Take care of yourself first.',
    message: 'We\'ll adjust your plan while you recover.',
  },
  family: {
    title: 'Family comes first.',
    message: 'We\'ll work around what matters.',
  },
  other: {
    title: 'No worries at all.',
    message: 'Let\'s recover together and keep moving forward.',
  },
}

export default function RecoveryConfirmation({ reason }: RecoveryConfirmationProps) {
  const { title, message } = recoveryMessages[reason] || recoveryMessages.other

  return (
    <div className="text-center py-8">
      <div className="text-6xl mb-4 animate-pulse">
        🌿
      </div>
      
      <h2 className="text-2xl font-bold text-gray-900 mb-2">
        Atlas is rebuilding your day.
      </h2>
      
      <div className="mt-6 p-4 bg-amber-50 rounded-lg">
        <p className="text-lg font-semibold text-amber-800 mb-1">
          {title}
        </p>
        <p className="text-sm text-amber-700">
          {message}
        </p>
      </div>
      
      <div className="mt-6">
        <div className="inline-block w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm text-gray-500 mt-2">
          Rebuilding your schedule...
        </p>
      </div>
    </div>
  )
}