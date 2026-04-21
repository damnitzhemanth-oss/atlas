'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { revalidateAll } from './revalidate'  // ADD THIS

export async function updateHabitsOnComplete() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayStr = today.toISOString().split('T')[0]

  const { data: existingHabits, error: fetchError } = await supabase
    .from('habits')
    .select('streak_count, last_active_date, recovery_count')
    .eq('user_id', user.id)
    .single()

  if (fetchError && fetchError.code !== 'PGRST116') {
    console.error('Error fetching habits:', fetchError)
    return { error: 'Failed to update habits' }
  }

  let newStreakCount = 1
  let lastActiveDate = todayStr

  if (existingHabits) {
    const lastActive = existingHabits.last_active_date
    lastActiveDate = todayStr

    if (lastActive) {
      const lastActiveDateObj = new Date(lastActive)
      const yesterday = new Date(today)
      yesterday.setDate(yesterday.getDate() - 1)
      
      const isYesterday = lastActiveDateObj.toDateString() === yesterday.toDateString()
      const isToday = lastActiveDateObj.toDateString() === today.toDateString()
      
      if (isYesterday) {
        newStreakCount = existingHabits.streak_count + 1
      } else if (isToday) {
        newStreakCount = existingHabits.streak_count
      } else {
        newStreakCount = 1
      }
    } else {
      newStreakCount = existingHabits.streak_count + 1
    }
  }

  const { error: upsertError } = await supabase
    .from('habits')
    .upsert({
      user_id: user.id,
      streak_count: newStreakCount,
      last_active_date: lastActiveDate,
      recovery_count: existingHabits?.recovery_count || 0,
    }, {
      onConflict: 'user_id',
    })

  if (upsertError) {
    console.error('Error upserting habits:', upsertError)
    return { error: 'Failed to save habits' }
  }

  await revalidateAll()  // ADD THIS
  return { success: true, streak_count: newStreakCount }
}

export async function incrementRecoveryCount() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: existingHabits } = await supabase
    .from('habits')
    .select('recovery_count, streak_count, last_active_date')
    .eq('user_id', user.id)
    .single()

  const newRecoveryCount = (existingHabits?.recovery_count || 0) + 1

  const { error } = await supabase
    .from('habits')
    .upsert({
      user_id: user.id,
      recovery_count: newRecoveryCount,
      streak_count: existingHabits?.streak_count || 0,
      last_active_date: existingHabits?.last_active_date || new Date().toISOString().split('T')[0],
    }, {
      onConflict: 'user_id',
    })

  if (error) {
    console.error('Error incrementing recovery count:', error)
    return { error: 'Failed to update recovery count' }
  }

  await revalidateAll()  // ADD THIS
  return { success: true, recoveryCount: newRecoveryCount }
}