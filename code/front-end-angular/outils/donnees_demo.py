"""Charge des données de DÉMONSTRATION (fictives) par la passerelle, pour essayer le front.

    python outils/donnees_demo.py [--passerelle http://localhost:8080]
                                  [--log-quotation chemin/vers/quotation.log] [--log-campaign chemin/vers/campaign.log]

À lancer sur des bases vides, sans le scénario de test (qui ajoute ses propres données « … 8ca928c9 »).
Se connecte en ADMIN (qui hérite de tous les droits) avec le compte fictif du login provisoire.
--log-quotation / --log-campaign : logs où l'e-mail simulé écrit les liens « Accepter / Refuser » (devis) et
« Je suis intéressé » (invitations) ; le script s'en sert pour jouer les réponses des clients. Sans eux, les devis
restent envoyés et aucun client ne se dit intéressé. Avec docker compose, donner « docker:quotation-service » et
« docker:campaign-service » : le script lit alors les logs par « docker compose logs » (à lancer depuis code/).
Les prospects venus du formulaire et le chiffre d'affaires des campagnes passent par RabbitMQ (ProspectGenere,
DevisAccepte) : ils n'apparaissent que si RabbitMQ tourne (docker compose).

L'histoire racontée :
  * « Hiver solaire » (acquisition, e-mail aux PME + publicité Facebook) : Atlas se dit intéressé et accepte un devis ;
    Sonia et BatiPlus, inconnus, remplissent le formulaire et deviennent prospects ; Sonia accepte son devis et
    passe CLIENT, celui de BatiPlus est en préparation.
  * « Fidélité grands comptes » (e-mail seulement, donc rien de dépensé) : GreenCore se dit intéressé et accepte.
  * « Salon Énergie Sousse » commence dans 90 jours : encore en brouillon.
  * Hors campagne : Hédi (accepté), Karim et GreenCore (envoyés), Médina (refusé).
"""
import argparse
import datetime as dt
import json
import re
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request

PASSERELLE = "http://localhost:8080"
JETON = None


def appel(methode, chemin, corps=None, jeton=True):
    entetes = {"Content-Type": "application/json"}
    if jeton and JETON:
        entetes["Authorization"] = "Bearer " + JETON
    donnees = json.dumps(corps).encode() if corps is not None else None
    req = urllib.request.Request(PASSERELLE + chemin, data=donnees, method=methode, headers=entetes)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            texte = r.read().decode()
            return r.status, (json.loads(texte) if texte else None)
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()


def lire_log(source):
    """Contenu d'un log : un fichier, ou « docker:<service> » pour lire docker compose logs."""
    if source.startswith("docker:"):
        r = subprocess.run(["docker", "compose", "logs", "--no-log-prefix", source[7:]], capture_output=True)
        return r.stdout.decode("utf-8", errors="ignore")
    return open(source, encoding="utf-8", errors="ignore").read()


def ok(code, rep, quoi):
    if code >= 300:
        raise SystemExit(f"Échec : {quoi} -> {code} {rep}")
    return rep


def main():
    global PASSERELLE, JETON
    p = argparse.ArgumentParser()
    p.add_argument("--passerelle", default=PASSERELLE)
    p.add_argument("--log-quotation")
    p.add_argument("--log-campaign")
    a = p.parse_args()
    PASSERELLE = a.passerelle.rstrip("/")

    code, rep = appel("POST", "/login", {"email": "admin@exemple.tn", "motDePasse": "admin-demo-1"}, jeton=False)
    JETON = ok(code, rep, "connexion ADMIN")["jeton"]
    auj = dt.date.today()

    # Référentiels
    t19 = ok(*appel("POST", "/taxes", {"tauxTVA": 19, "description": "Taux normal"}), "taxe")
    ok(*appel("POST", "/taxes", {"tauxTVA": 7, "description": "Taux réduit"}), "taxe")
    produits = {}
    for cle, nom, prix in (("pan", "Panneau solaire 450 W", 690), ("ond", "Onduleur hybride 5 kW", 2450),
                           ("ins", "Installation et mise en service", 1200), ("mnt", "Contrat de maintenance annuel", 480)):
        produits[cle] = ok(*appel("POST", "/produits", {"nom": nom, "prix": prix, "taxeId": t19["id"]}), "produit")["id"]
    cats = {}
    for cle, nom, desc in (("pme", "Entreprises PME", "Moins de 50 salariés"), ("gc", "Grands comptes", "Contrats annuels"),
                           ("vip", "Particuliers VIP", "Clients fidèles")):
        cats[cle] = ok(*appel("POST", "/categories", {"nom": nom, "description": desc}), "catégorie")["id"]
    canaux = {}
    for nom, typ in (("Facebook — page principale", "FACEBOOK"), ("Instagram — @module.solaire", "INSTAGRAM"),
                     ("Google Ads — recherche", "GOOGLE_ADS"), ("Newsletter clients", "EMAIL")):
        canaux[typ] = ok(*appel("POST", "/canaux", {"nom": nom, "type": typ}), "canal")["id"]

    # Clients
    clients = {}
    for cle, typ, statut, nom, email, tel, cat in (
            ("greencore", "ENTREPRISE", "CLIENT", "GreenCore SARL", "achats@greencore.tn", "71 234 560", "gc"),
            ("atlas", "ENTREPRISE", "CLIENT", "Atlas Distribution", "contact@atlas-distribution.tn", "73 410 222", "pme"),
            ("karim", "PARTICULIER", "CLIENT", "Karim Ben Ali", "karim.benali@mail.tn", "98 112 334", "vip"),
            ("ezzahra", "ENTREPRISE", "CLIENT", "Ezzahra Hôtels", "direction@ezzahra-hotels.tn", "71 450 880", "gc"),
            ("medina", "ENTREPRISE", "CLIENT", "Médina Textiles", "contact@medina-textile.tn", "74 221 908", "pme"),
            ("leila", "PARTICULIER", "INACTIF", "Leila Mansour", "leila.mansour@mail.tn", "55 870 012", "vip"),
            ("nour", "ENTREPRISE", "PROSPECT", "Nour Agro", "direction@nouragro.tn", "75 640 300", "pme"),
            ("hedi", "PARTICULIER", "CLIENT", "Hédi Jaziri", "hedi.jaziri@mail.tn", "97 455 019", None)):
        corps = {"type": typ, "statut": statut, "nom": nom, "email": email, "telephone": tel}
        if cat:
            corps["categorieId"] = cats[cat]
        clients[cle] = ok(*appel("POST", "/clients", corps), "client " + nom)["id"]
    ok(*appel("POST", f"/clients/{clients['greencore']}/contacts",
              {"nom": "Kefi", "prenom": "Amine", "fonction": "Directeur des achats", "email": "a.kefi@greencore.tn",
               "telephone": "98 300 411"}), "contact")
    for typ, jours, desc in (("REUNION", 10, "Présentation de l'offre onduleurs"),
                             ("APPEL", 80, "Accord de principe sur l'installation de 20 panneaux")):
        ok(*appel("POST", f"/clients/{clients['greencore']}/interactions",
                  {"type": typ, "date": f"{auj - dt.timedelta(days=jours)}T10:00:00Z", "description": desc}), "interaction")

    # Campagnes : « Hiver » et « Fidélité » sont lancées (elles commencent aujourd'hui), « Salon » reste en brouillon.
    # Ordre imposé par Campaign : mesures seulement après le lancement ; un devis ne se rattache qu'à une campagne lancée.
    # Fidélité ne passe que par e-mail : budget prévu 0, rien de dépensé, pas de mesures publicitaires.
    camps = {}
    for cle, nom, obj, debut, duree, prevu in (
            ("hiver", "Hiver solaire", "ACQUISITION", 0, 90, 6000),
            ("fidelite", "Fidélité grands comptes", "FIDELISATION", 0, 60, 0),
            ("salon", "Salon Énergie Sousse", "ACQUISITION", 90, 30, 2500)):
        c = ok(*appel("POST", "/campagnes", {"nom": nom, "objectif": obj, "dateDebut": str(auj + dt.timedelta(days=debut)),
                                             "dateFin": str(auj + dt.timedelta(days=debut + duree))}), "campagne")
        camps[cle] = c["id"]
        ok(*appel("PUT", f"/campagnes/{c['id']}/budget", {"montantPrevu": prevu}), "budget")
    h, f, s = camps["hiver"], camps["fidelite"], camps["salon"]
    ok(*appel("POST", f"/campagnes/{h}/publics", {"type": "CLIENTS_EXISTANTS", "categorieClientId": cats["pme"]}), "public")
    ok(*appel("POST", f"/campagnes/{h}/publics",
              {"type": "PUBLIC_EXTERNE", "ageMin": 25, "ageMax": 45, "localisation": "Sousse", "centresInteret": "énergie solaire"}), "public")
    ok(*appel("POST", f"/campagnes/{h}/contenus",
              {"titre": "Le solaire, rentable dès la première année", "texte": "Installation clé en main."}), "contenu")
    ok(*appel("POST", f"/campagnes/{f}/publics", {"type": "CLIENTS_EXISTANTS", "categorieClientId": cats["gc"]}), "public")
    ok(*appel("POST", f"/campagnes/{f}/contenus",
              {"titre": "Maintenance offerte la première année", "texte": "Réservé aux contrats annuels."}), "contenu")
    ok(*appel("POST", f"/campagnes/{s}/publics",
              {"type": "PUBLIC_EXTERNE", "ageMin": 30, "ageMax": 60, "localisation": "Sousse", "centresInteret": "salon, énergie"}), "public")
    for camp, types in ((h, ("EMAIL", "FACEBOOK")), (f, ("EMAIL",))):
        for typ in types:
            ok(*appel("POST", f"/campagnes/{camp}/canaux", {"canalId": canaux[typ]}), "canal de campagne")
        ok(*appel("POST", f"/campagnes/{camp}/lancer"), "lancement")
    # Mesures de la publicité Facebook d'Hiver (relevées sur la plateforme, simulées ici)
    ok(*appel("PUT", f"/campagnes/{h}/mesures", {"impressions": 38400, "clics": 1200, "montantDepense": 2400}), "mesures")

    # Les clients invités par e-mail cliquent « Je suis intéressé » (Atlas pour Hiver, GreenCore pour Fidélité)
    if a.log_campaign:
        time.sleep(1)
        texte = lire_log(a.log_campaign)
        liens = dict(re.findall(r"à=(\S+) .*?/campagnes/invitation/([A-Za-z0-9_-]{20,})", texte, re.S))
        for email in ("contact@atlas-distribution.tn", "achats@greencore.tn"):
            if email in liens:
                ok(*appel("POST", f"/public/invitations/{liens[email]}/reponse", jeton=False), "intéressé " + email)

    # Deux inconnus voient la publicité Facebook d'Hiver et remplissent le formulaire public -> prospects (RabbitMQ)
    for cle, form in (("sonia", {"type": "PARTICULIER", "nom": "Sonia Trabelsi", "email": "sonia.trabelsi@mail.tn",
                                 "telephone": "22 509 871"}),
                      ("batiplus", {"type": "ENTREPRISE", "nom": "BatiPlus", "nomContact": "Walid Hamdi",
                                    "email": "info@batiplus.tn", "telephone": "73 300 145"})):
        ok(*appel("POST", f"/public/campagnes/{h}/reponse", form, jeton=False), "formulaire " + form["nom"])
        for _ in range(30):
            _, page = appel("GET", "/clients?q=" + urllib.parse.quote(form["email"]))
            if isinstance(page, dict) and page.get("total"):
                clients[cle] = page["contenu"][0]["id"]
                break
            time.sleep(0.5)
        else:
            print(f"  (RabbitMQ absent ? la fiche de {form['nom']} n'a pas été créée : ses devis sont ignorés)")

    # Devis : créés, remplis, puis envoyés (sauf le brouillon). Un devis n'est rattaché à une campagne que si le
    # client a été touché par elle.
    devis = []
    for client, camp, lignes, envoyer in (
            ("greencore", "fidelite", [("pan", 20), ("ond", 1), ("ins", 1), ("mnt", 2)], "accepter"),
            ("atlas", "hiver", [("pan", 6), ("ond", 1), ("ins", 1)], "accepter"),
            ("karim", None, [("pan", 3)], "envoyer"),
            ("hedi", None, [("pan", 4), ("ins", 1)], "accepter"),
            ("batiplus", "hiver", [("pan", 10), ("ond", 2), ("ins", 1)], None),
            ("medina", None, [("pan", 8)], "refuser"),
            ("greencore", None, [("ond", 4)], "envoyer"),
            ("sonia", "hiver", [("pan", 4), ("ins", 1)], "accepter")):
        if client not in clients:
            continue
        corps = {"clientId": clients[client], "dateValidite": str(auj + dt.timedelta(days=30))}
        if camp:
            corps["campagneId"] = camps[camp]
        d = ok(*appel("POST", "/devis", corps), "devis")
        for prod, qte in lignes:
            ok(*appel("POST", f"/devis/{d['id']}/lignes", {"produitId": produits[prod], "quantite": qte}), "ligne")
        if envoyer:
            ok(*appel("POST", f"/devis/{d['id']}/envoyer"), "envoi")
        devis.append((d["id"], envoyer, client))

    # Réponses des clients : lues dans l'e-mail simulé (log de Quotation), dans l'ordre des envois
    if a.log_quotation:
        time.sleep(1)
        texte = lire_log(a.log_quotation)
        jetons = re.findall(r"/devis/reponse/([A-Za-z0-9_-]{20,})\?choix=accepter", texte)
        envoyes = [d for d in devis if d[1]]
        for (did, choix, client), jeton in zip(envoyes, jetons[-len(envoyes):]):
            if choix in ("accepter", "refuser"):
                ok(*appel("POST", f"/public/reponse/{jeton}/{choix}", jeton=False), "réponse " + choix)
            # Un prospect qui accepte un devis devient client : décision du commercial (Customer n'écoute pas DevisAccepte)
            if choix == "accepter" and client == "sonia":
                ok(*appel("PATCH", f"/clients/{clients['sonia']}/statut", {"statut": "CLIENT"}), "Sonia passe CLIENT")
    print(f"Données chargées : {len(clients)} clients, {len(devis)} devis, {len(camps)} campagnes.")


if __name__ == "__main__":
    main()
