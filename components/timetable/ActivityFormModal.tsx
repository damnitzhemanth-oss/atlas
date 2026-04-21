'use client'

import { useState, useEffect } from 'react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Timetable } from '@/lib/supabase/types'
import { addActivity, updateActivity } from '@/lib/actions/timetable'
import { checkOverlap, isValidTimeRange, isWithinDayWindow, formatTimeDisplay } from '@/lib/logic/overlapChecker'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

interface ActivityFormModalProps {
  open: boolean
  onClose: () => void
  editingActivity: Timetable | null
  dayOfWeek: string
  existingActivities: Timetable[]
  breaks: Array<{ id: string; name: string; start_time: string; end_time: string; day_of_week: string }>
  dayStartTime: string
  dayEndTime: string
  onRefresh: () => void  // ADD THIS
}

export default function ActivityFormModal({
  open,
  onClose,
  editingActivity,
  dayOfWeek,
  existingActivities,
  breaks,
  dayStartTime,
  dayEndTime,
  onRefresh,  // ADD THIS
}: ActivityFormModalProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  
  // Form state
  const [subject, setSubject] = useState('')
  const [type, setType] = useState<'study' | 'exercise' | 'personal' | 'hobby' | 'other'>('study')
  const [priority, setPriority] = useState('3')
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('10:00')
  const [examDate, setExamDate] = useState('')
  
  // Error state
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Reset form when modal opens/closes or editing activity changes
  useEffect(() => {
    if (open) {
      if (editingActivity) {
        setSubject(editingActivity.subject)
        setType(editingActivity.type)
        setPriority(editingActivity.priority.toString())
        setStartTime(editingActivity.start_time?.slice(0, 5) || '09:00')
        setEndTime(editingActivity.end_time?.slice(0, 5) || '10:00')
        setExamDate(editingActivity.exam_date?.split('T')[0] || '')
      } else {
        setSubject('')
        setType('study')
        setPriority('3')
        setStartTime('09:00')
        setEndTime('10:00')
        setExamDate('')
      }
      setErrors({})
    }
  }, [open, editingActivity])

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}
    
    if (!subject.trim()) {
      newErrors.subject = 'Activity name is required'
    }
    
    if (!startTime) {
      newErrors.startTime = 'Start time is required'
    }
    
    if (!endTime) {
      newErrors.endTime = 'End time is required'
    }
    
    if (startTime && endTime && !isValidTimeRange(startTime, endTime)) {
      newErrors.endTime = 'End time must be after start time'
    }
    
    if (startTime && !isWithinDayWindow(startTime, dayStartTime, dayEndTime)) {
      const confirmExtend = confirm(
        `This activity starts at ${formatTimeDisplay(startTime)} which is outside your day window (${formatTimeDisplay(dayStartTime)} - ${formatTimeDisplay(dayEndTime)}).\n\nDo you want to add it anyway?`
      )
      if (!confirmExtend) {
        newErrors.startTime = `Start time is outside your day window`
      }
    }
    
    // Check if end time is within day window - show warning instead of error
    if (endTime && !isWithinDayWindow(endTime, dayStartTime, dayEndTime)) {
      const confirmExtend = confirm(
        `This activity ends at ${formatTimeDisplay(endTime)} which is outside your day window (${formatTimeDisplay(dayStartTime)} - ${formatTimeDisplay(dayEndTime)}).\n\nDo you want to add it anyway?`
      )
      if (!confirmExtend) {
        newErrors.endTime = `End time is outside your day window`
      }
    }
    
    // Check overlaps with existing activities (exclude self when editing)
    if (startTime && endTime) {
      const activitiesToCheck = editingActivity
        ? existingActivities.filter(a => a.id !== editingActivity.id)
        : existingActivities
      
      const applicableBreaks = breaks.filter(b => 
        b.day_of_week === 'all' || b.day_of_week === dayOfWeek ||
        (b.day_of_week === 'weekdays' && !['sat', 'sun'].includes(dayOfWeek)) ||
        (b.day_of_week === 'weekends' && ['sat', 'sun'].includes(dayOfWeek))
      )
      
      const overlap = checkOverlap(
        startTime,
        endTime,
        activitiesToCheck.map(a => ({
          id: a.id,
          name: a.subject,
          start_time: a.start_time!,
          end_time: a.end_time!,
        })),
        applicableBreaks
      )
      
      if (overlap.hasOverlap && overlap.conflictMessage) {
        newErrors.overlap = overlap.conflictMessage
      }
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }
    
    setLoading(true)
    
    const formData = new FormData()
    formData.append('subject', subject)
    formData.append('type', type)
    formData.append('priority', priority)
    formData.append('day_of_week', dayOfWeek)
    formData.append('start_time', startTime)
    formData.append('end_time', endTime)
    if (examDate) formData.append('exam_date', examDate)
    
    let result
    if (editingActivity) {
      result = await updateActivity(editingActivity.id, formData)
    } else {
      result = await addActivity(formData)
    }
    
    if (result?.error) {
      toast.error(result.error)
      setErrors({ form: result.error })
    } else {
      toast.success(editingActivity ? 'Activity updated!' : 'Activity added!')
      onRefresh()  // ADD THIS - call refresh
      router.refresh()
      onClose()
    }
    
    setLoading(false)
  }

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{editingActivity ? 'Edit Activity' : 'Add Activity'}</SheetTitle>
          <SheetDescription>
            {editingActivity 
              ? 'Update the details of your activity.'
              : `Add a new activity to ${dayOfWeek.charAt(0).toUpperCase() + dayOfWeek.slice(1)}.`
            }
          </SheetDescription>
        </SheetHeader>
        
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {/* Activity Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Activity name *
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
              placeholder="e.g., Mathematics, Gym, Lunch"
            />
            {errors.subject && (
              <p className="mt-1 text-sm text-red-600">{errors.subject}</p>
            )}
          </div>
          
          {/* Activity Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Activity type *
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as any)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
            >
              <option value="study">📚 Study</option>
              <option value="exercise">💪 Exercise</option>
              <option value="personal">🧘 Personal</option>
              <option value="hobby">🎨 Hobby</option>
              <option value="other">📌 Other</option>
            </select>
          </div>
          
          {/* Time Range */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start time *
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
              />
              {errors.startTime && (
                <p className="mt-1 text-sm text-red-600">{errors.startTime}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                End time *
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
              />
              {errors.endTime && (
                <p className="mt-1 text-sm text-red-600">{errors.endTime}</p>
              )}
            </div>
          </div>
          
          {/* Priority */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Priority (1-5) *
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
            >
              <option value="1">1 - Lowest priority</option>
              <option value="2">2 - Low priority</option>
              <option value="3">3 - Medium priority</option>
              <option value="4">4 - High priority</option>
              <option value="5">5 - Highest priority</option>
            </select>
            <p className="mt-1 text-xs text-gray-500">
              {type === 'study' 
                ? 'Higher priority study tasks are protected during rescheduling.'
                : 'Priority helps Atlas understand what matters most to you.'}
            </p>
          </div>
          
          {/* Exam Date (study only) */}
          {type === 'study' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Exam date (optional)
              </label>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
              />
              <p className="mt-1 text-xs text-gray-500">
                Set an exam date to protect this subject from rescheduling.
              </p>
            </div>
          )}
          
          {/* Overlap Error */}
          {errors.overlap && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-600">
              {errors.overlap}
            </div>
          )}
          
          {/* Form Error */}
          {errors.form && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-600">
              {errors.form}
            </div>
          )}
          
          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? 'Saving...' : (editingActivity ? 'Update' : 'Add')}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  )
}