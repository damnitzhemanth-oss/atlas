'use client'

import { useEffect, useState } from 'react'
import { getTodaySessions, generateDailyPlan } from '@/lib/actions/sessions'
import { getSettings } from '@/lib/actions/settings'
import { getBreaks } from '@/lib/actions/breaks'
import { createClient } from '@/lib/supabase/client'
import TodayClient from './TodayClient'
import { Toaster } from '@/components/ui/sonner'
import { Skeleton } from '@/components/ui/skeleton'

export default function TodayPage() {
  const [loading, setLoading] = useState(true)
  const [sessions, setSessions] = useState<any[]>([])
  const [hasTimetableEntries, setHasTimetableEntries] = useState(false)
  const [dayOfWeek, setDayOfWeek] = useState<string>('')
  const [dayStartTime, setDayStartTime] = useState('07:00')
  const [dayEndTime, setDayEndTime] = useState('22:00')
  const [breaks, setBreaks] = useState<any[]>([])
  const [userId, setUserId] = useState<string | null>(null)

  const supabase = createClient()

  // Helper to get day of week
  const getDayOfWeek = (): string => {
    const dayOfWeekMap: Record<number, string> = {
      0: 'sun', 1: 'mon', 2: 'tue', 3: 'wed', 4: 'thu', 5: 'fri', 6: 'sat'
    }
    return dayOfWeekMap[new Date().getDay()]
  }

  // Fetch all data
  const fetchData = async () => {
    setLoading(true)
    
    // Get user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      // Redirect handled by middleware, but prevent further execution
      setLoading(false)
      return
    }
    setUserId(user.id)
    
    const currentDayOfWeek = getDayOfWeek()
    setDayOfWeek(currentDayOfWeek)
    
    // Check if user has timetable entries for today
    const { data: todayActivities } = await supabase
      .from('timetable')
      .select('id')
      .eq('user_id', user.id)
      .eq('day_of_week', currentDayOfWeek)
      .limit(1)
    
    const hasEntries = !!(todayActivities && todayActivities.length > 0)
    setHasTimetableEntries(hasEntries)
    
    // Get today's sessions
    let todaySessions = await getTodaySessions()
    
    // Auto-generate plan if no sessions exist and user has timetable entries
    if (todaySessions.length === 0 && hasEntries) {
      await generateDailyPlan()
      todaySessions = await getTodaySessions()
    }
    setSessions(todaySessions)
    
    // Get user settings
    const settings = await getSettings()
    setDayStartTime(settings?.day_start_time || '07:00')
    setDayEndTime(settings?.day_end_time || '22:00')
    
    // Get breaks
    const allBreaks = await getBreaks()
    setBreaks(allBreaks)
    
    setLoading(false)
  }

  useEffect(() => {
    fetchData()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="mx-auto max-w-3xl px-4 py-8">
          <div className="mb-6">
            <Skeleton className="h-8 w-64 mb-2" />
            <Skeleton className="h-4 w-48" />
          </div>
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster position="top-right" />
      <TodayClient
        initialSessions={sessions}
        hasTimetableEntries={hasTimetableEntries}
        dayOfWeek={dayOfWeek}
        dayStartTime={dayStartTime}
        dayEndTime={dayEndTime}
        breaks={breaks}
        onRefresh={fetchData}
      />
    </div>
  )
}