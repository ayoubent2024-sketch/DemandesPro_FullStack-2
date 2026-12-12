# Exercice niveau 1 : total des montants et tri

**Modules concernés :** 1.4 (template, control flow) et 1.5 (signals, `computed`).
**Durée indicative :** 20 à 30 minutes.
**Fichier à modifier :** `frontend/src/app/features/atelier/atelier-niveau1.ts`
**Page :** http://localhost:4200/atelier-niveau-1 (aucune connexion ni API nécessaire)

## Énoncé

Dans l'atelier du niveau 1 :

1. À la fin de la ligne du compteur, affichez le **montant total des demandes visibles**, au format `165 000 DZD`.
   Le total doit suivre le filtre : avec le filtre « Validée », il ne compte que les demandes validées.
2. Ajoutez un bouton **« Trier par montant »** qui affiche les demandes du plus grand au plus petit montant.
   Un second clic revient à l'ordre d'origine, et le libellé devient « Ordre d'origine ».
3. Une demande **sans montant** compte pour 0.

## Indices

- Une valeur dérivée d'autres signals se calcule avec `computed()`.
- L'état « trié ou non » est un `signal<boolean>`.
- `Array.prototype.sort()` modifie le tableau sur place : triez une copie.
- Le pipe `currency` formate un montant : `{{ x | currency: 'DZD' : 'code' : '1.0-0' }}`.

## Critères de réussite

- [ ] Le total change quand on change de filtre.
- [ ] Le tri ne modifie pas l'ordre de la liste d'origine (`visibles()`).
- [ ] Aucun `NaN` quand une demande n'a pas de montant.
- [ ] `npx ng lint` et `npx ng test` passent.

## Vérifier avec les tests

Copiez `solution/atelier-niveau1.spec.ts` à côté de votre composant, puis lancez `npx ng test`.
Les trois tests vérifient le total, le total filtré et le tri sans modification de la liste d'origine.

## Solution

Dans `solution/atelier-niveau1.ts`. Ne l'ouvrez qu'après avoir essayé.
