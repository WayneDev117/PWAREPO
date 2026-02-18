#!/bin/bash

# Script de despliegue para IONOS (Ubuntu/Debian)
# Ejecutar con: sudo bash deploy.sh

set -e

echo "🚀 Iniciando despliegue de PWA en IONOS..."

# ========================================
# 1. Actualizar sistema e instalar dependencias
# ========================================
echo "📦 Instalando dependencias..."
apt update
apt install -y docker.io nginx certbot python3-certbot-nginx git

# Habilitar Docker y Nginx
systemctl enable --now docker
systemctl enable --now nginx

# ========================================
# 2. Clonar repositorio
# ========================================
REPO_URL="https://github.com/TUUSUARIO/pwa-ionos-TUNOMBRE.git"
PROJECT_DIR="/opt/pwa-ionos"

echo "📂 Clonando repositorio..."
if [ -d "$PROJECT_DIR" ]; then
    cd "$PROJECT_DIR"
    git pull
else
    git clone "$REPO_URL" "$PROJECT_DIR"
    cd "$PROJECT_DIR"
fi

# ========================================
# 3. Construir imagen Docker
# ========================================
echo "🐳 Construyendo imagen Docker..."
docker build -t pwa-ionos:latest .

# Detener contenedor anterior si existe
docker stop pwa-ionos 2>/dev/null || true
docker rm pwa-ionos 2>/dev/null || true

# ========================================
# 4. Ejecutar contenedor
# ========================================
echo "🏃 Ejecutando contenedor..."
docker run -d \
  --name pwa-ionos \
  -p 127.0.0.1:8080:80 \
  --restart unless-stopped \
  pwa-ionos:latest

# ========================================
# 5. Configurar Nginx reverse proxy
# ========================================
echo "⚙️  Configurando Nginx..."

# Leer dominio del usuario
read -p "Ingresa tu dominio (ej: miapp.com): " DOMAIN

# Crear configuración de Nginx
cat > /etc/nginx/sites-available/pwa-ionos <<EOF
server {
    listen 80;
    server_name $DOMAIN www.$DOMAIN;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
EOF

# Activar sitio
ln -sf /etc/nginx/sites-available/pwa-ionos /etc/nginx/sites-enabled/pwa-ionos

# Verificar configuración
nginx -t

# Recargar Nginx
systemctl reload nginx

# ========================================
# 6. Generar certificado SSL con Let's Encrypt
# ========================================
echo "🔒 Generando certificado SSL..."
certbot --nginx -d "$DOMAIN" -d "www.$DOMAIN" --non-interactive --agree-tos --email tucorreo@ejemplo.com

echo "✅ ¡Despliegue completado!"
echo "🌐 Tu PWA está corriendo en: https://$DOMAIN"
echo ""
echo "Comandos útiles:"
echo "  - Ver logs del contenedor: docker logs pwa-ionos"
echo "  - Reiniciar contenedor: docker restart pwa-ionos"
echo "  - Ver logs de Nginx: tail -f /var/log/nginx/pwa-ionos-*.log"
