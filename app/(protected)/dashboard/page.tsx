import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import LogoutButton from './logout-button'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="mt-1 text-gray-600">
              Welcome back, {user.email}
            </p>
          </div>
          <LogoutButton />
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <Link href="/dashboard/today">
            <Button className="w-full h-24 text-lg">
              📅 Today's Plan
            </Button>
          </Link>
          <Link href="/dashboard/timetable">
            <Button variant="outline" className="w-full h-24 text-lg">
              📋 Manage Timetable
            </Button>
          </Link>
          <Link href="/dashboard/settings">
            <Button variant="outline" className="w-full h-24 text-lg">
              ⚙️ Settings
            </Button>
          </Link>
        </div>

        <div className="mt-8 rounded-lg bg-white p-6 shadow-md">
          <h2 className="text-xl font-semibold text-gray-900">Your Study Hub</h2>
          <p className="mt-2 text-gray-600">
            Atlas helps you recover your schedule when life interrupts.
          </p>
          <p className="mt-4 text-sm text-gray-500">
            User ID: {user.id}
          </p>
        </div>
      </div>
    </div>
  )
}