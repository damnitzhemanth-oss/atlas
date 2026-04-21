'use client'

import { addBreak, deleteBreak } from '@/lib/actions/breaks'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import BreakCard from './BreakCard'

interface BreaksFormProps {
  initialBreaks: any[]
  onRefresh: () => void
}

export default function BreaksForm({ initialBreaks, onRefresh }: BreaksFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [breaks, setBreaks] = useState(initialBreaks)
  const [name, setName] = useState('')
  const [startTime, setStartTime] = useState('12:00')
  const [endTime, setEndTime] = useState('13:00')
  const [dayOfWeek, setDayOfWeek] = useState('all')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const formData = new FormData()
    formData.append('name', name)
    formData.append('start_time', startTime)
    formData.append('end_time', endTime)
    formData.append('day_of_week', dayOfWeek)

    const result = await addBreak(formData)

    if (result?.error) {
      toast.error(result.error)
    } else {
      toast.success('Break added!')
      setName('')
      setStartTime('12:00')
      setEndTime('13:00')
      setDayOfWeek('all')
      onRefresh()  // Call refresh
      router.refresh()
    }
    setLoading(false)
  }

  const handleDelete = async (breakId: string, breakName: string) => {
    if (!confirm(`Delete "${breakName}" break?`)) return
    
    const result = await deleteBreak(breakId)
    
    if (result?.error) {
      toast.error(result.error)
    } else {
      toast.success(`Deleted: ${breakName}`)
      onRefresh()  // Call refresh
      router.refresh()
    }
  }

  return (
    <div className="space-y-6">
      {/* Add Break Form */}
      <form onSubmit={handleSubmit} className="space-y-4 p-4 bg-gray-50 rounded-lg">
        <h3 className="font-medium text-gray-900">Add a new break</h3>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Break name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="e.g., Lunch, Prayer, Nap"
            className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start time
            </label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
              className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End time
            </label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
              className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Applies to
          </label>
          <select
            value={dayOfWeek}
            onChange={(e) => setDayOfWeek(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
          >
            <option value="all">Every day</option>
            <option value="weekdays">Weekdays (Monday - Friday)</option>
            <option value="weekends">Weekends (Saturday - Sunday)</option>
            <option value="mon">Mondays only</option>
            <option value="tue">Tuesdays only</option>
            <option value="wed">Wednesdays only</option>
            <option value="thu">Thursdays only</option>
            <option value="fri">Fridays only</option>
            <option value="sat">Saturdays only</option>
            <option value="sun">Sundays only</option>
          </select>
        </div>

        <Button type="submit" disabled={loading}>
          {loading ? 'Adding...' : '+ Add Break'}
        </Button>
      </form>

      {/* Breaks List */}
      {breaks.length > 0 ? (
        <div className="space-y-3">
          <h3 className="font-medium text-gray-900">Your breaks</h3>
          {breaks.map((breakItem) => (
            <BreakCard 
              key={breakItem.id} 
              breakItem={breakItem} 
              onDelete={() => handleDelete(breakItem.id, breakItem.name)}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg">
          No breaks added yet. Add your first break above.
        </div>
      )}
    </div>
  )
}