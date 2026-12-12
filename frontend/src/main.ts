// Module 1.1 — Point d'entrée : démarre le composant racine avec sa configuration.
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { appConfig } from './app/app.config';

registerLocaleData(localeFr); // formats de date et de nombre en français

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
