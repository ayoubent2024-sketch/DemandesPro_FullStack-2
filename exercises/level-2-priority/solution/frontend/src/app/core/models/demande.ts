// Module 1.2 — TypeScript essentiel : types, unions, interfaces, génériques.

/** Statuts possibles d'une demande (type union). */
export type Statut = 'brouillon' | 'soumise' | 'validee' | 'rejetee';

export const STATUTS: readonly Statut[] = ['brouillon', 'soumise', 'validee', 'rejetee'];

/** Exercice niveau 2 : priorité d'une demande (« normale » par défaut côté serveur). */
export type Priorite = 'basse' | 'normale' | 'haute';

export const PRIORITES: readonly Priorite[] = ['basse', 'normale', 'haute'];

export interface Demande {
  id: string;
  titre: string;
  demandeur: string;
  email: string;
  statut: Statut;
  priorite?: Priorite; // optionnelle : les données en mémoire du niveau 1 n'en ont pas
  /** Date ISO (AAAA-MM-JJ) : une API REST renvoie des chaînes, pas des objets Date. */
  dateDepot: string;
  montant?: number | null; // optionnel : l'API renvoie null quand il n'y a pas de montant
  description?: string;
  motifRejet?: string; // renseigné quand la demande est rejetée
}

/** Une ligne de l'historique d'une demande (GET /api/demandes/<id>/historique). */
export interface Evenement {
  action: 'depot' | 'validation' | 'rejet';
  auteur: string | null;
  commentaire: string;
  date: string; // ISO 8601
}

/** Données envoyées pour créer une demande : l'id et la date sont fixés par le serveur. */
export type NouvelleDemande = Omit<Demande, 'id' | 'dateDepot'>;

/** Fonction générique : fonctionne avec n'importe quel type T. */
export function filtrer<T>(liste: readonly T[], predicat: (x: T) => boolean): T[] {
  return liste.filter(predicat);
}

/** Exercice 1.2 : compter les demandes par statut. */
export function compterParStatut(demandes: readonly Demande[]): Record<Statut, number> {
  const compte: Record<Statut, number> = { brouillon: 0, soumise: 0, validee: 0, rejetee: 0 };
  for (const d of demandes) {
    compte[d.statut]++;
  }
  return compte;
}
