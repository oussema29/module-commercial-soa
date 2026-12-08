import { Role } from './models';

/**
 * Droits de LECTURE par rôle, recopiés des SecurityConfig des services (ADMIN hérite de tout).
 * L'interface n'affiche jamais un écran ou un bloc que le rôle ne peut pas lire : aucun 403 provoqué par l'interface.
 */
export interface Droits {
  devis: boolean;          // devis, lignes, PDF, statistiques des devis
  contacts: boolean;       // contacts et interactions d'une fiche client
  performance: boolean;    // performance, budget, rapport PDF, publics, contenus
  taxes: boolean;
  canaux: boolean;
}

const TOUS: Role[] = ['ADMIN', 'COMMERCIAL', 'MARKETING', 'RESPONSABLE'];

const REGLES: Record<keyof Droits, Role[]> = {
  devis: ['ADMIN', 'COMMERCIAL', 'RESPONSABLE'],
  contacts: ['ADMIN', 'COMMERCIAL', 'RESPONSABLE'],
  performance: ['ADMIN', 'MARKETING', 'RESPONSABLE'],
  taxes: ['ADMIN', 'COMMERCIAL', 'RESPONSABLE'],
  canaux: ['ADMIN', 'MARKETING', 'RESPONSABLE'],
};

export function droitsDe(role: Role | null): Droits {
  const a = (k: keyof Droits) => !!role && REGLES[k].includes(role);
  return { devis: a('devis'), contacts: a('contacts'), performance: a('performance'), taxes: a('taxes'), canaux: a('canaux') };
}

/** Rôles autorisés pour une page (données de route `roles`). */
export const ROLES_DEVIS = REGLES.devis;
export const ROLES_TOUS = TOUS;

/** Libellé affiché : RESPONSABLE s'affiche « Direction » (le nom technique ne change pas). */
export const LIBELLE_ROLE: Record<Role, string> = {
  ADMIN: 'Administrateur',
  COMMERCIAL: 'Commercial',
  MARKETING: 'Marketing',
  RESPONSABLE: 'Direction',
};
