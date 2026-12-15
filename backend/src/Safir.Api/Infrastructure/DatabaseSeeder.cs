using Microsoft.EntityFrameworkCore;
using Safir.Modules.Commerce.Domain;
using Safir.Modules.Commerce.Infrastructure;
using Safir.Modules.Identity.Domain;
using Safir.Modules.Identity.Infrastructure;
using Safir.Modules.Identity.Services;
using Safir.Modules.Transport.Domain;
using Safir.Modules.Transport.Infrastructure;

namespace Safir.Api.Infrastructure;

/// <summary>
/// Initialise les schémas PostgreSQL et insère un jeu de données de démonstration
/// si la base est vide (Lot 1).
/// </summary>
public static class DatabaseSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var identityDb = scope.ServiceProvider.GetRequiredService<IdentityDbContext>();
        var commerceDb = scope.ServiceProvider.GetRequiredService<CommerceDbContext>();
        var transportDb = scope.ServiceProvider.GetRequiredService<TransportDbContext>();

        await identityDb.Database.EnsureCreatedAsync();
        await commerceDb.Database.EnsureCreatedAsync();
        await transportDb.Database.EnsureCreatedAsync();

        if (await identityDb.Tenants.AnyAsync())
            return;

        // 1. Tenants & Utilisateurs de démo
        var factoryTenant = new Tenant("Cimenterie du Sahel", TenantType.Factory, "ML", "XOF");
        var distTenant = new Tenant("Bamako Négoce & Distribution", TenantType.Distributor, "ML", "XOF");
        var shipperTenant = new Tenant("Dakar Trading Import-Export", TenantType.Shipper, "SN", "XOF");
        var carrierTenant = new Tenant("Corridor Express Flotte", TenantType.Carrier, "ML", "XOF");
        var dsiTenant = new Tenant("Safir Consulting — Tour de Contrôle", TenantType.PlatformAdmin, "ML", "XOF");

        identityDb.Tenants.AddRange(factoryTenant, distTenant, shipperTenant, carrierTenant, dsiTenant);

        var defaultHash = TokenService.HashPassword("demo1234");
        identityDb.Users.AddRange(
            new AppUser(distTenant.Id, "diallo.distribution@bamako-negoce.ml", "Moussa Diallo", "+223 70 00 00 01", defaultHash, SafirRoles.Distributor),
            new AppUser(factoryTenant.Id, "expeditions@cimenterie-sahel.ml", "Aminata Traoré", "+223 70 00 00 02", defaultHash, SafirRoles.FactoryAdmin),
            new AppUser(shipperTenant.Id, "import@dakar-trading.sn", "Cheikh Ndiaye", "+221 77 000 00 03", defaultHash, SafirRoles.Shipper),
            new AppUser(carrierTenant.Id, "parc@corridor-express.ml", "Bakary Coulibaly", "+223 70 00 00 04", defaultHash, SafirRoles.CarrierFleetManager),
            new AppUser(dsiTenant.Id, "mohamed.dicko@safirconsulting.net", "Mohamed Dicko", "+223 70 00 00 05", defaultHash, SafirRoles.DsiAdmin));

        await identityDb.SaveChangesAsync();

        // 2. Commerce (Usine, Distributeur, Produit, BC, BE)
        var factory = new Factory(factoryTenant.Id, "Cimenterie du Sahel", "ML", "Kayes", "XOF");
        var distributor = new Distributor(distTenant.Id, "Bamako Négoce & Distribution", "ML", "Bamako", "Zone Industrielle Sotuba");
        commerceDb.Factories.Add(factory);
        commerceDb.Distributors.Add(distributor);

        var product = new Product(factory.Id, "CEM-425", "Ciment CEM II 42.5 (Vrac/Sacs)", "TON", 80000m, "XOF");
        commerceDb.Products.Add(product);

        var po = new PurchaseOrder("BC-20261212-1042", factory.Id, distributor.Id, "XOF", "Commande pilote Lot 1");
        po.AddLine(product.Id, product.Name, 120m, "TON", 80000m);
        po.ConfirmByFactory();
        commerceDb.PurchaseOrders.Add(po);

        var pickup = new PickupOrder("BE-USINE-8841", po.Id, factory.Id, distributor.Id, 40m, "Ciment CEM II 42.5 — Lot 1/3");
        commerceDb.PickupOrders.Add(pickup);

        await commerceDb.SaveChangesAsync();

        // 3. Transport (Chargeur Dakar, Transporteur, Demande directe)
        var shipper = new Shipper(shipperTenant.Id, "Dakar Trading Import-Export", "SN", "Dakar");
        var carrier = new Carrier(carrierTenant.Id, "Corridor Express Flotte", "ML");
        transportDb.Shippers.Add(shipper);
        transportDb.Carriers.Add(carrier);

        var vehicle = new Vehicle(carrier.Id, "ML-4521-MD", "PORTE_CONTENEUR_40", 40m, LogisticsVector.Container);
        transportDb.Vehicles.Add(vehicle);

        var tr = new TransportRequest(
            "TR-20261212-401",
            shipper.Id,
            shipper.Name,
            TransportSourceType.Direct,
            LogisticsVector.Container,
            "SN",
            "Port de Dakar",
            "ML",
            "Bamako",
            28m,
            "1x40' HC Marchandises générales — Transit T1",
            "XOF");
        transportDb.TransportRequests.Add(tr);

        await transportDb.SaveChangesAsync();
    }
}
