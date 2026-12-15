using Microsoft.AspNetCore.SignalR;

namespace Safir.Modules.Transport.Hubs;

/// <summary>
/// Hub SignalR temps réel pour Safir Transport :
/// - Nouvelles quotations reçues sur le cockpit Donneur d'ordre
/// - Changements de statut et localisation des missions
/// </summary>
public sealed class TransportHub : Hub
{
    public async Task JoinRequestGroup(string transportRequestId)
        => await Groups.AddToGroupAsync(Context.ConnectionId, $"request-{transportRequestId}");

    public async Task JoinMissionGroup(string transportOrderId)
        => await Groups.AddToGroupAsync(Context.ConnectionId, $"mission-{transportOrderId}");
}
