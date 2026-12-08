# Plan détaillé des incréments

Chaque incrément indique ce qu'il ajoute par rapport au précédent, puis une liste de tâches. Les cases se cochent au fur et à mesure.

## Rôles et droits de lecture (état du code)

ADMIN hérite de tous les droits. RESPONSABLE est affiché **« Direction »** dans l'interface (le nom technique ne change pas).

| Lecture | ADMIN | COMMERCIAL | MARKETING | Direction |
|---|:-:|:-:|:-:|:-:|
| Clients (liste, fiche) | ✅ | ✅ | ✅ | ✅ |
| Contacts, interactions | ✅ | ✅ | – | ✅ |
| Devis, lignes, PDF | ✅ | ✅ | – | ✅ |
| Campagnes (liste, fiche), réponses | ✅ | ✅ | ✅ | ✅ |
| Invitations (état d'envoi, échecs) | ✅ | ✅ | ✅ | ✅ |
| Performance, budget, rapport PDF, publics, contenus | ✅ | – | ✅ | ✅ |
| Catégories, produits | ✅ | ✅ | ✅ | ✅ |
| Taxes | ✅ | ✅ | – | ✅ |
| Canaux | ✅ | – | ✅ | ✅ |

## Vocabulaire affiché (pour que les chiffres ne se contredisent pas)

| Donnée de l'API | Libellé à l'écran | Remarque |
|---|---|---|
| Fiches clients avec `campagneSourceId` (lu dans Customer) | **Prospects acquis** | Seul chiffre affiché pour les réponses au formulaire public : un inconnu a rempli le formulaire et une fiche a été créée pour lui (une seule par e-mail). « Acquis » dit comment la fiche est arrivée : elle reste comptée si elle passe CLIENT (la fiche campagne indique « dont N devenus clients »). C'est la même chose que la liste des clients filtrée par campagne d'origine. Le compteur `prospectsGeneres` de Campaign (formulaires reçus, doublons compris) n'est pas affiché |
| `clientsInteresses` | **Clients intéressés** | Clients existants ayant cliqué « Je suis intéressé » |
| `chiffreAffairesAttribue` | **Chiffre d'affaires (HT)** | Somme des devis acceptés liés à la campagne, en HT |
| `roi`, `cpc` à `null` | « — » | Rien de dépensé, ou aucun clic |
| Montants | `12 500,000 DT` | Dinar, trois décimales, HT ou TTC toujours précisé |

---

Le devis se lit **à travers le client** : on suit ce que chaque client a accepté. Le portefeuille est partagé, les chiffres sont ceux de l'équipe ; on n'affiche pas l'auteur d'un devis.

---

## Incrément 1 : Socle

**Ajoute (point de départ) :** les routes de statistiques côté serveur, puis une application Angular qui se connecte, connaît le rôle et montre à chacun son espace avec de vrais chiffres.

### Back : routes de statistiques (décision B)

| Route | Réponse | Rôles |
|---|---|---|
| `GET /clients/statistiques` | `total`, `parStatut` (PROSPECT, CLIENT, INACTIF), `parType`, `parCategorie` (`categorieId`, `nom`, `total`), `sansCategorie`, `venusDeCampagnes` (total) et `parCampagneSource` (`campagneId`, `total`) | tous |
| `GET /devis/statistiques` | `total`, `parStatut` (6 statuts), `montantHTAccepte`, `montantTTCAccepte`, `montantTTCEnAttente` (ENVOYE), `tauxAcceptation` (acceptés ÷ acceptés + refusés + expirés, `null` si aucun) | COMMERCIAL, Direction, ADMIN |
| `GET /campagnes/statistiques` | `total`, `parStatut` (BROUILLON, ACTIVE, SUSPENDUE, TERMINEE) | COMMERCIAL, MARKETING, Direction, ADMIN |
| `GET /campagnes/performances` | Liste paginée, une ligne par campagne : `campagneId`, `nom`, `statut` + tous les champs de la performance ; plus un bloc `totaux` (sommes, CPC et ROI globaux) | MARKETING, Direction, ADMIN |

- [ ] Les quatre routes, avec tests (calculs, rôles, liste vide)
- [ ] Dans chaque `SecurityConfig`, la règle `/…/statistiques` **avant** `/…/{id}` (sinon `statistiques` est lu comme un identifiant)
- [ ] Rapport PDF de campagne : la ligne « Prospects générés » devient « Formulaires reçus » (c'est ce qu'elle compte), pour ne pas contredire le front
- [ ] Contrats OpenAPI, passerelle (préfixes déjà couverts), planning et annexe du rapport

### Front

**Écrans par rôle**

| Menu | ADMIN | COMMERCIAL | MARKETING | Direction |
|---|:-:|:-:|:-:|:-:|
| Accueil | ✅ | ✅ | ✅ | ✅ |
| Clients | ✅ | ✅ | ✅ | ✅ |
| Devis | ✅ | ✅ | – | ✅ |
| Campagnes | ✅ | ✅ | ✅ | ✅ |
| Catalogue (produits, taxes) | ✅ | ✅ | produits seuls | ✅ |
| Catégories de clients | ✅ | ✅ | ✅ | ✅ |
| Canaux publicitaires | ✅ | – | ✅ | ✅ |

**Accueil : quatre chiffres par rôle**

| Rôle | Chiffres | Source |
|---|---|---|
| COMMERCIAL | Prospects · Clients · Devis acceptés · Chiffre d'affaires accepté (HT) | stats clients, stats devis |
| MARKETING | Campagnes actives · En brouillon · Terminées · Prospects acquis (toutes campagnes) | stats campagnes, `venusDeCampagnes` des stats clients |
| Direction | Clients · Devis envoyés · Devis acceptés (montant HT) · Campagnes actives | stats clients, devis, campagnes |
| ADMIN | Les chiffres de la Direction **+** bloc « Ce que vous configurez » : catégories · produits · taxes · canaux | idem + longueurs des listes |

**À faire**
- [ ] Projet Angular (composants autonomes, routeur) dans `code/front-end-angular/`
- [ ] Proxy `/api` vers la passerelle en développement
- [ ] Page de connexion (e-mail, mot de passe, message d'erreur) et 4 boutons de démonstration
- [ ] Service d'authentification : jeton conservé, rôle (`role`) et identifiant (`sub`) lus dans le jeton, expiration (`exp`) ; l'e-mail saisi sert de nom affiché (le jeton n'a pas de nom)
- [ ] Intercepteur (jeton sur chaque appel), gardes de routes selon le rôle
- [ ] 401 ou jeton expiré : retour à la connexion ; 403 et 503 : bandeau clair, sans fausses données
- [ ] Structure : menu selon le rôle, en-tête avec e-mail et libellé du rôle (« Direction » pour RESPONSABLE)
- [ ] Accueil par rôle (table ci-dessus)
- [ ] Listes clients, devis, campagnes (tableau, chargement, message si vide), statuts affichés en français
- [ ] Référentiels : catégories, produits (taux de TVA affiché si le rôle lit les taxes), taxes, canaux
- [ ] Test à la main des 4 rôles

**Critères d'acceptation :** chaque rôle voit seulement ses écrans, aucune erreur 403 provoquée par l'interface, aucune donnée inventée.

---

## Incrément 2 : Tableaux de bord

**Ajoute par rapport au 1 :** les répartitions chiffrées, la performance des campagnes et le confort des listes.

| Bloc | Contenu | Rôles |
|---|---|---|
| Clients | Barres par statut et par type ; nombre de clients par catégorie | tous |
| Devis | Barres par statut ; montant HT accepté, TTC en attente ; taux d'acceptation | COMMERCIAL, Direction, ADMIN |
| Campagnes | Répartition par statut | tous |
| Performance | Tableau par campagne : budget prévu / dépensé, impressions, clics, prospects acquis (`parCampagneSource`), clients intéressés, devis acceptés, CA (HT), CPC, ROI ; ligne de totaux | MARKETING, Direction, ADMIN |

**À faire**
- [ ] Les blocs ci-dessus, dans l'accueil de chaque rôle concerné
- [ ] Clients : recherche texte et filtres côté serveur (statut, type, catégorie, campagne d'origine)
- [ ] Devis : filtre par statut (côté serveur)
- [ ] Campagnes : filtre par statut et recherche par nom (liste courte, chargée entière)
- [ ] Pagination (taille maximale 100)
- [ ] Test à la main des 4 rôles

---

## Incrément 3 : Fiches

**Ajoute par rapport au 2 :** la navigation d'une liste vers la fiche d'un élément, et d'une fiche à l'autre.

| Fiche | Bloc | Rôles |
|---|---|---|
| **Client** | Informations, nom de la catégorie, campagne d'origine (lien) | tous |
| | Contacts, interactions (de la plus récente à la plus ancienne) | ADMIN, COMMERCIAL, Direction |
| | Devis du client (`/devis?clientId=`), les acceptés mis en avant, avec le total accepté du client (HT) | ADMIN, COMMERCIAL, Direction |
| **Devis** | En-tête, client (lien), lignes, remises, totaux HT / TVA / TTC, campagne liée (lien), bouton PDF | ADMIN, COMMERCIAL, Direction |
| **Campagne** | Informations (objectif, dates, statut) | tous |
| | Clients intéressés (réponses, avec le nom lu chez Customer) | tous |
| | Prospects acquis : nombre, liste et nombre devenus clients des fiches venues de la campagne (`/clients?campagneSourceId=`) | tous |
| | Devis liés (`/devis?campagneId=`) | ADMIN, COMMERCIAL, Direction |
| | Invitations : envois réussis et **adresses à corriger** (échecs avec nom, e-mail et cause, lien vers la fiche client) | tous |
| | Performance et budget, publics, contenus, rapport PDF | ADMIN, MARKETING, Direction |

**À faire**
- [ ] Les trois fiches, liens depuis les listes et entre fiches, fil d'Ariane
- [ ] PDF du devis et rapport de campagne : téléchargement avec le jeton (pas de lien direct)
- [ ] Identifiant inconnu (404) : message clair
- [ ] Vérifier les droits de chaque bloc pour chaque rôle

---

## Incrément 4 : Finition

**Ajoute par rapport au 3 :** la livraison. Aucun nouvel écran : l'application est complète en lecture seule.

**À faire**
- [ ] Affichage correct sur petit écran (menu repliable, tableaux défilants)
- [ ] Image Docker (build Angular puis nginx) avec `/api` vers la passerelle ; ajout au `docker-compose.yml` sur un port différent du front existant
- [ ] Tests : service d'authentification, gardes, affichage selon le rôle
- [ ] Section dans le README du code : lancement, comptes de démonstration, périmètre
- [ ] Vérification de bout en bout avec Docker, en mode JWT, pour les 4 rôles

---

## Incrément 5 : Création

**Ajoute par rapport au 4 :** une action de création par rôle.

| Rôle | Action prévue |
|---|---|
| COMMERCIAL | Créer un client ou un prospect ; créer un devis (campagne proposée par défaut : celle d'origine du client) |
| MARKETING | Créer une campagne |
| ADMIN | Toutes les actions ci-dessus |
| Direction | Aucune (lecture seule) |

**À faire**
- [ ] Formulaire client avec validation (champs obligatoires, format de l'e-mail)
- [ ] Formulaire devis avec ses lignes
- [ ] Formulaire campagne
- [ ] Afficher les erreurs de validation renvoyées par l'API (422, 409)
- [ ] Rafraîchir la liste après création ; masquer les boutons aux rôles qui n'en ont pas le droit

---

## Incréments 6 à 9 (optionnels)

- **6. Clients, suite :** contacts et interactions (ajout, modification), catégories (ADMIN), changement de statut dont « rendre inactif ».
- **7. Devis, suite :** modifier et supprimer une ligne, annuler, envoyer ; produits et taxes (ADMIN).
- **8. Campagnes, suite :** canaux (ADMIN), contenus, publics, lancement, suspension, reprise, arrêt, renvoi des invitations en échec, saisie du budget et des mesures.
- **9. Pages publiques :** réponse à une campagne (formulaire ou lien d'invitation), acceptation ou refus d'un devis ; message clair pour un second clic (409).
