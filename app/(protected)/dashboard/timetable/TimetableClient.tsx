'use client'

import { useState, useMemo, useEffect } from 'react'
import { Timetable } from '@/lib/supabase/types'
import { deleteActivity } from '@/lib/actions/timetable'
import { copyDayActivities } from '@/lib/actions/timetable'
import WeekTabBar from '@/components/timetable/WeekTabBar'
import DayView from '@/components/timetable/DayView'
import ActivityFormModal from '@/components/timetable/ActivityFormModal'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

interface TimetableClientProps {
  initialActivities: Timetable[]
  breaks: any[]
  dayStartTime: string
  dayEndTime: string
}

export default function TimetableClient({
  initialActivities,
  breaks,
  dayStartTime,
  dayEndTime,
}: TimetableClientProps) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<string>('mon')
  const [activities, setActivities] = useState<Timetable[]>(initialActivities)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingActivity, setEditingActivity] = useState<Timetable | null>(null)
  const [copiedFromDay, setCopiedFromDay] = useState<string | null>(null)
  const [isPasting, setIsPasting] = useState(false)

  // Refresh activities when modal closes
  useEffect(() => {
    if (!modalOpen) {
      router.refresh()
    }
  }, [modalOpen, router])

  // Group activities by day
  const activitiesByDay = useMemo(() => {
    const grouped: Record<string, Timetable[]> = {
      mon: [], tue: [], wed: [], thu: [], fri: [], sat: [], sun: [], holiday: [],
    }
    
    for (const activity of activities) {
      const day = activity.day_of_week as string
      if (grouped[day]) {
        grouped[day].push(activity)
      }
    }
    
    // Sort each day's activities by start_time
    for (const day in grouped) {
      grouped[day].sort((a, b) => {
        if (!a.start_time || !b.start_time) return 0
        return a.start_time.localeCompare(b.start_time)
      })
    }
    
    return grouped
  }, [activities])

  // Get activity counts for tabs
  const activityCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const day of ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun', 'holiday']) {
      counts[day] = activitiesByDay[day]?.length || 0
    }
    return counts
  }, [activitiesByDay])

  const handleDeleteActivity = async (id: string) => {
    if (!confirm('Delete this activity? This cannot be undone.')) return
    
    const result = await deleteActivity(id)
    if (result?.error) {
      toast.error(result.error)
    } else {
      toast.success('Activity deleted')
      setActivities(prev => prev.filter(a => a.id !== id))
      router.refresh()
    }
  }

  const handleCopyDay = (day: string) => {
    setCopiedFromDay(day)
    toast.success(`Copied ${activitiesByDay[day]?.length || 0} activities from ${day}`)
  }

  const handlePasteDay = async (targetDay: string) => {
    if (!copiedFromDay) return
    
    setIsPasting(true)
    const result = await copyDayActivities(copiedFromDay, targetDay)
    
    if (result?.error) {
      toast.error(result.error)
    } else {
      toast.success(`Pasted ${result.copied} activities. ${result.skipped} skipped due to conflicts.`)
      router.refresh()
    }
    setIsPasting(false)
  }

  const currentDayActivities = activitiesByDay[activeTab] || []

  return (
    <>
      <WeekTabBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        activityCounts={activityCounts}
        copiedFromDay={copiedFromDay}
        onCopyDay={handleCopyDay}
        onPasteDay={handlePasteDay}
        isPasting={isPasting}
      />
      
      <div className="mt-6">
        <DayView
          dayOfWeek={activeTab}
          activities={currentDayActivities}
          onAddActivity={() => {
            setEditingActivity(null)
            setModalOpen(true)
          }}
          onEditActivity={(activity) => {
            setEditingActivity(activity)
            setModalOpen(true)
          }}
          onDeleteActivity={handleDeleteActivity}
        />
      </div>
      
      <ActivityFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditingActivity(null)
        }}
        editingActivity={editingActivity}
        dayOfWeek={activeTab}
        existingActivities={currentDayActivities}
        breaks={breaks}
        dayStartTime={dayStartTime}
        dayEndTime={dayEndTime}
      />
    </>
  )
}