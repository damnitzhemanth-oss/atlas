export type Timetable = {
  id: string
  user_id: string
  subject: string
  type: 'study' | 'exercise' | 'personal' | 'hobby' | 'other'
  priority: number
  duration_minutes: number
  preferred_time_slot: 'morning' | 'afternoon' | 'evening' | null
  day_of_week: 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun' | 'holiday' | null
  start_time: string | null
  end_time: string | null
  exam_date: string | null
  created_at: string
}

export type StudySession = {
  id: string
  user_id: string
  timetable_id: string | null
  scheduled_date: string
  scheduled_time: string
  completed: boolean
  actual_duration: number | null
  created_at: string
}

export type Disruption = {
  id: string
  user_id: string
  session_id: string | null
  reason: 'tired' | 'phone' | 'outing' | 'sick' | 'family' | 'other'
  time_lost_minutes: number
  day_remaining_minutes: number
  triggered_at: string
}

export type Habit = {
  id: string
  user_id: string
  streak_count: number
  last_active_date: string | null
  recovery_count: number
}

export type Analytics = {
  id: string
  user_id: string
  date: string
  consistency_pct: number | null
  recovery_score: number | null
  hours_studied: number | null
}

export type UserSettings = {
  id: string
  user_id: string
  day_start_time: string
  day_end_time: string
  created_at: string
}

export type Break = {
  id: string
  user_id: string
  name: string
  start_time: string
  end_time: string
  day_of_week: 'all' | 'weekdays' | 'weekends' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'
  created_at: string
}

// Insert types (for creating new records)
export type InsertTimetable = Omit<Timetable, 'id' | 'created_at'>
export type InsertStudySession = Omit<StudySession, 'id' | 'created_at'>
export type InsertDisruption = Omit<Disruption, 'id' | 'triggered_at'>
export type InsertHabit = Omit<Habit, 'id'>
export type InsertAnalytics = Omit<Analytics, 'id'>
export type InsertUserSettings = Omit<UserSettings, 'id' | 'created_at'>
export type InsertBreak = Omit<Break, 'id' | 'created_at'>