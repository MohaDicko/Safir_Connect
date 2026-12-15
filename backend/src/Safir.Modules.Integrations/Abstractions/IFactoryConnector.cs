namespace Safir.Modules.Integrations.Abstractions;

/// <summary>
/// Port d'intégration usine (Hexagonal Architecture).
/// Permet à Safir Commerce de fonctionner de façon autonome (Portail / Webhook)
/// ou connecté à SAP B1 / S/4HANA via SAP BTP sans modifier le cœur métier.
/// </summary>
public interface IFactoryConnector
{
    string ConnectorType { get; }
    Task DispatchPurchaseOrderAsync(Guid purchaseOrderId, CancellationToken cancellationToken = default);
}
