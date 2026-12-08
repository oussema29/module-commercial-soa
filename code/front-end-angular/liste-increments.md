# Liste des incréments : front Angular

Front Angular développé par incréments. Chaque incrément donne une application qui fonctionne et que l'on peut montrer. Le détail de chacun est dans `plan-detaille.md`.

Les incréments 1 à 4 forment la **version consultation** (lecture seule) ; la création arrive à l'incrément 5.

| # | Incrément | Statut | Ce qu'on peut montrer |
|---|---|---|---|
| 1 | Socle : routes de statistiques (back), connexion, rôles, menu par rôle, accueil par rôle, listes et référentiels | À faire | Chaque rôle voit son espace, avec de vrais chiffres |
| 2 | Tableaux de bord : répartitions, performance des campagnes, recherche, filtres, pagination | À faire | Le pilotage chiffré |
| 3 | Fiches : client, devis (avec PDF), campagne (performance, réponses, prospects, invitations, devis liés) | À faire | La consultation complète, d'une liste à une fiche |
| 4 | Finition : petit écran, Docker, tests, mode d'emploi, vérification en mode JWT | À faire | L'application à présenter (lecture seule) |
| 5 | Création : une action par rôle (client, devis, campagne) | À faire | L'application qui sert à travailler |
| 6 | Clients, suite (optionnel) : contacts, interactions, catégories, statut | Optionnel | Le suivi de la relation client |
| 7 | Devis, suite (optionnel) : lignes, annulation, envoi, produits, taxes | Optionnel | Le cycle de vie d'un devis |
| 8 | Campagnes, suite (optionnel) : canaux, contenus, publics, lancement, suspension, arrêt, renvoi | Optionnel | Le cycle de vie d'une campagne |
| 9 | Pages publiques (optionnel) : réponse à une campagne, acceptation ou refus d'un devis | Optionnel | Le flux « e-mail, clic, acceptation » |

## Règles communes
- Chaque incrément fonctionne seul et est montré avant d'être commité.
- Rien n'est affiché sans vraie API derrière : pas de boutons morts, pas de fausses données.
- Un écran ou un bloc qu'un rôle n'a pas le droit de lire n'est pas affiché (jamais de 403 provoqué par l'interface).
- Pas de suppression, sauf demande explicite pour un incrément précis (un client ne se supprime jamais).
- Avant chaque incrément, vérifier dans le code les droits de chaque rôle pour les routes utilisées.
- Un commit par incrément, sur la branche `amelioration-front-back`.
