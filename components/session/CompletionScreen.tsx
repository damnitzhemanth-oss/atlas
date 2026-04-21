'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

interface CompletionScreenProps {
  subject: string
  completedAt: Date
  onBack: () => void
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export default function CompletionScreen({ subject, completedAt, onBack }: CompletionScreenProps) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="p-8 text-center">
          {/* Large Green Checkmark */}
          <div className="text-8xl mb-6 animate-bounce">
            ✅
          </div>
          
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Well done!
          </h1>
          
          <p className="text-xl text-gray-700 mb-2">
            {subject}
          </p>
          
          <p className="text-3xl font-bold text-green-600 mb-4">
            Completed!
          </p>
          
          <p className="text-sm text-gray-500 mb-8">
            Completed at {formatTime(completedAt)}
          </p>
          
          <Button 
            onClick={onBack}
            size="lg"
            className="w-full"
          >
            Back to Today's Plan
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}