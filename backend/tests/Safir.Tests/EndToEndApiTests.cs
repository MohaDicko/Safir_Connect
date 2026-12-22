using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Safir.Modules.Commerce.Domain;
using Safir.Modules.Identity.Domain;
using Safir.Modules.Transport.Domain;
using CommerceIntegrationMode = Safir.Modules.Commerce.Domain.FactoryIntegrationMode;
using IdentityIntegrationMode = Safir.Modules.Identity.Domain.FactoryIntegrationMode;

namespace Safir.Tests;

public class EndToEndApiTests : IClassFixture<SafirWebApplicationFactory>
{
    private readonly SafirWebApplicationFactory _factory;
    private static readonly JsonSerializerOptions JsonOpts = new(JsonSerializerDefaults.Web);

    public EndToEndApiTests(SafirWebApplicationFactory factory)
    {
        _factory = factory;
    }

    private async Task<(string Token, Guid UserId, Guid TenantId)> RegisterAndLoginAsync(
        HttpClient client,
        string email,
        string role,
        string orgName,
        TenantType tenantType)
    {
        var regRes = await client.PostAsJsonAsync("/api/identity/register", new
        {
            email,
            password = "Password123!",
            fullName = $"Test {role}",
            phoneNumber = "+22370000000",
            role,
            organizationName = orgName,
            tenantType,
            countryCode = "ML",
            currencyCode = "XOF",
            mustChangePassword = false
        });
        Assert.True(regRes.IsSuccessStatusCode, $"Register failed: {await regRes.Content.ReadAsStringAsync()}");

        var loginRes = await client.PostAsJsonAsync("/api/identity/login", new
        {
            email,
            password = "Password123!"
        });
        Assert.Equal(HttpStatusCode.OK, loginRes.StatusCode);

        var body = await loginRes.Content.ReadFromJsonAsync<JsonElement>(JsonOpts);
        var userObj = body.GetProperty("user");
        return (
            body.GetProperty("accessToken").GetString()!,
            userObj.GetProperty("id").GetGuid(),
            userObj.GetProperty("tenantId").GetGuid());
    }

    [Fact]
    public async Task HealthEndpoint_ReturnsHealthy_WithSecurityHeaders()
    {
        using var client = _factory.CreateClient();
        var res = await client.GetAsync("/health");
        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        Assert.Equal("nosniff", res.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Equal("DENY", res.Headers.GetValues("X-Frame-Options").Single());
    }

    [Fact]
    public async Task IdentityGovernance_MultiUserCompanyAndIntegrationMode_EndToEnd()
    {
        using var client = _factory.CreateClient();
        var (dsiToken, _, _) = await RegisterAndLoginAsync(
            client,
            $"dsi-{Guid.NewGuid():N}@safir.net",
            SafirRoles.DsiAdmin,
            "Safir Control Tower",
            TenantType.PlatformAdmin);

        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", dsiToken);

        // 1. DSI crée une entreprise Usine avec mode PORTAL
        var createTenantRes = await client.PostAsJsonAsync("/api/identity/tenants", new
        {
            name = "Cimenterie Test Kayes",
            type = TenantType.Factory,
            countryCode = "ML",
            currencyCode = "XOF",
            integrationMode = IdentityIntegrationMode.PORTAL
        });
        Assert.Equal(HttpStatusCode.Created, createTenantRes.StatusCode);
        var tenant = await createTenantRes.Content.ReadFromJsonAsync<JsonElement>(JsonOpts);
        var tenantId = tenant.GetProperty("id").GetGuid();

        // 2. DSI bascule le mode d'intégration vers API_SAP_BTP
        var modeRes = await client.PutAsJsonAsync($"/api/identity/tenants/{tenantId}/integration-mode", new
        {
            integrationMode = IdentityIntegrationMode.API_SAP_BTP
        });
        Assert.Equal(HttpStatusCode.OK, modeRes.StatusCode);
        var modeBody = await modeRes.Content.ReadFromJsonAsync<JsonElement>(JsonOpts);
        Assert.Equal((int)IdentityIntegrationMode.API_SAP_BTP, modeBody.GetProperty("integrationMode").GetInt32());

        // 3. DSI rattache 2 utilisateurs à la même entreprise
        var u1Email = $"op1-{Guid.NewGuid():N}@kayes.ml";
        var u1Res = await client.PostAsJsonAsync($"/api/identity/tenants/{tenantId}/users", new
        {
            email = u1Email,
            password = "TempPass@2026",
            fullName = "Opérateur Usine 1",
            phoneNumber = "+22370000001",
            role = SafirRoles.FactoryAdmin,
            mustChangePassword = true
        });
        Assert.Equal(HttpStatusCode.Created, u1Res.StatusCode);

        var u2Res = await client.PostAsJsonAsync($"/api/identity/tenants/{tenantId}/users", new
        {
            email = $"op2-{Guid.NewGuid():N}@kayes.ml",
            password = "TempPass@2026",
            fullName = "Opérateur Usine 2",
            phoneNumber = "+22370000002",
            role = SafirRoles.FactoryAdmin,
            mustChangePassword = true
        });
        Assert.Equal(HttpStatusCode.Created, u2Res.StatusCode);
    }

    [Fact]
    public async Task CommerceV2_PurchaseOrder_To_BalanceCalculation_EndToEnd()
    {
        using var client = _factory.CreateClient();
        var (token, _, _) = await RegisterAndLoginAsync(
            client,
            $"commerce-{Guid.NewGuid():N}@safir.net",
            SafirRoles.DsiAdmin,
            "Safir Commerce Test",
            TenantType.PlatformAdmin);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

        // Setup Factory & Distributor
        var factoryRes = await client.PostAsJsonAsync("/api/commerce/factories", new
        {
            tenantId = Guid.NewGuid(),
            name = "Usine Ciment Test",
            countryCode = "ML",
            city = "Kayes",
            currencyCode = "XOF",
            integrationMode = CommerceIntegrationMode.Portal
        });
        Assert.Equal(HttpStatusCode.Created, factoryRes.StatusCode);
        var factoryId = (await factoryRes.Content.ReadFromJsonAsync<JsonElement>(JsonOpts)).GetProperty("id").GetGuid();

        var distRes = await client.PostAsJsonAsync("/api/commerce/distributors", new
        {
            tenantId = Guid.NewGuid(),
            name = "Distributeur Bamako Test",
            countryCode = "ML",
            city = "Bamako",
            currencyCode = "XOF"
        });
        Assert.Equal(HttpStatusCode.Created, distRes.StatusCode);
        var distId = (await distRes.Content.ReadFromJsonAsync<JsonElement>(JsonOpts)).GetProperty("id").GetGuid();

        // PO -> Confirm -> BE -> Gate -> Exit (Facture 8 000 000 XOF)
        var poRes = await client.PostAsJsonAsync("/api/commerce/purchase-orders", new
        {
            factoryId,
            distributorId = distId,
            lines = new[] { new { productName = "Ciment Spécial Auto-Créé", quantity = 100m, unitPrice = 80000m } },
            notes = "Test E2E"
        });
        Assert.Equal(HttpStatusCode.Created, poRes.StatusCode);
        var poBody = await poRes.Content.ReadFromJsonAsync<JsonElement>(JsonOpts);
        var poId = poBody.GetProperty("id").GetGuid();
        Assert.Equal(8_000_000m, poBody.GetProperty("totalAmount").GetDecimal());

        var beRes = await client.PostAsJsonAsync("/api/commerce/factory/pickup-orders", new
        {
            purchaseOrderId = poId,
            pickupNumber = $"BE-{Guid.NewGuid():N}".Substring(0, 12),
            quantityTons = 100m,
            cargoDescription = "Ciment CEM II 42.5"
        });
        Assert.Equal(HttpStatusCode.Created, beRes.StatusCode);
        var beId = (await beRes.Content.ReadFromJsonAsync<JsonElement>(JsonOpts)).GetProperty("id").GetGuid();

        Assert.Equal(HttpStatusCode.OK, (await client.PatchAsync($"/api/commerce/factory/pickup-orders/{beId}/gate-entry", null)).StatusCode);

        var exitRes = await client.PostAsJsonAsync($"/api/commerce/factory/pickup-orders/{beId}/exit", new
        {
            deliveryNoteNumber = $"BL-{Guid.NewGuid():N}".Substring(0, 12),
            deliveredQuantityTons = 100m,
            invoiceNumber = $"FAC-{Guid.NewGuid():N}".Substring(0, 12),
            invoiceAmount = 8_000_000m
        });
        Assert.Equal(HttpStatusCode.OK, exitRes.StatusCode);

        // Paiement Distributeur (5 000 000 XOF avance libre)
        var payRes = await client.PostAsJsonAsync("/api/commerce/payments", new
        {
            factoryId,
            distributorId = distId,
            amount = 5_000_000m,
            currencyCode = "XOF",
            paymentMethod = "BANK_TRANSFER",
            purchaseOrderId = (Guid?)null,
            purchaseOrderNumber = (string?)null
        });
        Assert.Equal(HttpStatusCode.Created, payRes.StatusCode);
        var payId = (await payRes.Content.ReadFromJsonAsync<JsonElement>(JsonOpts)).GetProperty("id").GetGuid();
        Assert.Equal(HttpStatusCode.OK, (await client.PostAsync($"/api/commerce/payments/{payId}/recognize", null)).StatusCode);

        // Ristourne Usine (500 000 XOF)
        var rebRes = await client.PostAsJsonAsync("/api/commerce/rebates", new
        {
            factoryId,
            distributorId = distId,
            periodLabel = "Décembre 2026",
            reason = "Ristourne volume",
            amount = 500_000m,
            currencyCode = "XOF"
        });
        Assert.Equal(HttpStatusCode.Created, rebRes.StatusCode);

        // Vérification du solde : 8 000 000 - 5 000 000 - 500 000 = 2 500 000 XOF
        var balRes = await client.GetAsync($"/api/commerce/balances?factoryId={factoryId}&distributorId={distId}");
        Assert.Equal(HttpStatusCode.OK, balRes.StatusCode);
        var balances = await balRes.Content.ReadFromJsonAsync<JsonElement[]>(JsonOpts);
        Assert.NotNull(balances);
        Assert.Single(balances);
        Assert.Equal(8_000_000m, balances[0].GetProperty("totalBilled").GetDecimal());
        Assert.Equal(5_000_000m, balances[0].GetProperty("totalPaid").GetDecimal());
        Assert.Equal(5_000_000m, balances[0].GetProperty("recognizedPayments").GetDecimal());
        Assert.Equal(500_000m, balances[0].GetProperty("totalRebates").GetDecimal());
        Assert.Equal(2_500_000m, balances[0].GetProperty("netBalance").GetDecimal());
    }

    [Fact]
    public async Task TransportV2_PartialTonnage_SealedBids_And_CarrierBilling_EndToEnd()
    {
        using var client = _factory.CreateClient();
        var (shipperToken, _, shipperTenantId) = await RegisterAndLoginAsync(
            client,
            $"shipper-{Guid.NewGuid():N}@safir.net",
            SafirRoles.Shipper,
            "Chargeur Dakar Test",
            TenantType.Shipper);

        var (carrierToken, _, carrierTenantId) = await RegisterAndLoginAsync(
            client,
            $"carrier-{Guid.NewGuid():N}@safir.net",
            SafirRoles.CarrierFleetManager,
            "Transporteur Sahel Test",
            TenantType.Carrier);

        var (driverToken, _, _) = await RegisterAndLoginAsync(
            client,
            $"driver-{Guid.NewGuid():N}@safir.net",
            SafirRoles.FleetDriver,
            "Transporteur Sahel Test",
            TenantType.Carrier);

        // Créer Shipper & Carrier
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", shipperToken);
        var shRes = await client.PostAsJsonAsync("/api/transport/shippers", new
        {
            tenantId = shipperTenantId,
            name = "Chargeur Dakar Test",
            countryCode = "SN",
            city = "Dakar"
        });
        Assert.Equal(HttpStatusCode.Created, shRes.StatusCode);
        var shipperId = (await shRes.Content.ReadFromJsonAsync<JsonElement>(JsonOpts)).GetProperty("id").GetGuid();

        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", carrierToken);
        var caRes = await client.PostAsJsonAsync("/api/transport/carriers", new
        {
            tenantId = carrierTenantId,
            name = "Transporteur Sahel Test",
            countryCode = "ML"
        });
        Assert.Equal(HttpStatusCode.Created, caRes.StatusCode);
        var carrierId = (await caRes.Content.ReadFromJsonAsync<JsonElement>(JsonOpts)).GetProperty("id").GetGuid();

        // Chargeur publie un besoin de 40t CEMENT
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", shipperToken);
        var reqRes = await client.PostAsJsonAsync("/api/transport/requests", new
        {
            shipperId,
            vector = LogisticsVector.DryFreight,
            originCountryCode = "SN",
            originCity = "Dakar",
            destinationCountryCode = "ML",
            destinationCity = "Bamako",
            weightTons = 40m,
            cargoDescription = "Ciment 40t",
            currencyCode = "XOF",
            productCategory = "CEMENT"
        });
        Assert.Equal(HttpStatusCode.Created, reqRes.StatusCode);
        var trId = (await reqRes.Content.ReadFromJsonAsync<JsonElement>(JsonOpts)).GetProperty("id").GetGuid();

        // Transporteur soumet une offre partielle (20t, GPS=true, immatriculation)
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", carrierToken);
        var q1Res = await client.PostAsJsonAsync($"/api/transport/requests/{trId}/quotations", new
        {
            carrierId,
            proposedVehicleId = (Guid?)null,
            proposedPrice = 700_000m,
            estimatedTransitHours = 40,
            notes = "Camion 20t",
            vehiclePlateNumber = "ML-2041-MD",
            hasGpsTracker = true,
            proposedQuantityTons = 20m
        });
        Assert.Equal(HttpStatusCode.Created, q1Res.StatusCode);
        var q1Id = (await q1Res.Content.ReadFromJsonAsync<JsonElement>(JsonOpts)).GetProperty("id").GetGuid();

        // RBAC : un Chauffeur Flotte ne peut pas consulter les quotations (403)
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", driverToken);
        var forbiddenRes = await client.GetAsync($"/api/transport/requests/{trId}/quotations");
        Assert.Equal(HttpStatusCode.Forbidden, forbiddenRes.StatusCode);

        // Chargeur retient l'offre partielle (20t / 40t) -> reste 20t
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", shipperToken);
        var sel1Res = await client.PostAsync($"/api/transport/requests/{trId}/quotations/{q1Id}/select", null);
        Assert.Equal(HttpStatusCode.OK, sel1Res.StatusCode);
        var sel1Body = await sel1Res.Content.ReadFromJsonAsync<JsonElement>(JsonOpts);
        Assert.Equal(20m, sel1Body.GetProperty("remainingWeightTons").GetDecimal());
        var bctId = sel1Body.GetProperty("transportOrder").GetProperty("id").GetGuid();

        // Facturation & Paiement (Avance 40%) côté Transporteur
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", carrierToken);
        var invRes = await client.PostAsJsonAsync("/api/transport/invoices", new
        {
            transportOrderId = bctId,
            amount = 700_000m,
            currencyCode = "XOF"
        });
        Assert.Equal(HttpStatusCode.Created, invRes.StatusCode);
        var invId = (await invRes.Content.ReadFromJsonAsync<JsonElement>(JsonOpts)).GetProperty("id").GetGuid();

        var payInvRes = await client.PostAsync($"/api/transport/invoices/{invId}/pay", null);
        Assert.Equal(HttpStatusCode.OK, payInvRes.StatusCode);
        Assert.Equal("PAID", (await payInvRes.Content.ReadFromJsonAsync<JsonElement>(JsonOpts)).GetProperty("status").GetString());

        var advRes = await client.PostAsJsonAsync("/api/transport/payments", new
        {
            transportOrderId = bctId,
            paymentType = "ADVANCE_40",
            amount = 280_000m,
            currencyCode = "XOF"
        });
        Assert.Equal(HttpStatusCode.Created, advRes.StatusCode);
    }

    [Fact]
    public async Task Integrations_WhatsAppNotification_SimulatesGracefullyWhenUnconfigured()
    {
        using var client = _factory.CreateClient();
        var (token, _, _) = await RegisterAndLoginAsync(
            client,
            $"wa-{Guid.NewGuid():N}@safir.net",
            SafirRoles.DsiAdmin,
            "Safir WhatsApp Test",
            TenantType.PlatformAdmin);

        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var res = await client.PostAsJsonAsync("/api/integrations/whatsapp/send", new
        {
            recipientPhone = "+22370000000",
            templateName = "mission_assigned",
            message = "Votre BCT est disponible sur Safir Connect."
        });

        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        var body = await res.Content.ReadFromJsonAsync<JsonElement>(JsonOpts);
        Assert.Equal("SIMULATED", body.GetProperty("status").GetString());
    }
}
