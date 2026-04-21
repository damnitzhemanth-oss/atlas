'use client'

import { addActivity } from '@/lib/actions/timetable'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'

export default function TimetableForm() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [activityType, setActivityType] = useState<'study' | 'exercise' | 'personal' | 'hobby' | 'other'>('study')
  const [errors, setErrors] = useState<Record<string, string>>({})

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    setErrors({})

    const result = await addActivity(formData)

    if (result?.error) {
      setErrors({ form: result.error })
      toast.error(result.error)
      setLoading(false)
    } else if (result?.success) {
      toast.success('Activity added successfully!')
      // Reset form
      const form = document.getElementById('timetable-form') as HTMLFormElement
      form?.reset()
      setActivityType('study')
      router.refresh()
      setLoading(false)
    }
  }

  return (
    <form id="timetable-form" action={handleSubmit} className="space-y-4">
      {/* Activity Name */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Activity name *
        </label>
        <input
          type="text"
          name="subject"
          required
          className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
          placeholder="e.g., Mathematics, Gym, Lunch, Guitar practice"
        />
      </div>

      {/* Activity Type */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Activity type *
        </label>
        <Select
          name="type"
          defaultValue="study"
          onValueChange={(value) => setActivityType(value as any)}
          required
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="study">📚 Study</SelectItem>
            <SelectItem value="exercise">💪 Exercise</SelectItem>
            <SelectItem value="personal">🧘 Personal</SelectItem>
            <SelectItem value="hobby">🎨 Hobby</SelectItem>
            <SelectItem value="other">📌 Other</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Priority */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Priority (1-5) *
        </label>
        <select
          name="priority"
          required
          className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
        >
          <option value="1">1 - Lowest priority</option>
          <option value="2">2 - Low priority</option>
          <option value="3">3 - Medium priority</option>
          <option value="4">4 - High priority</option>
          <option value="5">5 - Highest priority</option>
        </select>
        <p className="mt-1 text-xs text-gray-500">
          {activityType === 'study' 
            ? 'Priority matters most for study activities. Higher priority tasks are protected during rescheduling.'
            : 'Priority helps Atlas understand what matters most to you.'}
        </p>
      </div>

      {/* Duration */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Duration (minutes) *
        </label>
        <input
          type="number"
          name="duration_minutes"
          required
          min="5"
          max="240"
          defaultValue="60"
          className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
        />
        <p className="mt-1 text-xs text-gray-500">Between 5 and 240 minutes</p>
      </div>

      {/* Preferred Time Slot */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Preferred time slot
        </label>
        <select
          name="preferred_time_slot"
          className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
        >
          <option value="">Not specified</option>
          <option value="morning">🌅 Morning</option>
          <option value="afternoon">☀️ Afternoon</option>
          <option value="evening">🌙 Evening</option>
        </select>
      </div>

      {/* Exam Date - only shown for study type */}
      {activityType === 'study' && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Exam date (optional)
          </label>
          <input
            type="date"
            name="exam_date"
            className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
          />
          <p className="mt-1 text-xs text-gray-500">
            Set an exam date to protect this subject from rescheduling
          </p>
        </div>
      )}

      {errors.form && (
        <div className="rounded-md bg-red-50 p-3 text-sm text-red-600">
          {errors.form}
        </div>
      )}

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? 'Adding...' : 'Add Activity'}
      </Button>
    </form>
  )
}