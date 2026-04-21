'use client'

import { saveSettings, getSettings } from '@/lib/actions/settings'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export default function DailyWindowForm() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [startTime, setStartTime] = useState('07:00')
  const [endTime, setEndTime] = useState('22:00')

  // Load existing settings
  useEffect(() => {
    const loadSettings = async () => {
      const settings = await getSettings()
      if (settings) {
        setStartTime(settings.day_start_time.slice(0, 5))
        setEndTime(settings.day_end_time.slice(0, 5))
      }
      setInitialLoading(false)
    }
    loadSettings()
  }, [])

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
      router.refresh()
    }
    setLoading(false)
  }

  if (initialLoading) {
    return <div className="text-center py-8 text-gray-500">Loading...</div>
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