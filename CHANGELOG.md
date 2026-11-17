# Changelog

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/).
Le projet n'a pas encore de numéro de version (`0.0.0`) ; les entrées sont regroupées par état du dépôt.

## Non publié

Différences avec la version reçue (import initial `6e046d4`), par ordre chronologique.

### Ajouté

- **Tests unitaires** avec Vitest, Testing Library, jsdom et couverture V8 ; scripts `npm test` et `npm run test:coverage` ; seuil de couverture en CI.
- **Tests de caractérisation** de `gameUtils.js` et `achievementUtils.js`, qui figent le comportement actuel, y compris deux défauts connus (D-27, D-28).
- **Prettier** : configuration, scripts `format` et `format:check`, code reformaté.
- **CI** (`.github/workflows/ci.yml`) : secrets (gitleaks), audit prod, lint, format, tests avec couverture, build Vite, packaging Electron Linux, build de l'exe Windows portable (sur chaque PR et push).
- **Release automatique** (`.github/workflows/build-exe.yml`) : sur chaque push sur `main`, lint et tests, puis exe Windows et SHA-256 publiés dans une release GitHub.
- **Documentation** : `docs/DEBT.md` (registre de dette, carte du code, baseline), `docs/CI.md`, `README.md` complet, `CONTRIBUTING.md`, `CHANGELOG.md`, `docs/RUNBOOK.md`, `docs/adr/`.
- Carte CodeCharta `*.cc.json.gz` à la racine.

### Modifié

- Node.js passé de 20 à 22 en CI (Vitest 5 et jsdom 31 exigent Node ≥ 22.12).
- Nom du projet harmonisé : `package.json` et `package-lock.json` passent de `eliott-rpg-game` à `level-up-rpg`, titre de la page `Level Up RPG`. L'identifiant d'application Electron `com.leveluprpg.game` est inchangé.
- `.gitignore` : ajout de `.env` et correction du motif `.DS_Store`.

### Connu, non corrigé

Voir [`docs/DEBT.md`](docs/DEBT.md) pour la liste complète. Points notables : sauvegarde corrompue qui empêche le démarrage (D-08), `Math.random` non injectable (D-12), bug de soustraction produisant des réponses négatives (D-27).
