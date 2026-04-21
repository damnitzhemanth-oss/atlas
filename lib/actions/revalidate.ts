'use server'

import { revalidatePath } from 'next/cache'

export async function revalidateAll() {
  // Revalidate the entire /dashboard layout and all its routes
  revalidatePath('/dashboard', 'layout')
}