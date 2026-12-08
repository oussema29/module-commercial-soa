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

export const routes: Routes = [
  { path: 'connexion', component: ConnexionComponent, canActivate: [deconnecteGuard], title: 'Connexion' },
  {
    path: '',
    component: ShellComponent,
    canActivate: [connecteGuard],
    children: [
      { path: 'accueil', component: AccueilComponent, title: 'Accueil' },
      { path: 'clients', component: ClientsComponent, title: 'Clients' },
      { path: 'devis', component: DevisListeComponent, canActivate: [connecteGuard], data: { roles: ROLES_DEVIS }, title: 'Devis' },
      { path: 'campagnes', component: CampagnesComponent, title: 'Campagnes' },
      { path: 'referentiels', component: ReferentielsComponent, title: 'Référentiels' },
      { path: '', pathMatch: 'full', redirectTo: 'accueil' },
    ],
  },
  { path: '**', redirectTo: '' },
];
