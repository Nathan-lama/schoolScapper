import React, { useState, useEffect } from 'react';

interface SchoolType {
  label: string;
  description: string;
  api_filter: string;
  level_filters: string[];
  icon: string;
}

interface SchoolTypeSelectorProps {
  selectedTypes: string[];
  onTypesChange: (types: string[]) => void;
}

const SchoolTypeSelector: React.FC<SchoolTypeSelectorProps> = ({
  selectedTypes,
  onTypesChange
}) => {
  const [schoolTypes, setSchoolTypes] = useState<Record<string, SchoolType>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSchoolTypes = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/school-types');
        const data = await response.json();
        setSchoolTypes(data.school_types);
      } catch (error) {
        console.error('Erreur lors du chargement des types d\'écoles:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSchoolTypes();
  }, []);

  const handleTypeToggle = (typeKey: string) => {
    if (selectedTypes.includes(typeKey)) {
      // Déselectionner - s'assurer qu'au moins un type reste sélectionné
      if (selectedTypes.length > 1) {
        onTypesChange(selectedTypes.filter(t => t !== typeKey));
      }
    } else {
      // Sélectionner
      onTypesChange([...selectedTypes, typeKey]);
    }
  };

  const selectAll = () => {
    onTypesChange(Object.keys(schoolTypes));
  };

  const selectOnlyPrimary = () => {
    onTypesChange(['primary']);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-16 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Groupes de presets pour une navigation facile
  const presetGroups = [
    {
      label: 'Enseignement primaire',
      icon: '🏫',
      types: ['primary'],
      color: 'from-blue-500 to-blue-600'
    },
    {
      label: 'Enseignement secondaire',
      icon: '🎓',
      types: ['secondary', 'high_school'],
      color: 'from-purple-500 to-purple-600'
    },
    {
      label: 'Enseignement supérieur',
      icon: '🎯',
      types: ['higher_education'],
      color: 'from-green-500 to-green-600'
    },
    {
      label: 'Tout sélectionner',
      icon: '🌟',
      types: Object.keys(schoolTypes),
      color: 'from-yellow-500 to-orange-500'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header moderne */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center">
          <span className="mr-2">🏛️</span>
          Types d'établissements
        </h3>
        <div className="bg-purple-50 text-purple-700 px-3 py-1 rounded-full text-sm font-medium">
          {selectedTypes.length} type{selectedTypes.length > 1 ? 's' : ''} sélectionné{selectedTypes.length > 1 ? 's' : ''}
        </div>
      </div>

      {/* Presets de sélection rapide */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {presetGroups.map((preset, index) => (
          <button
            key={index}
            onClick={() => onTypesChange(preset.types.filter(t => schoolTypes[t]))}
            className={`group relative bg-gradient-to-r ${preset.color} text-white p-3 rounded-xl hover:shadow-lg transition-all duration-200 transform hover:scale-105`}
          >
            <div className="text-center">
              <div className="text-lg mb-1">{preset.icon}</div>
              <div className="text-sm font-medium">{preset.label}</div>
            </div>
          </button>
        ))}
      </div>

      {/* Grille des types d'établissements avec design moderne */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {Object.entries(schoolTypes).map(([key, type]) => {
          const isSelected = selectedTypes.includes(key);
          
          // Couleurs personnalisées par type
          const typeColors = {
            primary: 'border-blue-500 bg-blue-50',
            secondary: 'border-purple-500 bg-purple-50',
            high_school: 'border-indigo-500 bg-indigo-50',
            higher_education: 'border-green-500 bg-green-50',
            medico_social: 'border-pink-500 bg-pink-50',
            administrative: 'border-gray-500 bg-gray-50'
          };

          const textColors = {
            primary: 'text-blue-900',
            secondary: 'text-purple-900',
            high_school: 'text-indigo-900',
            higher_education: 'text-green-900',
            medico_social: 'text-pink-900',
            administrative: 'text-gray-900'
          };

          return (
            <div
              key={key}
              onClick={() => handleTypeToggle(key)}
              className={`
                relative cursor-pointer p-4 rounded-xl border-2 transition-all duration-200 group
                ${isSelected 
                  ? `${typeColors[key as keyof typeof typeColors] || 'border-blue-500 bg-blue-50'} shadow-lg transform scale-105` 
                  : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-md hover:scale-102'
                }
              `}
            >
              {/* Indicateur de sélection */}
              <div className="absolute top-3 right-3">
                <div className={`
                  w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-200
                  ${isSelected 
                    ? 'bg-green-500 border-green-500' 
                    : 'border-gray-300 group-hover:border-green-400'
                  }
                `}>
                  {isSelected && (
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </div>
              </div>

              {/* Contenu principal */}
              <div className="pr-8">
                <div className="flex items-start space-x-3 mb-3">
                  <div className="text-3xl">{type.icon}</div>
                  <div className="flex-1 min-w-0">
                    <h3 className={`font-bold text-lg mb-1 ${isSelected ? textColors[key as keyof typeof textColors] || 'text-blue-900' : 'text-gray-900'}`}>
                      {type.label}
                    </h3>
                    <p className={`text-sm leading-relaxed ${isSelected ? 'text-gray-700' : 'text-gray-600'}`}>
                      {type.description}
                    </p>
                  </div>
                </div>

                {/* Badge informatif */}
                <div className="flex items-center justify-between mt-3">
                  <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                    isSelected 
                      ? 'bg-white text-gray-700' 
                      : 'bg-gray-100 text-gray-600'
                  }`}>
                    {key === 'primary' && 'Maternelle + Élémentaire'}
                    {key === 'secondary' && '6e à 3e'}
                    {key === 'high_school' && '2de à Terminale'}
                    {key === 'higher_education' && 'Post-Bac'}
                    {key === 'medico_social' && 'Spécialisé'}
                    {key === 'administrative' && 'Gestion'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Résumé avancé de la sélection */}
      {selectedTypes.length > 0 && (
        <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-semibold text-gray-900">Configuration actuelle :</h4>
            <button
              onClick={() => onTypesChange([])}
              className="text-sm text-red-600 hover:text-red-800 font-medium"
            >
              Tout déselectionner
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {selectedTypes.map(typeKey => (
              <div
                key={typeKey}
                className="flex items-center justify-between bg-white rounded-lg p-3 border border-gray-200"
              >
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">{schoolTypes[typeKey]?.icon}</span>
                  <div>
                    <div className="font-medium text-gray-900">{schoolTypes[typeKey]?.label}</div>
                    <div className="text-sm text-gray-600">{schoolTypes[typeKey]?.description}</div>
                  </div>
                </div>
                
                <button
                  onClick={() => handleTypeToggle(typeKey)}
                  className="text-red-500 hover:text-red-700 p-1"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>

          {/* Estimation du nombre d'établissements */}
          <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-center">
              <span className="text-yellow-600 mr-2">💡</span>
              <span className="text-sm text-yellow-800">
                <strong>Astuce :</strong> Les écoles primaires représentent environ 60% des établissements. 
                Sélectionner plusieurs types augmentera significativement le nombre de résultats.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SchoolTypeSelector;
