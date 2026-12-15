namespace Safir.Modules.Identity.Domain;

/// <summary>
/// Rôles RBAC officiels de l'écosystème Safir Connect.
/// </summary>
public static class SafirRoles
{
    public const string Distributor = "DISTRIBUTOR";
    public const string FactoryAdmin = "FACTORY_ADMIN";
    public const string Shipper = "SHIPPER";
    public const string CarrierFleetManager = "CARRIER_FLEET_MANAGER";
    public const string OwnerDriver = "OWNER_DRIVER";
    public const string FleetDriver = "FLEET_DRIVER";
    public const string DsiAdmin = "DSI_ADMIN";

    public static readonly IReadOnlySet<string> All = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
    {
        Distributor,
        FactoryAdmin,
        Shipper,
        CarrierFleetManager,
        OwnerDriver,
        FleetDriver,
        DsiAdmin
    };
}
