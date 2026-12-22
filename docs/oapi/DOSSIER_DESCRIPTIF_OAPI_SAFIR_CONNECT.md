# Dossier Descriptif Technique & Fonctionnel — Safir Connect
**Objet :** Dossier de présentation pour dépôt de protection intellectuelle (OAPI)  
**Éditeur :** Safir Consulting  
**Date :** 17 décembre 2026  

---

## 1. Présentation Générale du Logiciel
**Safir Connect** est une plateforme logicielle B2B unifiée (Web & PWA) dédiée à la digitalisation des chaînes d'approvisionnement industrielles et logistiques en Afrique de l'Ouest et à l'international. Elle interconnecte en temps réel quatre catégories d'acteurs :
1. **Sites Industriels / Usines** (cimenteries, minoteries, aciéries, dépôts pétroliers)
2. **Distributeurs Agréés** (négociants, grossistes)
3. **Donneurs d'Ordre / Chargeurs** (importateurs, miniers, commerçants)
4. **Transporteurs / Armateurs & Chauffeurs** (flottes et propriétaires-chauffeurs)

Sous la gouvernance centrale de **Safir (Tour de Contrôle DSI)**.

---

## 2. Architecture Technique
- **Frontend** : Application Web & Progressive Web App (PWA) développée en **Next.js 16 (React 19, TypeScript, Tailwind CSS)**, bilingue **Français / Anglais**, intégrant une carte interactive **Leaflet / OpenStreetMap** pour le suivi des corridors.
- **Backend** : API modulaire en **.NET 10 (C#)** structurée en monolithe modulaire (Domain-Driven Design) avec **Entity Framework Core**, **PostgreSQL**, **SignalR** (temps réel) et **MediatR** (événements d'intégration inter-modules) :
  - `Safir.Modules.Identity` : Authentification JWT, RBAC strict, gestion des entreprises partenaires et multi-utilisateurs.
  - `Safir.Modules.Commerce` : Commandes, bons d'enlèvement, bons de livraison, factures, paiements, ristournes/avoirs et calcul de soldes.
  - `Safir.Modules.Transport` : Bourse de fret multi-vectorielle, quotations à enchères scellées, scoring multicritère, attribution partielle multi-camions, suivi GPS/jalons, facturation et avances transporteur.
  - `Safir.Modules.Integrations` : Connecteurs ERP (SAP BTP / S/4HANA / Business One, export fichiers CSV/Excel).

---

## 3. Modules Fonctionnels Protégés

### 3.1 Gouvernance & Tour de Contrôle (`DSI_ADMIN`)
- Gestion séparée des **Entreprises Partenaires** et des **Comptes Utilisateurs** (plusieurs comptes rattachés à une même entreprise).
- Paramétrage du mode d'intégration par usine : `PORTAL`, `FILE_EXPORT`, `API_SAP_BTP`.
- Validation KYC et habilitation des distributeurs par usine.

### 3.2 Safir Commerce (Usine ↔ Distributeur)
- **Bons de Commande (BC)** avec sélection du catalogue produit par usine et création dynamique de nouveaux produits.
- **Bons d'Enlèvement (BE)**, suivi de passage guérite usine, **Bordereaux de Livraison (BL)** et **Factures Fournisseurs**.
- **Paiements & Avances** (référencés à un BC ou avances libres) avec calcul automatique du **solde net dû par distributeur**.
- **Ristournes / Avoirs** de fin de mois émis par l'usine.
- **Tableau de bord Usine & Export CSV** compatible ERP.

### 3.3 Safir Transport (Donneur d'Ordre ↔ Transporteur)
- Publication de besoins de fret multi-vecteurs (`Fret Sec`, `Citerne Hydrocarbures`, `Conteneur`) et par **catégorie de produit** (`Ciment`, `Fer/Acier`, `Farine`, `Huile`, `Hydrocarbures`, `Conteneur`).
- **Enchères scellées & Cockpit de Scoring** : classement automatique pondéré (Prix 60%, Note Transporteur 25%, Délai 15%) avec détail de plaque d'immatriculation, présence de traceur GPS (`Oui / Non`) et **attribution partielle de tonnage**.
- **Passerelle Commerce → Transport** : transformation directe d'un Bon d'Enlèvement ouvert en appel d'offres fret.
- **Suivi Missions en Temps Réel** : double vue **Tableau** et **Carte Interactive Corridor (GPS / Jalons)**.
- **Portail Transporteur** : Bons de Commande Transport (BCT), Livraisons, Factures Transport et Paiements / Avances (`40%` / `60%`).
- **Isolation RBAC Chauffeur Flotte (`FLEET_DRIVER`)** : accès strictement limité aux feuilles de route affectées sans exposition des tarifs.

---

## 4. Dispositif de Qualité, Déploiement & Évolutions Lot 3
- **Tests Automatisés** :
  - Suite backend **xUnit + `WebApplicationFactory`** (tests unitaires domaine + tests d'intégration API bout en bout).
  - Suite frontend **Playwright E2E** couvrant tous les portails et règles RBAC.
  - Pipeline **CI GitHub Actions** exécuté automatiquement à chaque évolution.
- **Notifications WhatsApp (Lot 3)** : service `WhatsAppNotificationService` connecté à Meta WhatsApp Cloud API (`POST /api/integrations/whatsapp/send`) avec repli sécurisé en mode simulation pour les environnements de démonstration.
- **Application Mobile Chauffeur (Lot 3)** : application **React Native / Expo** (`mobile/`) dédiée aux profils `FLEET_DRIVER` et `OWNER_DRIVER` avec capture GPS temps réel (`expo-location`), preuve de livraison photo BL/POD (`expo-image-picker`), file de synchronisation hors-ligne (`AsyncStorage`) et respect strict du RBAC chauffeur.
- **Déploiement Cloud** : architecture hybride découplée **Vercel** (Frontend Next.js + domaine `safirconnect.com`) et **OVHcloud VPS 8 Go** (API .NET 10 + PostgreSQL + Redis + Caddy HTTPS), avec séparation complète **Préprod (`preprod`) / Production (`main`)**.

---

## 5. Normes Web, Sécurité & Haute Fiabilité
- **Authentification & Contrôle d'Accès (RBAC)** : jetons **JWT** signés, hachage sécurisé des mots de passe, changement obligatoire du mot de passe à la 1re connexion, et cloisonnement strict des droits par rôle (`DISTRIBUTOR`, `FACTORY_ADMIN`, `SHIPPER`, `CARRIER_FLEET_MANAGER`, `OWNER_DRIVER`, `FLEET_DRIVER`, `DSI_ADMIN`).
- **Protection Applicative (OWASP / Normes Web)** :
  - Limitation de débit (**Rate Limiting** anti-brute-force sur l'API).
  - En-têtes HTTP de sécurité sur le Frontend et le Backend (`Strict-Transport-Security` HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY/SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`).
  - Politique **CORS** restreinte en Production aux domaines officiels (`safirconnect.com`, `preprod.safirconnect.com`).
  - Chiffrement **HTTPS / TLS** automatique (Let's Encrypt via Caddy et Vercel Edge).
- **Sécurité Infrastructure & Continuité** :
  - Pare-feu **UFW** (ports `22, 80, 443` uniquement) + protection **fail2ban** contre les intrusions SSH.
  - Bases de données PostgreSQL isolées (`safir_connect_preprod` et `safir_connect_prod`) avec **sauvegardes automatisées quotidiennes** (`pg_dump`).
