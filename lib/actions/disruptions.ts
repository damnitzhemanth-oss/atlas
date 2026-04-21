'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { revalidateAll } from './revalidate'  // ADD THIS

export type DisruptionReason = 'tired' | 'phone' | 'outing' | 'sick' | 'family' | 'other'
export type TimeLost = 15 | 30 | 60 | 120

export async function getDisruptionContext() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated', sessions: [] }
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  const { data: sessions, error } = await supabase
    .from('study_sessions')
    .select(`
      id,
      scheduled_time,
      completed,
      timetable:timetable_id (
        subject,
        type
      )
    `)
    .eq('user_id', user.id)
    .eq('completed', false)
    .gte('scheduled_date', today.toISOString())
    .lt('scheduled_date', tomorrow.toISOString())
    .order('scheduled_time', { ascending: true })

  if (error) {
    console.error('Error fetching sessions:', error)
    return { error: 'Failed to fetch sessions', sessions: [] }
  }

  const now = new Date()
  let activeSession = null

  for (const session of sessions || []) {
    const [hours, minutes] = session.scheduled_time.split(':').map(Number)
    const sessionStart = new Date()
    sessionStart.setHours(hours, minutes, 0, 0)
    
    const sessionEnd = new Date(sessionStart)
    const duration = (session.timetable as any)?.duration_minutes || 60
    sessionEnd.setMinutes(sessionEnd.getMinutes() + duration)
    
    if (now >= sessionStart && now <= sessionEnd) {
      activeSession = {
        id: session.id,
        subject: (session.timetable as any)?.subject || 'Unknown',
        scheduled_time: session.scheduled_time,
      }
      break
    }
  }

  const formattedSessions = (sessions || []).map(session => ({
    id: session.id,
    subject: (session.timetable as any)?.subject || 'Unknown',
    scheduled_time: session.scheduled_time,
  }))

  return {
    sessions: formattedSessions,
    activeSession,
    hasIncompleteSessions: formattedSessions.length > 0,
  }
}

export async function logDisruption(
  sessionId: string | null,
  reason: DisruptionReason,
  timeLostMinutes: TimeLost
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const now = new Date()
  const endOfDay = new Date()
  endOfDay.setHours(22, 0, 0, 0)
  
  let dayRemainingMinutes = 0
  if (now < endOfDay) {
    dayRemainingMinutes = Math.floor((endOfDay.getTime() - now.getTime()) / (1000 * 60))
  }

  const { error: disruptionError } = await supabase
    .from('disruptions')
    .insert({
      user_id: user.id,
      session_id: sessionId,
      reason: reason,
      time_lost_minutes: timeLostMinutes,
      day_remaining_minutes: dayRemainingMinutes,
      triggered_at: new Date().toISOString(),
    })

  if (disruptionError) {
    console.error('Error logging disruption:', disruptionError)
    return { error: 'Failed to log disruption' }
  }

  const { data: existingHabits } = await supabase
    .from('habits')
    .select('recovery_count, streak_count, last_active_date')
    .eq('user_id', user.id)
    .single()

  const newRecoveryCount = (existingHabits?.recovery_count || 0) + 1

  const { error: habitsError } = await supabase
    .from('habits')
    .upsert({
      user_id: user.id,
      recovery_count: newRecoveryCount,
      streak_count: existingHabits?.streak_count || 0,
      last_active_date: existingHabits?.last_active_date || new Date().toISOString().split('T')[0],
    }, {
      onConflict: 'user_id',
    })

  if (habitsError) {
    console.error('Error updating recovery count:', habitsError)
  }

  await revalidateAll()  // ADD THIS
  return { success: true, recoveryCount: newRecoveryCount }
}