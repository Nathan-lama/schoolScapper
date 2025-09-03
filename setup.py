#!/usr/bin/env python3
"""
Script d'installation automatique pour l'Extracteur d'Écoles
Installe toutes les dépendances Python et Node.js nécessaires
"""

import subprocess
import sys
import os
from pathlib import Path

def run_command(command, description, shell=False):
    """Exécute une commande et affiche le résultat"""
    print(f"🔄 {description}...")
    try:
        result = subprocess.run(
            command, 
            shell=shell, 
            check=True, 
            capture_output=True, 
            text=True
        )
        print(f"✅ {description} - Succès")
        return True
    except subprocess.CalledProcessError as e:
        print(f"❌ {description} - Erreur:")
        print(f"   {e.stderr}")
        return False
    except FileNotFoundError:
        print(f"❌ {description} - Commande introuvable")
        return False

def main():
    """Installation complète"""
    print("🏫 Setup Extracteur d'Écoles")
    print("=" * 40)
    
    success = True
    
    # 1. Vérifier Python
    print(f"🐍 Python version: {sys.version}")
    
    # 2. Installer les dépendances Python
    if os.path.exists("src/requirements.txt"):
        success &= run_command(
            [sys.executable, "-m", "pip", "install", "-r", "src/requirements.txt"],
            "Installation des packages Python"
        )
    else:
        print("⚠️  requirements.txt non trouvé dans src/")
        success = False
    
    # 3. Vérifier Node.js
    if run_command(["node", "--version"], "Vérification Node.js", shell=True):
        if run_command(["npm", "--version"], "Vérification npm", shell=True):
            # 4. Installer les dépendances Node.js
            success &= run_command(
                ["npm", "install"],
                "Installation des packages Node.js",
                shell=True
            )
        else:
            print("❌ npm non trouvé")
            success = False
    else:
        print("❌ Node.js non trouvé")
        print("💡 Installez Node.js depuis: https://nodejs.org/")
        success = False
    
    # 5. Créer le dossier exports
    exports_dir = Path("exports")
    if not exports_dir.exists():
        exports_dir.mkdir()
        print("✅ Dossier exports créé")
    
    # 6. Résumé
    print("\n" + "=" * 40)
    if success:
        print("🎉 Installation terminée avec succès!")
        print("\n📋 Prochaines étapes:")
        print("   1. Lancez l'application: python run_dev.py")
        print("   2. Ouvrez votre navigateur: http://localhost:3000")
        print("   3. Configurez votre première extraction")
    else:
        print("❌ Erreurs lors de l'installation")
        print("💡 Corrigez les erreurs ci-dessus et relancez le script")
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())
