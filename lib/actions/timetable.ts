'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { Timetable } from '@/lib/supabase/types'
import { revalidateAll } from './revalidate'  // ADD THIS

export type ActivityInput = {
  subject: string
  type: 'study' | 'exercise' | 'personal' | 'hobby' | 'other'
  priority: number
  duration_minutes: number
  preferred_time_slot: 'morning' | 'afternoon' | 'evening' | null
  exam_date: string | null
  day_of_week: 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun' | 'holiday' | null
  start_time: string | null
  end_time: string | null
}

export async function addActivity(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const subject = formData.get('subject') as string
  const type = formData.get('type') as ActivityInput['type']
  const priority = parseInt(formData.get('priority') as string)
  const day_of_week = formData.get('day_of_week') as ActivityInput['day_of_week']
  const start_time = formData.get('start_time') as string
  const end_time = formData.get('end_time') as string
  const exam_date = formData.get('exam_date') as string || null

  if (!subject || subject.trim().length === 0) {
    return { error: 'Activity name is required' }
  }
  if (!type) {
    return { error: 'Activity type is required' }
  }
  if (!start_time || !end_time) {
    return { error: 'Start time and end time are required' }
  }
  if (isNaN(priority) || priority < 1 || priority > 5) {
    return { error: 'Priority must be between 1 and 5' }
  }
  if (!day_of_week) {
    return { error: 'Day of week is required' }
  }

  const [startHour, startMin] = start_time.split(':').map(Number)
  const [endHour, endMin] = end_time.split(':').map(Number)
  const duration_minutes = (endHour * 60 + endMin) - (startHour * 60 + startMin)

  if (duration_minutes <= 0) {
    return { error: 'End time must be after start time' }
  }

  const { error } = await supabase
    .from('timetable')
    .insert({
      user_id: user.id,
      subject: subject.trim(),
      type,
      priority,
      duration_minutes,
      preferred_time_slot: null,
      day_of_week,
      start_time,
      end_time,
      exam_date: exam_date || null,
    })

  if (error) {
    console.error('Supabase error:', error)
    return { error: 'Failed to add activity. Please try again.' }
  }

  await revalidateAll()  // ADD THIS
  return { success: true }
}

export async function updateActivity(activityId: string, formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const subject = formData.get('subject') as string
  const type = formData.get('type') as ActivityInput['type']
  const priority = parseInt(formData.get('priority') as string)
  const start_time = formData.get('start_time') as string
  const end_time = formData.get('end_time') as string
  const exam_date = formData.get('exam_date') as string || null

  if (!subject || subject.trim().length === 0) {
    return { error: 'Activity name is required' }
  }
  if (!start_time || !end_time) {
    return { error: 'Start time and end time are required' }
  }
  if (isNaN(priority) || priority < 1 || priority > 5) {
    return { error: 'Priority must be between 1 and 5' }
  }

  const [startHour, startMin] = start_time.split(':').map(Number)
  const [endHour, endMin] = end_time.split(':').map(Number)
  const duration_minutes = (endHour * 60 + endMin) - (startHour * 60 + startMin)

  if (duration_minutes <= 0) {
    return { error: 'End time must be after start time' }
  }

  const { error } = await supabase
    .from('timetable')
    .update({
      subject: subject.trim(),
      type,
      priority,
      duration_minutes,
      start_time,
      end_time,
      exam_date: exam_date || null,
    })
    .eq('id', activityId)
    .eq('user_id', user.id)

  if (error) {
    console.error('Supabase error:', error)
    return { error: 'Failed to update activity' }
  }

  await revalidateAll()  // ADD THIS
  return { success: true }
}

export async function deleteActivity(activityId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { error } = await supabase
    .from('timetable')
    .delete()
    .eq('id', activityId)
    .eq('user_id', user.id)

  if (error) {
    console.error('Delete error:', error)
    return { error: 'Failed to delete activity' }
  }

  await revalidateAll()  // ADD THIS
  return { success: true }
}

export async function getActivitiesByDay(dayOfWeek: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return []
  }

  const { data, error } = await supabase
    .from('timetable')
    .select('*')
    .eq('user_id', user.id)
    .eq('day_of_week', dayOfWeek)
    .order('start_time', { ascending: true })

  if (error) {
    console.error('Fetch error:', error)
    return []
  }

  return data as Timetable[]
}

export async function getAllActivities() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return []
  }

  const { data, error } = await supabase
    .from('timetable')
    .select('*')
    .eq('user_id', user.id)
    .order('day_of_week', { ascending: true })
    .order('start_time', { ascending: true })

  if (error) {
    console.error('Fetch error:', error)
    return []
  }

  return data as Timetable[]
}

export async function copyDayActivities(sourceDay: string, targetDay: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: sourceActivities, error: fetchError } = await supabase
    .from('timetable')
    .select('*')
    .eq('user_id', user.id)
    .eq('day_of_week', sourceDay)

  if (fetchError) {
    console.error('Fetch error:', fetchError)
    return { error: 'Failed to fetch source activities', copied: 0, skipped: 0 }
  }

  if (!sourceActivities || sourceActivities.length === 0) {
    return { error: 'No activities to copy', copied: 0, skipped: 0 }
  }

  const { data: targetActivities } = await supabase
    .from('timetable')
    .select('*')
    .eq('user_id', user.id)
    .eq('day_of_week', targetDay)

  const existingActivities = targetActivities || []

  let copied = 0
  let skipped = 0

  for (const activity of sourceActivities) {
    const conflict = existingActivities.some(
      existing => existing.start_time === activity.start_time
    )

    if (conflict) {
      skipped++
      continue
    }

    const { error: insertError } = await supabase
      .from('timetable')
      .insert({
        user_id: user.id,
        subject: activity.subject,
        type: activity.type,
        priority: activity.priority,
        duration_minutes: activity.duration_minutes,
        preferred_time_slot: null,
        day_of_week: targetDay,
        start_time: activity.start_time,
        end_time: activity.end_time,
        exam_date: activity.exam_date,
      })

    if (!insertError) {
      copied++
    } else {
      skipped++
    }
  }

  await revalidateAll()  // ADD THIS
  return { success: true, copied, skipped }
}