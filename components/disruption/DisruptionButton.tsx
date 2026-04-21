'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import DisruptionModal from './DisruptionModal'

interface DisruptionButtonProps {
  hasIncompleteSessions: boolean
  onRefresh: () => void
}

export default function DisruptionButton({ hasIncompleteSessions, onRefresh }: DisruptionButtonProps) {
  const [modalOpen, setModalOpen] = useState(false)

  // Hide button if no incomplete sessions
  if (!hasIncompleteSessions) {
    return null
  }

  return (
    <>
      <Button
        onClick={() => setModalOpen(true)}
        className="w-full bg-amber-500 hover:bg-amber-600 text-white font-semibold py-6 text-lg shadow-md transition-all hover:shadow-lg"
      >
        🌿 Something came up
      </Button>
      
      <DisruptionModal 
        open={modalOpen} 
        onClose={() => setModalOpen(false)}
        onRefresh={onRefresh}
      />
    </>
  )
}