import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getSessionById } from '@/lib/actions/sessions'
import SessionDetail from '@/components/session/SessionDetail'
import { Toaster } from '@/components/ui/sonner'

interface SessionPageProps {
  params: Promise<{ sessionId: string }>
}

export default async function SessionPage({ params }: SessionPageProps) {
  const { sessionId } = await params
  
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const session = await getSessionById(sessionId)

  if (!session) {
    redirect('/dashboard/today')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster position="top-right" />
      <SessionDetail session={session} />
    </div>
  )
}