# 1. Copier le fichier de configuration
Copy-Item .env.example .env

# 2. Activer l'environnement Python (si nécessaire)
cd ai-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd ..

# 3. Installer les dépendances Angular
cd frontend/recoia-frontend
npm install
cd ../..

# 4. Démarrer tous les services
.\scripts\start-all.ps1

# 5. Initialiser les données de démonstration
python scripts/seed_demo.py

# 6. Tester le fonctionnement
python scripts/smoke_test.py

# 7. Diagnostiquer en cas de problème
python scripts/diagnose.py
