using Safir.BuildingBlocks.Domain;
using Safir.BuildingBlocks.Domain.ValueObjects;

namespace Safir.Modules.Transport.Domain;

public enum LogisticsVector
{
    DryFreight = 1,
    FuelTanker = 2,
    Container = 3
}

public enum TransportSourceType
{
    Direct = 1,
    SafirCommerce = 2
}

public enum TransportRequestStatus
{
    Published = 1,
    Awarded = 2,
    Cancelled = 3
}

public enum QuotationStatus
{
    Submitted = 1,
    Selected = 2,
    Rejected = 3
}

public enum MissionStatus
{
    Assigned = 1,
    EnRouteToOrigin = 2,
    AtLoadingSite = 3,
    Loaded = 4,
    InTransit = 5,
    Delivered = 6
}

public sealed class Shipper : Entity
{
    public Guid TenantId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string CountryCode { get; private set; } = "ML";
    public string City { get; private set; } = string.Empty;

    private Shipper() { }

    public Shipper(Guid tenantId, string name, string countryCode, string city)
    {
        TenantId = tenantId;
        Name = name;
        CountryCode = countryCode.ToUpperInvariant();
        City = city;
    }
}

public sealed class Carrier : Entity
{
    public Guid TenantId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string CountryCode { get; private set; } = "ML";
    public decimal Rating { get; private set; } = 4.5m;
    public string CertificationLevel { get; private set; } = "SAFIR_VERIFIED";
    public bool IsHseCompliant { get; private set; } = true;

    private Carrier() { }

    public Carrier(Guid tenantId, string name, string countryCode)
    {
        TenantId = tenantId;
        Name = name;
        CountryCode = countryCode.ToUpperInvariant();
    }
}

public sealed class Vehicle : Entity
{
    public Guid CarrierId { get; private set; }
    public string PlateNumber { get; private set; } = string.Empty;
    public string TrailerType { get; private set; } = "PLATEAU";
    public decimal MaxCapacityTons { get; private set; }
    public LogisticsVector Vector { get; private set; } = LogisticsVector.DryFreight;
    public bool IsAvailable { get; private set; } = true;

    private Vehicle() { }

    public Vehicle(Guid carrierId, string plateNumber, string trailerType, decimal maxCapacityTons, LogisticsVector vector)
    {
        CarrierId = carrierId;
        PlateNumber = plateNumber.Trim().ToUpperInvariant();
        TrailerType = trailerType.Trim().ToUpperInvariant();
        MaxCapacityTons = maxCapacityTons;
        Vector = vector;
    }
}

/// <summary>
/// Besoin de transport (Demande de fret) — créé directement par un chargeur
/// (commerçant Dakar, minier, etc.) OU automatiquement depuis Safir Commerce.
/// </summary>
public sealed class TransportRequest : Entity
{
    public string RequestNumber { get; private set; } = string.Empty;
    public Guid ShipperId { get; private set; }
    public string ShipperName { get; private set; } = string.Empty;
    public TransportSourceType SourceType { get; private set; }
    public Guid? SourceReferenceId { get; private set; }
    public string? SourceReferenceNumber { get; private set; }
    public LogisticsVector Vector { get; private set; } = LogisticsVector.DryFreight;
    public string ProductCategory { get; private set; } = "OTHER";

    public string OriginCountryCode { get; private set; } = "ML";
    public string OriginCity { get; private set; } = string.Empty;
    public string DestinationCountryCode { get; private set; } = "ML";
    public string DestinationCity { get; private set; } = string.Empty;

    public decimal WeightTons { get; private set; }
    public decimal RemainingWeightTons { get; private set; }
    public string CargoDescription { get; private set; } = string.Empty;
    public string CurrencyCode { get; private set; } = Money.DefaultCurrency;
    public TransportRequestStatus Status { get; private set; } = TransportRequestStatus.Published;

    private TransportRequest() { }

    public TransportRequest(
        string requestNumber,
        Guid shipperId,
        string shipperName,
        TransportSourceType sourceType,
        LogisticsVector vector,
        string originCountryCode,
        string originCity,
        string destinationCountryCode,
        string destinationCity,
        decimal weightTons,
        string cargoDescription,
        string currencyCode = Money.DefaultCurrency,
        Guid? sourceReferenceId = null,
        string? sourceReferenceNumber = null,
        string productCategory = "OTHER")
    {
        RequestNumber = requestNumber;
        ShipperId = shipperId;
        ShipperName = shipperName;
        SourceType = sourceType;
        Vector = vector;
        ProductCategory = productCategory.ToUpperInvariant();
        OriginCountryCode = originCountryCode.ToUpperInvariant();
        OriginCity = originCity;
        DestinationCountryCode = destinationCountryCode.ToUpperInvariant();
        DestinationCity = destinationCity;
        WeightTons = weightTons;
        RemainingWeightTons = weightTons;
        CargoDescription = cargoDescription;
        CurrencyCode = currencyCode.ToUpperInvariant();
        SourceReferenceId = sourceReferenceId;
        SourceReferenceNumber = sourceReferenceNumber;
    }

    public void MarkAwarded()
    {
        RemainingWeightTons = 0;
        Status = TransportRequestStatus.Awarded;
        UpdatedAtUtc = DateTime.UtcNow;
    }

    public decimal AllocateTonnage(decimal tons)
    {
        var allocated = Math.Min(Math.Max(0m, tons), RemainingWeightTons);
        RemainingWeightTons = Math.Max(0m, RemainingWeightTons - allocated);
        if (RemainingWeightTons <= 0m)
        {
            Status = TransportRequestStatus.Awarded;
        }
        UpdatedAtUtc = DateTime.UtcNow;
        return allocated;
    }
}

/// <summary>
/// Offre (Quotation) soumise par un transporteur sur un besoin de fret.
/// </summary>
public sealed class Quotation : Entity
{
    public Guid TransportRequestId { get; private set; }
    public Guid CarrierId { get; private set; }
    public string CarrierName { get; private set; } = string.Empty;
    public Guid? ProposedVehicleId { get; private set; }
    public string VehiclePlateNumber { get; private set; } = string.Empty;
    public bool HasGpsTracker { get; private set; }
    public decimal ProposedQuantityTons { get; private set; }
    public decimal ProposedPrice { get; private set; }
    public string CurrencyCode { get; private set; } = Money.DefaultCurrency;
    public int EstimatedTransitHours { get; private set; }
    public decimal CarrierRatingSnapshot { get; private set; }
    public decimal RankingScore { get; private set; }
    public QuotationStatus Status { get; private set; } = QuotationStatus.Submitted;
    public string? Notes { get; private set; }

    private Quotation() { }

    public Quotation(
        Guid transportRequestId,
        Guid carrierId,
        string carrierName,
        Guid? proposedVehicleId,
        decimal proposedPrice,
        string currencyCode,
        int estimatedTransitHours,
        decimal carrierRatingSnapshot,
        string? notes = null,
        string vehiclePlateNumber = "",
        bool hasGpsTracker = false,
        decimal proposedQuantityTons = 0m)
    {
        TransportRequestId = transportRequestId;
        CarrierId = carrierId;
        CarrierName = carrierName;
        ProposedVehicleId = proposedVehicleId;
        VehiclePlateNumber = vehiclePlateNumber;
        HasGpsTracker = hasGpsTracker;
        ProposedQuantityTons = proposedQuantityTons;
        ProposedPrice = proposedPrice;
        CurrencyCode = currencyCode.ToUpperInvariant();
        EstimatedTransitHours = estimatedTransitHours;
        CarrierRatingSnapshot = carrierRatingSnapshot;
        Notes = notes;
    }

    public void SetRankingScore(decimal score) => RankingScore = score;

    public void Select()
    {
        Status = QuotationStatus.Selected;
        UpdatedAtUtc = DateTime.UtcNow;
    }

    public void Reject()
    {
        if (Status == QuotationStatus.Submitted)
        {
            Status = QuotationStatus.Rejected;
            UpdatedAtUtc = DateTime.UtcNow;
        }
    }
}

/// <summary>
/// Bon de Commande Transport généré après sélection d'une quotation.
/// </summary>
public sealed class TransportOrder : Entity
{
    public string TransportOrderNumber { get; private set; } = string.Empty;
    public Guid TransportRequestId { get; private set; }
    public Guid QuotationId { get; private set; }
    public Guid ShipperId { get; private set; }
    public Guid CarrierId { get; private set; }
    public Guid? VehicleId { get; private set; }
    public decimal AssignedWeightTons { get; private set; }
    public decimal AgreedPrice { get; private set; }
    public string CurrencyCode { get; private set; } = Money.DefaultCurrency;
    public MissionStatus MissionStatus { get; private set; } = MissionStatus.Assigned;
    public string? CurrentLocationLabel { get; private set; }

    private TransportOrder() { }

    public TransportOrder(
        string transportOrderNumber,
        Guid transportRequestId,
        Guid quotationId,
        Guid shipperId,
        Guid carrierId,
        Guid? vehicleId,
        decimal agreedPrice,
        string currencyCode,
        decimal assignedWeightTons = 0m)
    {
        TransportOrderNumber = transportOrderNumber;
        TransportRequestId = transportRequestId;
        QuotationId = quotationId;
        ShipperId = shipperId;
        CarrierId = carrierId;
        VehicleId = vehicleId;
        AgreedPrice = agreedPrice;
        CurrencyCode = currencyCode.ToUpperInvariant();
        AssignedWeightTons = assignedWeightTons;
    }

    public void UpdateMissionProgress(MissionStatus status, string? locationLabel)
    {
        MissionStatus = status;
        CurrentLocationLabel = locationLabel;
        UpdatedAtUtc = DateTime.UtcNow;
    }
}

public sealed class MissionEvent : Entity
{
    public Guid TransportOrderId { get; private set; }
    public MissionStatus Status { get; private set; }
    public string? LocationLabel { get; private set; }
    public double? Latitude { get; private set; }
    public double? Longitude { get; private set; }
    public string? Notes { get; private set; }

    private MissionEvent() { }

    public MissionEvent(Guid transportOrderId, MissionStatus status, string? locationLabel, double? latitude, double? longitude, string? notes)
    {
        TransportOrderId = transportOrderId;
        Status = status;
        LocationLabel = locationLabel;
        Latitude = latitude;
        Longitude = longitude;
        Notes = notes;
    }
}

/// <summary>
/// Facture émise par un Transporteur / Armateur au Donneur d'Ordre (Phase 2).
/// </summary>
public sealed class TransportInvoice : Entity
{
    public string InvoiceNumber { get; private set; } = string.Empty;
    public Guid TransportOrderId { get; private set; }
    public string TransportOrderNumber { get; private set; } = string.Empty;
    public Guid ShipperId { get; private set; }
    public Guid CarrierId { get; private set; }
    public decimal Amount { get; private set; }
    public string CurrencyCode { get; private set; } = Money.DefaultCurrency;
    public string Status { get; private set; } = "ISSUED";
    public DateTime IssuedAtUtc { get; private set; } = DateTime.UtcNow;

    private TransportInvoice() { }

    public TransportInvoice(
        string invoiceNumber,
        Guid transportOrderId,
        string transportOrderNumber,
        Guid shipperId,
        Guid carrierId,
        decimal amount,
        string currencyCode)
    {
        InvoiceNumber = invoiceNumber;
        TransportOrderId = transportOrderId;
        TransportOrderNumber = transportOrderNumber;
        ShipperId = shipperId;
        CarrierId = carrierId;
        Amount = amount;
        CurrencyCode = currencyCode.ToUpperInvariant();
    }

    public void MarkPaid()
    {
        Status = "PAID";
        UpdatedAtUtc = DateTime.UtcNow;
    }
}

/// <summary>
/// Paiement / Avance versé au Transporteur sur un Bon de Commande Transport (Phase 2).
/// </summary>
public sealed class TransportPayment : Entity
{
    public string PaymentNumber { get; private set; } = string.Empty;
    public Guid TransportOrderId { get; private set; }
    public string TransportOrderNumber { get; private set; } = string.Empty;
    public Guid CarrierId { get; private set; }
    public string PaymentType { get; private set; } = "ADVANCE_40";
    public decimal Amount { get; private set; }
    public string CurrencyCode { get; private set; } = Money.DefaultCurrency;
    public DateTime PaidAtUtc { get; private set; } = DateTime.UtcNow;

    private TransportPayment() { }

    public TransportPayment(
        string paymentNumber,
        Guid transportOrderId,
        string transportOrderNumber,
        Guid carrierId,
        string paymentType,
        decimal amount,
        string currencyCode)
    {
        PaymentNumber = paymentNumber;
        TransportOrderId = transportOrderId;
        TransportOrderNumber = transportOrderNumber;
        CarrierId = carrierId;
        PaymentType = paymentType.ToUpperInvariant();
        Amount = amount;
        CurrencyCode = currencyCode.ToUpperInvariant();
    }
}
