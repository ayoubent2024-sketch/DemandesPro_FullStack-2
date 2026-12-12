// Module 3.5 — Bilinguisme français-arabe avec bascule RTL.
//
// Cette version est une traduction « à l'exécution » volontairement simple, pour montrer
// la bascule de direction (dir="rtl") et les propriétés CSS logiques.
// En production : @angular/localize (un build par langue) ou une bibliothèque comme Transloco.
import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';

export type Langue = 'fr' | 'ar';

const TEXTES = {
  fr: {
    appli: 'DemandesPro',
    demandes: 'Demandes',
    nouvelle: 'Nouvelle demande',
    recherche: 'Recherche',
    tableau: 'Tableau de bord',
    atelier: 'Atelier niveau 1',
    connexion: 'Connexion',
    deconnexion: 'Déconnexion',
    langue: 'العربية',
  },
  ar: {
    appli: 'طلباتي برو',
    demandes: 'الطلبات',
    nouvelle: 'طلب جديد',
    recherche: 'بحث',
    tableau: 'لوحة القيادة',
    atelier: 'ورشة المستوى 1',
    connexion: 'تسجيل الدخول',
    deconnexion: 'تسجيل الخروج',
    langue: 'Français',
  },
} as const;

export type CleTexte = keyof (typeof TEXTES)['fr'];

@Injectable({ providedIn: 'root' })
export class LangueService {
  private readonly document = inject(DOCUMENT);
  readonly langue = signal<Langue>('fr');
  readonly direction = computed(() => (this.langue() === 'ar' ? 'rtl' : 'ltr'));

  constructor() {
    // effect() : effet de bord légitime, synchroniser le DOM hors du template.
    effect(() => {
      const html = this.document.documentElement;
      html.lang = this.langue();
      html.dir = this.direction();
    });
  }

  t(cle: CleTexte): string {
    return TEXTES[this.langue()][cle];
  }

  basculer(): void {
    this.langue.update((l) => (l === 'fr' ? 'ar' : 'fr'));
  }
}
