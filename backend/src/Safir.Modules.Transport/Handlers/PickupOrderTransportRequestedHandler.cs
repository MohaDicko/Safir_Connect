using MediatR;
using Microsoft.EntityFrameworkCore;
using Safir.BuildingBlocks.Events;
using Safir.Modules.Transport.Domain;
using Safir.Modules.Transport.Infrastructure;

namespace Safir.Modules.Transport.Handlers;

/// <summary>
/// Passerelle EDA (Commerce -> Transport) :
/// Transforme automatiquement un Bon d'Enlèvement ouvert de Safir Commerce
/// en Besoin de Transport publié sur la place de marché Safir Transport.
/// </summary>
public sealed class PickupOrderTransportRequestedHandler(TransportDbContext db)
    : INotificationHandler<PickupOrderTransportRequestedIntegrationEvent>
{
    public async Task Handle(PickupOrderTransportRequestedIntegrationEvent notification, CancellationToken cancellationToken)
    {
        var shipper = await db.Shippers.FirstOrDefaultAsync(s => s.TenantId == notification.DistributorId, cancellationToken);
        if (shipper is null)
        {
            shipper = new Shipper(
                notification.DistributorId,
                notification.DistributorName,
                notification.Destination.CountryCode,
                notification.Destination.City);
            db.Shippers.Add(shipper);
        }

        var requestNumber = $"TR-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(1000, 9999)}";
        var request = new TransportRequest(
            requestNumber,
            shipper.Id,
            shipper.Name,
            TransportSourceType.SafirCommerce,
            LogisticsVector.DryFreight,
            notification.Origin.CountryCode,
            notification.Origin.City,
            notification.Destination.CountryCode,
            notification.Destination.City,
            notification.EstimatedWeightTons,
            notification.CargoDescription,
            notification.PreferredCurrencyCode,
            notification.PickupOrderId,
            notification.PickupOrderNumber);

        db.TransportRequests.Add(request);
        await db.SaveChangesAsync(cancellationToken);
    }
}
