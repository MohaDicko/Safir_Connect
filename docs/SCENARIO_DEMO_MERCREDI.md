# Scénario de Démo — Safir Connect (Lot 1)

**Durée estimée :** 6 à 8 minutes  
**URL :** `http://localhost:3000` (ou votre URL Vercel)  
**Astuce :** Utilisez le sélecteur **« Profil Actif (Démo) »** en bas à gauche de la barre latérale pour basculer instantanément d'un acteur à l'autre (redirection automatique vers son portail).

---

## Introduction (30 sec)
* **Message clé :** *« Voici le Lot 1 complet de Safir Connect. L'application est 100 % autonome dès aujourd'hui (sans dépendre d'un ERP), multi-pays/multi-devises, bilingue FR/EN, et prête à être connectée à SAP B1 / S/4HANA via SAP BTP en Lot 2. »*

---

## Étape 1 — Safir, la Tour de Contrôle (`DSI_ADMIN`)
1. Dans le menu en bas à gauche, sélectionnez **« Tour de Contrôle DSI »** (*Mohamed Dicko*).
2. Vous arrivez automatiquement sur `/admin` (badge **Tour de Contrôle · Super Admin** en haut).
3. **À montrer :**
   * Validez le transporteur en attente (*Sahel Transports SARL*) en cliquant sur **« Valider »** (KYC).
   * Montrez la colonne **Habilitations Usines** pour *Bamako Négoce & Distribution* : cochez/décochez une usine pour montrer que Safir contrôle qui peut commander chez qui.
   * *(Optionnel)* Cliquez sur **« Créer un profil / compte »** pour montrer que Safir peut créer tout type d'acteur.

---

## Étape 2 — Le Distributeur commande (`DISTRIBUTOR`)
1. Sélectionnez **« Distributeur Agréé »** (*Moussa Diallo*). Vous arrivez sur `/commerce` (badge **Portail Distributeur**).
2. Cliquez sur **« Nouveau Bon de Commande »**, choisissez une usine habilitée (*Cimenterie du Sahel*), mettez `40` tonnes et cliquez sur **« Envoyer la commande »**.
3. Montrez que le BC apparaît dans le tableau et qu'il est modifiable tant qu'il est au statut `SUBMITTED` (bouton **Modifier**).
4. Cliquez sur l'onglet **« Bons d'Enlèvement (BE) »** et rappelez : *« Le distributeur ne crée pas les BE ; ils sont émis par l'usine et remontent ici en lecture seule. »*

---

## Étape 3 — L'Usine émet le Bon d'Enlèvement (`FACTORY_ADMIN`)
1. Sélectionnez **« Usine / Site Industriel »** (*Aminata Traoré*).
   * *Note :* Montrez dans la barre de gauche que l'Usine n'a accès qu'à **Safir Commerce** (cloisonnement strict).
2. Sur la commande reçue, cliquez sur **« Émettre Bon d'Enlèvement »**.
3. L'onglet *Bons d'Enlèvement* s'ouvre avec le nouveau BE au statut **Ouvert (En attente camion)**.

---

## Étape 4 — La Passerelle Commerce → Transport
1. Revenez sur **« Distributeur Agréé »** → onglet **« Bons d'Enlèvement (BE) »**.
2. Sur un BE au statut **Ouvert**, cliquez sur **« Chercher un camion »**.
3. **Effet démo :** Vous basculez automatiquement sur `/transport` ; le besoin de fret est déjà publié dans la Bourse de Fret avec la mention *Source : Safir Commerce*.

---

## Étape 5 — Un Donneur d'Ordre externe (`SHIPPER`)
1. Sélectionnez **« Donneur d'Ordre (Chargeur) »** (*Cheikh Ndiaye — Dakar Trading, SN*).
2. **À souligner :** *« Safir Transport est autonome : un commerçant à Dakar sans aucun lien avec Safir Commerce peut publier son besoin directement, et il ne voit ni Safir Commerce ni les écrans Admin. »*
3. Cliquez sur **« Publier un besoin de fret »** (ou sélectionnez `TR-20261212-401` Dakar → Bamako).

---

## Étape 6 — Le Transporteur postule en Enchère Scellée (`CARRIER_FLEET_MANAGER`)
1. Sélectionnez **« Armateur / Chef de Parc »** (*Bakary Coulibaly*).
2. Sélectionnez un besoin ouvert et soumettez une offre via le formulaire (**Tarif**, **Délai**, **Véhicule** → **« Soumettre offre »**).
3. **À souligner :** Le bandeau *« Enchère scellée : vous ne voyez que vos propres offres soumises »* garantit la confidentialité entre concurrents.

---

## Étape 7 — Classement, Sélection & Suivi Temps Réel
1. Revenez sur **« Donneur d'Ordre (Chargeur) »**.
2. Cliquez une ou deux fois sur **« + Simuler offre (Démo) »** pour montrer le **recalcul automatique du classement** (60 % Prix · 25 % Note · 15 % Délai).
3. Cliquez sur **« Retenir cette offre »** sur l'offre `#1` → le **Bon de Commande Transport (BCT)** est généré et vous basculez sur *Suivi Missions Temps Réel*.
4. *(Cloisonnement Chauffeur)* : Sélectionnez **« Chauffeur Flotte »** (*Sékou Keïta*) → montrez que la bourse de fret et les tarifs FCFA sont masqués, mais qu'il peut mettre à jour son jalon (`InTransit` → `Delivered`).
5. *(Clôture Usine)* : Repassez en **« Usine / Site Industriel »** → onglet *Bons d'Enlèvement* → cliquez **« Marquer Entrée Guérite »** puis **« Marquer Sortie + Émettre BL »** pour générer automatiquement le Bordereau de Livraison et la Facture.

---

## Bonus de fin (30 sec)
* Appuyez sur **`Ctrl + K`** pour montrer la recherche instantanée globale (`BC`, `BE`, `TR`, `BCT`).
* Basculez **`FR / EN`** et le mode **Clair / Sombre** en haut à droite.
* Cliquez sur **« Écran Login »** en bas à gauche pour montrer la page de connexion + création de compte multi-pays/multi-devises.
