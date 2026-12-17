using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Safir.BuildingBlocks.Domain.ValueObjects;
using Safir.Modules.Commerce.Domain;
using Safir.Modules.Commerce.Infrastructure;
using Safir.Modules.Integrations.Notifications;

namespace Safir.Modules.Integrations.Endpoints;

/// <summary>
/// Endpoints d'intégration pour les ERP Usines externes (non-SAP ou SAP BTP).
/// Sécurisés par header X-Safir-Api-Key.
/// </summary>
public static class IntegrationEndpoints
{
    public sealed record FactoryPickupWebhookPayload(
        string PurchaseOrderNumber,
        string PickupNumber,
        decimal QuantityTons,
        string CargoDescription);

    public sealed record FactoryExitWebhookPayload(
        string PickupNumber,
        string DeliveryNoteNumber,
        decimal DeliveredQuantityTons,
        string? InvoiceNumber,
        decimal? InvoiceAmount);

    public sealed record SendWhatsAppRequest(
        string RecipientPhone,
        string TemplateName,
        string Message);

    public static IEndpointRouteBuilder MapIntegrationEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/integrations/factory").WithTags("Integrations & Webhooks (ERP / SAP BTP)");

        group.MapPost("/pickup-orders", async (
            HttpContext http,
            FactoryPickupWebhookPayload payload,
            CommerceDbContext db,
            IConfiguration config,
            CancellationToken ct) =>
        {
            if (!IsValidApiKey(http, config))
                return Results.Unauthorized();

            var po = await db.PurchaseOrders
                .FirstOrDefaultAsync(p => p.OrderNumber == payload.PurchaseOrderNumber, ct);

            if (po is null)
                return Results.NotFound(new { error = $"Bon de commande {payload.PurchaseOrderNumber} introuvable." });

            var exists = await db.PickupOrders.AnyAsync(b => b.PickupNumber == payload.PickupNumber, ct);
            if (exists)
                return Results.Ok(new { message = "Bon d'enlèvement déjà synchronisé (idempotence).", payload.PickupNumber });

            po.ConfirmByFactory();
            var pickup = new PickupOrder(
                payload.PickupNumber,
                po.Id,
                po.FactoryId,
                po.DistributorId,
                payload.QuantityTons,
                payload.CargoDescription);

            db.PickupOrders.Add(pickup);
            await db.SaveChangesAsync(ct);

            return Results.Created($"/api/commerce/pickup-orders/{pickup.Id}", pickup);
        });

        group.MapPost("/exit", async (
            HttpContext http,
            FactoryExitWebhookPayload payload,
            CommerceDbContext db,
            IConfiguration config,
            CancellationToken ct) =>
        {
            if (!IsValidApiKey(http, config))
                return Results.Unauthorized();

            var pickup = await db.PickupOrders
                .FirstOrDefaultAsync(b => b.PickupNumber == payload.PickupNumber, ct);

            if (pickup is null)
                return Results.NotFound(new { error = $"Bon d'enlèvement {payload.PickupNumber} introuvable." });

            var factory = await db.Factories.FindAsync([pickup.FactoryId], ct);
            pickup.MarkLoadedAndExited();

            var bl = new DeliveryNote(
                payload.DeliveryNoteNumber,
                pickup.Id,
                pickup.FactoryId,
                pickup.DistributorId,
                payload.DeliveredQuantityTons);

            db.DeliveryNotes.Add(bl);

            Invoice? invoice = null;
            if (!string.IsNullOrWhiteSpace(payload.InvoiceNumber) && payload.InvoiceAmount.HasValue)
            {
                invoice = new Invoice(
                    payload.InvoiceNumber,
                    bl.Id,
                    pickup.FactoryId,
                    pickup.DistributorId,
                    payload.InvoiceAmount.Value,
                    factory?.CurrencyCode ?? Money.DefaultCurrency);
                db.Invoices.Add(invoice);
            }

            await db.SaveChangesAsync(ct);
            return Results.Ok(new { pickup, deliveryNote = bl, invoice });
        });

        app.MapPost("/api/integrations/whatsapp/send", async (
            SendWhatsAppRequest req,
            IWhatsAppNotificationService whatsapp,
            CancellationToken ct) =>
        {
            if (string.IsNullOrWhiteSpace(req.RecipientPhone) || string.IsNullOrWhiteSpace(req.Message))
                return Results.BadRequest(new { error = "Numéro de téléphone et message requis." });

            var result = await whatsapp.SendAsync(req.RecipientPhone, req.TemplateName, req.Message, ct);
            return Results.Ok(result);
        }).RequireAuthorization().WithTags("Notifications WhatsApp (Lot 3)");

        return app;
    }

    private static bool IsValidApiKey(HttpContext http, IConfiguration config)
    {
        var expectedKey = config["Integrations:FactoryWebhookApiKey"] ?? "safir-factory-dev-key-2026";
        return http.Request.Headers.TryGetValue("X-Safir-Api-Key", out var provided)
            && string.Equals(provided.ToString(), expectedKey, StringComparison.Ordinal);
    }
}
