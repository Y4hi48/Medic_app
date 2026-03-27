# Configuration Python pour le Chatbot

## Configuration automatique

Le chatbot détecte automatiquement votre environnement et utilise le bon chemin Python.

## Configuration manuelle

Si vous voulez forcer un chemin Python spécifique, créez un fichier `.env` dans le dossier `saas/` avec :

```bash
# Pour Ubuntu/Linux avec venv
PYTHON_PATH=./venv/bin/python3

# Pour Ubuntu/Linux avec Python système
PYTHON_PATH=/usr/bin/python3

# Pour Windows avec venv
PYTHON_PATH=./venv/Scripts/python.exe

# Pour conda
PYTHON_PATH=/path/to/conda/envs/your-env/bin/python
```

## Installation sur Ubuntu

### 1. Créer l'environnement virtuel

```bash
cd saas
python3 -m venv venv
source venv/bin/activate
```

### 2. Installer les dépendances Python

```bash
# Si vous avez un requirements.txt
pip install -r requirements.txt

# Ou installer manuellement
pip install openai anthropic google-generativeai
```

### 3. Vérifier l'installation

```bash
# Vérifier que Python est accessible
which python3
ls -la venv/bin/python3

# Tester l'exécution
./venv/bin/python3 --version
```

## Dépannage

### Erreur "ENOENT: no such file or directory"

Cette erreur signifie que le chemin Python n'existe pas. Vérifiez :

1. **Le chemin dans .env** : Assurez-vous que `PYTHON_PATH` pointe vers un fichier existant
2. **L'environnement virtuel** : Vérifiez que `venv/bin/python3` existe
3. **Les permissions** : Assurez-vous que le fichier Python est exécutable

### Vérifier les logs

Le chatbot affiche des logs détaillés. Regardez :

```bash
# Dans les logs de l'application
grep "Python command" logs/combined.log
grep "Final Python command" logs/combined.log
```

### Test manuel

Testez manuellement l'exécution Python :

```bash
cd saas
./venv/bin/python3 python/chatbot_bridge.py --help
```

## Chemins automatiques testés

Le système essaie automatiquement ces chemins dans l'ordre :

1. `PYTHON_PATH` (si défini dans .env)
2. `./venv/bin/python3` (Ubuntu/Linux)
3. `./venv/Scripts/python.exe` (Windows)
4. `/usr/bin/python3` (système Ubuntu)
5. `/usr/bin/python` (système Ubuntu)
6. `python3` (PATH)
7. `python` (PATH)
