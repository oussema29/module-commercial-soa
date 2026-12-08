// Formes des réponses de l'API (voir code/contrat_api/*.yaml). Les montants arrivent en nombres.

export type Role = 'ADMIN' | 'COMMERCIAL' | 'MARKETING' | 'RESPONSABLE';
export type StatutClient = 'PROSPECT' | 'CLIENT' | 'INACTIF';
export type TypeClient = 'PARTICULIER' | 'ENTREPRISE';
export type StatutDevis = 'BROUILLON' | 'ENVOYE' | 'ACCEPTE' | 'REFUSE' | 'EXPIRE' | 'ANNULE';
export type StatutCampagne = 'BROUILLON' | 'ACTIVE' | 'SUSPENDUE' | 'TERMINEE';

export interface Page<T> {
  contenu: T[];
  page: number;
  taille: number;
  total: number;
}

export interface LoginReponse {
  jeton: string;
  type: string;
  expireDans: number;
  role: Role;
  utilisateurId: string;
}

export interface Client {
  id: string;
  type: TypeClient;
  statut: StatutClient;
  nom: string;
  prenom: string | null;
  email: string;
  telephone: string | null;
  adresse: string | null;
  categorieId: string | null;
  campagneSourceId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Contact {
  id: string;
  clientId: string;
  nom: string;
  prenom: string | null;
  fonction: string | null;
  email: string | null;
  telephone: string | null;
}

export interface Interaction {
  id: string;
  clientId: string;
  type: string;
  date: string;
  description: string | null;
  auteurId: string | null;
}

export interface Categorie {
  id: string;
  nom: string;
  description: string | null;
}

export interface LigneDevis {
  id: string;
  produitId: string;
  designation: string;
  prixUnitaire: number;
  tauxTVA: number;
  quantite: number;
  remise: number;
  totalLigneHT: number;
}

export interface Devis {
  id: string;
  reference: string;
  date: string;
  dateValidite: string;
  statut: StatutDevis;
  remiseGlobale: number;
  totalHT: number;
  totalTVA: number;
  totalTTC: number;
  clientId: string;
  clientNom: string;
  clientEmail: string;
  campagneId: string | null;
  repondueLe: string | null;
  creePar: string | null;
  lignes: LigneDevis[];
}

export interface Produit {
  id: string;
  nom: string;
  description: string | null;
  prix: number;
  taxeId: string;
}

export interface Taxe {
  id: string;
  tauxTVA: number;
  description: string | null;
}

export interface Canal {
  id: string;
  nom: string;
  type: string;
}

export interface Campagne {
  id: string;
  nom: string;
  objectif: string;
  dateDebut: string;
  dateFin: string;
  statut: StatutCampagne;
  creePar: string | null;
}

export interface Performance {
  montantPrevu: number | null;
  montantDepense: number;
  impressions: number;
  clics: number;
  prospectsGeneres: number;
  clientsInteresses: number;
  devisAcceptes: number;
  chiffreAffairesAttribue: number;
  cpc: number | null;
  roi: number | null;
}

export interface LignePerformance extends Performance {
  campagneId: string;
  nom: string;
  statut: StatutCampagne;
}

export interface PerformancesCampagnes extends Page<LignePerformance> {
  totaux: Performance;
}

export interface ReponseClient {
  clientId: string;
  repondueLe: string;
}

export interface Invitation {
  id: string;
  clientId: string;
  nomDestinataire: string | null;
  emailDestinataire: string | null;
  envoyeLe: string | null;
  erreurEnvoi: string | null;
  repondueLe: string | null;
}

export interface PublicCible {
  id: string;
  type: 'CLIENTS_EXISTANTS' | 'PUBLIC_EXTERNE';
  categorieClientId: string | null;
  ageMin: number | null;
  ageMax: number | null;
  localisation: string | null;
  centresInteret: string | null;
  description: string | null;
}

export interface Contenu {
  id: string;
  titre: string;
  texte: string | null;
  imageUrl: string | null;
  videoUrl: string | null;
  lien: string | null;
  produits: { produitId: string; produitNom: string }[];
}

export interface StatistiquesClients {
  total: number;
  parStatut: Record<StatutClient, number>;
  parType: Record<TypeClient, number>;
  parCategorie: { categorieId: string; nom: string; total: number }[];
  sansCategorie: number;
  venusDeCampagnes: number;
  parCampagneSource: { campagneId: string; total: number }[];
}

export interface StatistiquesDevis {
  total: number;
  parStatut: Record<StatutDevis, number>;
  montantHTAccepte: number;
  montantTTCAccepte: number;
  montantTTCEnAttente: number;
  tauxAcceptation: number | null;
}

export interface StatistiquesCampagnes {
  total: number;
  parStatut: Record<StatutCampagne, number>;
}
