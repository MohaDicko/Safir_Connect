# Résumé des choix techniques — Architecture & Hébergement (Vercel + SAP BTP)

**Document archivé le :** 18 décembre 2026  
**Objet :** Décisions validées pour le déploiement hybride (Vercel + SAP BTP) et feuille de route de démarrage

---

## 1. Synthèse des décisions validées

| Volet | Décision retenue | Rôle et détails |
| :--- | :--- | :--- |
| **Architecture globale** | **Hybride découplée** | Séparation du frontend et du backend pour optimiser performances, sécurité et coûts d'exploitation. |
| **Frontend (Next.js)** | **Vercel** | Hébergement natif pour Next.js (SSR, CDN mondial, certificats SSL, déploiements automatiques). |
| **Backend (ASP.NET Core)** | **SAP BTP (Cloud Foundry)** | Proximité directe avec SAP Business One / S/4HANA, mises à jour sans coupure (*rolling updates*) et auto-scaling. |
| **Nom de domaine** | **Acheté sur Vercel** | `safirconnect.com` pointe vers Vercel ; `api.safirconnect.com` (CNAME) pointe vers SAP BTP. |
| **Horizon de démarrage** | **2 ans** | Lancement à coût maîtrisé (Trial / Free Tier pour valider), puis bascule progressive vers PAYG et Vercel Pro. |
| **Premier compte SAP BTP** | **SAP BTP Trial** | 100 % gratuit, sans carte bancaire, valable 90 jours pour tester et valider le déploiement de l'API .NET Core. |

---

## 2. Estimations budgétaires sur 2 ans

| Poste | Phase Pilote / MVP (2 ans) | Production commerciale (2 ans) |
| :--- | :--- | :--- |
| **Nom de domaine (`.com` sur Vercel)** | ~24 $ à 30 $ (~12–15 $/an) | ~24 $ à 30 $ (~12–15 $/an) |
| **Frontend Next.js (Vercel)** | 0 $ (plan Hobby, non commercial) | ~480 $ (plan Pro à 20 $/mois) |
| **Backend ASP.NET Core (SAP BTP)** | 0 $ (Trial / quotas Free Tier) | Variable selon conso (PAYG / BTPEA) |
| **Base de données externe** | 0 $ (si offre Free Tier) | Variable selon volume et service |

---

## 3. Prochaines étapes opérationnelles

1. **Créer le compte SAP BTP Trial** : `developers.sap.com` ou `cockpit.hanatrial.ondemand.com` (région Europe Frankfurt — `eu10`).
2. **Récupérer les accès Cloud Foundry** : noter l'`API Endpoint`, l'`Org` et le `Space` (`dev`) depuis l'onglet *Overview*.
3. **Préparer l'API ASP.NET Core** *(déjà configuré dans le dépôt)* :
   - Écoute sur la variable d'environnement `PORT` dans `Program.cs`.
   - Règle CORS incluant `https://safirconnect.com`.
   - Fichier `backend/manifest.yml` prêt pour `cf push`.
4. **Déployer et relier le domaine** : `cf login`, `cf push --strategy rolling`, puis configurer le `CNAME` `api.safirconnect.com` dans Vercel.
