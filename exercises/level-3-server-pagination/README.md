# Exercice niveau 3 : pagination serveur sans casser ses clients

**Modules concernés :** 3.1 (`linkedSignal`, `httpResource`), 3.2 (performance), 3.4 (architecture), et le backend Django.
**Durée indicative :** 1 heure à 1 h 30.

## Contexte

La liste charge aujourd'hui **toutes** les demandes puis découpe les pages dans le navigateur.
Avec 50 000 demandes, c'est intenable. Mais attention : la recherche et le tableau de bord appellent
la même URL `GET /api/demandes` et attendent un **tableau**. Activer la pagination partout les casserait.

## Énoncé

1. **Django** : une pagination **à la demande**. Avec `?page=`, l'API renvoie `{ count, next, previous, results }`
   (5 par page, `?page_size=` jusqu'à 50). Sans `?page`, elle renvoie toujours un tableau simple.
2. **Django** : `GET /api/demandes/stats` renvoie le nombre de demandes par statut, **calculé par la base de données**.
3. **Angular** : la liste ne demande que la page affichée ; la page revient à 1 quand le filtre change ;
   le nombre de pages vient de `count`.
4. **Angular** : le graphique de répartition lit `/api/demandes/stats` sur la liste, et `store.parStatut()` sur le tableau de bord.

## Indices

- Surchargez `paginate_queryset` d'une sous-classe de `PageNumberPagination` : renvoyer `None` désactive la pagination.
- `@action(detail=False)` ajoute une route `/api/demandes/stats` au ViewSet.
- `values('statut').annotate(n=Count('id'))` fait un `GROUP BY` en SQL.
- Déclarez le `linkedSignal` de la page **avant** la ressource qui le lit.
- En test, `whenStable()` attend la fin des requêtes HTTP : avancez avec `TestBed.tick()`, répondez, puis attendez.

## Critères de réussite

- [ ] `GET /api/demandes` (sans `page`) renvoie toujours un tableau : recherche et tableau de bord fonctionnent.
- [ ] `GET /api/demandes?page=1` renvoie une enveloppe avec `count` et 5 résultats ; `?page=99` renvoie 404.
- [ ] Dans le navigateur, « Suivante » envoie `?page=2`, et un changement de filtre renvoie `?page=1`.
- [ ] Le graphique ne télécharge plus toutes les demandes.
- [ ] Backend : `python manage.py test` · Frontend : `npx ng lint` et `npx ng test` passent.

## Solution

Dans `solution/` (fichiers aux mêmes chemins que dans le projet) et `pagination.patch` :

```bash
git apply exercises/level-3-server-pagination/solution/pagination.patch
```
