using Safir.BuildingBlocks.Domain;
using Safir.BuildingBlocks.Domain.ValueObjects;

namespace Safir.BuildingBlocks.Events;

/// <summary>
/// Événement émis par Safir Commerce lorsqu'un distributeur demande un transport
/// pour un Bon d'Enlèvement ouvert. Consommé par Safir Transport.
/// </summary>
public sealed record PickupOrderTransportRequestedIntegrationEvent(
    Guid EventId,
    DateTime OccurredOnUtc,
    Guid PickupOrderId,
    string PickupOrderNumber,
    Guid DistributorId,
    string DistributorName,
    GeoLocation Origin,
    GeoLocation Destination,
    decimal EstimatedWeightTons,
    string CargoDescription,
    string PreferredCurrencyCode = Money.DefaultCurrency) : IDomainEvent;
