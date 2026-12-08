# Étape 1 : construction de l'application Angular
FROM node:18-alpine AS construction
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx ng build --configuration production

# Étape 2 : fichiers statiques servis par nginx, /api relayé vers la passerelle
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=construction /app/dist/commercial-front /usr/share/nginx/html
EXPOSE 4200
