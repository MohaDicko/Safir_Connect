using Microsoft.Extensions.Logging;
using Safir.Modules.Integrations.Abstractions;

namespace Safir.Modules.Integrations.Adapters;

/// <summary>
/// Adaptateur Lot 1 : L'usine gère ses commandes sur le Portail Usine Safir
/// ou via des webhooks REST standards sans dépendance SAP.
/// </summary>
public sealed class PortalAndWebhookFactoryAdapter(ILogger<PortalAndWebhookFactoryAdapter> logger) : IFactoryConnector
{
    public string ConnectorType => "PORTAL_AND_WEBHOOK";

    public Task DispatchPurchaseOrderAsync(Guid purchaseOrderId, CancellationToken cancellationToken = default)
    {
        logger.LogInformation("Bon de commande {PurchaseOrderId} mis à disposition via {ConnectorType}.", purchaseOrderId, ConnectorType);
        return Task.CompletedTask;
    }
}

/// <summary>
/// Adaptateur Lot 2+ : Connecteur vers SAP BTP (Integration Suite / Event Mesh)
/// pour SAP S/4HANA et SAP Business One Service Layer.
/// </summary>
public sealed class SapBtpFactoryAdapter(ILogger<SapBtpFactoryAdapter> logger) : IFactoryConnector
{
    public string ConnectorType => "SAP_BTP";

    public Task DispatchPurchaseOrderAsync(Guid purchaseOrderId, CancellationToken cancellationToken = default)
    {
        logger.LogInformation("Dispatch SAP BTP préparé pour le bon de commande {PurchaseOrderId}.", purchaseOrderId);
        return Task.CompletedTask;
    }
}
