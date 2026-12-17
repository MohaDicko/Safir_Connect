using Safir.Modules.Commerce.Domain;
using Safir.Modules.Identity.Domain;
using Safir.Modules.Transport.Domain;
using IdentityIntegrationMode = Safir.Modules.Identity.Domain.FactoryIntegrationMode;

namespace Safir.Tests;

public class DomainTests
{
    [Fact]
    public void Tenant_FactoryIntegrationMode_DefaultsToPortal_And_RejectsNonFactory()
    {
        var factory = new Tenant("Cimenterie du Sahel", TenantType.Factory, "ML", "XOF");
        Assert.Equal(IdentityIntegrationMode.PORTAL, factory.IntegrationMode);

        factory.SetIntegrationMode(IdentityIntegrationMode.API_SAP_BTP);
        Assert.Equal(IdentityIntegrationMode.API_SAP_BTP, factory.IntegrationMode);

        var distributor = new Tenant("Bamako Négoce", TenantType.Distributor, "ML", "XOF");
        Assert.Null(distributor.IntegrationMode);
        Assert.Throws<InvalidOperationException>(() =>
            distributor.SetIntegrationMode(IdentityIntegrationMode.FILE_EXPORT));
    }

    [Fact]
    public void AppUser_UpdatePassword_ClearsMustChangePassword()
    {
        var user = new AppUser(
            Guid.NewGuid(),
            "Samba.Dicko@Safir.net",
            "Samba Dicko",
            "+22370000000",
            "hash1",
            SafirRoles.Distributor,
            mustChangePassword: true);

        Assert.True(user.MustChangePassword);
        Assert.Equal("samba.dicko@safir.net", user.Email);

        user.UpdatePassword("hash2");
        Assert.False(user.MustChangePassword);
        Assert.Equal("hash2", user.PasswordHash);
    }

    [Fact]
    public void TransportRequest_AllocateTonnage_SupportsPartialAwards_UntilZero()
    {
        var request = new TransportRequest(
            "TR-20261217-001",
            Guid.NewGuid(),
            "Bamako Négoce",
            TransportSourceType.Direct,
            LogisticsVector.DryFreight,
            "ML",
            "Kayes",
            "ML",
            "Bamako",
            40m,
            "Ciment CEM II 42.5",
            "XOF",
            productCategory: "CEMENT");

        Assert.Equal(40m, request.RemainingWeightTons);
        Assert.Equal(TransportRequestStatus.Published, request.Status);
        Assert.Equal("CEMENT", request.ProductCategory);

        var firstAlloc = request.AllocateTonnage(20m);
        Assert.Equal(20m, firstAlloc);
        Assert.Equal(20m, request.RemainingWeightTons);
        Assert.Equal(TransportRequestStatus.Published, request.Status);

        var secondAlloc = request.AllocateTonnage(25m);
        Assert.Equal(20m, secondAlloc);
        Assert.Equal(0m, request.RemainingWeightTons);
        Assert.Equal(TransportRequestStatus.Awarded, request.Status);
    }

    [Fact]
    public void CommerceEntities_PaymentAndRebate_PreserveFields()
    {
        var factoryId = Guid.NewGuid();
        var distId = Guid.NewGuid();

        var advance = new DistributorPayment(
            "PAY-20261217-001",
            factoryId,
            distId,
            5_000_000m,
            "XOF",
            "BANK_TRANSFER",
            null,
            null);

        Assert.Null(advance.PurchaseOrderId);
        Assert.Equal("CONFIRMED", advance.Status);

        var rebate = new CreditNoteRebate(
            "AVO-20261217-001",
            factoryId,
            distId,
            "Décembre 2026",
            "Ristourne volume",
            450_000m,
            "XOF");

        Assert.Equal(450_000m, rebate.Amount);
        Assert.Equal("Décembre 2026", rebate.PeriodLabel);
    }

    [Fact]
    public void TransportInvoice_MarkPaid_UpdatesStatus()
    {
        var inv = new TransportInvoice(
            "FT-20261217-001",
            Guid.NewGuid(),
            "BCT-20261217-001",
            Guid.NewGuid(),
            Guid.NewGuid(),
            820_000m,
            "XOF");

        Assert.Equal("ISSUED", inv.Status);
        inv.MarkPaid();
        Assert.Equal("PAID", inv.Status);
    }
}
