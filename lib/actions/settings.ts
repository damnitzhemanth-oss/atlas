'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { UserSettings } from '@/lib/supabase/types'
import { revalidateAll } from './revalidate'  // ADD THIS

export async function getSettings(): Promise<UserSettings | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return null
  }

  const { data, error } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', user.id)
    .single()

  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching settings:', error)
    return null
  }

  return data
}

export async function saveSettings(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const day_start_time = formData.get('day_start_time') as string
  const day_end_time = formData.get('day_end_time') as string

  if (!day_start_time || !day_end_time) {
    return { error: 'Both start and end times are required' }
  }

  const { error } = await supabase
    .from('user_settings')
    .upsert({
      user_id: user.id,
      day_start_time,
      day_end_time,
    }, {
      onConflict: 'user_id',
    })

  if (error) {
    console.error('Error saving settings:', error)
    return { error: 'Failed to save settings' }
  }

  await revalidateAll()  // ADD THIS
  return { success: true }
}