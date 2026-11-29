const API = "/api";
let token = sessionStorage.getItem("orionToken") || "";
let currentView = "dashboard";

const fallback = {
  campaigns: [
    { id: "1", nom: "Relance Q4 Engineering", objectif: "NOTORIETE", dateDebut: "2026-11-01", dateFin: "2026-12-15", statut: "ACTIVE" },
    { id: "2", nom: "Services Cloud Afrique", objectif: "LEADS", dateDebut: "2026-10-10", dateFin: "2026-11-30", statut: "ACTIVE" },
    { id: "3", nom: "Programme VIP 2027", objectif: "FIDELISATION", dateDebut: "2026-12-01", dateFin: "2027-02-28", statut: "BROUILLON" }
  ],
  clients: [
    { id: "1", type: "ENTREPRISE", statut: "CLIENT", nom: "Softech", prenom: "", email: "contact@softech.tn", telephone: "+216 71 234 567" },
    { id: "2", type: "ENTREPRISE", statut: "PROSPECT", nom: "Nexus Consulting", prenom: "", email: "direction@nexus.tn", telephone: "+216 73 410 920" },
    { id: "3", type: "ENTREPRISE", statut: "CLIENT", nom: "Atlas Digital", prenom: "", email: "hello@atlas.tn", telephone: "+216 70 118 224" },
    { id: "4", type: "ENTREPRISE", statut: "PROSPECT", nom: "GreenCore", prenom: "", email: "info@greencore.tn", telephone: "+216 72 500 110" }
  ],
  quotes: [
    { id: "1", reference: "DEV-2026-0042", clientNom: "Softech", statut: "ENVOYE", totalTTC: 23800, dateValidite: "2026-12-20" },
    { id: "2", reference: "DEV-2026-0041", clientNom: "Atlas Digital", statut: "ACCEPTE", totalTTC: 15600, dateValidite: "2026-12-05" },
    { id: "3", reference: "DEV-2026-0040", clientNom: "Nexus Consulting", statut: "BROUILLON", totalTTC: 8200, dateValidite: "2026-12-30" },
    { id: "4", reference: "DEV-2026-0039", clientNom: "GreenCore", statut: "REFUSE", totalTTC: 12400, dateValidite: "2026-11-28" }
  ]
};

const state = { ...fallback };
const root = document.getElementById("viewRoot");

async function api(path) {
  const headers = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API}${path}`, { headers });
  if (!response.ok) throw new Error(`API ${response.status}`);
  return response.json();
}

async function loadData() {
  let connected = false;
  const requests = await Promise.allSettled([
    api("/campagnes?taille=20"),
    api("/clients?taille=20"),
    api("/devis?taille=20")
  ]);
  if (requests[0].status === "fulfilled") {
    state.campaigns = requests[0].value.contenu || fallback.campaigns;
    connected = true;
  }
  if (requests[1].status === "fulfilled") {
    state.clients = requests[1].value.contenu || fallback.clients;
    connected = true;
  }
  if (requests[2].status === "fulfilled") {
    state.quotes = requests[2].value.contenu || fallback.quotes;
    connected = true;
  }
  document.querySelector(".status-dot").classList.toggle("online", connected);
  document.getElementById("apiStatus").textContent = connected ? "API connectée" : "Mode démo";
  render(currentView);
}

function euro(value) {
  return new Intl.NumberFormat("fr-TN", { style: "currency", currency: "TND", maximumFractionDigits: 0 }).format(Number(value || 0));
}

function badge(value) {
  const normalized = String(value || "N/A").toLowerCase();
  return `<span class="badge ${normalized}">${String(value || "N/A").replaceAll("_", " ")}</span>`;
}

function dashboardTemplate() {
  const bars = [42, 58, 51, 72, 64, 82, 76, 94, 88, 68, 78, 92];
  const months = ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"];
  return `
    <section class="metric-grid">
      <article class="metric-card accent"><span class="metric-label">Chiffre d'affaires</span><strong class="metric-value">${euro(39600)}</strong><span class="metric-change">+12,4 % cette année</span></article>
      <article class="metric-card"><span class="metric-label">Campagnes actives</span><strong class="metric-value">${state.campaigns.filter(c => c.statut === "ACTIVE").length}</strong><span class="metric-change">2 lancées ce mois</span></article>
      <article class="metric-card"><span class="metric-label">Devis en attente</span><strong class="metric-value">${state.quotes.filter(q => ["ENVOYE", "BROUILLON"].includes(q.statut)).length}</strong><span class="metric-change">Valeur estimée ${euro(32000)}</span></article>
      <article class="metric-card"><span class="metric-label">Prospects</span><strong class="metric-value">${state.clients.filter(c => c.statut === "PROSPECT").length}</strong><span class="metric-change">+8 nouveaux</span></article>
    </section>
    <section class="content-grid">
      <article class="panel chart-wrap">
        <div class="panel-header"><h2>Performance commerciale</h2><button class="text-button">Cette année ▾</button></div>
        <div class="chart">${bars.map((height, i) => `<div class="bar-column ${i === 11 ? "highlight" : ""}"><div class="bar" style="height:${height}%"></div><span>${months[i]}</span></div>`).join("")}</div>
      </article>
      <article class="panel">
        <div class="panel-header"><h2>Pipeline</h2><button class="text-button">Voir tout</button></div>
        <div class="pipeline">
          ${[
            ["Prospects", 64, state.clients.filter(c => c.statut === "PROSPECT").length],
            ["Qualification", 48, 12],
            ["Devis envoyés", 36, state.quotes.filter(q => q.statut === "ENVOYE").length],
            ["Négociation", 24, 6]
          ].map(([label, width, count]) => `<div class="pipeline-row"><span>${label}</span><div class="progress-track"><i style="width:${width}%"></i></div><strong>${count}</strong></div>`).join("")}
        </div>
      </article>
    </section>
    <section class="panel table-panel">
      <div class="panel-header"><h2>Dernières campagnes</h2><button class="text-button" data-go="campaigns">Voir toutes</button></div>
      ${campaignTable(state.campaigns.slice(0, 4))}
    </section>`;
}

function campaignTable(items) {
  if (!items.length) return `<table><tbody><tr><td class="empty-state">Aucune campagne disponible</td></tr></tbody></table>`;
  return `<table><thead><tr><th>Campagne</th><th>Objectif</th><th>Début</th><th>Fin</th><th>Statut</th></tr></thead><tbody>
    ${items.map(c => `<tr><td><strong>${c.nom}</strong></td><td>${c.objectif || "-"}</td><td>${formatDate(c.dateDebut)}</td><td>${formatDate(c.dateFin)}</td><td>${badge(c.statut)}</td></tr>`).join("")}
  </tbody></table>`;
}

function clientsTemplate() {
  return `<section class="panel table-panel">
    <div class="table-toolbar"><input class="search-input" id="clientSearch" placeholder="Rechercher un client..." /><button class="primary-button" id="addClient">+ Nouveau client</button></div>
    <table><thead><tr><th>Client</th><th>Email</th><th>Téléphone</th><th>Type</th><th>Statut</th></tr></thead><tbody id="clientRows">
    ${state.clients.map(c => `<tr><td><strong>${c.nom}</strong></td><td>${c.email || "-"}</td><td>${c.telephone || "-"}</td><td>${c.type || "-"}</td><td>${badge(c.statut)}</td></tr>`).join("")}
    </tbody></table>
  </section>`;
}

function campaignsTemplate() {
  return `<section class="panel table-panel">
    <div class="table-toolbar"><input class="search-input" id="campaignSearch" placeholder="Rechercher une campagne..." /><button class="primary-button" id="addCampaign">+ Nouvelle campagne</button></div>
    ${campaignTable(state.campaigns)}
  </section>`;
}

function quotesTemplate() {
  return `<section class="panel table-panel">
    <div class="table-toolbar"><input class="search-input" id="quoteSearch" placeholder="Rechercher un devis..." /><button class="primary-button" id="addQuote">+ Nouveau devis</button></div>
    <table><thead><tr><th>Référence</th><th>Client</th><th>Validité</th><th>Montant TTC</th><th>Statut</th></tr></thead><tbody>
    ${state.quotes.map(q => `<tr><td><strong>${q.reference}</strong></td><td>${q.clientNom || "-"}</td><td>${formatDate(q.dateValidite)}</td><td>${euro(q.totalTTC)}</td><td>${badge(q.statut)}</td></tr>`).join("")}
    </tbody></table>
  </section>`;
}

function formatDate(value) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(`${value}T12:00:00`));
}

function render(view) {
  currentView = view;
  const titles = { dashboard: "Vue d'ensemble", campaigns: "Campagnes", quotes: "Devis", clients: "Clients" };
  document.getElementById("pageTitle").textContent = titles[view];
  document.querySelectorAll(".nav-item").forEach(button => button.classList.toggle("active", button.dataset.view === view));
  root.innerHTML = view === "dashboard" ? dashboardTemplate() : view === "campaigns" ? campaignsTemplate() : view === "quotes" ? quotesTemplate() : clientsTemplate();
  bindViewEvents();
}

function bindViewEvents() {
  document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => render(button.dataset.go)));
  const clientSearch = document.getElementById("clientSearch");
  if (clientSearch) clientSearch.addEventListener("input", event => {
    const term = event.target.value.toLowerCase();
    document.querySelectorAll("#clientRows tr").forEach(row => { row.hidden = !row.textContent.toLowerCase().includes(term); });
  });
  document.getElementById("addCampaign")?.addEventListener("click", () => toast("Fonction prête à être reliée à POST /campagnes"));
  document.getElementById("addClient")?.addEventListener("click", () => toast("Fonction prête à être reliée à POST /clients"));
  document.getElementById("addQuote")?.addEventListener("click", () => toast("Fonction prête à être reliée à POST /devis"));
}

function toast(message) {
  const element = document.createElement("div");
  element.className = "toast";
  element.textContent = message;
  document.body.appendChild(element);
  setTimeout(() => element.remove(), 2600);
}

document.querySelectorAll(".nav-item").forEach(button => button.addEventListener("click", () => render(button.dataset.view)));
const loginModal = document.getElementById("loginModal");
document.getElementById("loginButton").addEventListener("click", () => { loginModal.hidden = false; });
document.getElementById("closeLogin").addEventListener("click", () => { loginModal.hidden = true; });
loginModal.addEventListener("click", event => { if (event.target === loginModal) loginModal.hidden = true; });
document.getElementById("loginForm").addEventListener("submit", async event => {
  event.preventEventDefault?.();
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const error = document.getElementById("loginError");
  error.textContent = "";
  try {
    const response = await fetch(`${API}/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(form)) });
    if (!response.ok) throw new Error("Identifiants invalides");
    const data = await response.json();
    token = data.jeton;
    sessionStorage.setItem("orionToken", token);
    document.getElementById("profileRole").textContent = data.role;
    loginModal.hidden = true;
    toast("Connexion réussie");
    loadData();
  } catch (reason) {
    error.textContent = "API indisponible ou identifiants invalides.";
  }
});

loadData();
