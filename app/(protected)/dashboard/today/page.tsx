import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getTodaySessions, generateDailyPlan } from '@/lib/actions/sessions'
import { getSettings } from '@/lib/actions/settings'
import { getBreaks } from '@/lib/actions/breaks'
import TodayClient from './TodayClient'
import { Toaster } from '@/components/ui/sonner'

export default async function TodayPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Get day of week
  const dayOfWeekMap: Record<number, string> = {
    0: 'sun', 1: 'mon', 2: 'tue', 3: 'wed', 4: 'thu', 5: 'fri', 6: 'sat'
  }
  const dayOfWeek = dayOfWeekMap[new Date().getDay()]

  // Check if user has timetable entries for today
  const { data: todayActivities, error: activitiesError } = await supabase
    .from('timetable')
    .select('id')
    .eq('user_id', user.id)
    .eq('day_of_week', dayOfWeek)
    .limit(1)

  const hasTimetableEntries = todayActivities && todayActivities.length > 0

  // Get today's sessions
  let sessions = await getTodaySessions()
  
  // Auto-generate plan if no sessions exist and user has timetable entries
  if (sessions.length === 0 && hasTimetableEntries) {
    await generateDailyPlan()
    sessions = await getTodaySessions()
  }

  // Get user settings
  const settings = await getSettings()
  const dayStartTime = settings?.day_start_time || '07:00'
  const dayEndTime = settings?.day_end_time || '22:00'

  // Get breaks for display
  const allBreaks = await getBreaks()

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster position="top-right" />
      <TodayClient
        initialSessions={sessions}
       hasTimetableEntries={hasTimetableEntries || false}
        dayOfWeek={dayOfWeek}
        dayStartTime={dayStartTime}
        dayEndTime={dayEndTime}
        breaks={allBreaks}
      />
    </div>
  )
}