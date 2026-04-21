export type TimeRange = {
  start_time: string  // format: "HH:MM:SS" or "HH:MM"
  end_time: string
}

export type Activity = {
  id: string
  name: string
  start_time: string
  end_time: string
}

export type Break = {
  id: string
  name: string
  start_time: string
  end_time: string
  day_of_week: string
}

// Convert time string to minutes since midnight for easier comparison
export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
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
  
  // Overlap condition: start1 < end2 AND end1 > start2
  return start1Min < end2Min && end1Min > start2Min
}

// Get conflict message for an overlapping item
export function getConflictMessage(
  conflictingItem: { name: string; start_time: string; end_time: string }
): string {
  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number)
    const period = hours >= 12 ? 'PM' : 'AM'
    const displayHour = hours % 12 || 12
    return `${displayHour}:${minutes.toString().padStart(2, '0')} ${period}`
  }
  
  return `Conflicts with "${conflictingItem.name}" (${formatTime(conflictingItem.start_time)} - ${formatTime(conflictingItem.end_time)})`
}

// Check if a new activity overlaps with existing activities or breaks
export function checkOverlap(
  newStart: string,
  newEnd: string,
  existingActivities: Activity[],
  breaks: Break[]
): { hasOverlap: boolean; conflictMessage: string | null } {
  // Check against existing activities
  for (const activity of existingActivities) {
    if (doOverlap(newStart, newEnd, activity.start_time, activity.end_time)) {
      return {
        hasOverlap: true,
        conflictMessage: getConflictMessage(activity),
      }
    }
  }
  
  // Check against breaks
  for (const breakItem of breaks) {
    if (doOverlap(newStart, newEnd, breakItem.start_time, breakItem.end_time)) {
      return {
        hasOverlap: true,
        conflictMessage: getConflictMessage(breakItem),
      }
    }
  }
  
  return { hasOverlap: false, conflictMessage: null }
}

// Validate time range (end must be after start)
export function isValidTimeRange(start: string, end: string): boolean {
  return timeToMinutes(end) > timeToMinutes(start)
}

// Validate time is within day window
export function isWithinDayWindow(
  time: string,
  dayStart: string,
  dayEnd: string
): boolean {
  const timeMin = timeToMinutes(time)
  const startMin = timeToMinutes(dayStart)
  const endMin = timeToMinutes(dayEnd)
  
  return timeMin >= startMin && timeMin <= endMin
}

// Calculate duration in minutes between two times
export function calculateDuration(start: string, end: string): number {
  return timeToMinutes(end) - timeToMinutes(start)
}

// Format duration for display
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  
  if (hours === 0) {
    return `${mins}min`
  } else if (mins === 0) {
    return `${hours}h`
  } else {
    return `${hours}h ${mins}min`
  }
}

// Format time for display (12-hour format)
export function formatTimeDisplay(time: string): string {
  const [hours, minutes] = time.split(':').map(Number)
  const period = hours >= 12 ? 'PM' : 'AM'
  const displayHour = hours % 12 || 12
  return `${displayHour}:${minutes.toString().padStart(2, '0')} ${period}`
}