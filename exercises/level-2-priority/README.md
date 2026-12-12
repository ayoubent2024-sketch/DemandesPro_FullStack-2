# Exercice niveau 2 : la priorité, de Django au formulaire Angular

**Modules concernés :** 2.2 (HTTP), 2.3 (Signal Forms), 2.6 (tests), et le backend Django.
**Durée indicative :** 45 minutes à 1 heure.

## Énoncé

Les valideurs veulent repérer les demandes urgentes. Ajoutez un champ **priorité** de bout en bout :

1. **Django** : un champ `priorite` sur le modèle `Demande`, avec trois valeurs : `basse`, `normale`, `haute`.
   Valeur par défaut : `normale`. Créez la migration.
2. **API** : exposez `priorite` dans le serializer et permettez le filtre `?priorite=haute`.
   Une valeur inconnue doit être refusée (400).
3. **TypeScript** : ajoutez le type `Priorite` et le champ dans l'interface `Demande`.
4. **Formulaire** : un `<select>` lié par Signal Forms, « Normale » présélectionnée.
5. **Carte** : une étiquette « Priorité haute » sur les demandes urgentes, et rien pour les autres.

## Indices

- `models.TextChoices` donne à la fois les valeurs autorisées et les libellés.
- `filterset_fields` du ViewSet accepte plusieurs champs.
- Le JSON doit garder exactement le nom `priorite` des deux côtés.
- `[formField]` fonctionne aussi sur un `<select>`.
- Les données en mémoire de l'atelier du niveau 1 n'ont pas de priorité : rendez le champ optionnel côté TypeScript.

## Critères de réussite

- [ ] `python manage.py makemigrations --check` ne détecte plus rien.
- [ ] Une demande créée sans priorité vaut `normale` ; `urgentissime` est refusé.
- [ ] `GET /api/demandes?priorite=haute` ne renvoie que les urgentes.
- [ ] Une demande créée « Haute » depuis le formulaire affiche l'étiquette dans la liste.
- [ ] Backend : `python manage.py test` · Frontend : `npx ng lint` et `npx ng test` passent.

## Solution

Dans `solution/` : les fichiers modifiés, aux mêmes chemins que dans le projet, et `priorite.patch`.
Pour appliquer toute la solution d'un coup, depuis la racine du projet :

```bash
git apply exercises/level-2-priority/solution/priorite.patch
cd backend && python manage.py migrate
```
