import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Toaster } from '@/components/ui/sonner'
import { getAllActivities } from '@/lib/actions/timetable'
import { getSettings } from '@/lib/actions/settings'
import { getBreaks } from '@/lib/actions/breaks'
import TimetableClient from './TimetableClient'

export default async function TimetablePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Fetch all data
  const [activities, settings, breaks] = await Promise.all([
    getAllActivities(),
    getSettings(),
    getBreaks(),
  ])

  // Default settings if none exist
  const dayStartTime = settings?.day_start_time || '07:00'
  const dayEndTime = settings?.day_end_time || '22:00'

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
        />
      </div>
    </div>
  )
}