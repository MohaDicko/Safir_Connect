# Guide de Déploiement Production — OVH VPS (8 Go) + Vercel (`safirconnect.com`)

## 1. Côté OVHcloud (VPS 8 Go RAM)
1. Commander un **VPS 4 vCPU / 8 Go RAM** sous **Ubuntu 24.04 LTS** en datacenter **France (Gravelines ou Strasbourg)**.
2. Récupérer l'**adresse IP publique** du VPS et l'accès SSH (`ssh ubuntu@<IP_VPS>`).

## 2. Côté DNS (Vercel / Registrar pour `safirconnect.com`)
1. Acheter **`safirconnect.com`** sur Vercel (ou lier le domaine dans *Vercel → Project Settings → Domains*).
2. Ajouter l'enregistrement DNS suivant :
   - **Type :** `A`
   - **Nom :** `api` *(pour `api.safirconnect.com`)*
   - **Valeur :** `<IP_VPS_OVH>`

## 3. Sur le VPS OVH (mise en ligne en 2 minutes)
```bash
git clone https://github.com/MohaDicko/Safir_Connect.git
cd Safir_Connect/deploy/ovh
cp .env.example .env
nano .env   # Renseigner POSTGRES_PASSWORD, JWT_KEY, FACTORY_WEBHOOK_API_KEY
chmod +x setup-vps.sh
./setup-vps.sh
```
Caddy génère automatiquement le certificat HTTPS Let's Encrypt pour `https://api.safirconnect.com`.
Vérifier : `curl https://api.safirconnect.com/health` → `{"status":"healthy"}`.

## 4. Relier le Frontend Vercel à l'API OVH
1. Dans **Vercel → Safir Connect → Settings → Environment Variables** :
   - Ajouter `NEXT_PUBLIC_API_URL` = `https://api.safirconnect.com`
2. Redéployer le frontend sur Vercel (`Redeploy`).

## 5. Héberger d'autres projets sur le même VPS (Spring Boot, Node.js, etc.)
Il suffit d'ajouter le conteneur dans Docker et 3 lignes dans `deploy/ovh/Caddyfile` avec son sous-domaine (ex. `projet2.safirconsulting.net`).
