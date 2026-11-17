# Mise en place de SonarQube

Ce guide explique comment analyser la qualité du code de CodeWash avec SonarQube (édition Community, en local).

## Prérequis

- Docker installé (`docker -v`)
- Node 20 ou plus (`node -v`)
- Dépendances installées (`npm install`)

## Fichiers du dépôt liés à Sonar

| Fichier | Rôle |
|---|---|
| `sonar-project.properties` | Configuration de l'analyse : clé du projet, dossiers analysés, exclusions, URL du serveur |
| `package.json` | Script `npm run sonar` et dépendance `sonarqube-scanner` |
| `.gitignore` | Ignore `.env` (token) et `.scannerwork/` (dossier temporaire du scanner) |

## 1. Lancer le serveur SonarQube

```bash
docker run -d --name sonarqube -p 9000:9000 sonarqube:community
```

Attendre environ une minute, puis ouvrir http://localhost:9000.

- Identifiants par défaut : `admin` / `admin`
- Changer le mot de passe quand c'est demandé.

Les fois suivantes : `docker start sonarqube` (et `docker stop sonarqube` pour l'arrêter).

## 2. Créer le projet

1. *Create project* > *Manually*
2. Project key : `codewash` (doit être identique à `sonar.projectKey` dans `sonar-project.properties`)
3. Choisir le nom d'affichage et la branche principale (`main`)
4. *Set up new code* : choisir **Previous version**
5. Choisir *Locally* pour l'analyse

## 3. Générer un token

1. Avatar en haut à droite > *My Account* > onglet *Security*
2. Donner un nom (ex. `codewash`), type *Project Analysis Token* ou *User Token*, puis *Generate*
3. Copier le token tout de suite : il ne s'affiche qu'une seule fois. S'il est perdu, il faut en générer un nouveau.

## 4. Créer le fichier `.env`

À la racine du projet :

```
SONAR_TOKEN=votre_token
```

`.env` est dans `.gitignore` : ne jamais le commiter ni partager le token.

## 5. Lancer l'analyse

```bash
npm run sonar
```

Le script exécute `node --env-file=.env node_modules/.bin/sonar-scanner-npm`, qui lit le token dans `.env` et l'URL du serveur dans `sonar-project.properties`.

L'analyse doit se terminer par `EXECUTION SUCCESS`.

## 6. Lire le rapport

Ouvrir http://localhost:9000/dashboard?id=codewash. On y trouve :

- **Quality Gate** : réussi ou échoué
- **Bugs**, **Vulnerabilities**, **Security Hotspots**
- **Code Smells** : problèmes de maintenabilité
- **Duplications**
- **Coverage** : reste à 0 % tant que le projet n'a pas de tests

## Limites actuelles

- Pas de couverture de tests : le projet n'a aucun test. Il faudrait ajouter Vitest, puis `sonar.javascript.lcov.reportPaths`.
- Pas d'intégration CI (`.github/workflows`).
- Le rapport ESLint n'est pas importé dans Sonar.
