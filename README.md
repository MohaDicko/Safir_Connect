# Safir Connect

Plateforme B2B unifiée **Safir Commerce** & **Safir Transport**, conçue pour l'Afrique de l'Ouest et l'international (multi-pays, multi-devises, **SAP BTP-ready**).

## Structure du projet

- `docs/` : Architecture cible, cahier des charges Lot 1 et logique métier des rôles (`ARCHITECTURE_ET_CAHIER_DES_CHARGES.md`, `LOGIQUE_METIER_ET_ROLES_SAFIR_CONNECT.txt`).
- `backend/` : Monolithe Modulaire **ASP.NET Core (.NET 10 LTS)** (`Safir.BuildingBlocks`, `Safir.Modules.Identity`, `Safir.Modules.Commerce`, `Safir.Modules.Transport`, `Safir.Modules.Integrations`, `Safir.Api`) + `docker-compose.yml` (PostgreSQL 16 + PostGIS 3.4, Redis 7).
- `frontend/` : Portail web unifié **Next.js (TypeScript, Tailwind CSS, Charte Tandem)** — `/`, `/commerce`, `/transport`, `/admin`, `/login`.

## Démarrage rapide

### Frontend (Next.js)
```bash
cd frontend
npm install
npm run dev
```

### Backend (.NET 10)
```bash
cd backend
dotnet build SafirConnect.sln
dotnet run --project src/Safir.Api/Safir.Api.csproj --urls http://localhost:5000
```
