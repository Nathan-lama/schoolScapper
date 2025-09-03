#!/usr/bin/env python3
"""
Script de développement unifié pour l'Extracteur d'Écoles
Lance automatiquement Flask (backend) et Next.js (frontend)
"""

import subprocess
import sys
import os
import time
import signal
import threading
from pathlib import Path

def check_dependencies():
    """Vérifie que toutes les dépendances sont installées"""
    print("🔍 Vérification des dépendances...")
    
    # Vérifier Python et pip
    try:
        result = subprocess.run([sys.executable, "--version"], capture_output=True, text=True)
        print(f"✅ Python: {result.stdout.strip()}")
    except Exception as e:
        print(f"❌ Erreur Python: {e}")
        return False
    
    # Vérifier les packages Python
    try:
        with open("src/requirements.txt", "r") as f:
            requirements = f.read().strip().split('\n')
        
        for req in requirements:
            if req.strip():
                package = req.split('>=')[0].split('==')[0].strip()
                try:
                    __import__(package.replace('-', '_'))
                    print(f"✅ {package}")
                except ImportError:
                    print(f"❌ {package} manquant - installer avec: pip install {req}")
                    return False
    except FileNotFoundError:
        print("❌ requirements.txt non trouvé dans src/")
        return False
    
    # Vérifier Node.js et npm
    try:
        result = subprocess.run(["node", "--version"], capture_output=True, text=True, shell=True)
        print(f"✅ Node.js: {result.stdout.strip()}")
        
        result = subprocess.run(["npm", "--version"], capture_output=True, text=True, shell=True)
        print(f"✅ npm: {result.stdout.strip()}")
    except Exception as e:
        print(f"❌ Node.js/npm non trouvé: {e}")
        return False
    
    # Vérifier node_modules
    if not os.path.exists("node_modules"):
        print("❌ node_modules manquant - installer avec: npm install")
        return False
    else:
        print("✅ Dépendances Next.js installées")
    
    return True

def run_flask_server():
    """Lance le serveur Flask"""
    print("🚀 Démarrage du serveur Flask...")
    
    # Changer vers le dossier src pour Flask
    os.chdir("src")
    
    try:
        # Lancer Flask
        subprocess.run([
            sys.executable, "app.py"
        ], check=True)
    except subprocess.CalledProcessError as e:
        print(f"❌ Erreur Flask: {e}")
    except KeyboardInterrupt:
        print("\n🔴 Arrêt du serveur Flask")
    finally:
        # Revenir au dossier parent
        os.chdir("..")

def run_next_server():
    """Lance le serveur Next.js"""
    print("🚀 Démarrage du serveur Next.js...")
    
    try:
        # Lancer Next.js
        subprocess.run([
            "npm", "run", "dev"
        ], shell=True, check=True)
    except subprocess.CalledProcessError as e:
        print(f"❌ Erreur Next.js: {e}")
    except KeyboardInterrupt:
        print("\n🔴 Arrêt du serveur Next.js")

def signal_handler(signum, frame):
    """Gestionnaire pour arrêter proprement les serveurs"""
    print("\n🔴 Arrêt des serveurs...")
    sys.exit(0)

def main():
    """Fonction principale"""
    print("🏫 Extracteur d'Écoles - Mode Développement")
    print("=" * 50)
    
    # Vérifier les dépendances
    if not check_dependencies():
        print("\n❌ Dépendances manquantes. Installez-les et relancez.")
        return 1
    
    print("\n✅ Toutes les dépendances sont prêtes!")
    print("🚀 Lancement des serveurs...\n")
    
    # Gestionnaire de signal pour Ctrl+C
    signal.signal(signal.SIGINT, signal_handler)
    
    try:
        # Lancer Flask en arrière-plan
        flask_thread = threading.Thread(target=run_flask_server, daemon=True)
        flask_thread.start()
        
        # Attendre un peu que Flask se lance
        time.sleep(3)
        
        print("📍 Serveurs disponibles:")
        print("   🔧 Backend (Flask):  http://localhost:5000")
        print("   🎨 Frontend (Next.js): http://localhost:3000")
        print("\n💡 Appuyez sur Ctrl+C pour arrêter\n")
        
        # Lancer Next.js (bloquant)
        run_next_server()
        
    except KeyboardInterrupt:
        print("\n🔴 Arrêt demandé par l'utilisateur")
    except Exception as e:
        print(f"\n❌ Erreur inattendue: {e}")
    
    print("👋 À bientôt!")
    return 0

if __name__ == "__main__":
    sys.exit(main())
