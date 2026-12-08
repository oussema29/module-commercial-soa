import { Routes } from '@angular/router';
import { ROLES_DEVIS } from './core/droits';
import { connecteGuard, deconnecteGuard } from './core/guards';
import { ConnexionComponent } from './pages/connexion.component';
import { ShellComponent } from './layout/shell.component';
import { AccueilComponent } from './pages/accueil.component';
import { ClientsComponent } from './pages/clients.component';
import { DevisListeComponent } from './pages/devis-liste.component';
import { CampagnesComponent } from './pages/campagnes.component';
import { ReferentielsComponent } from './pages/referentiels.component';
import { FicheClientComponent } from './pages/fiche-client.component';
import { FicheDevisComponent } from './pages/fiche-devis.component';
import { FicheCampagneComponent } from './pages/fiche-campagne.component';

export const routes: Routes = [
  { path: 'connexion', component: ConnexionComponent, canActivate: [deconnecteGuard], title: 'Connexion' },
  {
    path: '',
    component: ShellComponent,
    canActivate: [connecteGuard],
    children: [
      { path: 'accueil', component: AccueilComponent, title: 'Accueil' },
      { path: 'clients', component: ClientsComponent, title: 'Clients' },
      { path: 'clients/:id', component: FicheClientComponent, title: 'Fiche client' },
      { path: 'devis', component: DevisListeComponent, canActivate: [connecteGuard], data: { roles: ROLES_DEVIS }, title: 'Devis' },
      { path: 'devis/:id', component: FicheDevisComponent, canActivate: [connecteGuard], data: { roles: ROLES_DEVIS }, title: 'Fiche devis' },
      { path: 'campagnes', component: CampagnesComponent, title: 'Campagnes' },
      { path: 'campagnes/:id', component: FicheCampagneComponent, title: 'Fiche campagne' },
      { path: 'referentiels', component: ReferentielsComponent, title: 'Référentiels' },
      { path: '', pathMatch: 'full', redirectTo: 'accueil' },
    ],
  },
  { path: '**', redirectTo: '' },
];
