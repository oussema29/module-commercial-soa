"""Charge des données de DÉMONSTRATION (fictives) par la passerelle, pour essayer le front.

    python outils/donnees_demo.py [--passerelle http://localhost:8080] [--log-quotation chemin/vers/quotation.log]

Se connecte en ADMIN (qui hérite de tous les droits) avec le compte fictif du login provisoire. --log-quotation : log
du service Quotation, où l'e-mail simulé écrit les liens Accepter / Refuser ; le script s'en sert pour faire accepter
ou refuser quelques devis. Sans lui, les devis restent envoyés.
Les prospects venus d'une campagne et le chiffre d'affaires des campagnes passent par RabbitMQ (ProspectGenere,
DevisAccepte) : ils n'apparaissent que si RabbitMQ tourne (docker compose).
"""
import argparse
import datetime as dt
import json
import re
import time
import urllib.error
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


def ok(code, rep, quoi):
    if code >= 300:
        raise SystemExit(f"Échec : {quoi} -> {code} {rep}")
    return rep


def main():
    global PASSERELLE, JETON
    p = argparse.ArgumentParser()
    p.add_argument("--passerelle", default=PASSERELLE)
    p.add_argument("--log-quotation")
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
            ("sonia", "PARTICULIER", "PROSPECT", "Sonia Trabelsi", "sonia.trabelsi@mail.tn", "22 509 871", None),
            ("batiplus", "ENTREPRISE", "PROSPECT", "BatiPlus", "info@batiplus.tn", "73 300 145", None),
            ("medina", "ENTREPRISE", "CLIENT", "Médina Textiles", "contact@medina-textile.tm", "74 221 908", "pme"),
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
    camps = {}
    for cle, nom, obj, debut, duree, prevu in (
            ("hiver", "Hiver solaire", "ACQUISITION", 0, 90, 6000),
            ("fidelite", "Fidélité grands comptes", "FIDELISATION", 0, 60, 4000),
            ("salon", "Salon Énergie Sousse", "ACQUISITION", 90, 30, 2500)):
        c = ok(*appel("POST", "/campagnes", {"nom": nom, "objectif": obj, "dateDebut": str(auj + dt.timedelta(days=debut)),
                                             "dateFin": str(auj + dt.timedelta(days=debut + duree))}), "campagne")
        camps[cle] = c["id"]
        ok(*appel("PUT", f"/campagnes/{c['id']}/budget", {"montantPrevu": prevu}), "budget")
    h, f = camps["hiver"], camps["fidelite"]
    ok(*appel("POST", f"/campagnes/{h}/publics", {"type": "CLIENTS_EXISTANTS", "categorieClientId": cats["pme"]}), "public")
    ok(*appel("POST", f"/campagnes/{h}/publics",
              {"type": "PUBLIC_EXTERNE", "ageMin": 25, "ageMax": 45, "localisation": "Sousse", "centresInteret": "énergie solaire"}), "public")
    ok(*appel("POST", f"/campagnes/{h}/contenus",
              {"titre": "Le solaire, rentable dès la première année", "texte": "Installation clé en main."}), "contenu")
    ok(*appel("POST", f"/campagnes/{f}/publics", {"type": "CLIENTS_EXISTANTS", "categorieClientId": cats["gc"]}), "public")
    ok(*appel("POST", f"/campagnes/{f}/contenus",
              {"titre": "Maintenance offerte la première année", "texte": "Réservé aux contrats annuels."}), "contenu")
    for camp, types in ((h, ("EMAIL", "FACEBOOK")), (f, ("EMAIL",))):
        for typ in types:
            ok(*appel("POST", f"/campagnes/{camp}/canaux", {"canalId": canaux[typ]}), "canal de campagne")
        ok(*appel("POST", f"/campagnes/{camp}/lancer"), "lancement")
    for camp, depense, clics in ((h, 2400, 1200), (f, 3800, 950)):
        ok(*appel("PUT", f"/campagnes/{camp}/mesures",
                  {"impressions": clics * 32, "clics": clics, "montantDepense": depense}), "mesures")

    # Devis : créés, remplis, puis envoyés (sauf le brouillon)
    devis = []
    for client, camp, lignes, envoyer in (
            ("greencore", "fidelite", [("pan", 20), ("ond", 1), ("ins", 1), ("mnt", 2)], "accepter"),
            ("atlas", None, [("pan", 6), ("ond", 1), ("ins", 1)], "accepter"),
            ("karim", None, [("pan", 3)], "envoyer"),
            ("hedi", "fidelite", [("pan", 4), ("ins", 1)], "accepter"),
            ("batiplus", "hiver", [("pan", 10), ("ond", 2), ("ins", 1)], None),
            ("medina", None, [("pan", 8)], "refuser"),
            ("greencore", None, [("ond", 4)], "envoyer"),
            ("sonia", "hiver", [("pan", 2)], "envoyer")):
        corps = {"clientId": clients[client], "dateValidite": str(auj + dt.timedelta(days=30))}
        if camp:
            corps["campagneId"] = camps[camp]
        d = ok(*appel("POST", "/devis", corps), "devis")
        for prod, qte in lignes:
            ok(*appel("POST", f"/devis/{d['id']}/lignes", {"produitId": produits[prod], "quantite": qte}), "ligne")
        if envoyer:
            ok(*appel("POST", f"/devis/{d['id']}/envoyer"), "envoi")
        devis.append((d["id"], envoyer))

    # Réponses des clients : lues dans l'e-mail simulé (log de Quotation), dans l'ordre des envois
    if a.log_quotation:
        time.sleep(1)
        texte = open(a.log_quotation, encoding="utf-8", errors="ignore").read()
        jetons = re.findall(r"/devis/reponse/([A-Za-z0-9_-]{20,})\?choix=accepter", texte)
        envoyes = [d for d in devis if d[1]]
        for (did, choix), jeton in zip(envoyes, jetons[-len(envoyes):]):
            if choix in ("accepter", "refuser"):
                ok(*appel("POST", f"/public/reponse/{jeton}/{choix}", jeton=False), "réponse " + choix)
    print(f"Données chargées : {len(clients)} clients, {len(devis)} devis, {len(camps)} campagnes.")


if __name__ == "__main__":
    main()
