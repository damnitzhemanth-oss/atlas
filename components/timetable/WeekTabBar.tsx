'use client'

import { Copy, Check } from 'lucide-react'

interface WeekTabBarProps {
  activeTab: string
  onTabChange: (tab: string) => void
  activityCounts: Record<string, number>
  copiedFromDay: string | null
  onCopyDay: (day: string) => void
  onPasteDay: (day: string) => void
  isPasting: boolean
}

const tabs = [
  { id: 'mon', label: 'Mon' },
  { id: 'tue', label: 'Tue' },
  { id: 'wed', label: 'Wed' },
  { id: 'thu', label: 'Thu' },
  { id: 'fri', label: 'Fri' },
  { id: 'sat', label: 'Sat' },
  { id: 'sun', label: 'Sun' },
  { id: 'holiday', label: '🏖️' },
]

export default function WeekTabBar({
  activeTab,
  onTabChange,
  activityCounts,
  copiedFromDay,
  onCopyDay,
  onPasteDay,
  isPasting,
}: WeekTabBarProps) {
  const getTabLabel = (tab: { id: string; label: string }) => {
    if (tab.id === 'holiday') return tab.label
    const count = activityCounts[tab.id] || 0
    return `${tab.label} (${count})`
  }

  return (
    <div className="border-b border-gray-200">
      <div className="flex overflow-x-auto">
        {tabs.map((tab) => (
          <div key={tab.id} className="relative">
            <button
              onClick={() => onTabChange(tab.id)}
              className={`px-4 py-3 text-sm font-medium whitespace-nowrap transition-all ${
                activeTab === tab.id
                  ? 'border-b-2 border-blue-500 text-blue-600'
                  : 'text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {getTabLabel(tab)}
            </button>
          </div>
        ))}
      </div>
      
      {/* Copy/Paste Bar - only show when a day is selected */}
      <div className="flex justify-end py-2 px-1 border-t border-gray-100 bg-gray-50">
        <div className="flex gap-2">
          {/* Copy button for current active tab */}
          <button
            onClick={() => onCopyDay(activeTab)}
            className="text-xs flex items-center gap-1 px-2 py-1 rounded bg-white border border-gray-300 hover:bg-gray-100 transition-colors"
          >
            <Copy className="h-3 w-3" />
            Copy {activeTab === 'holiday' ? 'Holiday' : activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
          </button>
          
          {/* Paste button - show if something is copied and active tab is different from copied source */}
          {copiedFromDay && copiedFromDay !== activeTab && (
            <button
              onClick={() => onPasteDay(activeTab)}
              disabled={isPasting}
              className="text-xs flex items-center gap-1 px-2 py-1 rounded bg-green-50 border border-green-300 text-green-700 hover:bg-green-100 transition-colors"
            >
              <Check className="h-3 w-3" />
              Paste from {copiedFromDay === 'holiday' ? 'Holiday' : copiedFromDay.charAt(0).toUpperCase() + copiedFromDay.slice(1)}
            </button>
          )}
          
          {/* Indicator showing what's copied */}
          {copiedFromDay && (
            <span className="text-xs text-gray-500 flex items-center">
              Copied: {copiedFromDay === 'holiday' ? 'Holiday' : copiedFromDay.charAt(0).toUpperCase() + copiedFromDay.slice(1)}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}