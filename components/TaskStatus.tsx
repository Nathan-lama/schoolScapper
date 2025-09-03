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

interface TaskStatusProps {
  task: Task
  onDownload: () => void
}

export default function TaskStatus({ task, onDownload }: TaskStatusProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'text-yellow-600 bg-yellow-50'
      case 'running': return 'text-blue-600 bg-blue-50'
      case 'completed': return 'text-green-600 bg-green-50'
      case 'error': return 'text-red-600 bg-red-50'
      default: return 'text-gray-600 bg-gray-50'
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

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'En attente'
      case 'running': return 'En cours'
      case 'completed': return 'Terminé'
      case 'error': return 'Erreur'
      default: return 'Inconnu'
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-900">
          📊 Extraction en cours
        </h2>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(task.status)}`}>
          {getStatusIcon(task.status)} {getStatusText(task.status)}
        </span>
      </div>

      {/* Barre de progression */}
      <div className="mb-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-700">Progression</span>
          <span className="text-sm text-gray-500">{Math.round(task.progress)}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3">
          <div
            className={`h-3 rounded-full transition-all duration-300 ${
              task.status === 'error' ? 'bg-red-500' :
              task.status === 'completed' ? 'bg-green-500' : 'bg-blue-500'
            }`}
            style={{ width: `${Math.max(task.progress, 0)}%` }}
          ></div>
        </div>
      </div>

      {/* Message de statut */}
      <div className="mb-4">
        <p className="text-sm text-gray-600">{task.message}</p>
      </div>

      {/* Régions sélectionnées */}
      <div className="mb-4">
        <span className="text-sm font-medium text-gray-700 block mb-2">Régions sélectionnées:</span>
        <div className="flex flex-wrap gap-1">
          {task.regions.map(region => (
            <span
              key={region}
              className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded"
            >
              {region}
            </span>
          ))}
        </div>
      </div>

      {/* Erreur */}
      {task.error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
          <h4 className="text-sm font-medium text-red-800 mb-1">Erreur:</h4>
          <p className="text-sm text-red-700">{task.error}</p>
        </div>
      )}

      {/* Statistiques */}
      {task.status === 'completed' && task.statistics && Object.keys(task.statistics).length > 0 && (
        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-md">
          <h4 className="text-sm font-medium text-green-800 mb-3">📈 Résultats:</h4>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {Object.entries(task.statistics).map(([key, value]) => (
              <div key={key} className="text-center">
                <div className="text-lg font-bold text-green-700">{(value as number).toLocaleString()}</div>
                <div className="text-xs text-green-600">{key}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bouton de téléchargement */}
      {task.status === 'completed' && task.file_path && (
        <button
          onClick={onDownload}
          className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 flex items-center justify-center"
        >
          💾 Télécharger le fichier ({task.export_format.toUpperCase()})
        </button>
      )}
    </div>
  )
}
