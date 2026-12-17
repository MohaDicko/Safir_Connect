# Compte Rendu — Réunion Démo MVP & Cadrage Phase 2

**Date :** 16 décembre 2026 (17h33)  
**Participants :** Ibrahim Niangado (CEO), Cheick Dicko, Mohamed Dicko (Lead Dev)  
**Objet :** Retours sur le MVP Safir Connect et spécifications à implémenter pour la **Phase 2**

---

## 1. Évolutions Safir Commerce (Usine ↔ Distributeur)

### 1.1 Rôle de l'Usine & Modes d'Intégration
* L'usine ne fait pas d'actions lourdes de saisie dans Safir Connect : elle fait principalement du **reporting / analyse** (avec un futur Tableau de Bord).
* **3 options d'envoi des commandes vers le système de l'usine :**
  1. **Option 1** : Connexion directe API / SAP BTP (création automatique dans l'ERP usine).
  2. **Option 2** : Dépôt de fichier (CSV/Excel/XML) dans un répertoire partagé.
  3. **Option 3** : Consultation sur le portail puis saisie manuelle dans le système usine.
* Récupération des **Bons d'Enlèvement (BE)**, **Bordereaux de Livraison (BL)** et **Factures** depuis le système de l'usine (avec colonnes : N°, référence, usine, tonnage, statut, distributeur).

### 1.2 Nouveaux Modules / Menus (Distributeur & Usine)
Ajout de **2 menus essentiels** des deux côtés (Distributeur et Usine) :
1. **Paiements** :
   * *Côté Distributeur :* bouton **« Payer »** permettant de régler **avec référence à une commande (BC)** OU **sans référence à une commande** (acompte libre).
   * *Côté Usine :* suivi de tous les **paiements reçus** et calcul du **solde par distributeur**.
2. **Ristournes / Avoirs** *(spécificité métier ciment / gros en fin de mois)* :
   * *Côté Usine :* émission des **avoirs / ristournes** de fin de mois pour les distributeurs.
   * *Côté Distributeur :* consultation des **ristournes / avoirs** accordés par l'usine.

---

## 2. Évolutions Safir Transport (Donneur d'Ordre ↔ Transporteur)

### 2.1 Publication d'un Besoin de Fret (Donneur d'Ordre)
* Ajouter un champ **Catégorie de produit** (*Ciment*, *Fer*, *Farine*, *Huile*, *Carburant*, *Conteneur*, etc.) en plus du champ de description/commentaire libre, afin de permettre le reporting par filière.

### 2.2 Détail des Quotations & Attribution Partielle
* Le Donneur d'Ordre doit pouvoir **cliquer sur une quotation** pour consulter tout son détail avant de retenir :
  * Prix proposé, délai estimé, critère/détail du scoring.
  * **Quantité / Tonnage proposé** (un transporteur peut soumissionner sur une *partie* du tonnage seulement, ex. 1 camion sur 1 000 t).
  * **Numéro de plaque** du véhicule.
  * **Présence d'un traceur GPS (`Oui / Non`)**.

### 2.3 Suivi Temps Réel (Tableau + Vue Graphique / Carte)
* Afficher le suivi des missions retenues sous forme de **tableau** ET **visuellement / graphiquement** (position GPS si équipé d'un traceur).

### 2.4 Menus Complets du Portail Transporteur
* En plus de la Bourse de Fret et du Suivi Missions, le Transporteur doit disposer des mêmes menus de gestion commerciale que sur Commerce :
  * **Bons de Commande Transport** reçus
  * **Livraisons** effectuées
  * **Factures** transport
  * **Paiements / Avances** reçus

---

## 3. Évolutions Tour de Contrôle / Gestion des Partenaires (Cheick Dicko)

* **Dissocier les Entreprises (Partenaires) des Comptes Utilisateurs :**
  * Créer une gestion dédiée des **Entreprises Partenaires** (Usines, Distributeurs, Chargeurs, Transporteurs).
  * Dans le formulaire de création d'utilisateur (`/admin`), remplacer le champ texte libre d'entreprise par une **liste déroulante de sélection d'entreprise existante**.
  * Permettre de créer **plusieurs comptes utilisateurs** (3+ personnes par entreprise pour gérer les congés et délégations) rattachés à une même entreprise.
  * Adapter dynamiquement les champs du formulaire selon le type d'entreprise sélectionné.

---

## 4. Actions Administratives, Protection & Horizon Lot 3
* **Protection Industrielle (OAPI)** : Rédaction d'un manuel / dossier descriptif complet de l'application pour le dépôt de protection intellectuelle + vérification des noms de domaine (`safirconnect.io`, `.ml`, `.com`).
* **Démarches filières** : Rapprochement avec les associations d'usines, distributeurs (ciment, fer, farine, huile) et transporteurs.
* **Prochaines intégrations (Lot 3)** : Intégration **WhatsApp** et **Application Mobile**.
