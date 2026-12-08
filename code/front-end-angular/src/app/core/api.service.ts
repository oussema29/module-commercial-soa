import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, expand, map, reduce, EMPTY } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  Campagne, Canal, Categorie, Client, Contact, Contenu, Devis, Interaction, Invitation, Page, Performance,
  PerformancesCampagnes, Produit, PublicCible, ReponseClient, StatistiquesCampagnes, StatistiquesClients,
  StatistiquesDevis, Taxe,
} from './models';

type Filtres = Record<string, string | number | null | undefined>;

/** Lectures seules (incréments 1 à 4). Toutes passent par la passerelle (préfixe /api). */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly base = environment.api;

  constructor(private http: HttpClient) {}

  private get<T>(chemin: string, filtres: Filtres = {}): Observable<T> {
    let params = new HttpParams();
    Object.entries(filtres).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') {
        params = params.set(k, String(v));
      }
    });
    return this.http.get<T>(this.base + chemin, { params });
  }

  /** Toutes les pages d'une liste (petites listes seulement : campagnes, lignes d'une fiche). */
  private tout<T>(chemin: string, filtres: Filtres = {}): Observable<T[]> {
    const page = (n: number) => this.get<Page<T>>(chemin, { ...filtres, page: n, taille: 100 });
    return page(0).pipe(
      expand((p) => ((p.page + 1) * p.taille < p.total ? page(p.page + 1) : EMPTY)),
      reduce((acc: T[], p) => acc.concat(p.contenu), []),
    );
  }

  // Customer
  clients(filtres: Filtres): Observable<Page<Client>> { return this.get('/clients', filtres); }
  tousLesClients(filtres: Filtres): Observable<Client[]> { return this.tout('/clients', filtres); }
  client(id: string): Observable<Client> { return this.get(`/clients/${id}`); }
  contacts(id: string): Observable<Contact[]> { return this.get(`/clients/${id}/contacts`); }
  interactions(id: string): Observable<Interaction[]> { return this.get(`/clients/${id}/interactions`); }
  categories(): Observable<Categorie[]> { return this.get('/categories'); }
  statistiquesClients(): Observable<StatistiquesClients> { return this.get('/clients/statistiques'); }

  // Quotation
  devis(filtres: Filtres): Observable<Page<Devis>> { return this.get('/devis', filtres); }
  tousLesDevis(filtres: Filtres): Observable<Devis[]> { return this.tout('/devis', filtres); }
  unDevis(id: string): Observable<Devis> { return this.get(`/devis/${id}`); }
  statistiquesDevis(): Observable<StatistiquesDevis> { return this.get('/devis/statistiques'); }
  produits(): Observable<Produit[]> { return this.tout('/produits'); }
  taxes(): Observable<Taxe[]> { return this.get('/taxes'); }

  // Campaign
  campagnes(): Observable<Campagne[]> { return this.tout('/campagnes'); }
  campagne(id: string): Observable<Campagne> { return this.get(`/campagnes/${id}`); }
  statistiquesCampagnes(): Observable<StatistiquesCampagnes> { return this.get('/campagnes/statistiques'); }
  performances(): Observable<PerformancesCampagnes> { return this.get('/campagnes/performances', { taille: 100 }); }
  performance(id: string): Observable<Performance> { return this.get(`/campagnes/${id}/performance`); }
  reponses(id: string): Observable<ReponseClient[]> { return this.tout(`/campagnes/${id}/reponses`); }
  invitations(id: string, envoi?: 'ECHEC' | 'REUSSI'): Observable<Page<Invitation>> {
    return this.get(`/campagnes/${id}/invitations`, { envoi, taille: 100 });
  }
  publics(id: string): Observable<PublicCible[]> { return this.get(`/campagnes/${id}/publics`); }
  contenus(id: string): Observable<Contenu[]> { return this.get(`/campagnes/${id}/contenus`); }
  canaux(): Observable<Canal[]> { return this.get('/canaux'); }

  /** PDF avec le jeton (l'intercepteur l'ajoute) : un lien direct n'enverrait pas l'en-tête Authorization. */
  pdf(chemin: string): Observable<Blob> {
    return this.http.get(this.base + chemin, { responseType: 'blob' });
  }
}

/** Nombre d'éléments d'une liste paginée sans les charger (taille 1, on lit `total`). */
export function compter<T>(page$: Observable<Page<T>>): Observable<number> {
  return page$.pipe(map((p) => p.total));
}
