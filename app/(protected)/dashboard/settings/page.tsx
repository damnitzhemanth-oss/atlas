import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Toaster } from '@/components/ui/sonner'
import DailyWindowForm from '@/components/settings/DailyWindowForm'
import BreaksForm from '@/components/settings/BreaksForm'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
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
              <DailyWindowForm />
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
              <BreaksForm />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}