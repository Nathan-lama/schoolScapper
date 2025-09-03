
"""
API Flask pour l'extraction des écoles primaires
Endpoints REST pour récupérer les données et gérer les exports
"""

from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import threading
import time
import os
import uuid
from datetime import datetime
import json

from school_scraper import SchoolScraper, REGIONS_FRANCE

app = Flask(__name__)
CORS(app)  # Permettre les requêtes du frontend Next.js

# Configuration
app.config['UPLOAD_FOLDER'] = 'exports'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max

# Stockage des tâches en cours (en production, utiliser Redis/DB)
active_tasks = {}
completed_tasks = {}

# Créer le dossier d'exports
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

class TaskManager:
    """Gestionnaire des tâches d'extraction"""
    
    def __init__(self):
        self.tasks = {}
    
    def create_task(self, task_id, regions, export_format="csv", school_types=None, filters=None):
        """Créer une nouvelle tâche"""
        if school_types is None:
            school_types = ['primary']
        if filters is None:
            filters = {}
        task = {
            'id': task_id,
            'status': 'pending',
            'progress': 0,
            'message': 'Initialisation...',
            'regions': regions,
            'school_types': school_types,
            'filters': filters,
            'export_format': export_format,
            'created_at': datetime.now().isoformat(),
            'started_at': None,
            'completed_at': None,
            'file_path': None,
            'statistics': {},
            'error': None
        }
        self.tasks[task_id] = task
        active_tasks[task_id] = task
        return task
    
    def update_task(self, task_id, **kwargs):
        """Mettre à jour une tâche"""
        if task_id in self.tasks:
            self.tasks[task_id].update(kwargs)
            if task_id in active_tasks:
                active_tasks[task_id].update(kwargs)
    
    def complete_task(self, task_id, file_path=None, statistics=None, error=None):
        """Marquer une tâche comme terminée"""
        if task_id in self.tasks:
            self.tasks[task_id].update({
                'status': 'completed' if not error else 'error',
                'progress': 100 if not error else self.tasks[task_id]['progress'],
                'completed_at': datetime.now().isoformat(),
                'file_path': file_path,
                'statistics': statistics or {},
                'error': error
            })
            
            # Déplacer vers completed_tasks
            completed_tasks[task_id] = self.tasks[task_id]
            if task_id in active_tasks:
                del active_tasks[task_id]

task_manager = TaskManager()

def apply_filters(df, filters):
    """Applique les filtres avancés aux données"""
    if df.empty:
        return df
    
    filtered_df = df.copy()
    
    # Filtre email requis
    if filters.get('emailRequired', False):
        if 'email' in filtered_df.columns:
            filtered_df = filtered_df[filtered_df['email'].notna() & (filtered_df['email'] != '')]
    
    # Filtre téléphone requis
    if filters.get('phoneRequired', False):
        if 'telephone' in filtered_df.columns:
            filtered_df = filtered_df[filtered_df['telephone'].notna() & (filtered_df['telephone'] != '')]
    
    # Filtre email ET téléphone
    if filters.get('emailAndPhone', False):
        if 'email' in filtered_df.columns and 'telephone' in filtered_df.columns:
            filtered_df = filtered_df[
                (filtered_df['email'].notna() & (filtered_df['email'] != '')) &
                (filtered_df['telephone'].notna() & (filtered_df['telephone'] != ''))
            ]
    
    # Filtre établissements publics seulement
    if filters.get('publicOnly', False):
        if 'statut' in filtered_df.columns:
            filtered_df = filtered_df[
                filtered_df['statut'].str.contains('Public', na=False, case=False)
            ]
    
    # Filtre établissements privés seulement
    if filters.get('privateOnly', False):
        if 'statut' in filtered_df.columns:
            filtered_df = filtered_df[
                filtered_df['statut'].str.contains('Privé', na=False, case=False)
            ]
    
    return filtered_df

def extraction_worker(task_id, regions, export_format, school_types, filters):
    """Worker pour l'extraction en arrière-plan"""
    try:
        # Callback pour les mises à jour de progression
        def progress_callback(message, percentage):
            task_manager.update_task(
                task_id,
                status='running',
                progress=percentage,
                message=message
            )
        
        # Initialisation
        task_manager.update_task(
            task_id,
            status='running',
            started_at=datetime.now().isoformat(),
            message='Démarrage de l\'extraction...'
        )
        
        # Extraction des données
        scraper = SchoolScraper(progress_callback=progress_callback)
        df = scraper.scrape_regions(regions, school_types=school_types)
        
        # Application des filtres
        if not df.empty:
            df = apply_filters(df, filters)
        
        if len(df) == 0:
            task_manager.complete_task(
                task_id,
                error="Aucune école trouvée avec les critères sélectionnés"
            )
            return
        
        # Sauvegarde
        timestamp = time.strftime("%Y%m%d_%H%M%S")
        type_label = "_".join([t.replace("_", "") for t in school_types])
        filename = f"etablissements_{type_label}_{timestamp}_{task_id[:8]}"
        file_path = scraper.save_results(
            df, 
            os.path.join(app.config['UPLOAD_FOLDER'], filename),
            export_format
        )
        
        # Statistiques
        statistics = scraper.get_statistics(df)
        
        # Tâche terminée
        task_manager.complete_task(
            task_id,
            file_path=file_path,
            statistics=statistics
        )
        
    except Exception as e:
        task_manager.complete_task(
            task_id,
            error=str(e)
        )

@app.route('/api/health', methods=['GET'])
def health_check():
    """Point de santé de l'API"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'version': '1.0.0'
    })

@app.route('/api/regions', methods=['GET'])
def get_regions():
    """Obtenir la liste des régions disponibles"""
    return jsonify({
        'regions': REGIONS_FRANCE,
        'count': len(REGIONS_FRANCE)
    })

@app.route('/api/school-types', methods=['GET'])
def get_school_types():
    """Retourne les types d'établissements disponibles"""
    school_types = {
        "primary": {
            "label": "École Primaire",
            "description": "Maternelle et élémentaire",
            "api_filter": "type_etablissement=\"Ecole\"",
            "level_filters": ["ecole_maternelle=1", "ecole_elementaire=1"],
            "icon": "🏫"
        },
        "secondary": {
            "label": "Collège",
            "description": "Enseignement secondaire (6e-3e)",
            "api_filter": "type_etablissement=\"Collège\"",
            "level_filters": [],
            "icon": "🎓"
        },
        "high_school": {
            "label": "Lycée",
            "description": "Lycée général, technologique et professionnel",
            "api_filter": "type_etablissement=\"Lycée\"",
            "level_filters": [],
            "icon": "🎒"
        },
        "higher_education": {
            "label": "Enseignement Supérieur",
            "description": "Universités, grandes écoles",
            "api_filter": "type_etablissement=\"Etablissement d'enseignement supérieur\"",
            "level_filters": [],
            "icon": "🎯"
        },
        "medico_social": {
            "label": "Médico-social",
            "description": "Établissements médico-sociaux",
            "api_filter": "type_etablissement=\"Médico-social\"",
            "level_filters": [],
            "icon": "💼"
        },
        "administrative": {
            "label": "Services Administratifs",
            "description": "Rectorats, DSDEN, CIO",
            "api_filter": "type_etablissement=\"Service Administratif\"",
            "level_filters": [],
            "icon": "🏛️"
        }
    }
    return jsonify({"school_types": school_types})

@app.route('/api/extract', methods=['POST'])
def start_extraction():
    """Démarrer une extraction"""
    data = request.get_json()
    
    if not data or 'regions' not in data:
        return jsonify({'error': 'Régions non spécifiées'}), 400
    
    regions = data['regions']
    school_types = data.get('school_types', ['primary'])  # Par défaut: écoles primaires
    export_format = data.get('format', 'csv')
    filters = data.get('filters', {})  # Nouveaux filtres
    
    if not regions:
        return jsonify({'error': 'Au moins une région doit être sélectionnée'}), 400
    
    if not school_types:
        return jsonify({'error': 'Au moins un type d\'établissement doit être sélectionné'}), 400
    
    # Valider les régions
    invalid_regions = [r for r in regions if r not in REGIONS_FRANCE]
    if invalid_regions:
        return jsonify({
            'error': f'Régions invalides: {", ".join(invalid_regions)}'
        }), 400
    
    # Valider les types d'établissements
    valid_types = ['primary', 'secondary', 'high_school', 'higher_education', 'medico_social', 'administrative']
    invalid_types = [t for t in school_types if t not in valid_types]
    if invalid_types:
        return jsonify({
            'error': f'Types d\'établissements invalides: {", ".join(invalid_types)}'
        }), 400
    
    # Valider le format
    if export_format not in ['csv', 'excel']:
        return jsonify({'error': 'Format invalide. Utilisez "csv" ou "excel"'}), 400
    
    # Créer une nouvelle tâche
    task_id = str(uuid.uuid4())
    task = task_manager.create_task(task_id, regions, export_format, school_types, filters)
    
    # Lancer l'extraction en arrière-plan
    thread = threading.Thread(
        target=extraction_worker,
        args=(task_id, regions, export_format, school_types, filters)
    )
    thread.daemon = True
    thread.start()
    
    return jsonify({
        'task_id': task_id,
        'status': 'started',
        'message': 'Extraction démarrée'
    }), 201

@app.route('/api/tasks/<task_id>', methods=['GET'])
def get_task_status(task_id):
    """Obtenir le statut d'une tâche"""
    # Chercher dans les tâches actives et terminées
    task = active_tasks.get(task_id) or completed_tasks.get(task_id)
    
    if not task:
        return jsonify({'error': 'Tâche non trouvée'}), 404
    
    return jsonify(task)

@app.route('/api/tasks', methods=['GET'])
def get_all_tasks():
    """Obtenir toutes les tâches"""
    all_tasks = {**active_tasks, **completed_tasks}
    
    # Trier par date de création (plus récent en premier)
    sorted_tasks = sorted(
        all_tasks.values(),
        key=lambda x: x['created_at'],
        reverse=True
    )
    
    return jsonify({
        'tasks': sorted_tasks,
        'active_count': len(active_tasks),
        'completed_count': len(completed_tasks)
    })

@app.route('/api/download/<task_id>', methods=['GET'])
def download_file(task_id):
    """Télécharger le fichier d'une tâche terminée"""
    task = completed_tasks.get(task_id)
    
    if not task:
        return jsonify({'error': 'Tâche non trouvée'}), 404
    
    if task['status'] != 'completed' or not task['file_path']:
        return jsonify({'error': 'Fichier non disponible'}), 400
    
    if not os.path.exists(task['file_path']):
        return jsonify({'error': 'Fichier introuvable sur le serveur'}), 404
    
    # Déterminer le nom de fichier et le type MIME
    filename = os.path.basename(task['file_path'])
    if task['export_format'] == 'excel':
        mimetype = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    else:
        mimetype = 'text/csv'
    
    return send_file(
        task['file_path'],
        as_attachment=True,
        download_name=filename,
        mimetype=mimetype
    )

@app.route('/api/tasks/<task_id>', methods=['DELETE'])
def delete_task(task_id):
    """Supprimer une tâche et son fichier"""
    task = active_tasks.get(task_id) or completed_tasks.get(task_id)
    
    if not task:
        return jsonify({'error': 'Tâche non trouvée'}), 404
    
    # Supprimer le fichier si il existe
    if task.get('file_path') and os.path.exists(task['file_path']):
        try:
            os.remove(task['file_path'])
        except Exception:
            pass  # Ignorer les erreurs de suppression
    
    # Supprimer la tâche des dictionnaires
    if task_id in active_tasks:
        del active_tasks[task_id]
    if task_id in completed_tasks:
        del completed_tasks[task_id]
    if task_id in task_manager.tasks:
        del task_manager.tasks[task_id]
    
    return jsonify({'message': 'Tâche supprimée'})

@app.route('/api/stats', methods=['GET'])
def get_global_stats():
    """Statistiques globales du système"""
    total_schools = 0
    total_with_email = 0
    total_with_phone = 0
    regions_processed = set()
    
    for task in completed_tasks.values():
        if task['status'] == 'completed' and task['statistics']:
            stats = task['statistics']
            total_schools += stats.get('Total écoles', 0)
            total_with_email += stats.get('Écoles avec email', 0)
            total_with_phone += stats.get('Écoles avec téléphone', 0)
            regions_processed.update(task['regions'])
    
    return jsonify({
        'total_extractions': len(completed_tasks),
        'active_extractions': len(active_tasks),
        'total_schools_found': total_schools,
        'schools_with_email': total_with_email,
        'schools_with_phone': total_with_phone,
        'regions_processed': len(regions_processed),
        'uptime': time.time()
    })

@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Endpoint non trouvé'}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({'error': 'Erreur interne du serveur'}), 500

if __name__ == '__main__':
    print("🏫 API Extracteur d'Écoles - Démarrage")
    print("=" * 50)
    print("📍 URL: http://localhost:5000")
    print("📋 Documentation: http://localhost:5000/api/health")
    print("🔄 CORS activé pour le développement")
    print()
    
    # Nettoyage des anciens fichiers au démarrage
    if os.path.exists(app.config['UPLOAD_FOLDER']):
        for file in os.listdir(app.config['UPLOAD_FOLDER']):
            if file.endswith(('.csv', '.xlsx')):
                try:
                    os.remove(os.path.join(app.config['UPLOAD_FOLDER'], file))
                except Exception:
                    pass
    
    app.run(debug=True, host='0.0.0.0', port=5000)
