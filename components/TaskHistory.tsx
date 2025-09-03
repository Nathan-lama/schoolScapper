'use client'

interface Task {
  id: string
  status: 'pending' | 'running' | 'completed' | 'error'
  progress: number
  message: string
  regions: string[]
  export_format: string
  statistics: Record<string, any>
  file_path?: string
  error?: string
  created_at: string
}

interface TaskHistoryProps {
  tasks: Task[]
  onDownload: (taskId: string) => void
}

export default function TaskHistory({ tasks, onDownload }: TaskHistoryProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'text-yellow-600 bg-yellow-100'
      case 'running': return 'text-blue-600 bg-blue-100'
      case 'completed': return 'text-green-600 bg-green-100'
      case 'error': return 'text-red-600 bg-red-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return '⏳'
      case 'running': return '⚡'
      case 'completed': return '✅'
      case 'error': return '❌'
      default: return '❓'
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (tasks.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          📚 Historique des extractions
        </h2>
        <div className="text-center py-8">
          <div className="text-gray-400 text-4xl mb-2">📝</div>
          <p className="text-gray-500">Aucune extraction effectuée pour le moment</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">
        📚 Historique des extractions
      </h2>
      
      <div className="space-y-4 max-h-96 overflow-y-auto">
        {tasks.map(task => (
          <div
            key={task.id}
            className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                {/* En-tête de la tâche */}
                <div className="flex items-center gap-2 mb-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(task.status)}`}>
                    {getStatusIcon(task.status)}
                  </span>
                  <span className="text-sm text-gray-500">
                    {formatDate(task.created_at)}
                  </span>
                  <span className="text-xs text-gray-400 font-mono">
                    {task.id.substring(0, 8)}
                  </span>
                </div>

                {/* Régions */}
                <div className="mb-2">
                  <div className="flex flex-wrap gap-1">
                    {task.regions.slice(0, 2).map(region => (
                      <span
                        key={region}
                        className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded"
                      >
                        {region}
                      </span>
                    ))}
                    {task.regions.length > 2 && (
                      <span className="inline-block bg-gray-100 text-gray-500 text-xs px-2 py-1 rounded">
                        +{task.regions.length - 2}
                      </span>
                    )}
                  </div>
                </div>

                {/* Statistiques ou erreur */}
                {task.status === 'completed' && task.statistics && (
                  <div className="flex gap-4 text-xs text-gray-600 mb-2">
                    <span>🏫 {(task.statistics['Total écoles'] || 0).toLocaleString()} écoles</span>
                    <span>📧 {(task.statistics['Écoles avec email'] || 0).toLocaleString()} emails</span>
                    <span>📞 {(task.statistics['Écoles avec téléphone'] || 0).toLocaleString()} tél.</span>
                  </div>
                )}

                {task.status === 'error' && task.error && (
                  <p className="text-xs text-red-600 mb-2">{task.error}</p>
                )}

                {task.status === 'running' && (
                  <div className="mb-2">
                    <div className="w-full bg-gray-200 rounded-full h-1.5">
                      <div
                        className="bg-blue-500 h-1.5 rounded-full transition-all duration-300"
                        style={{ width: `${Math.max(task.progress, 0)}%` }}
                      ></div>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{task.message}</p>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="ml-4 flex flex-col gap-2">
                <span className="text-xs text-gray-500 uppercase">
                  {task.export_format}
                </span>
                
                {task.status === 'completed' && task.file_path && (
                  <button
                    onClick={() => onDownload(task.id)}
                    className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded transition duration-200"
                  >
                    💾 Télécharger
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
