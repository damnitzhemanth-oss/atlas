'use server'

import { createClient } from '@/lib/supabase/server'
import { generatePlan, isSameDay, roundToNearest5Minutes } from '@/lib/logic/planGenerator'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { revalidateAll } from './revalidate'  // ADD THIS

export type TodaySession = {
  id: string
  timetable_id: string
  subject: string
  type: string
  priority: number
  duration_minutes: number
  scheduled_time: string
  end_time: string
  completed: boolean
  actual_duration: number | null
  overflow: boolean
}

export async function generateDailyPlan(
  customStartTime?: string,
  customEndTime?: string,
  regenerate: boolean = false
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)
  const todayStr = today.toISOString().split('T')[0]
  
  const dayOfWeekMap: Record<number, string> = {
    0: 'sun', 1: 'mon', 2: 'tue', 3: 'wed', 4: 'thu', 5: 'fri', 6: 'sat'
  }
  const dayOfWeek = dayOfWeekMap[new Date().getDay()]

  const { data: settings } = await supabase
    .from('user_settings')
    .select('day_start_time, day_end_time')
    .eq('user_id', user.id)
    .single()

  const defaultStartTime = settings?.day_start_time || '07:00'
  const defaultEndTime = settings?.day_end_time || '22:00'
  
  let actualStartTime = customStartTime || defaultStartTime
  let actualEndTime = customEndTime || defaultEndTime
  
  if (!customStartTime) {
    const now = new Date()
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`
    actualStartTime = roundToNearest5Minutes(currentTime)
  }

  const { data: completedSessions } = await supabase
    .from('study_sessions')
    .select('id, timetable_id, scheduled_time')
    .eq('user_id', user.id)
    .eq('completed', true)
    .gte('scheduled_date', todayStr)
    .lt('scheduled_date', tomorrow.toISOString().split('T')[0])

  if (regenerate) {
    const { error: deleteError } = await supabase
      .from('study_sessions')
      .delete()
      .eq('user_id', user.id)
      .eq('completed', false)
      .gte('scheduled_date', todayStr)
      .lt('scheduled_date', tomorrow.toISOString().split('T')[0])

    if (deleteError) {
      console.error('Error deleting incomplete sessions:', deleteError)
      return { error: 'Failed to regenerate plan' }
    }
  } else {
    const { data: existingSessions, error: checkError } = await supabase
      .from('study_sessions')
      .select('id')
      .eq('user_id', user.id)
      .gte('scheduled_date', todayStr)
      .lt('scheduled_date', tomorrow.toISOString().split('T')[0])
      .limit(1)

    if (checkError) {
      console.error('Error checking existing sessions:', checkError)
      return { error: 'Failed to check existing plan' }
    }

    if (existingSessions && existingSessions.length > 0 && !regenerate) {
      return { error: 'Plan already exists for today', exists: true }
    }
  }

  const { data: timetableEntries, error: fetchError } = await supabase
    .from('timetable')
    .select('*')
    .eq('user_id', user.id)
    .eq('day_of_week', dayOfWeek)

  if (fetchError) {
    console.error('Error fetching timetable:', fetchError)
    return { error: 'Failed to fetch activities' }
  }

  if (!timetableEntries || timetableEntries.length === 0) {
    return { error: 'No activities found for today. Please add activities to your timetable first.', noActivities: true }
  }

  const { data: breaks } = await supabase
    .from('breaks')
    .select('*')
    .eq('user_id', user.id)

  const completedForGenerator = (completedSessions || []).map(s => ({ timetable_id: s.timetable_id }))

  const generatedSessions = generatePlan(
    timetableEntries,
    dayOfWeek,
    defaultStartTime,
    defaultEndTime,
    breaks || [],
    actualStartTime,
    actualEndTime,
    completedForGenerator
  )

  if (generatedSessions.length === 0) {
    return { error: 'Failed to generate plan' }
  }

  const sessionsToInsert = generatedSessions.map(session => ({
    user_id: user.id,
    timetable_id: session.timetable_id,
    scheduled_date: todayStr,
    scheduled_time: session.scheduled_time,
    completed: false,
    actual_duration: null,
    overflow: session.overflow,
  }))

  const { error: insertError } = await supabase
    .from('study_sessions')
    .insert(sessionsToInsert)

  if (insertError) {
    console.error('Error inserting sessions:', insertError)
    return { error: 'Failed to save plan' }
  }

  await revalidateAll()  // ADD THIS
  return { success: true, sessions: generatedSessions }
}

export async function getTodaySessions(): Promise<TodaySession[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return []
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)
  const todayStr = today.toISOString().split('T')[0]

  const { data: sessions, error } = await supabase
    .from('study_sessions')
    .select(`
      id,
      timetable_id,
      scheduled_time,
      completed,
      actual_duration,
      overflow,
      timetable: timetable_id (
        subject,
        type,
        priority,
        duration_minutes,
        start_time,
        end_time
      )
    `)
    .eq('user_id', user.id)
    .eq('scheduled_date', todayStr)
    .order('scheduled_time', { ascending: true })

  if (error) {
    console.error('Error fetching today sessions:', error)
    return []
  }

  return sessions.map((session: any) => {
    const duration = (session.timetable as any)?.duration_minutes || 0
    const startTime = session.scheduled_time
    const [hours, minutes] = startTime.split(':').map(Number)
    const startMin = hours * 60 + minutes
    const endMin = startMin + duration
    const endHours = Math.floor(endMin / 60)
    const endMins = endMin % 60
    const endTime = `${endHours.toString().padStart(2, '0')}:${endMins.toString().padStart(2, '0')}:00`
    
    return {
      id: session.id,
      timetable_id: session.timetable_id,
      subject: (session.timetable as any)?.subject || 'Unknown',
      type: (session.timetable as any)?.type || 'other',
      priority: (session.timetable as any)?.priority || 3,
      duration_minutes: duration,
      scheduled_time: session.scheduled_time,
      end_time: endTime,
      completed: session.completed,
      actual_duration: session.actual_duration,
      overflow: session.overflow || false,
    }
  })
}

export async function completeSession(sessionId: string, actualDuration?: number) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: session, error: fetchError } = await supabase
    .from('study_sessions')
    .select('timetable:timetable_id (duration_minutes)')
    .eq('id', sessionId)
    .eq('user_id', user.id)
    .single()

  if (fetchError) {
    console.error('Error fetching session:', fetchError)
    return { error: 'Failed to find session' }
  }

  const duration = actualDuration || (session.timetable as any)?.duration_minutes || 0

  const { error } = await supabase
    .from('study_sessions')
    .update({
      completed: true,
      actual_duration: duration,
    })
    .eq('id', sessionId)
    .eq('user_id', user.id)

  if (error) {
    console.error('Error completing session:', error)
    return { error: 'Failed to mark session as completed' }
  }

  const { updateHabitsOnComplete } = await import('./habits')
  await updateHabitsOnComplete()

  await revalidateAll()  // ADD THIS
  return { success: true }
}

export async function getSessionById(sessionId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return null
  }

  const { data: session, error } = await supabase
    .from('study_sessions')
    .select(`
      id,
      scheduled_time,
      scheduled_date,
      completed,
      actual_duration,
      overflow,
      timetable_id,
      timetable: timetable_id (
        id,
        subject,
        type,
        priority,
        duration_minutes,
        preferred_time_slot,
        exam_date,
        start_time,
        end_time
      )
    `)
    .eq('id', sessionId)
    .eq('user_id', user.id)
    .single()

  if (error) {
    console.error('Error fetching session:', error)
    return null
  }

  if (!session) {
    return null
  }

  return {
    id: session.id,
    scheduled_time: session.scheduled_time,
    scheduled_date: session.scheduled_date,
    completed: session.completed,
    actual_duration: session.actual_duration,
    overflow: session.overflow || false,
    timetable_id: session.timetable_id,
    subject: (session.timetable as any)?.subject || 'Unknown',
    type: (session.timetable as any)?.type || 'other',
    priority: (session.timetable as any)?.priority || 3,
    duration_minutes: (session.timetable as any)?.duration_minutes || 0,
    preferred_time_slot: (session.timetable as any)?.preferred_time_slot || null,
    exam_date: (session.timetable as any)?.exam_date || null,
    start_time: (session.timetable as any)?.start_time || null,
    end_time: (session.timetable as any)?.end_time || null,
  }
}