'use client'

import { saveSettings } from '@/lib/actions/settings'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface DailyWindowFormProps {
  initialSettings: any
  onRefresh: () => void
}

export default function DailyWindowForm({ initialSettings, onRefresh }: DailyWindowFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [startTime, setStartTime] = useState(initialSettings?.day_start_time?.slice(0, 5) || '07:00')
  const [endTime, setEndTime] = useState(initialSettings?.day_end_time?.slice(0, 5) || '22:00')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const formData = new FormData()
    formData.append('day_start_time', startTime)
    formData.append('day_end_time', endTime)

    const result = await saveSettings(formData)

    if (result?.error) {
      toast.error(result.error)
    } else {
      toast.success('Schedule saved!')
      onRefresh()  // Call refresh instead of router.refresh
      router.refresh()
    }
    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Day starts at
          </label>
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            required
            className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Day ends at
          </label>
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            required
            className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>
      <Button type="submit" disabled={loading}>
        {loading ? 'Saving...' : 'Save Schedule'}
      </Button>
    </form>
  )
}