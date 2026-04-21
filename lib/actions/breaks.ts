'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { Break } from '@/lib/supabase/types'
import { revalidateAll } from './revalidate'  // ADD THIS

export async function getBreaks(): Promise<Break[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return []
  }

  const { data, error } = await supabase
    .from('breaks')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true })

  if (error) {
    console.error('Error fetching breaks:', error)
    return []
  }

  return data || []
}

export async function addBreak(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const name = formData.get('name') as string
  const start_time = formData.get('start_time') as string
  const end_time = formData.get('end_time') as string
  const day_of_week = formData.get('day_of_week') as string

  if (!name || !start_time || !end_time || !day_of_week) {
    return { error: 'All fields are required' }
  }

  if (name.trim().length === 0) {
    return { error: 'Break name is required' }
  }

  const { error } = await supabase
    .from('breaks')
    .insert({
      user_id: user.id,
      name: name.trim(),
      start_time,
      end_time,
      day_of_week,
    })

  if (error) {
    console.error('Error adding break:', error)
    return { error: 'Failed to add break' }
  }

  await revalidateAll()  // ADD THIS
  return { success: true }
}

export async function deleteBreak(breakId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { error } = await supabase
    .from('breaks')
    .delete()
    .eq('id', breakId)
    .eq('user_id', user.id)

  if (error) {
    console.error('Error deleting break:', error)
    return { error: 'Failed to delete break' }
  }

  await revalidateAll()  // ADD THIS
  return { success: true }
}