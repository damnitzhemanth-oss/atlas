'use client'

import { useEffect, useState } from 'react'
import { getSettings, saveSettings } from '@/lib/actions/settings'
import { getBreaks, addBreak, deleteBreak } from '@/lib/actions/breaks'
import { createClient } from '@/lib/supabase/client'
import { Toaster } from '@/components/ui/sonner'
import { Skeleton } from '@/components/ui/skeleton'
import DailyWindowForm from '@/components/settings/DailyWindowForm'
import BreaksForm from '@/components/settings/BreaksForm'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export default function SettingsPage() {
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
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
    setUserId(user.id)
    
    const settingsData = await getSettings()
    setSettings(settingsData)
    
    const breaksData = await getBreaks()
    setBreaks(breaksData)
    
    setLoading(false)
  }

  useEffect(() => {
    fetchData()
  }, [refreshTrigger])

  const handleRefresh = () => {
    setRefreshTrigger(prev => prev + 1)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="mx-auto max-w-3xl px-4 py-8">
          <Skeleton className="h-8 w-32 mb-2" />
          <Skeleton className="h-4 w-64 mb-8" />
          <Skeleton className="h-64 w-full mb-6" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster position="top-right" />
      <div className="mx-auto max-w-3xl px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
          <p className="mt-1 text-gray-600">
            Customize how Atlas plans your day.
          </p>
        </div>

        <div className="space-y-6">
          {/* Daily Schedule Window */}
          <Card>
            <CardHeader>
              <CardTitle>Your Day</CardTitle>
              <CardDescription>
                Tell Atlas when your day starts and ends. No activities will be scheduled outside these hours.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DailyWindowForm 
                initialSettings={settings} 
                onRefresh={handleRefresh} 
              />
            </CardContent>
          </Card>

          {/* Breaks */}
          <Card>
            <CardHeader>
              <CardTitle>Your Breaks</CardTitle>
              <CardDescription>
                Add recurring breaks like lunch or prayers. Atlas will never schedule activities during these times.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <BreaksForm 
                initialBreaks={breaks} 
                onRefresh={handleRefresh} 
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}