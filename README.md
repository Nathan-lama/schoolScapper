# 🏫 Extracteur d'Établissements Scolaires

Une application web moderne pour extraire automatiquement les contacts des établissements scolaires français.

## 🚀 Démarrage rapide

### 1. Installation des dépendances

```bash
# Dépendances Python (Backend)
pip install -r src/requirements.txt

# Dépendances Node.js (Frontend)
npm install
```

### 2. Lancement de l'application

**Option 1 - Lancement automatique (recommandé) :**
```bash
python run_dev.py
```

**Option 2 - Lancement manuel :**

Terminal 1 (Backend Flask) :
```bash
cd src
python app.py
```

Terminal 2 (Frontend Next.js) :
```bash
npm run dev
```

### 3. Accès à l'application

- 🎨 **Frontend** : http://localhost:3000
- 🔧 **Backend API** : http://localhost:5000
- 📋 **API Health** : http://localhost:5000/api/health

## 📁 Structure du projet

```
frontend/my-app/
├── app/                    # Pages Next.js
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/             # Composants React
│   ├── RegionSelector.tsx
│   ├── SchoolTypeSelector.tsx
│   ├── TaskStatus.tsx
│   ├── TaskHistory.tsx
│   └── StatsCard.tsx
├── src/                    # Backend Python
│   ├── app.py             # API Flask
│   ├── school_scraper.py  # Logique d'extraction
│   └── requirements.txt   # Dépendances Python
├── exports/               # Fichiers CSV/Excel générés
├── run_dev.py            # Script de lancement unifié
├── package.json          # Dépendances Node.js
└── README.md            # Ce fichier
```

## ✨ Fonctionnalités

### 🗺️ Sélection des régions
- **Sélection rapide** : Toutes, Métropole, Outre-mer
- **Recherche** en temps réel
- **Interface moderne** avec cartes interactives

### 🏛️ Types d'établissements
- **École Primaire** : Maternelle + Élémentaire
- **Collège** : Enseignement secondaire (6e-3e)
- **Lycée** : Général, technologique, professionnel
- **Enseignement Supérieur** : Universités, grandes écoles
- **Médico-social** : Établissements spécialisés
- **Services Administratifs** : Rectorats, DSDEN

### 📊 Export des données
- **Format CSV** : Compatible Excel, Google Sheets
- **Format Excel** : Fichiers .xlsx natifs
- **Données validées** : Emails et téléphones vérifiés

### ⚡ Fonctionnalités avancées
- **Extraction en arrière-plan** : Interface reste responsive
- **Suivi en temps réel** : Progression et statistiques
- **Historique complet** : Toutes les extractions précédentes
- **Téléchargement direct** : Fichiers prêts à utiliser

## 🛠️ Développement

### Technologies utilisées

**Frontend :**
- Next.js 14
- React 18
- TypeScript
- Tailwind CSS

**Backend :**
- Python 3.10+
- Flask
- Pandas
- Requests

### API Endpoints

- `GET /api/health` - Status de l'API
- `GET /api/regions` - Liste des régions
- `GET /api/school-types` - Types d'établissements
- `POST /api/extract` - Lancer une extraction
- `GET /api/tasks` - Historique des tâches
- `GET /api/tasks/{id}` - Status d'une tâche
- `GET /api/download/{id}` - Télécharger un fichier
- `GET /api/stats` - Statistiques globales

### Données sources

Les données proviennent de l'**API officielle du Ministère de l'Éducation Nationale** :
- Source : `data.education.gouv.fr`
- Dataset : `fr-en-annuaire-education`
- Mise à jour : Quotidienne

## 📈 Statistiques d'exemple

Pour **Auvergne-Rhône-Alpes** :
- **~5,700 écoles primaires**
- **~400 collèges** 
- **~300 lycées**
- **Taux de contact** : 95%+ avec email et téléphone

## 🔧 Dépannage

### Problèmes courants

**Erreur "Module not found" :**
```bash
pip install -r src/requirements.txt
```

**Erreur "npm not found" :**
```bash
npm install
```

**Port 3000/5000 déjà utilisé :**
- Arrêter les autres applications sur ces ports
- Ou modifier les ports dans la configuration

### Support

En cas de problème :
1. Vérifier que Python 3.10+ est installé
2. Vérifier que Node.js 18+ est installé
3. S'assurer que tous les packages sont installés
4. Consulter les logs dans le terminal

---

**Développé avec ❤️ en France 🇫🇷**
