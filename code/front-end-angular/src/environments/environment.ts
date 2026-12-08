// Toutes les requêtes passent par /api : en développement, le proxy d'Angular (proxy.conf.json) les envoie à la
// passerelle (localhost:8080) ; dans Docker, nginx fait la même chose (nginx.conf).
export const environment = {
  api: '/api',
};
