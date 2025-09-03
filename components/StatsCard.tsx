'use client'

interface StatsCardProps {
  title: string
  value: number
  icon: string
  color: 'blue' | 'green' | 'yellow' | 'purple' | 'indigo' | 'pink'
}

export default function StatsCard({ title, value, icon, color }: StatsCardProps) {
  const getColorClasses = (color: string) => {
    switch (color) {
      case 'blue': return 'bg-blue-50 border-blue-200 text-blue-800'
      case 'green': return 'bg-green-50 border-green-200 text-green-800'
      case 'yellow': return 'bg-yellow-50 border-yellow-200 text-yellow-800'
      case 'purple': return 'bg-purple-50 border-purple-200 text-purple-800'
      case 'indigo': return 'bg-indigo-50 border-indigo-200 text-indigo-800'
      case 'pink': return 'bg-pink-50 border-pink-200 text-pink-800'
      default: return 'bg-gray-50 border-gray-200 text-gray-800'
    }
  }

  const getIconBgColor = (color: string) => {
    switch (color) {
      case 'blue': return 'bg-blue-100'
      case 'green': return 'bg-green-100'
      case 'yellow': return 'bg-yellow-100'
      case 'purple': return 'bg-purple-100'
      case 'indigo': return 'bg-indigo-100'
      case 'pink': return 'bg-pink-100'
      default: return 'bg-gray-100'
    }
  }

  return (
    <div className={`border rounded-lg p-4 ${getColorClasses(color)}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium opacity-80">{title}</p>
          <p className="text-2xl font-bold">{value.toLocaleString()}</p>
        </div>
        <div className={`p-3 rounded-full ${getIconBgColor(color)}`}>
          <span className="text-2xl">{icon}</span>
        </div>
      </div>
    </div>
  )
}
