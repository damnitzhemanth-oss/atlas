import { Timetable } from '@/lib/supabase/types'

export type TimeSlot = {
  startHour: number
  startMinute: number
  endHour: number
  endMinute: number
}

export type Break = {
  id: string
  name: string
  start_time: string
  end_time: string
  day_of_week: string
}

export type GeneratedSession = {
  timetable_id: string
  subject: string
  type: Timetable['type']
  priority: number
  duration_minutes: number
  original_start_time: string | null
  scheduled_time: string // HH:MM:SS format
  end_time: string // HH:MM:SS format
  overflow: boolean
}

// Convert time string to minutes since midnight
export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

// Convert minutes to time string (HH:MM:00)
export function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:00`
}

// Check if two time ranges overlap
export function doOverlap(
  start1: string,
  end1: string,
  start2: string,
  end2: string
): boolean {
  const start1Min = timeToMinutes(start1)
  const end1Min = timeToMinutes(end1)
  const start2Min = timeToMinutes(start2)
  const end2Min = timeToMinutes(end2)
  
  return start1Min < end2Min && end1Min > start2Min
}

// Check if a time is within a range
export function isWithinRange(time: string, start: string, end: string): boolean {
  const timeMin = timeToMinutes(time)
  const startMin = timeToMinutes(start)
  const endMin = timeToMinutes(end)
  return timeMin >= startMin && timeMin < endMin
}

// Get breaks that apply to a specific day
export function getBreaksForDay(breaks: Break[], dayOfWeek: string): Break[] {
  return breaks.filter(b => {
    if (b.day_of_week === 'all') return true
    if (b.day_of_week === 'weekdays' && !['sat', 'sun'].includes(dayOfWeek)) return true
    if (b.day_of_week === 'weekends' && ['sat', 'sun'].includes(dayOfWeek)) return true
    if (b.day_of_week === dayOfWeek) return true
    return false
  })
}

// Get available time slots after removing breaks
export function getAvailableSlots(
  startTime: string,
  endTime: string,
  breaks: Break[]
): { start: string; end: string }[] {
  const slots: { start: string; end: string }[] = []
  let currentStart = startTime
  
  // Sort breaks by start time
  const sortedBreaks = [...breaks].sort((a, b) => 
    timeToMinutes(a.start_time) - timeToMinutes(b.start_time)
  )
  
  for (const breakItem of sortedBreaks) {
    const breakStart = breakItem.start_time
    const breakEnd = breakItem.end_time
    
    // Add slot before this break if it exists
    if (timeToMinutes(currentStart) < timeToMinutes(breakStart)) {
      slots.push({
        start: currentStart,
        end: breakStart,
      })
    }
    
    // Move current start to after the break
    if (timeToMinutes(breakEnd) > timeToMinutes(currentStart)) {
      currentStart = breakEnd
    }
  }
  
  // Add final slot after last break
  if (timeToMinutes(currentStart) < timeToMinutes(endTime)) {
    slots.push({
      start: currentStart,
      end: endTime,
    })
  }
  
  return slots
}

// Find the best slot for an activity
export function findBestSlot(
  activityStartTime: string,
  durationMinutes: number,
  availableSlots: { start: string; end: string }[],
  scheduledSessions: { start_time: string; end_time: string }[]
): { slot: { start: string; end: string } | null; startTime: string | null } {
  // Calculate end time from start and duration
  const calculateEndTime = (start: string, duration: number): string => {
    const startMin = timeToMinutes(start)
    return minutesToTime(startMin + duration)
  }
  
  // Check if a specific time slot is available (not overlapping with scheduled sessions)
  const isSlotAvailable = (start: string, end: string): boolean => {
    for (const session of scheduledSessions) {
      if (doOverlap(start, end, session.start_time, session.end_time)) {
        return false
      }
    }
    return true
  }
  
  // Try to place at original time first
  const originalEnd = calculateEndTime(activityStartTime, durationMinutes)
  
  for (const slot of availableSlots) {
    if (timeToMinutes(activityStartTime) >= timeToMinutes(slot.start) &&
        timeToMinutes(originalEnd) <= timeToMinutes(slot.end) &&
        isSlotAvailable(activityStartTime, originalEnd)) {
      return { slot, startTime: activityStartTime }
    }
  }
  
  // Find next available slot
  for (const slot of availableSlots) {
    let candidateStart = slot.start
    const slotEnd = slot.end
    const slotStartMin = timeToMinutes(slot.start)
    const slotEndMin = timeToMinutes(slot.end)
    
    // Try to find a time within this slot
    let candidateStartMin = timeToMinutes(candidateStart)
    
    while (candidateStartMin + durationMinutes <= slotEndMin) {
      const candidateEnd = minutesToTime(candidateStartMin + durationMinutes)
      const candidateStartTime = minutesToTime(candidateStartMin)
      
      if (isSlotAvailable(candidateStartTime, candidateEnd)) {
        return { slot, startTime: candidateStartTime }
      }
      
      // Move forward by 5 minutes
      candidateStartMin += 5
    }
  }
  
  return { slot: null, startTime: null }
}

// Helper function to calculate exam priority
function getExamPriority(activity: Timetable): number {
  if (activity.type !== 'study' || !activity.exam_date) return 999
  
  const today = new Date()
  const examDate = new Date(activity.exam_date)
  const daysLeft = Math.ceil((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  
  if (daysLeft < 0) return 999
  if (daysLeft <= 3) return 1
  if (daysLeft <= 7) return 2
  return 3 + daysLeft
}

// Main plan generator function
export function generatePlan(
  activities: Timetable[],
  dayOfWeek: string,
  userStartTime: string,
  userEndTime: string,
  breaks: Break[],
  actualStartTime?: string,
  actualEndTime?: string,
  completedSessions: { timetable_id: string }[] = []
): GeneratedSession[] {
  // Use actual times if provided, otherwise use user settings
  const startTime = actualStartTime || userStartTime
  const endTime = actualEndTime || userEndTime
  
  // Filter activities for today
  let todayActivities = activities.filter(a => a.day_of_week === dayOfWeek)
  
  // Filter out completed activities (can't reschedule completed ones)
  const completedActivityIds = new Set(completedSessions.map(s => s.timetable_id))
  todayActivities = todayActivities.filter(a => !completedActivityIds.has(a.id))
  
  // FIXED: Keep ALL activities - they will be rescheduled starting from startTime
  // No longer dropping activities that ended before startTime
  const validActivities: Timetable[] = [...todayActivities]
  
  if (validActivities.length === 0) {
    return []
  }
  
  // Get breaks that apply today
  const applicableBreaks = getBreaksForDay(breaks, dayOfWeek)
  
  // Filter breaks that are within our time window
  const filteredBreaks = applicableBreaks.filter(b => {
    const breakStart = timeToMinutes(b.start_time)
    const breakEnd = timeToMinutes(b.end_time)
    const windowStart = timeToMinutes(startTime)
    const windowEnd = timeToMinutes(endTime)
    return breakEnd > windowStart && breakStart < windowEnd
  })
  
  // Get available slots
  const availableSlots = getAvailableSlots(startTime, endTime, filteredBreaks)
  
  if (availableSlots.length === 0) {
    // No available time slots - all activities overflow
    return validActivities.map(activity => ({
      timetable_id: activity.id,
      subject: activity.subject,
      type: activity.type,
      priority: activity.priority,
      duration_minutes: activity.duration_minutes,
      original_start_time: activity.start_time,
      scheduled_time: '00:00:00',
      end_time: '00:00:00',
      overflow: true,
    }))
  }
  
  // Sort activities by priority (exam proximity, then priority, then original time)
  const sortedActivities = [...validActivities].sort((a, b) => {
    // Study with exam gets highest priority
    const aExamPriority = getExamPriority(a)
    const bExamPriority = getExamPriority(b)
    
    if (aExamPriority !== bExamPriority) {
      return aExamPriority - bExamPriority
    }
    
    // Then by priority (higher first)
    if (a.priority !== b.priority) {
      return b.priority - a.priority
    }
    
    // Then by original start time (earlier first)
    return timeToMinutes(a.start_time!) - timeToMinutes(b.start_time!)
  })
  
  const scheduledSessions: { start_time: string; end_time: string; timetable_id: string }[] = []
  const generatedSessions: GeneratedSession[] = []
  
  // Helper to calculate end time
  const calculateEndTime = (start: string, duration: number): string => {
    const startMin = timeToMinutes(start)
    return minutesToTime(startMin + duration)
  }
  
  // Helper to check if a candidate time slot is available
  const isCandidateAvailable = (start: string, end: string): boolean => {
    for (const session of scheduledSessions) {
      if (doOverlap(start, end, session.start_time, session.end_time)) {
        return false
      }
    }
    return true
  }
  
  for (const activity of sortedActivities) {
    const duration = activity.duration_minutes
    const originalStart = activity.start_time!
    const originalEnd = calculateEndTime(originalStart, duration)
    let placed = false
    
    // Check if original time is valid
    let originalValid = true
    
    // Check if within window
    if (timeToMinutes(originalStart) < timeToMinutes(startTime) ||
        timeToMinutes(originalEnd) > timeToMinutes(endTime)) {
      originalValid = false
    }
    
    // Check if overlaps with breaks
    for (const breakItem of filteredBreaks) {
      if (doOverlap(originalStart, originalEnd, breakItem.start_time, breakItem.end_time)) {
        originalValid = false
        break
      }
    }
    
    // Check if overlaps with already scheduled sessions
    if (originalValid && !isCandidateAvailable(originalStart, originalEnd)) {
      originalValid = false
    }
    
    if (originalValid) {
      // Place at original time
      generatedSessions.push({
        timetable_id: activity.id,
        subject: activity.subject,
        type: activity.type,
        priority: activity.priority,
        duration_minutes: duration,
        original_start_time: activity.start_time,
        scheduled_time: originalStart,
        end_time: originalEnd,
        overflow: false,
      })
      scheduledSessions.push({
        start_time: originalStart,
        end_time: originalEnd,
        timetable_id: activity.id,
      })
      continue
    }
    
    // Find next available slot starting from startTime
    for (const slot of availableSlots) {
      let candidateStartMin = Math.max(timeToMinutes(slot.start), timeToMinutes(startTime))
      const slotEndMin = timeToMinutes(slot.end)
      
      while (candidateStartMin + duration <= slotEndMin) {
        const candidateStart = minutesToTime(candidateStartMin)
        const candidateEnd = minutesToTime(candidateStartMin + duration)
        
        if (isCandidateAvailable(candidateStart, candidateEnd)) {
          generatedSessions.push({
            timetable_id: activity.id,
            subject: activity.subject,
            type: activity.type,
            priority: activity.priority,
            duration_minutes: duration,
            original_start_time: activity.start_time,
            scheduled_time: candidateStart,
            end_time: candidateEnd,
            overflow: false,
          })
          scheduledSessions.push({
            start_time: candidateStart,
            end_time: candidateEnd,
            timetable_id: activity.id,
          })
          placed = true
          break
        }
        
        // Move forward by 5 minutes
        candidateStartMin += 5
      }
      
      if (placed) break
    }
    
    if (!placed) {
      // Overflow - couldn't fit anywhere in the day
      generatedSessions.push({
        timetable_id: activity.id,
        subject: activity.subject,
        type: activity.type,
        priority: activity.priority,
        duration_minutes: duration,
        original_start_time: activity.start_time,
        scheduled_time: '00:00:00',
        end_time: '00:00:00',
        overflow: true,
      })
    }
  }
  
  // Sort by scheduled time (overflow at the end)
  return generatedSessions.sort((a, b) => {
    if (a.overflow && !b.overflow) return 1
    if (!a.overflow && b.overflow) return -1
    return timeToMinutes(a.scheduled_time) - timeToMinutes(b.scheduled_time)
  })
}

// Helper to check if two dates are the same day
export function isSameDay(date1: Date, date2: Date): boolean {
  return date1.toDateString() === date2.toDateString()
}

// Helper to round time to nearest 5 minutes (using Math.round instead of Math.ceil)
export function roundToNearest5Minutes(time: string): string {
  let minutes = timeToMinutes(time)
  minutes = Math.round(minutes / 5) * 5
  return minutesToTime(minutes)
}