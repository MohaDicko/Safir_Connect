# Safir Connect — Architecture Technique & Cahier des Charges (À Jour)

**Version :** 2.0 (Post-cadrage Lot 1 & Décision ASP.NET Core)  
**Référent Technique (Lead Dev) :** Mohamed DICKO  
**Périmètre Géographique & Réglementaire :** Mali & Corridors UEMOA / CEDEAO (Dakar, Abidjan, Conakry, Lomé, Cotonou) — Devise **FCFA**  
**Méthodologie :** SAP Activate (Phase 2 Explore → Phase 3 Realize)  

---

## Table des matières

1. [Vision Stratégique & Principes Directeurs](#1-vision-stratégique--principes-directeurs)
2. [Architecture Technique Cible (ASP.NET Core / C#)](#2-architecture-technique-cible-aspnet-core-c)
3. [Découpage Modulaire du Backend (.NET Solution)](#3-découpage-modulaire-du-backend-net-solution)
4. [Cahier des Charges Fonctionnel — Lot 1 (MVP)](#4-cahier-des-charges-fonctionnel--lot-1-mvp)
5. [Modèle de Données & Flux Clés (Lot 1)](#5-modèle-de-données--flux-clés-lot-1)
6. [Périmètre Lot 2+ & Intégration SAP BTP (Évolutions Futures)](#6-périmètre-lot-2--intégration-sap-btp-évolutions-futures)
7. [Structure Cible du Dépôt & Plan de Démarrage](#7-structure-cible-du-dépôt--plan-de-démarrage)

---

## 1. Vision Stratégique & Principes Directeurs

**Safir Connect** est un écosystème B2B composé de deux plateformes complémentaires :
1. **Safir Commerce** : plateforme B2B d'intermédiation et de suivi entre les sites industriels (usines : cimenteries, minoteries, dépôts) et leurs distributeurs agréés.
2. **Safir Transport** : place de marché logistique B2B multi-vectorielle fonctionnant par appel d'offres / quotations, reliant tout donneur d'ordre (commerçant, industriel, minier, ou distributeur issu de Safir Commerce) aux transporteurs et armateurs de flottes.

### Principes d'architecture retenus
* **Indépendance ERP dès le Lot 1 (SAP-Ready)** : L'application fonctionne de bout en bout de manière **100 % autonome** sans dépendre de SAP Business One ou SAP S/4HANA. L'intégration future avec SAP via **SAP BTP** (Integration Suite, Event Mesh, IAS) est isolée derrière des interfaces (*Ports & Adapters*).
* **Backend Unique en Monolithe Modulaire (DDD)** : Un seul backend **ASP.NET Core (C#)** découpé en modules métier strictement isolés, permettant une vélocité maximale sur le Lot 1, des transactions atomiques entre Commerce et Transport, et une extraction future en microservices sur SAP BTP Kyma si nécessaire.
* **Autonomie de Safir Transport** : Le module Transport ne dépend pas de Safir Commerce. Un commerçant à Dakar ou une compagnie minière peut s'inscrire et publier des besoins de fret directement, au même titre qu'un distributeur transférant un bon d'enlèvement depuis Safir Commerce.

---

## 2. Architecture Technique Cible (ASP.NET Core / C#)

### 2.1 Schéma d'Architecture Globale

```text
┌──────────────────────────────────────────────────────────────────────────┐
│                         FRONTENDS & MOBILITÉ                             │
│  • Portail Safir Commerce (Next.js / TypeScript — Distributeur & Usine)  │
│  • Portail Safir Transport (Next.js / TypeScript — Chargeur, Armateur)   │
│  • App Mobile Chauffeur (React Native / Expo — Exécution & Statuts GPS)  │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │ HTTPS (REST / OpenAPI + SignalR)
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│               BACKEND UNIQUE ASP.NET CORE (C# / .NET 8+)                 │
│               Conteneur Docker (Cloud / VPS → SAP BTP Kyma)              │
│                                                                          │
│  ┌──────────────────────┐   Domain Events   ┌─────────────────────────┐  │
│  │   Module COMMERCE    │ ────────────────► │   Module TRANSPORT      │  │
│  │  • Commandes (BC)    │   (In-Process +   │  • Demandes (Direct ou  │  │
│  │  • Bons Enlèvement   │    Outbox Pattern)│    issu de Commerce)    │  │
│  │  • BL & Factures     │                   │  • Bourse & Quotations  │  │
│  └──────────┬───────────┘                   │  • Classement & Choix   │  │
│             │                               │  • Suivi Missions / GPS │  │
│             │                               └────────────┬────────────┘  │
│  ┌──────────┴────────────────────────────────────────────┴────────────┐  │
│  │                Module IDENTITY & BUILDING BLOCKS                   │  │
│  │     Auth JWT / OIDC (prêt pour SAP IAS) · RBAC Multi-Profils       │  │
│  └──────────────────────────────────┬─────────────────────────────────┘  │
│                                     │ Interfaces (Ports)                 │
│  ┌──────────────────────────────────▼─────────────────────────────────┐  │
│  │                  Module INTEGRATIONS (Adapters)                    │  │
│  │  1. Adapter Usine Standalone (Portail Web / Webhooks REST)         │  │
│  │  2. Adapter SAP BTP (Integration Suite / Event Mesh)  [Lot 2+]     │  │
│  │  3. Adapter Télématique GPS (Teltonika / Wialon / Mobile)          │  │
│  └────────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │ EF Core (Npgsql) + NetTopologySuite
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│             POSTGRESQL + POSTGIS (1 Base, Schémas Isolés)              │
│    schema: identity | schema: commerce | schema: transport | outbox      │
└──────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Stack Technologique

| Couche | Technologie | Rôle & Justification |
| :--- | :--- | :--- |
| **Frontend Web** | **Next.js** (React 19, TypeScript) | Portails B2B unifiés sous la charte **Tandem** (`#0A1F44`, `#1260EC`, `#F7931E`, *Plus Jakarta Sans*, mode Clair/Sombre, FR/EN, recherche `Ctrl+K`, Recharts, MapLibre GL). |
| **Mobile Terrain** | **React Native / Expo** | Application Chauffeur & Propriétaire-Chauffeur (suivi mission, GPS, documents). |
| **Backend Core** | **ASP.NET Core (C# / .NET 8+)** | Monolithe modulaire DDD, typage fort (`decimal` natif pour les calculs FCFA/tonnages/freintes), haute performance, SignalR natif. |
| **Contrat API** | **REST + OpenAPI / Swagger** | Génération automatique des clients/types TypeScript pour Next.js et Expo. |
| **Temps Réel** | **SignalR** | Mise à jour en direct du cockpit quotations, des statuts de bons d'enlèvement et du tracking missions. |
| **Base de Données** | **PostgreSQL + PostGIS** | 1 base unique avec **1 schéma SQL par module** (`identity`, `commerce`, `transport`, `integrations`) pour l'isolation logique. PostGIS via `NetTopologySuite` pour les corridors et le géofencing. |
| **Cache (Optionnel Lot 1)** | **Redis** | Cache distribué, sessions et backplane SignalR lors de la montée en charge. |
| **Sécurité** | **OAuth 2.0 / OIDC (JWT)** | Autonome au Lot 1, directement compatible avec **SAP Cloud Identity Services (IAS)** lors du passage BTP. |

---

## 3. Découpage Modulaire du Backend (.NET Solution)

La solution backend est structurée en projets/modules strictement cloisonnés (aucun module n'accède directement aux tables SQL d'un autre module) :

1. **`Safir.BuildingBlocks`** *(Shared Kernel)* :
   * Abstractions CQRS / Domain Events (`MediatR` ou dispatcher interne).
   * Pattern **Transactional Outbox** pour garantir la fiabilité des événements inter-modules et futurs événements SAP Event Mesh.
   * Value Objects partagés (`Money` en FCFA, `Weight`, `GeoPoint`).
   * Gestion des erreurs standardisée (`ProblemDetails`), pagination, audit log.

2. **`Safir.Modules.Identity`** *(Schéma `identity`)* :
   * Authentification JWT / OIDC, gestion des comptes, tenants (sites industriels / sociétés) et habilitations **RBAC**.
   * Profils principaux :
     * `DISTRIBUTOR` (Distributeur agréé)
     * `FACTORY_ADMIN` (Administrateur / Opérateur Usine)
     * `SHIPPER` (Donneur d'ordre / Chargeur — commerçant, minier, industriel, distributeur)
     * `CARRIER_FLEET_MANAGER` (Armateur / Chef de Parc)
     * `OWNER_DRIVER` (Propriétaire-Chauffeur indépendant)
     * `FLEET_DRIVER` (Chauffeur salarié — tarifs masqués, bourse de fret bloquée)
     * `DSI_ADMIN` (Tour de contrôle globale)

3. **`Safir.Modules.Commerce`** *(Schéma `commerce`)* :
   * Gestion des usines, distributeurs habilités, catalogues produits, commandes (`PurchaseOrder`), bons d'enlèvement (`PickupOrder`), bordereaux de livraison/réception (`DeliveryNote`) et factures (`Invoice`).
   * Publie l'événement de domaine `PickupOrderTransportRequested` lorsqu'un distributeur demande un camion pour un bon d'enlèvement ouvert.

4. **`Safir.Modules.Transport`** *(Schéma `transport`)* :
   * Complètement indépendant de Commerce.
   * Gestion des donneurs d'ordre (`Shipper`), transporteurs/flottes (`Carrier`, `Vehicle`, `Driver`), besoins de fret (`TransportRequest`), offres (`Quotation`), bons de commande transport (`TransportOrder`) et suivi (`MissionTracking`).
   * Consomme `PickupOrderTransportRequested` pour créer automatiquement une `TransportRequest` liée.

5. **`Safir.Modules.Integrations`** *(Schéma `integrations`)* :
   * Implémente les **Ports & Adapters** :
     * `IFactoryConnector` :
       * *Lot 1* : `PortalAndWebhookFactoryAdapter` (interface web usine + API REST/Webhook pour les usines connectées).
       * *Lot 2+* : `SapBtpFactoryAdapter` (SAP Integration Suite / Event Mesh / OData v4).
     * `ITelematicsConnector` : ingestion GPS (`POST /api/tracking/gps`) et notifications temps réel.

---

## 4. Cahier des Charges Fonctionnel — Lot 1 (MVP)

Le **Lot 1** couvre l'essentiel opérationnel démontrable de bout en bout entre **Safir Commerce** et **Safir Transport**.

### 4.1 Safir Commerce (Lot 1 : Relation Usine ↔ Distributeur uniquement)
*Hors Lot 1 : relation Distributeur ↔ Quincailleries, module de paiement en ligne.*

#### A. Parcours Distributeur (2 actions + Reporting)
Le distributeur dispose de **4 écrans principaux** :
1. **Gestion des Commandes (Action CRUD)** :
   * Choisir une usine habilitée, sélectionner les produits et quantités, créer et modifier un **Bon de Commande (BC)**.
   * Consulter le reporting et le statut de ses commandes.
2. **Gestion des Bons d'Enlèvement (Consultation temps réel + 1 action passerelle)** :
   * **Règle métier clé** : Les bons d'enlèvement **ne sont pas générés par la plateforme**, ils sont émis par le système de l'usine (après validation/paiement) et rapatriés sur Safir Commerce.
   * Le distributeur consulte la liste de ses bons d'enlèvement en lecture seule avec leur statut temps réel :
     * `OPEN` (*Ouvert* — émis par l'usine, pas encore arrivé à l'usine)
     * `AT_FACTORY` (*À l'usine* — a passé la guérite de l'usine)
     * `LOADED_EXITED` (*Sorti / Chargé* — sorti de l'usine et transformé en bordereau de livraison)
   * **Action passerelle** : Sur un bon d'enlèvement au statut `OPEN`, bouton **« Chercher un camion »** qui transfère le besoin vers **Safir Transport**.
3. **Gestion des Bordereaux de Réception / Livraison (Reporting)** :
   * Consultation des bordereaux de livraison générés par l'usine à la sortie des camions.
4. **Gestion des Factures Fournisseurs (Reporting)** :
   * Consultation des factures émises par l'usine suite aux livraisons.

#### B. Parcours Usine (Interface Miroir & Synchronisation)
L'usine dispose de son espace dédié (et/ou d'API webhooks) :
1. **Commandes Distributeurs** : Réception et consultation des bons de commande envoyés par les distributeurs.
2. **Bons d'Enlèvement** : Association/rapatriement d'un ou plusieurs bons d'enlèvement par commande, et mise à jour des états guérite (`OPEN` → `AT_FACTORY` → `LOADED_EXITED`).
3. **Bordereaux de Livraison** : Remontée et consultation des BL liés aux bons d'enlèvement sortis.
4. **Factures Clients** : Remontée et consultation des factures associées aux BL.

---

### 4.2 Safir Transport (Lot 1 : Bourse de Fret par Appel d'Offres / Quotations)

#### A. Parcours Donneur d'Ordre / Chargeur (Usine, Grossiste, Commerçant Dakar, Minier, ou Distributeur)
1. **Création d'un Besoin de Transport** :
   * Création directe sur la plateforme (Point A → Point B, type de marchandise/vecteur, tonnage/volume, dates souhaitées) **OU** création automatique via la passerelle Safir Commerce.
2. **Publication sur le Marché** :
   * Le besoin est diffusé aux transporteurs éligibles.
3. **Cockpit de Réception & Classement des Quotations** :
   * Visualisation en temps réel de toutes les offres reçues (ex. 20 quotations) avec **classement automatique** (prix en FCFA, délai, note/fiabilité transporteur).
   * **Sélection** d'une ou plusieurs offres retenues.
   * La sélection génère automatiquement les **Bons de Commande Transport / Bons d'Enlèvement Transport** envoyés aux transporteurs retenus.
4. **Tableau de Bord de Suivi (Tracing)** :
   * Suivi de l'avancement de chaque mission en temps réel : *En route vers chargement (ex. à Ségou)* → *À l'usine / dépôt* → *Chargé* → *En transit / retour* → *Livré / Déchargé*.

#### B. Parcours Transporteur (Armateur / Chef de Parc & Propriétaire-Chauffeur)
1. **Bourse de Fret** :
   * Consultation des besoins de transport publiés, filtrables par corridor, type de remorque (plateau, benne, citerne, porte-conteneur) et tonnage.
2. **Soumission de Quotation (Offre)** :
   * Proposition d'un tarif (FCFA), d'un véhicule et d'un délai sur un besoin publié.
3. **Exécution & Suivi** :
   * Réception du Bon de Commande Transport si l'offre est retenue.
   * Affectation camion/chauffeur (pour les Armateurs) et mise à jour des jalons de la mission jusqu'à la livraison (POD).
   * *Règle RBAC stricte* : Un `FLEET_DRIVER` (chauffeur salarié) ne voit pas les tarifs FCFA et n'a pas accès à la bourse de fret ; il exécute uniquement la feuille de route affectée par son Chef de Parc.

---

## 5. Modèle de Données & Flux Clés (Lot 1)

### 5.1 Flux Principal Bout-en-Bout (Passerelle Commerce → Transport)

```text
[Distributeur] ──(1. Crée BC)──► [Safir Commerce] ──(2. Notifie)──► [Usine / SI Usine]
                                                                            │
[Distributeur] ◄─(4. Voit BE Ouvert)── [Safir Commerce] ◄─(3. Pousse BE)───┘
      │
      └──(5. Clic "Chercher un camion")──► Event: PickupOrderTransportRequested
                                                        │
[Transporteurs] ◄─(7. Publie besoin)── [Safir Transport] ◄┘ (6. Crée TransportRequest)
      │
      └──(8. Soumettent Quotations)──► [Cockpit Chargeur : Classement & Choix]
                                                        │
[Transporteur Retenu] ◄─(9. Reçoit BC Transport)────────┘
      │
      └──(10. Passage Guérite Usine)──► [Usine met à jour BE: AT_FACTORY → LOADED_EXITED + BL + Facture]
                                                        │
                                          [Distributeur & Chargeur suivent tout en temps réel]
```

### 5.2 Entités Clés par Schéma PostgreSQL

* **Schéma `identity`** : `tenants`, `users`, `roles`, `user_roles`, `refresh_tokens`.
* **Schéma `commerce`** : `factories`, `distributors`, `factory_distributors` (habilitations), `products`, `purchase_orders`, `purchase_order_lines`, `pickup_orders` (statuts `OPEN`, `AT_FACTORY`, `LOADED_EXITED`), `delivery_notes`, `invoices`.
* **Schéma `transport`** : `shippers`, `carriers`, `vehicles`, `drivers`, `transport_requests` (`source_type`: `DIRECT` | `COMMERCE`, `source_reference_id` nullable), `quotations`, `transport_orders`, `mission_events` (jalons & positions GPS).
* **Schéma `integrations`** : `factory_connectors` (config par usine : `PORTAL`, `WEBHOOK`, `SAP_BTP`), `webhook_logs`, `outbox_messages`.

---

## 6. Périmètre Lot 2+ & Intégration SAP BTP (Évolutions Futures)

L'architecture ci-dessus prépare nativement l'arrivée des fonctionnalités avancées sans refonte :

1. **Intégration SAP BTP (`SapBtpFactoryAdapter`)** :
   * Connexion à **SAP Business One (Service Layer)** et **SAP S/4HANA (Core APIs OData v4)** via **SAP Integration Suite (CPI)**, **SAP Event Mesh** et **SAP Cloud Connector**.
   * Flux ERP cibles : `GetBusinessPartnerCreditLimit` (synchrone), `CreateSalesOrder_In`, `PostGoodsIssue_Out`, et clôture fret SAP (PO, acompte `F-47`, Service Entry Sheet `SES`, facturation & netting).
2. **Extensions Safir Commerce (Lot 2)** :
   * Ventes B2B2C (Distributeurs ↔ Quincailleries), module de paiement intégré, moteur de quotas temps réel (DAE sur Redis), tablettes guérites Offline (IndexedDB + QR HMAC-SHA256 + interfaçage ponts-bascules/volucompteurs).
3. **Extensions Safir Transport (Lot 2)** :
   * **Hydrocarbures** : compartimentage multi-cuves (30 000–60 000 L), 4 attestations HSE bloquantes (jaugeage ONAP, étanchéité, ADR, permis HSE), suivi des scellés, calcul volume à 15 °C, freintes > 0,3 % avec note de débit pénalité.
   * **Conteneurs** : validation clé ISO 6346, VGM, Règlement 14 UEMOA (charge essieu / PTRA 51 t), alertes Free Time (J-3, J-1), reçu **EIR** obligatoire avant paiement.
   * **Financier & Qualité** : fractionnement avance route 40 % / solde 60 %, notation multi-critères et certification *Safir Certifié Or / Vérifié*, e-CMR imprimable avec QR TRIE, GED terrain, connecteurs télématiques (Teltonika, Wialon, Tracksolid).

---

## 7. Structure Cible du Dépôt & Plan de Démarrage

```text
Safir Connect/
├── docs/
│   └── ARCHITECTURE_ET_CAHIER_DES_CHARGES.md   # Ce document de référence
├── backend/                                    # Solution ASP.NET Core (C# / .NET 8+)
│   ├── SafirConnect.sln
│   ├── Dockerfile
│   ├── docker-compose.yml                      # PostgreSQL+PostGIS, Redis, API
│   └── src/
│       ├── Safir.Api/                          # Point d'entrée HTTP, Swagger, SignalR, Auth
│       ├── Safir.BuildingBlocks/               # Shared Kernel, Outbox, Value Objects
│       ├── Safir.Modules.Identity/             # Users, RBAC, JWT
│       ├── Safir.Modules.Commerce/             # Usines, Distributeurs, BC, BE, BL, Factures
│       ├── Safir.Modules.Transport/            # Chargeurs, Bourse, Quotations, Missions
│       └── Safir.Modules.Integrations/         # Connecteurs Usines (Webhooks / futur SAP BTP) & GPS
├── frontend/                                   # Portails Web Next.js (Charte Tandem)
└── mobile/                                     # App Chauffeur React Native / Expo
```

### Prochaines étapes de développement (Lot 1)
1. **Initialisation de l'infrastructure** : `docker-compose.yml` (PostgreSQL + PostGIS) et squelette de la solution `.NET` (`SafirConnect.sln` + les 5 projets modulaires).
2. **Socle Identity & RBAC** : Authentification JWT et profils (`DISTRIBUTOR`, `FACTORY_ADMIN`, `SHIPPER`, `CARRIER_FLEET_MANAGER`, `OWNER_DRIVER`, `FLEET_DRIVER`, `DSI_ADMIN`).
3. **Module Commerce (Lot 1)** : APIs Commandes (BC), Bons d'enlèvement (statuts + passerelle Transport), Bordereaux de livraison, Factures + API Usine.
4. **Module Transport (Lot 1)** : APIs Demandes de fret (directes & issues de Commerce), Quotations + moteur de classement, Sélection → Bon de Commande Transport, Suivi missions SignalR.
5. **Frontend Next.js (Charte Tandem)** : Écrans Distributeur, Usine, Cockpit Donneur d'ordre (Quotations) et Bourse Transporteur.
