using Safir.BuildingBlocks.Domain;
using Safir.BuildingBlocks.Domain.ValueObjects;

namespace Safir.Modules.Commerce.Domain;

public enum FactoryIntegrationMode
{
    Portal = 1,
    Webhook = 2,
    SapBtp = 3
}

public enum PurchaseOrderStatus
{
    Draft = 1,
    Submitted = 2,
    ConfirmedByFactory = 3,
    PartiallyFulfilled = 4,
    Completed = 5,
    Cancelled = 6
}

public enum PickupOrderStatus
{
    Open = 1,
    AtFactoryGate = 2,
    LoadedAndExited = 3
}

public sealed class Factory : Entity
{
    public Guid TenantId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string CountryCode { get; private set; } = "ML";
    public string City { get; private set; } = string.Empty;
    public string? Address { get; private set; }
    public string CurrencyCode { get; private set; } = Money.DefaultCurrency;
    public FactoryIntegrationMode IntegrationMode { get; private set; } = FactoryIntegrationMode.Portal;
    public bool IsActive { get; private set; } = true;

    private Factory() { }

    public Factory(Guid tenantId, string name, string countryCode, string city, string currencyCode = Money.DefaultCurrency, FactoryIntegrationMode integrationMode = FactoryIntegrationMode.Portal)
    {
        TenantId = tenantId;
        Name = name;
        CountryCode = countryCode.ToUpperInvariant();
        City = city;
        CurrencyCode = currencyCode.ToUpperInvariant();
        IntegrationMode = integrationMode;
    }
}

public sealed class Distributor : Entity
{
    public Guid TenantId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string CountryCode { get; private set; } = "ML";
    public string City { get; private set; } = string.Empty;
    public string? Address { get; private set; }
    public bool IsActive { get; private set; } = true;

    private Distributor() { }

    public Distributor(Guid tenantId, string name, string countryCode, string city, string? address = null)
    {
        TenantId = tenantId;
        Name = name;
        CountryCode = countryCode.ToUpperInvariant();
        City = city;
        Address = address;
    }
}

public sealed class Product : Entity
{
    public Guid FactoryId { get; private set; }
    public string Sku { get; private set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;
    public string Unit { get; private set; } = "TON";
    public decimal UnitPrice { get; private set; }
    public string CurrencyCode { get; private set; } = Money.DefaultCurrency;
    public bool IsActive { get; private set; } = true;

    private Product() { }

    public Product(Guid factoryId, string sku, string name, string unit, decimal unitPrice, string currencyCode = Money.DefaultCurrency)
    {
        FactoryId = factoryId;
        Sku = sku.Trim().ToUpperInvariant();
        Name = name.Trim();
        Unit = unit.Trim().ToUpperInvariant();
        UnitPrice = unitPrice;
        CurrencyCode = currencyCode.ToUpperInvariant();
    }
}

public sealed class PurchaseOrder : Entity
{
    private readonly List<PurchaseOrderLine> _lines = [];

    public string OrderNumber { get; private set; } = string.Empty;
    public Guid FactoryId { get; private set; }
    public Guid DistributorId { get; private set; }
    public string CurrencyCode { get; private set; } = Money.DefaultCurrency;
    public decimal TotalAmount { get; private set; }
    public PurchaseOrderStatus Status { get; private set; } = PurchaseOrderStatus.Submitted;
    public string? Notes { get; private set; }

    public IReadOnlyCollection<PurchaseOrderLine> Lines => _lines.AsReadOnly();

    private PurchaseOrder() { }

    public PurchaseOrder(string orderNumber, Guid factoryId, Guid distributorId, string currencyCode, string? notes = null)
    {
        OrderNumber = orderNumber;
        FactoryId = factoryId;
        DistributorId = distributorId;
        CurrencyCode = currencyCode.ToUpperInvariant();
        Notes = notes;
    }

    public void AddLine(Guid productId, string productName, decimal quantity, string unit, decimal unitPrice)
    {
        var line = new PurchaseOrderLine(Id, productId, productName, quantity, unit, unitPrice);
        _lines.Add(line);
        RecalculateTotal();
    }

    public void UpdateNotes(string? notes)
    {
        if (Status is not (PurchaseOrderStatus.Draft or PurchaseOrderStatus.Submitted))
            throw new InvalidOperationException("Impossible de modifier une commande déjà traitée par l'usine.");

        Notes = notes;
        UpdatedAtUtc = DateTime.UtcNow;
    }

    public void ConfirmByFactory()
    {
        Status = PurchaseOrderStatus.ConfirmedByFactory;
        UpdatedAtUtc = DateTime.UtcNow;
    }

    private void RecalculateTotal() => TotalAmount = _lines.Sum(l => l.LineTotal);
}

public sealed class PurchaseOrderLine : Entity
{
    public Guid PurchaseOrderId { get; private set; }
    public Guid ProductId { get; private set; }
    public string ProductName { get; private set; } = string.Empty;
    public decimal Quantity { get; private set; }
    public string Unit { get; private set; } = "TON";
    public decimal UnitPrice { get; private set; }
    public decimal LineTotal => Quantity * UnitPrice;

    private PurchaseOrderLine() { }

    public PurchaseOrderLine(Guid purchaseOrderId, Guid productId, string productName, decimal quantity, string unit, decimal unitPrice)
    {
        PurchaseOrderId = purchaseOrderId;
        ProductId = productId;
        ProductName = productName;
        Quantity = quantity;
        Unit = unit;
        UnitPrice = unitPrice;
    }
}

/// <summary>
/// Bon d'Enlèvement généré par le système de l'usine et synchronisé sur Safir Commerce.
/// </summary>
public sealed class PickupOrder : Entity
{
    public string PickupNumber { get; private set; } = string.Empty;
    public Guid PurchaseOrderId { get; private set; }
    public Guid FactoryId { get; private set; }
    public Guid DistributorId { get; private set; }
    public decimal QuantityTons { get; private set; }
    public string CargoDescription { get; private set; } = string.Empty;
    public PickupOrderStatus Status { get; private set; } = PickupOrderStatus.Open;
    public bool TransportRequested { get; private set; }
    public DateTime? EnteredGateAtUtc { get; private set; }
    public DateTime? ExitedFactoryAtUtc { get; private set; }

    private PickupOrder() { }

    public PickupOrder(string pickupNumber, Guid purchaseOrderId, Guid factoryId, Guid distributorId, decimal quantityTons, string cargoDescription)
    {
        PickupNumber = pickupNumber;
        PurchaseOrderId = purchaseOrderId;
        FactoryId = factoryId;
        DistributorId = distributorId;
        QuantityTons = quantityTons;
        CargoDescription = cargoDescription;
    }

    public void MarkAtFactoryGate()
    {
        Status = PickupOrderStatus.AtFactoryGate;
        EnteredGateAtUtc = DateTime.UtcNow;
        UpdatedAtUtc = DateTime.UtcNow;
    }

    public void MarkLoadedAndExited()
    {
        Status = PickupOrderStatus.LoadedAndExited;
        ExitedFactoryAtUtc = DateTime.UtcNow;
        UpdatedAtUtc = DateTime.UtcNow;
    }

    public void MarkTransportRequested()
    {
        if (Status != PickupOrderStatus.Open)
            throw new InvalidOperationException("Seul un bon d'enlèvement ouvert peut être transféré vers Safir Transport.");

        TransportRequested = true;
        UpdatedAtUtc = DateTime.UtcNow;
    }
}

public sealed class DeliveryNote : Entity
{
    public string DeliveryNoteNumber { get; private set; } = string.Empty;
    public Guid PickupOrderId { get; private set; }
    public Guid FactoryId { get; private set; }
    public Guid DistributorId { get; private set; }
    public decimal DeliveredQuantityTons { get; private set; }
    public DateTime IssuedAtUtc { get; private set; } = DateTime.UtcNow;

    private DeliveryNote() { }

    public DeliveryNote(string deliveryNoteNumber, Guid pickupOrderId, Guid factoryId, Guid distributorId, decimal deliveredQuantityTons)
    {
        DeliveryNoteNumber = deliveryNoteNumber;
        PickupOrderId = pickupOrderId;
        FactoryId = factoryId;
        DistributorId = distributorId;
        DeliveredQuantityTons = deliveredQuantityTons;
    }
}

public sealed class Invoice : Entity
{
    public string InvoiceNumber { get; private set; } = string.Empty;
    public Guid DeliveryNoteId { get; private set; }
    public Guid FactoryId { get; private set; }
    public Guid DistributorId { get; private set; }
    public decimal Amount { get; private set; }
    public string CurrencyCode { get; private set; } = Money.DefaultCurrency;
    public string Status { get; private set; } = "ISSUED";
    public DateTime IssuedAtUtc { get; private set; } = DateTime.UtcNow;

    private Invoice() { }

    public Invoice(string invoiceNumber, Guid deliveryNoteId, Guid factoryId, Guid distributorId, decimal amount, string currencyCode = Money.DefaultCurrency)
    {
        InvoiceNumber = invoiceNumber;
        DeliveryNoteId = deliveryNoteId;
        FactoryId = factoryId;
        DistributorId = distributorId;
        Amount = amount;
        CurrencyCode = currencyCode.ToUpperInvariant();
    }
}

/// <summary>
/// Paiement effectué par un distributeur (lié à un BC ou avance libre sans référence BC).
/// </summary>
public sealed class DistributorPayment : Entity
{
    public string PaymentNumber { get; private set; } = string.Empty;
    public Guid? PurchaseOrderId { get; private set; }
    public string? PurchaseOrderNumber { get; private set; }
    public Guid FactoryId { get; private set; }
    public Guid DistributorId { get; private set; }
    public decimal Amount { get; private set; }
    public string CurrencyCode { get; private set; } = Money.DefaultCurrency;
    public string PaymentMethod { get; private set; } = "BANK_TRANSFER";
    public string Status { get; private set; } = "CONFIRMED";
    public DateTime PaidAtUtc { get; private set; } = DateTime.UtcNow;

    private DistributorPayment() { }

    public DistributorPayment(
        string paymentNumber,
        Guid factoryId,
        Guid distributorId,
        decimal amount,
        string currencyCode,
        string paymentMethod,
        Guid? purchaseOrderId = null,
        string? purchaseOrderNumber = null)
    {
        PaymentNumber = paymentNumber;
        FactoryId = factoryId;
        DistributorId = distributorId;
        Amount = amount;
        CurrencyCode = currencyCode.ToUpperInvariant();
        PaymentMethod = paymentMethod.ToUpperInvariant();
        PurchaseOrderId = purchaseOrderId;
        PurchaseOrderNumber = purchaseOrderNumber;
    }

    public void MarkRecognized()
    {
        Status = "CONFIRMED";
        UpdatedAtUtc = DateTime.UtcNow;
    }
}

/// <summary>
/// Ristourne / Avoir émis par l'usine au profit d'un distributeur (fin de mois).
/// </summary>
public sealed class CreditNoteRebate : Entity
{
    public string RebateNumber { get; private set; } = string.Empty;
    public Guid FactoryId { get; private set; }
    public Guid DistributorId { get; private set; }
    public string PeriodLabel { get; private set; } = string.Empty;
    public string Reason { get; private set; } = string.Empty;
    public decimal Amount { get; private set; }
    public string CurrencyCode { get; private set; } = Money.DefaultCurrency;
    public DateTime IssuedAtUtc { get; private set; } = DateTime.UtcNow;

    private CreditNoteRebate() { }

    public CreditNoteRebate(
        string rebateNumber,
        Guid factoryId,
        Guid distributorId,
        string periodLabel,
        string reason,
        decimal amount,
        string currencyCode = Money.DefaultCurrency)
    {
        RebateNumber = rebateNumber;
        FactoryId = factoryId;
        DistributorId = distributorId;
        PeriodLabel = periodLabel;
        Reason = reason;
        Amount = amount;
        CurrencyCode = currencyCode.ToUpperInvariant();
    }
}
