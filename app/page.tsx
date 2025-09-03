'use client'

import { useState, useEffect } from 'react'
import RegionSelector from '../components/RegionSelector'
import SchoolTypeSelector from '../components/SchoolTypeSelector'
import TaskStatus from '../components/TaskStatus'
import TaskHistory from '../components/TaskHistory'
import StatsCard from '../components/StatsCard'

const API_BASE = 'http://localhost:5000/api'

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

interface GlobalStats {
  total_extractions: number
  active_extractions: number
  total_schools_found: number
  schools_with_email: number
  schools_with_phone: number
  regions_processed: number
}

export default function HomePage() {
  const [selectedRegions, setSelectedRegions] = useState<string[]>(['Auvergne-Rhône-Alpes'])
  const [selectedSchoolTypes, setSelectedSchoolTypes] = useState<string[]>(['primary'])
  const [exportFormat, setExportFormat] = useState<'csv' | 'excel'>('csv')
  const [currentTask, setCurrentTask] = useState<Task | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [stats, setStats] = useState<GlobalStats | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  // Récupérer les statistiques globales
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch(`${API_BASE}/stats`)
        if (response.ok) {
          const data = await response.json()
          setStats(data)
        }
      } catch (error) {
        console.error('Erreur lors de la récupération des stats:', error)
      }
    }

    fetchStats()
    const interval = setInterval(fetchStats, 30000) // Actualiser toutes les 30s
    return () => clearInterval(interval)
  }, [])

  // Récupérer l'historique des tâches
  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const response = await fetch(`${API_BASE}/tasks`)
        if (response.ok) {
          const data = await response.json()
          setTasks(data.tasks)
        }
      } catch (error) {
        console.error('Erreur lors de la récupération des tâches:', error)
      }
    }

    fetchTasks()
  }, [currentTask])

  // Polling pour les tâches actives
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null

    if (currentTask && (currentTask.status === 'pending' || currentTask.status === 'running')) {
      interval = setInterval(async () => {
        try {
          const response = await fetch(`${API_BASE}/tasks/${currentTask.id}`)
          if (response.ok) {
            const updatedTask = await response.json()
            setCurrentTask(updatedTask)

            if (updatedTask.status === 'completed' || updatedTask.status === 'error') {
              setIsLoading(false)
            }
          }
        } catch (error) {
          console.error('Erreur lors du polling:', error)
        }
      }, 2000)
    }

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [currentTask])

  const startExtraction = async () => {
    if (selectedRegions.length === 0) {
      alert('Veuillez sélectionner au moins une région')
      return
    }

    if (selectedSchoolTypes.length === 0) {
      alert('Veuillez sélectionner au moins un type d\'établissement')
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch(`${API_BASE}/extract`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          regions: selectedRegions,
          school_types: selectedSchoolTypes,
          format: exportFormat
        })
      })

      if (response.ok) {
        const data = await response.json()
        
        // Récupérer immédiatement le statut de la tâche
        const taskResponse = await fetch(`${API_BASE}/tasks/${data.task_id}`)
        if (taskResponse.ok) {
          const task = await taskResponse.json()
          setCurrentTask(task)
        }
      } else {
        const error = await response.json()
        alert(`Erreur: ${error.error}`)
        setIsLoading(false)
      }
    } catch (error) {
      console.error('Erreur lors du démarrage:', error)
      alert('Erreur de connexion au serveur')
      setIsLoading(false)
    }
  }

  const downloadFile = async (taskId: string) => {
    try {
      const response = await fetch(`${API_BASE}/download/${taskId}`)
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.style.display = 'none'
        a.href = url
        
        // Déterminer le nom de fichier
        const contentDisposition = response.headers.get('content-disposition')
        let filename = 'ecoles_primaires'
        if (contentDisposition) {
          const filenameMatch = contentDisposition.match(/filename="(.+)"/)
          if (filenameMatch) {
            filename = filenameMatch[1]
          }
        }
        
        a.download = filename
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      } else {
        const error = await response.json()
        alert(`Erreur de téléchargement: ${error.error}`)
      }
    } catch (error) {
      console.error('Erreur lors du téléchargement:', error)
      alert('Erreur de téléchargement')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      {/* Header héroïque moderne */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-700">
        <div className="absolute inset-0 bg-black opacity-10"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="text-center">
            <h1 className="text-4xl lg:text-6xl font-extrabold text-white mb-4">
              🏫 Extracteur d'Établissements
            </h1>
            <p className="text-xl lg:text-2xl text-blue-100 mb-6 max-w-3xl mx-auto">
              La solution complète pour récupérer les contacts de tous les établissements scolaires français
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <div className="flex items-center space-x-2 bg-white/20 backdrop-blur-sm rounded-full px-4 py-2">
                <span className="text-white">⚡</span>
                <span className="text-white font-medium">Extraction rapide</span>
              </div>
              <div className="flex items-center space-x-2 bg-white/20 backdrop-blur-sm rounded-full px-4 py-2">
                <span className="text-white">📊</span>
                <span className="text-white font-medium">Données complètes</span>
              </div>
              <div className="flex items-center space-x-2 bg-white/20 backdrop-blur-sm rounded-full px-4 py-2">
                <span className="text-white">🎯</span>
                <span className="text-white font-medium">Ciblage précis</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Statistiques globales en cartes modernes */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-12 -mt-8 relative z-10">
            <StatsCard 
              title="Extractions totales" 
              value={stats.total_extractions} 
              icon="📊" 
              color="blue"
            />
            <StatsCard 
              title="En cours" 
              value={stats.active_extractions} 
              icon="⚡" 
              color="yellow"
            />
            <StatsCard 
              title="Établissements trouvés" 
              value={stats.total_schools_found} 
              icon="🏫" 
              color="green"
            />
            <StatsCard 
              title="Avec email" 
              value={stats.schools_with_email} 
              icon="📧" 
              color="purple"
            />
            <StatsCard 
              title="Avec téléphone" 
              value={stats.schools_with_phone} 
              icon="📞" 
              color="indigo"
            />
            <StatsCard 
              title="Régions traitées" 
              value={stats.regions_processed} 
              icon="📍" 
              color="pink"
            />
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
          {/* Panel de configuration - Plus large et moderne */}
          <div className="xl:col-span-8">
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
              {/* Header avec gradient subtil */}
              <div className="bg-gradient-to-r from-gray-50 to-blue-50 border-b border-gray-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-1">
                      Configuration de l'extraction
                    </h2>
                    <p className="text-gray-600">
                      Personnalisez votre recherche d'établissements scolaires
                    </p>
                  </div>
                  <div className="hidden lg:block">
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center text-white text-2xl">
                      ⚙️
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 lg:p-8 space-y-8">
                {/* Sélection des régions */}
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6">
                  <RegionSelector 
                    selectedRegions={selectedRegions}
                    onRegionsChange={setSelectedRegions}
                  />
                </div>

                {/* Sélection des types d'établissements */}
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-6">
                  <SchoolTypeSelector
                    selectedTypes={selectedSchoolTypes}
                    onTypesChange={setSelectedSchoolTypes}
                  />
                </div>

                {/* Section Export et Lancement */}
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <span className="mr-2">📁</span>
                    Export et lancement
                  </h3>

                  {/* Format d'export moderne */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <button
                      onClick={() => setExportFormat('csv')}
                      className={`p-4 rounded-xl border-2 transition-all duration-200 ${
                        exportFormat === 'csv' 
                          ? 'border-green-500 bg-green-50 shadow-lg transform scale-105' 
                          : 'border-gray-200 bg-white hover:border-green-300 hover:shadow-md'
                      }`}
                    >
                      <div className="text-center">
                        <div className="text-3xl mb-2">📊</div>
                        <div className="font-bold text-lg text-gray-900">CSV</div>
                        <div className="text-sm text-gray-600">Compatible Excel, Google Sheets</div>
        </div>
                    </button>
                    
                    <button
                      onClick={() => setExportFormat('excel')}
                      className={`p-4 rounded-xl border-2 transition-all duration-200 ${
                        exportFormat === 'excel' 
                          ? 'border-green-500 bg-green-50 shadow-lg transform scale-105' 
                          : 'border-gray-200 bg-white hover:border-green-300 hover:shadow-md'
                      }`}
                    >
                      <div className="text-center">
                        <div className="text-3xl mb-2">📈</div>
                        <div className="font-bold text-lg text-gray-900">Excel</div>
                        <div className="text-sm text-gray-600">Fichier .xlsx natif</div>
                      </div>
                    </button>
                  </div>

                  {/* Validation et informations */}
                  {(selectedRegions.length === 0 || selectedSchoolTypes.length === 0) && (
                    <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
                      <div className="flex">
                        <div className="flex-shrink-0">
                          <svg className="h-5 w-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                        </div>
                        <div className="ml-3">
                          <p className="text-sm text-yellow-700">
                            <strong>Configuration incomplète :</strong>
                            {selectedRegions.length === 0 && " Sélectionnez au moins une région."}
                            {selectedSchoolTypes.length === 0 && " Choisissez au moins un type d'établissement."}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Aperçu de la configuration */}
                  {selectedRegions.length > 0 && selectedSchoolTypes.length > 0 && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                      <h4 className="font-medium text-blue-900 mb-2">📋 Aperçu de votre extraction :</h4>
                      <div className="text-sm text-blue-800 space-y-1">
                        <div>• <strong>{selectedRegions.length}</strong> région{selectedRegions.length > 1 ? 's' : ''} sélectionnée{selectedRegions.length > 1 ? 's' : ''}</div>
                        <div>• <strong>{selectedSchoolTypes.length}</strong> type{selectedSchoolTypes.length > 1 ? 's' : ''} d'établissement{selectedSchoolTypes.length > 1 ? 's' : ''}</div>
                        <div>• Format de sortie : <strong>{exportFormat.toUpperCase()}</strong></div>
                      </div>
                    </div>
                  )}

                  {/* Bouton de lancement spectaculaire */}
                  <button
                    onClick={startExtraction}
                    disabled={isLoading || selectedRegions.length === 0 || selectedSchoolTypes.length === 0}
                    className={`
                      w-full py-4 px-6 rounded-xl font-bold text-lg transition-all duration-300 transform
                      ${isLoading || selectedRegions.length === 0 || selectedSchoolTypes.length === 0
                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        : 'bg-gradient-to-r from-green-600 via-emerald-600 to-teal-600 hover:from-green-700 hover:via-emerald-700 hover:to-teal-700 text-white shadow-xl hover:shadow-2xl hover:scale-105'
                      }
                    `}
                  >
                    {isLoading ? (
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white mr-3"></div>
                        Extraction en cours...
                      </div>
                    ) : (
                      <div className="flex items-center justify-center">
                        <span className="mr-3 text-2xl">🚀</span>
                        Lancer l'extraction
                      </div>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Panel de suivi - Sidebar moderne */}
          <div className="xl:col-span-4 space-y-6">
            {/* Tâche actuelle avec design amélioré */}
            {currentTask && (
              <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-4">
                  <h3 className="text-lg font-bold text-white">📊 Extraction en cours</h3>
                </div>
                <div className="p-6">
                  <TaskStatus 
                    task={currentTask} 
                    onDownload={() => downloadFile(currentTask.id)}
                  />
                </div>
              </div>
            )}

            {/* Historique avec design moderne */}
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-4">
                <h3 className="text-lg font-bold text-white">📚 Historique des extractions</h3>
              </div>
              <div className="p-6">
                <TaskHistory 
                  tasks={tasks} 
                  onDownload={downloadFile}
                />
              </div>
            </div>

            {/* Tips et aide */}
            <div className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-2xl border border-yellow-200 p-6">
              <h4 className="font-bold text-gray-900 mb-3 flex items-center">
                <span className="mr-2">💡</span>
                Conseils d'utilisation
              </h4>
              <ul className="text-sm text-gray-700 space-y-2">
                <li className="flex items-start">
                  <span className="mr-2">🎯</span>
                  Commencez par une région pour tester
                </li>
                <li className="flex items-start">
                  <span className="mr-2">📧</span>
                  Les emails sont automatiquement validés
                </li>
                <li className="flex items-start">
                  <span className="mr-2">📱</span>
                  Les numéros sont formatés pour les campagnes
                </li>
                <li className="flex items-start">
                  <span className="mr-2">⚡</span>
                  Les extractions se font en arrière-plan
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
