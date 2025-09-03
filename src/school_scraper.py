
"""
Extraction complète des écoles primaires de France avec interface graphique
Récupère emails et téléphones pour toutes les régions
Dépendances: requests, pandas, tkinter
> pip install requests pandas openpyxl
"""

import time
import requests
import pandas as pd
import json
from typing import List, Dict, Optional
import os
import re

# Configuration API - Nouvelle version
BASE_URL = "https://data.education.gouv.fr/api/explore/v2.1/catalog/datasets/fr-en-annuaire-education/records"
OLD_BASE_URL = "https://data.education.gouv.fr/api/records/1.0/search/"
DATASET = "fr-en-annuaire-education"

# Toutes les régions françaises
REGIONS_FRANCE = [
    "Auvergne-Rhône-Alpes",
    "Bourgogne-Franche-Comté", 
    "Bretagne",
    "Centre-Val de Loire",
    "Corse",
    "Grand Est",
    "Hauts-de-France",
    "Île-de-France",
    "Normandie",
    "Nouvelle-Aquitaine",
    "Occitanie",
    "Pays de la Loire",
    "Provence-Alpes-Côte d'Azur",
    "Guadeloupe",
    "Martinique",
    "Guyane",
    "La Réunion",
    "Mayotte"
]

# Champs à extraire (API v2.1)
CANDIDATE_FIELDS = [
    "identifiant_de_l_etablissement", "uai", "code_uai",
    "nom_etablissement", "appellation_officielle",
    "type_etablissement", "nature_uai_libe", "libelle_nature",
    "adresse_1", "adresse_2", "adresse_3", "lieu_dit", "boite_postale",
    "code_postal", "nom_commune", "commune",
    "telephone", "tel", "num_tel", "fax",
    "mail", "email", "courriel",
    "libelle_academie", "academie", "libelle_region", "region_etablissement", "code_region",
    "statut_public_prive", "secteur_public_prive_libe",
    "ecole_maternelle", "ecole_elementaire"
]

# Configuration pagination
ROWS_PER_PAGE = 1000
MAX_PAGES = 500
TIMEOUT = 30
BACKOFF = 0.5

class SchoolScraper:
    def __init__(self, progress_callback=None):
        """
        progress_callback: fonction appelée avec (message, pourcentage) pour mettre à jour la progression
        """
        self.progress_callback = progress_callback
        self.all_schools = []
        
    def log_progress(self, message: str, percentage: float = 0):
        """Affiche le progrès"""
        print(f"[{percentage:.1f}%] {message}")
        if self.progress_callback:
            self.progress_callback(message, percentage)
    
    def fetch_records_for_region(self, region_name: str, school_types: List[str] = None) -> List[Dict]:
        """Récupère tous les enregistrements pour une région donnée - Nouvelle API v2.1"""
        if school_types is None:
            school_types = ['primary']
        
        self.log_progress(f"Récupération des données pour {region_name}...")
        
        all_records = []
        seen_uai = set()
        
        # Mapping des types vers les filtres API
        type_filters = {
            'primary': 'type_etablissement="Ecole"',
            'secondary': 'type_etablissement="Collège"',
            'high_school': 'type_etablissement="Lycée"',
            'higher_education': 'type_etablissement="Etablissement d\'enseignement supérieur"',
            'medico_social': 'type_etablissement="Médico-social"',
            'administrative': 'type_etablissement="Service Administratif"'
        }
        
        # Construire le filtre WHERE pour les types sélectionnés
        type_conditions = []
        for school_type in school_types:
            if school_type in type_filters:
                type_conditions.append(f"({type_filters[school_type]})")
        
        if not type_conditions:
            type_conditions = ['(type_etablissement="Ecole")']  # Fallback
        
        type_filter = " OR ".join(type_conditions)
        
        # Nouvelle API v2.1 avec filtrage correct
        limit = 100  # Limite par requête (API v2.1)
        offset = 0
        
        # Stratégie: Récupérer TOUS les établissements de la région selon les types
        self.log_progress(f"{region_name}: recherche exhaustive...")
        
        while True:
            params = {
                "limit": limit,
                "offset": offset,
                "where": f'libelle_region="{region_name}" AND ({type_filter})',
                "select": "*"
            }
            
            try:
                response = requests.get(BASE_URL, params=params, timeout=TIMEOUT)
                response.raise_for_status()
                data = response.json()
                
                records = data.get("results", [])
                if not records:
                    break
                
                # Traiter les enregistrements (format API v2.1 différent)
                new_records = []
                for record in records:
                    # L'API v2.1 retourne directement les champs
                    uai = record.get("identifiant_de_l_etablissement")
                    if uai and uai not in seen_uai:
                        # Convertir au format de l'ancienne API
                        converted_record = {
                            "fields": record,
                            "record_timestamp": record.get("date_maj_ligne", "")
                        }
                        new_records.append(converted_record)
                        seen_uai.add(uai)
                
                all_records.extend(new_records)
                self.log_progress(f"{region_name}: {len(all_records)} écoles récupérées...")
                
                offset += limit
                
                # Si moins d'enregistrements que la limite, on a tout récupéré
                if len(records) < limit:
                    break
                    
                time.sleep(BACKOFF)
                
            except requests.RequestException as e:
                self.log_progress(f"Erreur API v2.1 pour {region_name}: {e}")
                # Fallback vers l'ancienne API
                return self.fetch_records_for_region_old_api(region_name)
        
        self.log_progress(f"✓ {region_name}: {len(all_records)} écoles récupérées (API v2.1)")
        return all_records
    
    def fetch_records_for_region_old_api(self, region_name: str) -> List[Dict]:
        """Fallback vers l'ancienne API 1.0"""
        self.log_progress(f"Fallback vers API v1.0 pour {region_name}...")
        
        all_records = []
        start = 0
        
        for page in range(MAX_PAGES):
            params = {
                "dataset": DATASET,
                "rows": ROWS_PER_PAGE,
                "start": start,
                "refine.libelle_region": region_name,  # Nom correct du champ
                "facet": ["libelle_region", "type_etablissement"]
            }
            
            try:
                r = requests.get(OLD_BASE_URL, params=params, timeout=TIMEOUT)
                r.raise_for_status()
                data = r.json()
                
                records = data.get("records", [])
                if not records:
                    break
                
                all_records.extend(records)
                start += ROWS_PER_PAGE
                
                time.sleep(BACKOFF)
                
            except requests.RequestException as e:
                self.log_progress(f"Erreur API v1.0 pour {region_name}: {e}")
                break
        
        self.log_progress(f"✓ {region_name}: {len(all_records)} enregistrements (API v1.0)")
        return all_records
    
    def is_primary_school(self, value: str) -> bool:
        """Détermine si l'établissement est une école primaire - Version très inclusive"""
        if not isinstance(value, str):
            return False
        
        v = value.lower().strip()
        
        # Exclusions strictes en premier (collèges, lycées, enseignement supérieur)
        strict_exclusions = [
            "collège", "college",
            "lycée", "lycee", 
            "université", "universite",
            "erea", "segpa", "ulis", 
            "cfa", "cfai", "cfas",
            "bts", "iut", "cpge",
            "enseignement supérieur", "enseignement superieur",
            "formation continue", "formation professionnelle",
            "greta", "afpa",
            "conservatoire",
            "iej", "itep"  # Institut d'éducation, Institut thérapeutique
        ]
        
        # Vérifier les exclusions strictes
        for exclude in strict_exclusions:
            if exclude in v:
                return False
        
        # Inclusions pour écoles primaires - TRÈS LARGE
        primary_indicators = [
            # Mots-clés directs
            "école", "ecole",
            "maternelle", "mat.",
            "élémentaire", "elementaire", "elem.",
            "primaire", "prim.",
            
            # Variations et abréviations
            "ém", "elem", "elém",
            "rpi",  # Regroupement pédagogique intercommunal
            "groupe scolaire",
            
            # Classes spécifiques au primaire
            "cp", "ce1", "ce2", "cm1", "cm2",
            "petite section", "moyenne section", "grande section",
            "ps", "ms", "gs",
            
            # Structures spécifiques
            "ime",  # Institut médico-éducatif (peut avoir du primaire)
            "sessad",  # Service d'éducation spéciale
            
            # Termes dans l'appellation
            "1er degré", "premier degré",
            "preprimaire", "pré-primaire"
        ]
        
        # Si contient un indicateur de primaire
        for indicator in primary_indicators:
            if indicator in v:
                return True
        
        # Recherche de patterns spécifiques
        import re
        
        # Pattern pour "Ecole de ..." ou "École de ..."
        if re.search(r'\bécole\s+de\b|\becole\s+de\b', v):
            return True
        
        # Pattern pour codes UAI typiques d'écoles (commence souvent par des lettres)
        # et contient des mots comme "groupe", "site", "annexe" qui peuvent indiquer du primaire
        if any(word in v for word in ["groupe", "site", "annexe", "antenne"]):
            if not any(word in v for word in strict_exclusions):
                return True
        
        # Si aucun critère n'est rempli, probablement pas une école primaire
        return False
    
    def normalize_fields(self, df: pd.DataFrame) -> pd.DataFrame:
        """Normalise et nettoie les données (API v2.1)"""
        def pick_column(*candidates):
            for c in candidates:
                if c in df.columns:
                    return c
            return None
        
        # Mapping des colonnes (API v2.1)
        col_uai = pick_column("identifiant_de_l_etablissement", "uai", "code_uai")
        col_name = pick_column("nom_etablissement", "appellation_officielle")
        col_type = pick_column("type_etablissement", "libelle_nature", "nature_uai_libe")
        col_commune = pick_column("nom_commune", "commune")
        col_tel = pick_column("telephone", "tel", "num_tel")
        col_mail = pick_column("mail", "email", "courriel")
        col_statut = pick_column("statut_public_prive", "secteur_public_prive_libe")
        
        # Construction du DataFrame normalisé
        selection = {}
        if col_uai: selection["uai"] = df[col_uai]
        if col_name: selection["nom"] = df[col_name]
        if col_type: selection["type"] = df[col_type]
        if col_commune: selection["commune"] = df[col_commune]
        if "code_postal" in df.columns: selection["code_postal"] = df["code_postal"]
        if "adresse_1" in df.columns: selection["adresse"] = df["adresse_1"]
        if col_tel: selection["telephone"] = df[col_tel]
        if col_mail: selection["email"] = df[col_mail]
        if "libelle_academie" in df.columns: selection["academie"] = df["libelle_academie"]
        elif "academie" in df.columns: selection["academie"] = df["academie"]
        if "libelle_region" in df.columns: selection["region"] = df["libelle_region"]
        elif "region_etablissement" in df.columns: selection["region"] = df["region_etablissement"]
        if col_statut: selection["statut"] = df[col_statut]
        
        out = pd.DataFrame(selection)
        
        # Nettoyage et validation des emails
        if "email" in out.columns:
            out["email"] = (
                out["email"]
                .astype(str)
                .str.strip()
                .str.lower()
                .str.replace(" ", "", regex=False)
                .replace({"nan": None, "": None, "none": None})
            )
            
            # Validation regex email pour campagnes
            email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
            
            def validate_email(email):
                if pd.isna(email) or email is None:
                    return None
                return email if re.match(email_pattern, str(email)) else None
            
            out["email"] = out["email"].apply(validate_email)
            # Filtrer les emails valides (contiennent @ et .)
            mask = out["email"].str.contains(r"@.*\.", na=False)
            out.loc[~mask, "email"] = None
        
        # Nettoyage des téléphones
        if "telephone" in out.columns:
            out["telephone"] = (
                out["telephone"]
                .astype(str)
                .str.replace(r"[^\d+\s\.-]", "", regex=True)
                .str.replace(r"\s+", " ", regex=True)
                .str.strip()
                .replace({"nan": None, "": None, "none": None})
            )
            # Filtrer les numéros valides (au moins 8 chiffres)
            mask = out["telephone"].str.replace(r"[^\d]", "", regex=True).str.len() >= 8
            out.loc[~mask, "telephone"] = None
        
        # Déduplication
        if "uai" in out.columns:
            out = out.drop_duplicates(subset=["uai"], keep="first")
        else:
            out = out.drop_duplicates(subset=["nom", "commune"], keep="first")
        
        return out
    
    def scrape_regions(self, selected_regions: List[str] = None, school_types: List[str] = None) -> pd.DataFrame:
        """Récupère tous les établissements pour les régions et types sélectionnés"""
        if selected_regions is None:
            selected_regions = REGIONS_FRANCE
        if school_types is None:
            school_types = ['primary']
        
        all_data = []
        total_regions = len(selected_regions)
        
        for i, region in enumerate(selected_regions):
            overall_progress = (i / total_regions) * 100
            self.log_progress(f"Traitement région {i+1}/{total_regions}: {region}", overall_progress)
            
            # Récupération des données
            records = self.fetch_records_for_region(region, school_types)
            
            if not records:
                continue
            
            # Extraction des champs
            fields_list = []
            for rec in records:
                fields = rec.get("fields", {})
                kept = {k: v for k, v in fields.items() 
                       if k in CANDIDATE_FIELDS or "commune" in k or "postal" in k}
                fields_list.append(kept)
            
            if not fields_list:
                continue
            
            df = pd.DataFrame(fields_list)
            
            # Filtrage selon les types d'établissements (déjà fait par l'API, mais on vérifie)
            # Pour les écoles primaires, on applique le filtre primaire supplémentaire
            if 'primary' in school_types and len(school_types) == 1:
                type_col = None
                for c in ["type_etablissement", "nature_uai_libe"]:
                    if c in df.columns:
                        type_col = c
                        break
                
                if type_col:
                    df = df[df[type_col].apply(self.is_primary_school)]
            
            establishments_count = len(df)
            types_label = ", ".join([t.replace('_', ' ').title() for t in school_types])
            self.log_progress(f"{region}: {establishments_count} établissements trouvés ({types_label})")
            
            if len(df) > 0:
                all_data.append(df)
        
        if not all_data:
            self.log_progress("Aucune école trouvée !")
            return pd.DataFrame()
        
        # Combinaison de toutes les données
        self.log_progress("Combinaison et nettoyage des données...")
        combined_df = pd.concat(all_data, ignore_index=True)
        
        # Normalisation finale
        final_df = self.normalize_fields(combined_df)
        
        # Tri
        sort_cols = [c for c in ["region", "academie", "commune", "nom"] if c in final_df.columns]
        if sort_cols:
            final_df = final_df.sort_values(sort_cols)
        
        self.all_schools = final_df
        establishments_label = f"{len(final_df)} établissements"
        self.log_progress(f"✓ Terminé ! {establishments_label} récupérés", 100)
        
        return final_df
    
    def save_results(self, df: pd.DataFrame, filename: str = None, format_type: str = "csv"):
        """Sauvegarde les résultats"""
        if filename is None:
            timestamp = time.strftime("%Y%m%d_%H%M%S")
            filename = f"ecoles_primaires_france_{timestamp}"
        
        # Statistiques avant sauvegarde
        stats = self.get_statistics(df)
        print("\n" + "="*50)
        print("STATISTIQUES FINALES")
        print("="*50)
        for key, value in stats.items():
            print(f"{key}: {value}")
        
        if format_type.lower() == "csv":
            filepath = f"{filename}.csv"
            df.to_csv(filepath, index=False, encoding="utf-8")
        elif format_type.lower() == "excel":
            filepath = f"{filename}.xlsx"
            df.to_excel(filepath, index=False, engine='openpyxl')
        
        self.log_progress(f"✓ Fichier sauvegardé: {filepath}")
        return filepath
    
    def get_statistics(self, df: pd.DataFrame) -> Dict:
        """Génère des statistiques sur les données"""
        stats = {
            "Total écoles": int(len(df)),
            "Écoles avec email": int(df["email"].notna().sum()) if "email" in df.columns else 0,
            "Écoles avec téléphone": int(df["telephone"].notna().sum()) if "telephone" in df.columns else 0,
            "Écoles avec email ET téléphone": 0
        }
        
        if "email" in df.columns and "telephone" in df.columns:
            stats["Écoles avec email ET téléphone"] = int((
                (df["email"].notna()) & (df["telephone"].notna())
            ).sum())
        
        if "region" in df.columns:
            stats["Régions couvertes"] = int(df["region"].nunique())
            
        if "statut" in df.columns:
            public_count = int(df[df["statut"].str.contains("Public", na=False, case=False)].shape[0])
            private_count = int(df[df["statut"].str.contains("Privé", na=False, case=False)].shape[0])
            stats["Écoles publiques"] = public_count
            stats["Écoles privées"] = private_count
        
        return stats

def main():
    """Fonction principale pour tests en ligne de commande"""
    scraper = SchoolScraper()
    
    # Test sur une seule région d'abord
    print("Test sur Auvergne-Rhône-Alpes...")
    df = scraper.scrape_regions(["Auvergne-Rhône-Alpes"])
    
    if len(df) > 0:
        filepath = scraper.save_results(df, "test_aura", "csv")
        print(f"\nFichier de test créé: {filepath}")
        print(f"Aperçu des 5 premières lignes:")
        print(df.head())
    else:
        print("Aucune donnée récupérée")

if __name__ == "__main__":
    main()
