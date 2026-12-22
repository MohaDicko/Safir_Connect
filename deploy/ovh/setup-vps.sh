#!/usr/bin/env bash
set -euo pipefail

echo "=== 1. Mise à jour système & installation Docker ==="
sudo apt-get update -y
sudo apt-get install -y ca-certificates curl gnupg git ufw fail2ban
sudo systemctl enable --now fail2ban

if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
fi

echo "=== 2. Configuration pare-feu UFW (SSH, HTTP, HTTPS) ==="
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable

echo "=== 3. Vérification du fichier .env ==="
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [ ! -f "$SCRIPT_DIR/.env" ]; then
  cp "$SCRIPT_DIR/.env.example" "$SCRIPT_DIR/.env"
  echo "ATTENTION: Éditez $SCRIPT_DIR/.env avec vos vrais mots de passe avant de relancer !"
  exit 1
fi

echo "=== 4. Démarrage de la stack Safir Connect (PostgreSQL + Redis + Safir.Api + Caddy SSL) ==="
cd "$SCRIPT_DIR"
sudo docker compose -f docker-compose.prod.yml up -d --build

echo "=== Déploiement terminé ! Vérification /health ==="
sudo docker compose -f docker-compose.prod.yml ps
