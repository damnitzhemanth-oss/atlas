'use client'

import { useEffect, useState } from 'react'
import { getAllActivities } from '@/lib/actions/timetable'
import { getSettings } from '@/lib/actions/settings'
import { getBreaks } from '@/lib/actions/breaks'
import { createClient } from '@/lib/supabase/client'
import { Toaster } from '@/components/ui/sonner'
import { Skeleton } from '@/components/ui/skeleton'
import TimetableClient from './TimetableClient'

export default function TimetablePage() {
  const [loading, setLoading] = useState(true)
  const [activities, setActivities] = useState<any[]>([])
  const [settings, setSettings] = useState<any>(null)
  const [breaks, setBreaks] = useState<any[]>([])
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  const supabase = createClient()

  const fetchData = async () => {
    setLoading(true)
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setLoading(false)
      return
    }
    
    const [activitiesData, settingsData, breaksData] = await Promise.all([
      getAllActivities(),
      getSettings(),
      getBreaks(),
    ])
    
    setActivities(activitiesData)
    setSettings(settingsData)
    setBreaks(breaksData)
    setLoading(false)
  }

  useEffect(() => {
    fetchData()
  }, [refreshTrigger])

  const handleRefresh = () => {
    setRefreshTrigger(prev => prev + 1)
  }

  const dayStartTime = settings?.day_start_time || '07:00'
  const dayEndTime = settings?.day_end_time || '22:00'

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="mx-auto max-w-4xl px-4 py-8">
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-64 mb-8" />
          <Skeleton className="h-12 w-full mb-6" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster position="top-right" />
      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Weekly Timetable</h1>
          <p className="mt-1 text-gray-600">
            Plan your week by adding activities to each day.
          </p>
        </div>

        <TimetableClient
          initialActivities={activities}
          breaks={breaks}
          dayStartTime={dayStartTime}
          dayEndTime={dayEndTime}
          onRefresh={handleRefresh}
        />
      </div>
    </div>
  )
}