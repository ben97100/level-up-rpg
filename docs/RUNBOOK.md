# Runbook — Level Up RPG

Procédures pour les incidents courants. Chaque section : **symptôme → diagnostic → action**.
Les identifiants `D-xx` renvoient au registre [`DEBT.md`](DEBT.md).

Avant toute action sur `main` : le dépôt exige une PR et des checks verts (voir [`CI.md`](CI.md)). Un correctif à chaud passe donc par une branche et une PR, même urgent.

---

## Écran blanc au démarrage

**Symptôme** : le jeu s'ouvre sur un écran vide.

**Depuis D-08 (2026-11-25)**, une sauvegarde corrompue (noms des profils, statut parent, profil en cours, progression) ne bloque plus le démarrage : le jeu repart avec les valeurs par défaut et écrit un avertissement dans la console (« … illisible : valeurs par défaut utilisées »). Un écran blanc a donc une autre cause : lire l'erreur dans la console.

**Diagnostic** : ouvrir la console (F12 dans le navigateur ; en `npm run electron:dev`, F12 fonctionne aussi) et lire l'erreur. Si une clé de sauvegarde est en cause, la procédure ci-dessous permet de la sauvegarder puis de l'effacer.

**Action**

1. **Sauvegarder d'abord** les données, car `localStorage.clear()` efface les 3 profils. Dans la console :
   ```js
   copy(JSON.stringify(localStorage))
   ```
   Coller le résultat dans un fichier `sauvegarde.json`.
2. Effacer la clé fautive plutôt que tout, si elle est identifiable (`heroSkills_v23_p1`, `heroProfileNames_v1`, `heroParentStatus_v1`, `currentProfile_v1`…) :
   ```js
   localStorage.removeItem('NOM_DE_LA_CLE')
   ```
   Sinon, effacer tout : `localStorage.clear()`.
3. Recharger la page.
4. Pour restaurer : `Object.entries(JSON.parse(contenu)).forEach(([k, v]) => localStorage.setItem(k, v))`, puis recharger.

---

## L'écran de chargement reste affiché

**Symptôme** : l'écran « LOADING... » (ou la barre et le pourcentage) ne laisse pas place au jeu.

**Normal** : le jeu s'affiche au plus tard **10 s** après l'ouverture, même si des images manquent (ADR 0010).

**Diagnostic** : ouvrir la console (F12).
- Des avertissements `[preload] … non chargée` : des images de l'écran d'accueil manquent ou sont lentes ; le jeu démarre
  quand même. Vérifier que `dist/assets/` (ou `public/assets/`) contient bien les fichiers cités.
- Seul « LOADING... » reste affiché, **sans barre** : le JavaScript ne s'est pas lancé (erreur dans la console, fichier
  `dist/assets/index-*.js` absent). Relancer `npm run build`, puis voir « Écran blanc au démarrage » si une erreur cite
  une sauvegarde.
- Barre bloquée **plus de 10 s** : régression du délai maximum. Le test `src/tests/characterisation/app/main.render.test.jsx`
  doit le détecter (`npm test`).

**Mesurer** : `npm run build && npm run perf:startup` (voir `docs/PERFORMANCE.md`).

---

## Un rapport de bug n'arrive pas

**Symptôme** : un joueur dit avoir envoyé un rapport, l'équipe ne l'a pas reçu.

**Diagnostic** :
- Message « Le rapport a été enregistré sous … » côté joueur : l'envoi automatique n'a pas eu lieu (pas d'URL configurée
  au build, hors ligne, ou serveur en erreur) ; le rapport est dans le fichier téléchargé, à joindre à l'e-mail.
- Vérifier la configuration du build : `VITE_BUG_REPORT_URL` et `VITE_BUG_REPORT_EMAIL` (voir `docs/BUG_REPORTING.md` §2).
- Console du jeu (F12) : avertissements `[bugReport] envoi refusé (…)` ou `envoi impossible`.

**Action** : reproduire avec le serveur de test (`npm run bug:server`, puis
`VITE_BUG_REPORT_URL=http://localhost:4300/bug-reports npm run dev`) ; si le test passe, le problème est côté service de
réception (adresse, disponibilité, CORS : il doit accepter `POST` JSON depuis l'origine du jeu).

---

## Le jeu ne se lance pas en Electron (`electron:dev`)

**Symptôme** : fenêtre vide ou erreur au lancement.

**Diagnostic** : `electron/main.js` charge `dist/index.html`. Si `dist/` est absent ou périmé, la fenêtre est vide.

**Action** : `npm run build` puis `npm run electron:dev`. Si `npm run build` échoue, voir la section suivante.

---

## Le build Vite échoue

**Diagnostic** : reproduire en local avec `npm run build` et lire la première erreur.

**Causes fréquentes**

- Import d'un fichier renommé ou supprimé : vérifier les chemins relatifs dans `src/`.
- Dépendances désynchronisées : `rm -rf node_modules && npm ci`.
- Version de Vite : le projet utilise Vite 8 officiel (Rolldown intégré, ADR 0009), sans `overrides`. `@vitejs/plugin-react` doit rester en version ≥ 5.2 (les versions plus anciennes refusent Vite 8 : `npm ls vite` affiche alors `invalid`). Vitest 5 accepte Vite 6, 7 et 8.

---

## La CI est rouge

D'abord, **où** est-elle rouge, et **quel message** ? Trois cas ne viennent pas du code ([`CI.md`](CI.md), ADR 0015) :

| Où | Message | Que faire |
|---|---|---|
| dépôt Epitech, `check` rouge en 15 s | *« missing gitleaks license »* | rien côté code : l'action gitleaks exige une licence sur un dépôt d'organisation. Lire le résultat de `check` sur le miroir. |
| dépôt Epitech, tous les jobs en 2 à 6 s (jusqu'au 2026-11-30) | *« The job was not started because recent account payments have failed… »* | facturation de l'organisation (D-49) : lire la CI du miroir. |
| miroir, `check` ou `windows-build` | *« Artifact storage quota has been hit »* | supprimer les anciens artefacts du miroir (commande dans `CI.md`, limites), puis relancer le run. |

La CI complète tourne sur le miroir `ben97100/codewash-ci-mirror` : y pousser la branche et lire ses runs.

Reproduire en local, dans cet ordre (les mêmes étapes que `.github/workflows/ci.yml`) :

```bash
npm ci
npm run lint
npm run format:check
npm run test:coverage
npm run build
npm run test:e2e        # job e2e (une fois par machine : npx playwright install chromium)
```

| Étape en échec | Action |
|---|---|
| **gitleaks** (secret détecté) | Traiter comme une fuite : **révoquer et régénérer le secret immédiatement** (GitHub → Settings → Secrets, ou le fournisseur). Puis retirer le secret du code. N'ajouter une exception dans `.gitleaks.toml` que pour un faux positif avéré, et le déclarer dans `DEBT.md`. |
| **Audit prod** (`npm audit --omit=dev --audit-level=high`) | Mettre à jour la dépendance concernée (`npm update <paquet>`) ; si aucun correctif, documenter dans `DEBT.md` avant tout contournement. |
| **Lint** | `npm run lint`, corriger la règle signalée. |
| **Format** | `npm run format` puis committer. |
| **Tests / seuil de couverture** | Lire le test en échec. Si le seuil bloque sans régression réelle, le seuil est dans `vite.config.js` : toute baisse doit être justifiée et notée dans `DEBT.md` (ex. passage de 15 à 14 %, voir journal). |
| **Build / packaging** | Voir « Le build Vite échoue » ; pour l'exe, vérifier `build` dans `package.json`. |
| **e2e** (job `e2e`) | Télécharger l'artefact **playwright-report** du run, puis `npx playwright show-report playwright-report` : l'erreur, la capture et la trace de chaque test en échec. Relancer en local avec `npm run test:e2e` (ou `npx playwright test <fichier> --headed` pour voir le navigateur). Un test marqué *flaky* (passé au second essai) est à rendre stable : attendre un élément plutôt qu'un délai. Voir [`E2E.md`](E2E.md). |

Si la CI échoue uniquement en CI (et non en local) : vérifier la version de Node (22 en CI) et l'écart de couverture local/CI (D-01, journal de `DEBT.md`).

---

## Une release publiée est défectueuse

Une release GitHub est créée à **chaque push sur `main`** (tag `build-<run_id>`).

1. Retirer la release et son tag (identifiant visible dans *Releases*) :
   ```bash
   gh release delete build-<run_id> --cleanup-tag --yes
   ```
2. Revert du commit fautif sur une branche, puis PR vers `main` :
   ```bash
   git checkout -b issue-<numéro>-revert-<sujet>
   git revert <sha>
   git push -u origin issue-<numéro>-revert-<sujet>
   ```
3. Une fois la PR mergée, le workflow *Build Windows EXE* republie une release saine.

---

## Régression fonctionnelle après un merge

1. Identifier le commit fautif : `git log --oneline` puis `git bisect` si nécessaire.
2. Revert via PR (procédure ci-dessus).
3. Si la régression touche la sauvegarde des joueurs, prévenir avant tout nettoyage : les données sont dans `localStorage` de chaque poste et ne sont pas centralisées.
4. Ajouter un test qui reproduit la régression avant de la corriger, quand c'est possible.

---

## Fuite de secret dans l'historique git

1. **Révoquer le secret en premier** ; le retirer de l'historique ensuite ne suffit pas.
2. Retirer le secret du code dans une PR.
3. Un nettoyage de l'historique (`git filter-repo`) réécrit les SHA : à coordonner avec les autres contributeurs et à faire uniquement après révocation.

Secrets utilisés par la CI : voir [`CI.md`](CI.md#secrets).

---

## Sauvegarde et réinitialisation des joueurs

Pas de serveur : les données vivent dans le navigateur ou l'application Electron de chaque poste.

- Réinitialisation volontaire : bouton *Reset* dans le jeu.
- Sauvegarde avant intervention : procédure de la section « Écran blanc au démarrage ».
- Il n'existe pas encore de sauvegarde automatique ni d'export (voir [ADR 0002](adr/0002-persistance-localstorage.md)).

### Récupérer une progression abîmée

Symptôme : un joueur repart au niveau 1, et la console affiche `[saveRepository] « heroSkills_v23_p1 » illisible : copie gardée…`.
Depuis D-17, l'ancienne progression n'est pas perdue : elle est gardée dans une clé de secours.

1. Ouvrir les outils du navigateur (F12), onglet **Application**, puis **Local Storage**.
2. Copier la valeur de `heroSkills_v23_p{id}_corrupt` (`{id}` = numéro du profil).
3. La réparer dans un éditeur de texte (souvent un JSON coupé : refermer les `}`), puis vérifier qu'elle est lisible avec un validateur JSON.
4. La coller dans `heroSkills_v23_p{id}`, supprimer `heroSkills_v23_p{id}_corrupt`, puis recharger la page.

Format attendu : `docs/SAVE_FORMAT.md` §3.

---

## Micro ou son ne fonctionnent pas

Voir le tableau de dépannage du [README](../README.md#dépannage) et [`MICROPHONE_FEATURE.md`](MICROPHONE_FEATURE.md).

---

## Tester le micro à la main

La reconnaissance vocale (lecture à voix haute) ne se teste pas automatiquement : les tests simulent le micro. À refaire
après tout changement de `useVoice.js`, de `src/domain/voice.js` ou des mots d'une langue (D-23).

**Prérequis** : Chrome ou Edge (Firefox et Safari n'ont pas `webkitSpeechRecognition`), un micro, une connexion Internet
(la reconnaissance de Chrome passe par un service en ligne). `npm run dev`, ouvrir http://localhost:5173/.

**En anglais** (Settings → Language → English)

1. Carte **Reading**, bouton d'action, puis le bouton micro (« Tap to Speak ») ; autoriser le micro si Chrome le demande.
2. La case affiche « Listening... ». Lire le mot affiché à voix haute : le coup part (le mob perd des PV).
3. Dire un autre mot : la case tremble en rouge (mauvaise réponse). Si le mot affiché est « SUN », dire « son » : accepté.

**En français** (Paramètres → Langue → Français)

1. Même chemin : carte **Lecture**, « Lancer ! », bouton micro (« Appuyez pour parler ») ; la case affiche « Écoute... ».
2. Lire le mot affiché (ex. « BOL ») : le coup part. Un mot accentué (« ÉLÉPHANT ») est accepté tel qu'entendu.
3. Si le mot est « MER », dire « mère » : accepté (homophone) ; dire « lac » : mauvaise réponse.
4. Couper le micro : « Micro coupé ». Refuser l'autorisation : « Micro non autorisé ».

**Si ça ne marche pas** : console (F12), messages `[Speech Recognition]`. `not-allowed` = autorisation refusée (icône
micro dans la barre d'adresse) ; `network` = pas d'accès au service de reconnaissance ; mots toujours refusés en
français = vérifier que la langue du micro est bien `fr-FR` (`words.speech` dans `src/i18n/locales/fr.js`).

