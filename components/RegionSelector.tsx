'use client'

import { useState, useEffect } from 'react'

const API_BASE = 'http://localhost:5000/api'

interface RegionSelectorProps {
  selectedRegions: string[]
  onRegionsChange: (regions: string[]) => void
}

export default function RegionSelector({ selectedRegions, onRegionsChange }: RegionSelectorProps) {
  const [allRegions, setAllRegions] = useState<string[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    const fetchRegions = async () => {
      try {
        const response = await fetch(`${API_BASE}/regions`)
        if (response.ok) {
          const data = await response.json()
          setAllRegions(data.regions)
        }
      } catch (error) {
        console.error('Erreur lors de la récupération des régions:', error)
        setAllRegions([
          "Auvergne-Rhône-Alpes", "Bourgogne-Franche-Comté", "Bretagne",
          "Centre-Val de Loire", "Corse", "Grand Est", "Hauts-de-France",
          "Île-de-France", "Normandie", "Nouvelle-Aquitaine", "Occitanie",
          "Pays de la Loire", "Provence-Alpes-Côte d'Azur", "Guadeloupe",
          "Martinique", "Guyane", "La Réunion", "Mayotte"
        ])
      }
    }
    fetchRegions()
  }, [])

  const toggleRegion = (region: string) => {
    if (selectedRegions.includes(region)) {
      onRegionsChange(selectedRegions.filter(r => r !== region))
    } else {
      onRegionsChange([...selectedRegions, region])
    }
  }

  const handleQuickSelect = (action: string) => {
    switch (action) {
      case 'all':
        onRegionsChange(allRegions)
        break
      case 'none':
        onRegionsChange([])
        break
      case 'metro':
        onRegionsChange(allRegions.filter(r => 
          !['Guadeloupe', 'Martinique', 'Guyane', 'La Réunion', 'Mayotte'].includes(r)
        ))
        break
      case 'overseas':
        onRegionsChange(['Guadeloupe', 'Martinique', 'Guyane', 'La Réunion', 'Mayotte'])
        break
    }
  }

  const filteredRegions = allRegions.filter(region =>
    region.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const displayRegions = showAll ? filteredRegions : filteredRegions.slice(0, 8)

  return (
    <div className="space-y-6">
      {/* Header moderne */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center">
          <span className="mr-2">🗺️</span>
          Régions à extraire
        </h3>
        <div className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-sm font-medium">
          {selectedRegions.length} sélectionnée{selectedRegions.length > 1 ? 's' : ''}
        </div>
      </div>

      {/* Boutons de sélection rapide modernes */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <button
          onClick={() => handleQuickSelect('all')}
          className="group relative bg-gradient-to-r from-blue-500 to-blue-600 text-white p-3 rounded-xl hover:from-blue-600 hover:to-blue-700 transition-all duration-200 transform hover:scale-105 shadow-lg"
        >
          <div className="text-center">
            <div className="text-lg mb-1">🌍</div>
            <div className="text-sm font-medium">Toutes</div>
          </div>
        </button>
        
        <button
          onClick={() => handleQuickSelect('metro')}
          className="group relative bg-gradient-to-r from-purple-500 to-purple-600 text-white p-3 rounded-xl hover:from-purple-600 hover:to-purple-700 transition-all duration-200 transform hover:scale-105 shadow-lg"
        >
          <div className="text-center">
            <div className="text-lg mb-1">🇫🇷</div>
            <div className="text-sm font-medium">Métropole</div>
          </div>
        </button>

        <button
          onClick={() => handleQuickSelect('overseas')}
          className="group relative bg-gradient-to-r from-green-500 to-green-600 text-white p-3 rounded-xl hover:from-green-600 hover:to-green-700 transition-all duration-200 transform hover:scale-105 shadow-lg"
        >
          <div className="text-center">
            <div className="text-lg mb-1">🏝️</div>
            <div className="text-sm font-medium">Outre-mer</div>
          </div>
        </button>

        <button
          onClick={() => handleQuickSelect('none')}
          className="group relative bg-gradient-to-r from-gray-500 to-gray-600 text-white p-3 rounded-xl hover:from-gray-600 hover:to-gray-700 transition-all duration-200 transform hover:scale-105 shadow-lg"
        >
          <div className="text-center">
            <div className="text-lg mb-1">❌</div>
            <div className="text-sm font-medium">Aucune</div>
          </div>
        </button>
      </div>

      {/* Barre de recherche moderne */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <input
          type="text"
          placeholder="Rechercher une région..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="block w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
        />
      </div>

      {/* Grille des régions avec design moderne */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {displayRegions.map(region => {
          const isSelected = selectedRegions.includes(region)
          const isOverseas = ['Guadeloupe', 'Martinique', 'Guyane', 'La Réunion', 'Mayotte'].includes(region)
          
          return (
            <div
              key={region}
              onClick={() => toggleRegion(region)}
              className={`
                relative cursor-pointer p-4 rounded-xl border-2 transition-all duration-200 group
                ${isSelected 
                  ? 'border-blue-500 bg-blue-50 shadow-lg transform scale-105' 
                  : 'border-gray-200 bg-white hover:border-blue-300 hover:shadow-md hover:scale-102'
                }
              `}
            >
              {/* Indicateur de sélection moderne */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`
                    w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all duration-200
                    ${isSelected 
                      ? 'bg-blue-500 border-blue-500' 
                      : 'border-gray-300 group-hover:border-blue-400'
                    }
                  `}>
                    {isSelected && (
                      <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </div>
                  
                  <div className="flex-1">
                    <div className={`font-medium ${isSelected ? 'text-blue-900' : 'text-gray-900'}`}>
                      {region}
                    </div>
                    {isOverseas && (
                      <div className="text-xs text-orange-600 bg-orange-100 px-2 py-1 rounded-full inline-block mt-1">
                        Outre-mer
                      </div>
                    )}
                  </div>
                </div>

                {/* Emoji indicateur */}
                <div className="text-xl">
                  {isOverseas ? '🏝️' : '🏔️'}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Bouton Voir plus/moins */}
      {filteredRegions.length > 8 && (
        <div className="text-center">
          <button
            onClick={() => setShowAll(!showAll)}
            className="inline-flex items-center px-6 py-3 bg-white border-2 border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all duration-200 font-medium"
          >
            {showAll ? (
              <>
                <span className="mr-2">Voir moins</span>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 15l7-7 7 7" />
                </svg>
              </>
            ) : (
              <>
                <span className="mr-2">Voir toutes les régions ({filteredRegions.length})</span>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </>
            )}
          </button>
        </div>
      )}

      {/* Résumé sélectionné moderne */}
      {selectedRegions.length > 0 && (
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-gray-900">Régions sélectionnées :</h4>
            <span className="text-sm text-gray-600">{selectedRegions.length} région{selectedRegions.length > 1 ? 's' : ''}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {selectedRegions.map(region => (
              <span
                key={region}
                onClick={() => toggleRegion(region)}
                className="inline-flex items-center px-3 py-1 bg-white border border-blue-200 text-blue-800 rounded-full text-sm cursor-pointer hover:bg-blue-50 transition-colors"
              >
                {region}
                <svg className="w-4 h-4 ml-2 hover:text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
