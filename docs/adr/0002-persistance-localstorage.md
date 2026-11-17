# 0002 — Persistance directe dans `localStorage`

- Statut : Accepté, à revoir (dette D-07, D-08, D-15)
- Date : 2026-11-17

> Décision de fait, documentée a posteriori. Elle décrit l'état du code, pas une conception complète.

## Contexte

Le jeu est un logiciel local pour enfants : il n'y a ni serveur, ni compte, ni réseau ([`DEBT.md`](../DEBT.md) §1.3). Chaque poste garde ses profils (3 au maximum). Il faut donc un stockage qui :

- fonctionne sans backend ;
- marche à l'identique dans le navigateur et dans l'application Electron ;
- ne demande aucune dépendance supplémentaire.

## Décision

Le stockage passe par `localStorage`, appelé **directement** depuis les composants et `App.jsx`, sans couche d'abstraction.

Clés utilisées (préfixe `_v{n}` pour les migrations de format) :

| Clé | Contenu |
|---|---|
| `currentProfile_v1` | profil actif |
| `heroProfileNames_v1` | noms des profils (JSON) |
| `heroParentStatus_v1` | statut parental (JSON) |
| `heroSkills_v23_p{id}` | progression par profil (JSON) |
| `heroSkills_v23` | clé héritée du profil 1, relue en secours |
| `borderEffect_p{id}`, `borderColor_p{id}` | cosmétiques |
| clé `PHANTOM_COOLDOWN_KEY` | cooldown de l'événement Phantom |

## Conséquences

Positives

- Aucune dépendance ni infrastructure.
- Sauvegarde immédiate, pas de gestion de connexion.

Négatives (dettes ouvertes)

- **Aucune validation** : `JSON.parse` non protégé à l'initialisation ; une valeur corrompue fait planter le démarrage (D-08, procédure dans le [runbook](../RUNBOOK.md#écran-blanc-au-démarrage)).
- **Persistance dupliquée** : cinq « loaders » relisent et parsent `localStorage` chacun à leur façon (D-07).
- **Logique couplée** : l'événement Phantom mélange probabilité, cooldown et stockage (D-15).
- **Pas de sauvegarde ni d'export** : effacer le navigateur efface les profils.
- **Pas de migration formalisée** : le suffixe `_v23` est ajouté à la main.

## Évolution prévue

Introduire une couche `storage` (lecture/écriture typées, validation, valeurs par défaut en cas d'erreur) dans `src/utils/`, puis migrer les appels un par un. Ce changement fera l'objet d'un ADR remplaçant celui-ci (ex. `0003-couche-storage`).

## Alternatives écartées

- **IndexedDB** : plus complexe, aucun gain pour quelques kilo-octets de JSON.
- **Fichier local via Electron (`fs`)** : impose un canal IPC et un `preload`, absents aujourd'hui (D-26) ; à reconsidérer si l'export des profils devient une exigence.
- **Serveur / comptes** : hors périmètre du projet.
