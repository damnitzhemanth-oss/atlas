'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { revalidateAll } from './revalidate'

export type DisruptionReason = 'tired' | 'phone' | 'outing' | 'sick' | 'family' | 'other'
export type TimeLost = 15 | 30 | 60 | 120

export async function getDisruptionContext() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated', sessions: [], activeSession: null, hasIncompleteSessions: false }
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
      scheduled_date,
      completed,
      timetable:timetable_id (
        subject,
        type,
        duration_minutes
      )
    `)
    .eq('user_id', user.id)
    .eq('completed', false)
    .gte('scheduled_date', today.toISOString())
    .lt('scheduled_date', tomorrow.toISOString())
    .order('scheduled_time', { ascending: true })

  if (error) {
    console.error('Error fetching sessions:', error)
    return { error: 'Failed to fetch sessions', sessions: [], activeSession: null, hasIncompleteSessions: false }
  }

  // Auto-detect currently active session (in progress)
  const now = new Date()
  let activeSession = null

  for (const session of sessions || []) {
    const [hours, minutes] = session.scheduled_time.split(':').map(Number)
    const sessionStart = new Date()
    sessionStart.setHours(hours, minutes, 0, 0)
    
    const duration = (session.timetable as any)?.duration_minutes || 60
    const sessionEnd = new Date(sessionStart)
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
  sessionIds: string[],
  reason: DisruptionReason,
  timeLostMinutes: TimeLost,
  dayEndTime: string
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Calculate day remaining minutes (until user's day_end_time)
  const now = new Date()
  const [endHour, endMinute] = dayEndTime.split(':').map(Number)
  const endOfDay = new Date()
  endOfDay.setHours(endHour, endMinute, 0, 0)
  
  let dayRemainingMinutes = 0
  if (now < endOfDay) {
    dayRemainingMinutes = Math.floor((endOfDay.getTime() - now.getTime()) / (1000 * 60))
  }

  // Insert disruption for each selected session
  let hasError = false
  for (const sessionId of sessionIds) {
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
      hasError = true
    }
  }

  if (hasError) {
    return { error: 'Failed to log some disruptions' }
  }

  // Increment recovery count in habits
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
    return { error: 'Failed to update recovery count' }
  }

  await revalidateAll()
  return { success: true, recoveryCount: newRecoveryCount }
}