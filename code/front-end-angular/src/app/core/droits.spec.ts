import { LIBELLE_ROLE, droitsDe } from './droits';
import { montant, pourcentage } from './format';

describe('droits de lecture par rôle (recopiés des SecurityConfig)', () => {
  it('COMMERCIAL : devis, contacts, taxes ; ni performance ni canaux', () => {
    expect(droitsDe('COMMERCIAL')).toEqual({ devis: true, contacts: true, performance: false, taxes: true, canaux: false });
  });

  it('MARKETING : performance et canaux ; ni devis, ni contacts, ni taxes', () => {
    expect(droitsDe('MARKETING')).toEqual({ devis: false, contacts: false, performance: true, taxes: false, canaux: true });
  });

  it('Direction et ADMIN lisent tout', () => {
    const tout = { devis: true, contacts: true, performance: true, taxes: true, canaux: true };
    expect(droitsDe('RESPONSABLE')).toEqual(tout);
    expect(droitsDe('ADMIN')).toEqual(tout);
  });

  it('sans rôle, aucun droit', () => {
    expect(Object.values(droitsDe(null)).some((v) => v)).toBeFalse();
  });

  it('RESPONSABLE s\'affiche « Direction »', () => {
    expect(LIBELLE_ROLE.RESPONSABLE).toBe('Direction');
    expect(LIBELLE_ROLE.ADMIN).toBe('Administrateur');
  });
});

describe('formats affichés', () => {
  const espaces = (s: string) => s.replace(/\s/g, ' ');

  it('montant : trois décimales, « DT », « — » si absent', () => {
    expect(espaces(montant(30160))).toBe('30 160,000 DT');
    expect(montant(null)).toBe('—');
  });

  it('pourcentage : ratio arrondi, vrai signe moins, « — » si incalculable', () => {
    expect(pourcentage(0.75)).toBe('75 %');
    expect(pourcentage(-1)).toBe('−100 %');
    expect(pourcentage(null)).toBe('—');
  });
});
