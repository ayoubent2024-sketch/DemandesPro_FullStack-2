# Module 3.6 — Build multi-étapes : l'image finale ne contient que nginx et les fichiers statiques.

# Étape 1 : compilation
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx ng build --configuration production

# Étape 2 : service par nginx
FROM nginx:alpine
COPY --from=build /app/dist/demandes-pro/browser /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
