import { Timetable } from '@/lib/supabase/types'
import TimetableCard from './TimetableCard'

interface TimetableListProps {
  activities: Timetable[]
}

export default function TimetableList({ activities }: TimetableListProps) {
  if (activities.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">📋</div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Your timetable is empty</h3>
        <p className="text-gray-500">
          Add anything — subjects, gym, meals, hobbies. Atlas will build your day around it all.
        </p>
      </div>
    )
  }

  // Group activities by type in specific order
  const typeOrder = ['study', 'exercise', 'hobby', 'personal', 'other']
  const groupedActivities: Record<string, Timetable[]> = {}
  
  typeOrder.forEach(type => {
    groupedActivities[type] = activities.filter(a => a.type === type)
  })

  const typeLabels = {
    study: '📚 Study',
    exercise: '💪 Exercise & Sports',
    hobby: '🎨 Hobbies & Creative',
    personal: '🧘 Personal Care',
    other: '📌 Other Activities',
  }

  return (
    <div className="space-y-6">
      {typeOrder.map(type => {
        const typeActivities = groupedActivities[type]
        if (typeActivities.length === 0) return null
        
        return (
          <div key={type}>
            <h2 className="text-lg font-semibold text-gray-700 mb-3 pb-2 border-b">
              {typeLabels[type as keyof typeof typeLabels]}
            </h2>
            <div className="space-y-3">
              {typeActivities.map(activity => (
                <TimetableCard key={activity.id} activity={activity} />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}