# Mise en place de SonarQube

Deux usages :

- **SonarQube Cloud sur le miroir de CI** (automatique, rien à installer) : voir la section suivante.
- **SonarQube en local** (édition Community, Docker) : sections 1 à 6.

## SonarQube Cloud (miroir de CI)

Le projet `ben97100_codewash-ci-mirror` est analysé automatiquement par SonarQube Cloud à chaque PR et à chaque push
sur `main` du miroir (ADR 0015). Le résultat s'affiche dans la PR (check **SonarCloud Code Analysis** et commentaire).
Ce check n'est **pas requis** pour fusionner : la quality gate de la CI est `check` (ESLint, tests, couverture).

**Configuration** : `.sonarcloud.properties` à la racine (D-51). L'analyse automatique lit ce fichier et **ignore**
`sonar-project.properties`. Ce qu'il règle :

| Réglage | Valeur | Pourquoi |
|---|---|---|
| `sonar.sources` | `src`, `electron`, `scripts` (hors `src/tests`) | le code de production seulement |
| `sonar.tests` | `src/tests` | les tests ne comptent ni dans la duplication ni dans les notes de sécurité |
| hors analyse | `docs/` | `docs/metrics/*.json` contient une clé `"tokens"` que Sonar prenait pour un secret (note E en sécurité) |
| `sonar.cpd.exclusions` | `src/i18n/locales/**`, `src/constants/**` | données (traductions, banque de questions) de même forme d'une entrée à l'autre, pas du code dupliqué |

**Lire la quality gate** : elle porte sur le **nouveau code** (les lignes changées par la PR). Tant que le `main` du
miroir avait 278 commits de retard, chaque PR comptait tout le projet comme nouveau code (duplication 6,8 %,
seuil 3 %). Depuis la synchronisation (PR #61), seules les lignes de la PR comptent.

**Vérifié** le 2026-11-29 : premier run avec ce fichier (branche `docs/D-49-ci-miroir-mesures`, `c3fa521`) :
**Quality Gate passed**. Les problèmes de fiabilité de l'ensemble du projet (hors nouveau code) se lisent dans le
tableau de bord SonarQube Cloud (lien « See analysis details » du check).

## Prérequis

- Docker installé (`docker -v`)
- Node 20 ou plus (`node -v`)
- Dépendances installées (`npm install`)

## Fichiers du dépôt liés à Sonar

| Fichier | Rôle |
|---|---|
| `sonar-project.properties` | Configuration de l'analyse **locale** : clé du projet, dossiers analysés, exclusions, URL du serveur |
| `.sonarcloud.properties` | Configuration de l'analyse **automatique de SonarQube Cloud** (miroir de CI) |
| `.gitignore` | Ignore `.scannerwork/` (dossier temporaire du scanner) |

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

## 4. Passer le token

Le token se donne dans la variable d'environnement `SONAR_TOKEN`, au moment de lancer l'analyse (étape 5). Il n'est
écrit dans **aucun fichier du projet** (pas de fichier `.env`) : ne jamais le commiter ni le partager.

## 5. Lancer l'analyse

```bash
SONAR_TOKEN=votre_token npx --package=sonarqube-scanner@5 sonar-scanner-npm
```

`npx` télécharge le scanner (paquet `sonarqube-scanner`, il n'est plus dans les dépendances du projet ni dans les
scripts `npm` : retirés le 2026-11-17 par la réparation d'un merge, `29cadff`). Le scanner lit le token dans
`SONAR_TOKEN` et l'URL du serveur dans `sonar-project.properties`.

L'analyse doit se terminer par `EXECUTION SUCCESS`.

## 6. Lire le rapport

Ouvrir http://localhost:9000/dashboard?id=codewash. On y trouve :

- **Quality Gate** : réussi ou échoué
- **Bugs**, **Vulnerabilities**, **Security Hotspots**
- **Code Smells** : problèmes de maintenabilité
- **Duplications**
- **Coverage** : reste à 0 % dans Sonar, car le rapport de couverture ne lui est pas transmis (voir « Limites »)

## Limites actuelles

- **Couverture absente de Sonar** : les tests existent (Vitest, 99 % des lignes), mais le rapport `lcov` n'est pas
  transmis à Sonar (l'analyse automatique de SonarQube Cloud ne peut pas le recevoir ; il faudrait une analyse lancée
  par la CI avec `sonar.javascript.lcov.reportPaths`). La couverture se lit dans la CI (`npm run test:coverage`).
- SonarQube Cloud tourne sur le miroir, hors du dépôt Epitech (ADR 0015) ; il n'est pas un check requis.
- Le rapport ESLint n'est pas importé dans Sonar.
