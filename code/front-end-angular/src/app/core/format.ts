import { Pipe, PipeTransform } from '@angular/core';
import { StatutCampagne, StatutClient, StatutDevis } from './models';

const MONTANT = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const ENTIER = new Intl.NumberFormat('fr-FR');

/** Montant en dinars, trois décimales. `null` s'affiche « — ». Sans unité quand l'en-tête de colonne dit déjà « DT ». */
export function montant(v: number | null | undefined, unite = true): string {
  return v === null || v === undefined ? '—' : `${MONTANT.format(v)}${unite ? ' DT' : ''}`;
}

export function entier(v: number | null | undefined): string {
  return v === null || v === undefined ? '—' : ENTIER.format(v);
}

/** Ratio (0.75) en pourcentage (75 %). `null` (calcul impossible) s'affiche « — ». */
export function pourcentage(v: number | null | undefined): string {
  if (v === null || v === undefined) {
    return '—';
  }
  const p = Math.round(v * 100);
  return `${p < 0 ? '−' : ''}${Math.abs(p)} %`;
}

/**
 * Date ISO en jj/mm/aaaa. Une date seule (2026-12-08) est affichée telle quelle ; un instant (2026-12-08T23:30:00Z)
 * est d'abord ramené à l'heure locale : à Tunis, 23 h 30 UTC, c'est déjà le lendemain.
 */
export function dateFr(v: string | null | undefined): string {
  if (!v) {
    return '—';
  }
  if (v.length > 10) {
    const d = new Date(v);
    if (!isNaN(d.getTime())) {
      const deux = (n: number) => String(n).padStart(2, '0');
      return `${deux(d.getDate())}/${deux(d.getMonth() + 1)}/${d.getFullYear()}`;
    }
  }
  const [a, m, j] = v.substring(0, 10).split('-');
  return `${j}/${m}/${a}`;
}

export const LIBELLES = {
  client: { PROSPECT: 'Prospect', CLIENT: 'Client', INACTIF: 'Inactif' } as Record<StatutClient, string>,
  type: { PARTICULIER: 'Particulier', ENTREPRISE: 'Entreprise' } as Record<string, string | undefined>,
  devis: {
    BROUILLON: 'Brouillon', ENVOYE: 'Envoyé', ACCEPTE: 'Accepté', REFUSE: 'Refusé', EXPIRE: 'Expiré', ANNULE: 'Annulé',
  } as Record<StatutDevis, string>,
  campagne: { BROUILLON: 'Brouillon', ACTIVE: 'Active', SUSPENDUE: 'Suspendue', TERMINEE: 'Terminée' } as Record<StatutCampagne, string>,
  objectif: { ACQUISITION: 'Acquisition', FIDELISATION: 'Fidélisation', VENTES: 'Ventes' } as Record<string, string | undefined>,
  canal: { FACEBOOK: 'Facebook', INSTAGRAM: 'Instagram', GOOGLE_ADS: 'Google Ads', EMAIL: 'E-mail' } as Record<string, string | undefined>,
  interaction: { APPEL: 'Appel', EMAIL: 'E-mail', REUNION: 'Réunion' } as Record<string, string | undefined>,
};

@Pipe({ name: 'montant', standalone: true })
export class MontantPipe implements PipeTransform {
  transform(v: number | null | undefined, unite = true): string { return montant(v, unite); }
}

@Pipe({ name: 'entier', standalone: true })
export class EntierPipe implements PipeTransform {
  transform(v: number | null | undefined): string { return entier(v); }
}

@Pipe({ name: 'pourcentage', standalone: true })
export class PourcentagePipe implements PipeTransform {
  transform(v: number | null | undefined): string { return pourcentage(v); }
}

@Pipe({ name: 'dateFr', standalone: true })
export class DateFrPipe implements PipeTransform {
  transform(v: string | null | undefined): string { return dateFr(v); }
}
