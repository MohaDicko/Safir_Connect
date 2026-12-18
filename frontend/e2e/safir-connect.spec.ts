import { expect, test } from "@playwright/test";

test.describe("Safir Connect — Tests E2E Complets (Phase 1 & Phase 2)", () => {
  test("1. Login rapide + Bascule bilingue FR/EN", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByText("Connexion à Safir Connect")).toBeVisible();

    // Le bouton affiche la langue active ("FR") ; un clic bascule vers "EN"
    await page.getByRole("button", { name: "FR", exact: true }).click();
    await expect(page.getByText("Sign in to Safir Connect")).toBeVisible();

    await page.getByRole("button", { name: "EN", exact: true }).click();
    await expect(page.getByText("Connexion à Safir Connect")).toBeVisible();

    // Connexion rapide Safir Super Admin -> redirige vers /admin
    await page.getByRole("button", { name: /Safir Super Admin/i }).click();
    await expect(page).toHaveURL("/admin");
  });

  test("2. Gouvernance DSI (/admin) — Entreprises Partenaires, Mode Intégration & Multi-utilisateurs", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Safir Super Admin/i }).click();
    await expect(page).toHaveURL("/admin");

    await expect(page.getByRole("heading", { name: "Safir Super Admin" })).toBeVisible();

    // Créer une entreprise Usine
    await page.getByRole("button", { name: /Créer une entreprise/i }).first().click();
    await page.getByPlaceholder("Ex: Cimenterie de Kayes").fill("Cimenterie Test E2E");
    await page.getByRole("button", { name: /Créer une entreprise/i }).nth(1).click();
    await expect(page.getByText("Cimenterie Test E2E")).toBeVisible();

    // Créer un utilisateur rattaché à l'entreprise
    await page.getByRole("button", { name: /Créer un utilisateur/i }).click();
    await page.getByPlaceholder("Ex: Ibrahim Diabaté").fill("Moussa Test E2E");
    await page.getByPlaceholder("contact@entreprise.com").fill("moussa.e2e@safir.net");
    await page.getByRole("button", { name: /Créer & Activer/i }).click();
    await expect(page.getByText("Moussa Test E2E")).toBeVisible();
  });

  test("3. Safir Commerce V2 (/commerce) — BC, Paiements/Avances & Ristournes/Avoirs", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Distributeur Agréé/i }).click();
    await expect(page).toHaveURL("/commerce");

    // Créer un BC en saisissant un nouveau produit (non présent dans le catalogue initial)
    await page.getByRole("button", { name: /Nouveau Bon de Commande/i }).click();
    await page.locator("form select").nth(1).selectOption("__CUSTOM__");
    await page.getByPlaceholder(/Saisir le nom du nouveau produit/i).fill("Ciment Spécial E2E");
    await page.getByRole("button", { name: /Envoyer la commande/i }).click();
    await expect(page.getByText("Ciment Spécial E2E")).toBeVisible();

    // Créer un paiement (avance libre) et vérifier le solde actualisé côté Distributeur
    await page.getByRole("button", { name: /Paiements & Avances/i }).click();
    await expect(page.getByText("Solde disponible (Crédit)")).toBeVisible();
    await page.getByRole("button", { name: /Enregistrer le paiement/i }).click();
    await expect(page.getByText("Avance libre").first()).toBeVisible();
    await expect(page.getByText("En attente usine").first()).toBeVisible();

    // Basculer sur Usine pour reconnaître un paiement, vérifier Solde & émettre une Ristourne
    await page.locator("aside select").selectOption("FACTORY_ADMIN");
    await page.getByRole("button", { name: /Paiements & Avances/i }).click();
    await expect(page.getByText("Situation / Solde par Distributeur")).toBeVisible();
    await page.getByRole("button", { name: "Reconnaître", exact: true }).first().click();
    await expect(page.getByText("Reconnu par l'usine").first()).toBeVisible();

    await page.getByRole("button", { name: /Ristournes \/ Avoirs/i }).click();
    await page.getByRole("button", { name: /Émettre l'avoir/i }).click();
    await expect(page.getByText("Ristourne volume mensuel").first()).toBeVisible();

    await page.getByRole("button", { name: /Tableau de Bord & Export/i }).click();
    await expect(page.getByRole("button", { name: /Exporter CSV/i })).toBeVisible();
    await expect(page.getByText("Répartition des Commandes par Produit")).toBeVisible();
  });

  test("4. Safir Transport V2 (/transport) — Catégorie, Détails Offre, Vue Graphique/Tableau & Onglets Transporteur", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Donneur d'Ordre/i }).click();
    await expect(page).toHaveURL("/transport");

    // Publier un besoin avec catégorie
    await page.getByRole("button", { name: /Publier un besoin de fret/i }).click();
    await page.getByRole("button", { name: /Publier sur la Bourse/i }).click();

    // Revenir sur la 1re demande avec offres et ouvrir la modale de détails
    await page.getByText("TR-20261212-401").click();
    await page.getByText("Corridor Express Flotte").first().click();
    await expect(page.getByText("Détails de l'offre & Scoring")).toBeVisible();
    await page.getByRole("button", { name: "Annuler", exact: true }).click();

    // Suivi Missions : bascule Vue Tableau <-> Vue Graphique Corridor (avec carte Leaflet)
    await page.getByRole("button", { name: /Suivi Missions/i }).click();
    await expect(page.locator(".leaflet-container")).toBeVisible();
    await page.getByRole("button", { name: /Vue Tableau/i }).click();
    await expect(page.locator("table")).toBeVisible();
    await page.getByRole("button", { name: /Vue Graphique Corridor/i }).click();
    await expect(page.locator(".leaflet-container")).toBeVisible();

    // Transporteur : onglets BCT, Livraisons, Factures, Paiements
    await page.locator("aside select").selectOption("CARRIER_FLEET_MANAGER");
    await expect(page.getByRole("button", { name: /Bons de Commande Transport/i })).toBeVisible();
    await page.getByRole("button", { name: /Factures Transport/i }).click();
    await expect(page.getByText("FT-20261210-301")).toBeVisible();
    await page.getByRole("button", { name: /Paiements \/ Avances/i }).click();
    await expect(page.getByText("AVF-20261211-04")).toBeVisible();
  });

  test("5. Isolation RBAC — Chauffeur Flotte & Usine", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Armateur \/ Transporteur/i }).click();
    await expect(page).toHaveURL("/transport");

    // Basculer sur Chauffeur Flotte depuis la sidebar
    await page.locator("aside select").selectOption("FLEET_DRIVER");
    await page.getByRole("button", { name: /Suivi Missions/i }).click();
    await expect(page.getByText(/Règle RBAC Chauffeur Flotte/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /Bourse de Fret/i })).toHaveCount(0);

    await page.goto("/admin");
    await expect(
      page.getByText(/Accès réservé à Safir|Connexion à Safir Connect/i)
    ).toBeVisible();
  });
});
