using Safir.BuildingBlocks.Domain;
using Safir.BuildingBlocks.Domain.ValueObjects;

namespace Safir.Modules.Identity.Domain;

public enum TenantType
{
    Factory = 1,
    Distributor = 2,
    Shipper = 3,
    Carrier = 4,
    PlatformAdmin = 5
}

public enum FactoryIntegrationMode
{
    PORTAL = 1,
    FILE_EXPORT = 2,
    API_SAP_BTP = 3
}

public sealed class Tenant : Entity
{
    public string Name { get; private set; } = string.Empty;
    public TenantType Type { get; private set; }
    public string CountryCode { get; private set; } = "ML";
    public string DefaultCurrencyCode { get; private set; } = Money.DefaultCurrency;
    public FactoryIntegrationMode? IntegrationMode { get; private set; }
    public bool IsActive { get; private set; } = true;

    private Tenant() { }

    public Tenant(
        string name,
        TenantType type,
        string countryCode = "ML",
        string defaultCurrencyCode = Money.DefaultCurrency,
        FactoryIntegrationMode? integrationMode = null)
    {
        Name = name;
        Type = type;
        CountryCode = countryCode.ToUpperInvariant();
        DefaultCurrencyCode = defaultCurrencyCode.ToUpperInvariant();
        IntegrationMode = type == TenantType.Factory ? (integrationMode ?? FactoryIntegrationMode.PORTAL) : null;
    }

    public void SetIntegrationMode(FactoryIntegrationMode mode)
    {
        if (Type != TenantType.Factory)
            throw new InvalidOperationException("Seules les usines disposent d'un mode d'intégration.");
        IntegrationMode = mode;
        UpdatedAtUtc = DateTime.UtcNow;
    }
}

public sealed class AppUser : Entity
{
    public Guid TenantId { get; private set; }
    public string Email { get; private set; } = string.Empty;
    public string FullName { get; private set; } = string.Empty;
    public string PhoneNumber { get; private set; } = string.Empty;
    public string PasswordHash { get; private set; } = string.Empty;
    public string Role { get; private set; } = string.Empty;
    public bool IsActive { get; private set; } = true;
    public bool MustChangePassword { get; private set; }

    public Tenant? Tenant { get; private set; }

    private AppUser() { }

    public void SetActiveStatus(bool isActive)
    {
        IsActive = isActive;
        UpdatedAtUtc = DateTime.UtcNow;
    }

    public void UpdatePassword(string newPasswordHash)
    {
        PasswordHash = newPasswordHash;
        MustChangePassword = false;
        UpdatedAtUtc = DateTime.UtcNow;
    }

    public AppUser(Guid tenantId, string email, string fullName, string phoneNumber, string passwordHash, string role, bool mustChangePassword = false)
    {
        if (!SafirRoles.All.Contains(role))
            throw new ArgumentException($"Rôle invalide : {role}", nameof(role));

        TenantId = tenantId;
        Email = email.Trim().ToLowerInvariant();
        FullName = fullName.Trim();
        PhoneNumber = phoneNumber.Trim();
        PasswordHash = passwordHash;
        Role = role.ToUpperInvariant();
        MustChangePassword = mustChangePassword;
    }
}
