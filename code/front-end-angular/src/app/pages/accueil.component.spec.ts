import { chiffresDuRole, horsCampagne } from './accueil.component';
import { PerformancesCampagnes, StatistiquesCampagnes, StatistiquesClients, StatistiquesDevis } from '../core/models';

const clients: StatistiquesClients = {
  total: 9, parStatut: { PROSPECT: 3, CLIENT: 5, INACTIF: 1 }, parType: { PARTICULIER: 4, ENTREPRISE: 5 },
  parCategorie: [], sansCategorie: 9, venusDeCampagnes: 2, parCampagneSource: [{ campagneId: 'k', total: 2 }],
};
const devis: StatistiquesDevis = {
  total: 8, parStatut: { BROUILLON: 1, ENVOYE: 3, ACCEPTE: 3, REFUSE: 1, EXPIRE: 0, ANNULE: 0 },
  montantHTAccepte: 30160, montantTTCAccepte: 35890.4, montantTTCEnAttente: 15767.5, tauxAcceptation: 0.75,
};
const campagnes: StatistiquesCampagnes = { total: 4, parStatut: { BROUILLON: 3, ACTIVE: 1, SUSPENDUE: 0, TERMINEE: 0 } };
const libelles = (c: { libelle: string }[]) => c.map((x) => x.libelle);

describe('chiffres du tableau de bord par rôle', () => {
  it('COMMERCIAL : prospects, clients, devis acceptés, CA accepté HT', () => {
    const c = chiffresDuRole('COMMERCIAL', { clients, devis, campagnes });
    expect(libelles(c)).toEqual(['Prospects', 'Clients', 'Devis acceptés', "Chiffre d'affaires accepté"]);
    expect(c[2].detail).toContain('75 %');
  });

  it('MARKETING : jamais de chiffre de devis ; prospects acquis = fiches venues des campagnes', () => {
    const c = chiffresDuRole('MARKETING', { clients, devis: null, campagnes });
    expect(libelles(c).some((l) => l.includes('Devis'))).toBeFalse();
    expect(c.find((x) => x.libelle === 'Prospects acquis')?.valeur).toBe('2');
  });

  it('Direction et ADMIN : même vue d\'ensemble', () => {
    expect(chiffresDuRole('RESPONSABLE', { clients, devis, campagnes })).toEqual(chiffresDuRole('ADMIN', { clients, devis, campagnes }));
  });

  it('hors campagne : devis acceptés sans campagne = statistiques de Quotation − totaux de performance', () => {
    const totaux = { montantPrevu: 6000, montantDepense: 2400, impressions: 0, clics: 0, prospectsGeneres: 0,
      clientsInteresses: 2, devisAcceptes: 2, chiffreAffairesAttribue: 26200, cpc: null, roi: null };
    const perf: PerformancesCampagnes = { contenu: [], page: 0, taille: 20, total: 0, totaux } as unknown as PerformancesCampagnes;
    expect(horsCampagne({ devis, performances: perf })).toEqual({ devis: 1, montant: 3960 });
    expect(horsCampagne({ devis: null, performances: perf })).toBeNull();
    const tout = { ...perf, totaux: { ...totaux, devisAcceptes: 3, chiffreAffairesAttribue: 30160 } };
    expect(horsCampagne({ devis, performances: tout })).toBeNull();
  });
});
