using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Safir.Modules.Integrations.Abstractions;
using Safir.Modules.Integrations.Adapters;
using Safir.Modules.Integrations.Notifications;

namespace Safir.Modules.Integrations;

public static class IntegrationsModule
{
    public static IServiceCollection AddIntegrationsModule(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddScoped<IFactoryConnector, PortalAndWebhookFactoryAdapter>();
        services.AddHttpClient<IWhatsAppNotificationService, WhatsAppNotificationService>();
        return services;
    }
}
