import { LucideIcon } from 'lucide-react'

interface StatsCardProps {
  title: string
  value: string
  change?: string
  icon: LucideIcon
  trend?: 'up' | 'down' | 'neutral'
  color: 'blue' | 'green' | 'red' | 'purple'
}

const colorClasses = {
  blue: 'bg-blue-50 text-blue-600',
  green: 'bg-green-50 text-green-600',
  red: 'bg-red-50 text-red-600',
  purple: 'bg-purple-50 text-purple-600',
}

export default function StatsCard({ title, value, change, icon: Icon, trend, color }: StatsCardProps) {
  return (
    <div className="rounded-xl bg-white p-4 sm:p-6 shadow-sm transition hover:shadow-md">
      <div className="flex items-center justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs sm:text-sm font-medium text-gray-600">{title}</p>
          <p className="mt-1 sm:mt-2 text-xl sm:text-3xl font-bold text-gray-900 truncate">{value}</p>
          {change && (
            <p className={`mt-1 sm:mt-2 text-xs sm:text-sm ${
              trend === 'up' ? 'text-green-600' : 
              trend === 'down' ? 'text-red-600' : 
              'text-gray-600'
            }`}>
              {change}
            </p>
          )}
        </div>
        <div className={`rounded-full p-2 sm:p-3 flex-shrink-0 ${colorClasses[color]}`}>
          <Icon className="h-4 w-4 sm:h-6 sm:w-6" />
        </div>
      </div>
    </div>
  )
}

