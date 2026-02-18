# ========================================
# Etapa 1: Build
# Compila la aplicación React + Vite + TypeScript
# ========================================
FROM node:20-alpine AS build

WORKDIR /app

# Copiar archivos de dependencias
COPY package*.json ./

# Instalar dependencias (npm ci es más rápido y determinista)
RUN npm ci

# Copiar todo el código fuente
COPY . .

# Build de producción (genera carpeta /dist)
RUN npm run build

# ========================================
# Etapa 2: Production
# Sirve archivos estáticos con Nginx
# ========================================
FROM nginx:stable-alpine AS production

WORKDIR /usr/share/nginx/html

# Copiar configuración personalizada de Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copiar archivos estáticos generados desde la etapa build
COPY --from=build /app/dist ./

# Exponer puerto 80 (HTTP)
# En producción se debe usar reverse proxy con SSL
EXPOSE 80

# Comando para iniciar Nginx
CMD ["nginx", "-g", "daemon off;"]
