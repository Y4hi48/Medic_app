# Dépendances manquantes

## PDF Processing

### pdf-parse (Recommandé)
Pour une extraction de texte PDF complète, installez `pdf-parse` :

```bash
npm install pdf-parse
# ou
pnpm add pdf-parse
```

### Alternatives disponibles
Le projet inclut déjà :
- `pdf-lib` - Manipulation de PDF
- `pdfjs-dist` - Rendu et extraction PDF (plus complexe)

## Installation des dépendances manquantes

```bash
# Dépendances PDF
pnpm add pdf-parse

# Dépendances de développement (optionnel)
pnpm add -D @types/pdf-parse
```

## Configuration

Après installation, redémarrez le serveur de développement :

```bash
pnpm dev
```

## Fallback

Si `pdf-parse` n'est pas installé, l'API retournera un message d'erreur explicite indiquant que l'extraction PDF n'est pas disponible.
