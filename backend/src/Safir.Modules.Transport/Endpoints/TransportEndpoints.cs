using System.Security.Claims;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Safir.BuildingBlocks.Domain.ValueObjects;
using Safir.Modules.Transport.Domain;
using Safir.Modules.Transport.Hubs;
using Safir.Modules.Transport.Infrastructure;

namespace Safir.Modules.Transport.Endpoints;

public static class TransportEndpoints
{
    public sealed record CreateShipperRequest(Guid TenantId, string Name, string CountryCode, string City);
    public sealed record CreateCarrierRequest(Guid TenantId, string Name, string CountryCode);
    public sealed record CreateVehicleRequest(string PlateNumber, string TrailerType, decimal MaxCapacityTons, LogisticsVector Vector);

    public sealed record CreateTransportRequestDto(
        Guid ShipperId,
        LogisticsVector Vector,
        string OriginCountryCode,
        string OriginCity,
        string DestinationCountryCode,
        string DestinationCity,
        decimal WeightTons,
        string CargoDescription,
        string CurrencyCode = Money.DefaultCurrency,
        string ProductCategory = "OTHER");

    public sealed record SubmitQuotationDto(
        Guid CarrierId,
        Guid? ProposedVehicleId,
        decimal ProposedPrice,
        int EstimatedTransitHours,
        string? Notes,
        string VehiclePlateNumber = "",
        bool HasGpsTracker = false,
        decimal ProposedQuantityTons = 0m);

    public sealed record UpdateMissionStatusDto(
        MissionStatus Status,
        string? LocationLabel,
        double? Latitude,
        double? Longitude,
        string? Notes);

    public sealed record CreateTransportInvoiceDto(
        Guid TransportOrderId,
        decimal Amount,
        string CurrencyCode = Money.DefaultCurrency);

    public sealed record CreateTransportPaymentDto(
        Guid TransportOrderId,
        string PaymentType,
        decimal Amount,
        string CurrencyCode = Money.DefaultCurrency);

    public static IEndpointRouteBuilder MapTransportEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/transport").WithTags("Safir Transport (Lot 1)");

        // --- Référentiels Chargeurs, Transporteurs, Véhicules ---
        group.MapPost("/shippers", async (CreateShipperRequest req, TransportDbContext db, CancellationToken ct) =>
        {
            var shipper = new Shipper(req.TenantId, req.Name, req.CountryCode, req.City);
            db.Shippers.Add(shipper);
            await db.SaveChangesAsync(ct);
            return Results.Created($"/api/transport/shippers/{shipper.Id}", shipper);
        }).RequireAuthorization();

        group.MapPost("/carriers", async (CreateCarrierRequest req, TransportDbContext db, CancellationToken ct) =>
        {
            var carrier = new Carrier(req.TenantId, req.Name, req.CountryCode);
            db.Carriers.Add(carrier);
            await db.SaveChangesAsync(ct);
            return Results.Created($"/api/transport/carriers/{carrier.Id}", carrier);
        }).RequireAuthorization();

        group.MapPost("/carriers/{carrierId:guid}/vehicles", async (Guid carrierId, CreateVehicleRequest req, TransportDbContext db, CancellationToken ct) =>
        {
            var vehicle = new Vehicle(carrierId, req.PlateNumber, req.TrailerType, req.MaxCapacityTons, req.Vector);
            db.Vehicles.Add(vehicle);
            await db.SaveChangesAsync(ct);
            return Results.Created($"/api/transport/vehicles/{vehicle.Id}", vehicle);
        }).RequireAuthorization();

        // --- Bourse de Fret : Besoins de Transport ---
        group.MapGet("/requests", async (TransportRequestStatus? status, LogisticsVector? vector, TransportDbContext db, CancellationToken ct) =>
        {
            var query = db.TransportRequests.AsQueryable();
            if (status.HasValue) query = query.Where(r => r.Status == status.Value);
            if (vector.HasValue) query = query.Where(r => r.Vector == vector.Value);
            return Results.Ok(await query.OrderByDescending(r => r.CreatedAtUtc).ToListAsync(ct));
        }).RequireAuthorization();

        group.MapPost("/requests", async (CreateTransportRequestDto req, TransportDbContext db, CancellationToken ct) =>
        {
            var shipper = await db.Shippers.FindAsync([req.ShipperId], ct);
            if (shipper is null) return Results.NotFound(new { error = "Donneur d'ordre introuvable." });

            var requestNumber = $"TR-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(1000, 9999)}";
            var transportRequest = new TransportRequest(
                requestNumber,
                shipper.Id,
                shipper.Name,
                TransportSourceType.Direct,
                req.Vector,
                req.OriginCountryCode,
                req.OriginCity,
                req.DestinationCountryCode,
                req.DestinationCity,
                req.WeightTons,
                req.CargoDescription,
                req.CurrencyCode,
                null,
                null,
                req.ProductCategory);

            db.TransportRequests.Add(transportRequest);
            await db.SaveChangesAsync(ct);
            return Results.Created($"/api/transport/requests/{transportRequest.Id}", transportRequest);
        }).RequireAuthorization();

        // --- Quotations & Cockpit de Classement ---
        group.MapPost("/requests/{requestId:guid}/quotations", async (
            Guid requestId,
            SubmitQuotationDto req,
            TransportDbContext db,
            IHubContext<TransportHub> hub,
            CancellationToken ct) =>
        {
            var request = await db.TransportRequests.FindAsync([requestId], ct);
            if (request is null) return Results.NotFound(new { error = "Besoin de transport introuvable." });
            if (request.Status != TransportRequestStatus.Published)
                return Results.BadRequest(new { error = "Ce besoin n'est plus ouvert aux offres." });

            var carrier = await db.Carriers.FindAsync([req.CarrierId], ct);
            if (carrier is null) return Results.NotFound(new { error = "Transporteur introuvable." });

            var quotation = new Quotation(
                request.Id,
                carrier.Id,
                carrier.Name,
                req.ProposedVehicleId,
                req.ProposedPrice,
                request.CurrencyCode,
                req.EstimatedTransitHours,
                carrier.Rating,
                req.Notes,
                req.VehiclePlateNumber,
                req.HasGpsTracker,
                req.ProposedQuantityTons);

            db.Quotations.Add(quotation);
            await db.SaveChangesAsync(ct);

            await RecalculateQuotationRankingsAsync(db, request.Id, ct);

            await hub.Clients.Group($"request-{request.Id}")
                .SendAsync("QuotationReceived", new { request.Id, quotationId = quotation.Id, carrier.Name, req.ProposedPrice }, ct);

            return Results.Created($"/api/transport/quotations/{quotation.Id}", quotation);
        }).RequireAuthorization();

        group.MapGet("/requests/{requestId:guid}/quotations", async (
            Guid requestId,
            ClaimsPrincipal principal,
            TransportDbContext db,
            CancellationToken ct) =>
        {
            var role = principal.FindFirstValue(ClaimTypes.Role) ?? string.Empty;
            if (string.Equals(role, "FLEET_DRIVER", StringComparison.OrdinalIgnoreCase))
                return Results.Forbid();

            var query = db.Quotations.Where(q => q.TransportRequestId == requestId);

            // Enchère scellée : un transporteur ne voit que ses propres offres
            if (string.Equals(role, "CARRIER_FLEET_MANAGER", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(role, "OWNER_DRIVER", StringComparison.OrdinalIgnoreCase))
            {
                if (Guid.TryParse(principal.FindFirstValue("tenant_id"), out var tenantId))
                {
                    var carrierIds = await db.Carriers
                        .Where(c => c.TenantId == tenantId)
                        .Select(c => c.Id)
                        .ToListAsync(ct);

                    query = query.Where(q => carrierIds.Contains(q.CarrierId));
                }
            }

            var ranked = await query
                .OrderByDescending(q => q.RankingScore)
                .ThenBy(q => q.ProposedPrice)
                .ToListAsync(ct);

            return Results.Ok(ranked);
        }).RequireAuthorization();

        group.MapPost("/requests/{requestId:guid}/quotations/{quotationId:guid}/select", async (
            Guid requestId,
            Guid quotationId,
            TransportDbContext db,
            CancellationToken ct) =>
        {
            var request = await db.TransportRequests.FindAsync([requestId], ct);
            if (request is null) return Results.NotFound();

            var quotations = await db.Quotations.Where(q => q.TransportRequestId == requestId).ToListAsync(ct);
            var selected = quotations.FirstOrDefault(q => q.Id == quotationId);
            if (selected is null) return Results.NotFound(new { error = "Quotation introuvable." });

            var requestedTons = selected.ProposedQuantityTons > 0m ? selected.ProposedQuantityTons : request.RemainingWeightTons;
            var allocatedTons = request.AllocateTonnage(requestedTons);

            selected.Select();
            if (request.RemainingWeightTons <= 0m)
            {
                foreach (var q in quotations.Where(q => q.Id != quotationId && q.Status == QuotationStatus.Submitted))
                {
                    q.Reject();
                }
            }

            var orderNumber = $"BCT-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(1000, 9999)}";
            var transportOrder = new TransportOrder(
                orderNumber,
                request.Id,
                selected.Id,
                request.ShipperId,
                selected.CarrierId,
                selected.ProposedVehicleId,
                selected.ProposedPrice,
                selected.CurrencyCode,
                allocatedTons);

            db.TransportOrders.Add(transportOrder);
            await db.SaveChangesAsync(ct);

            return Results.Ok(new
            {
                message = "Offre retenue et Bon de Commande Transport généré.",
                allocatedTons,
                remainingWeightTons = request.RemainingWeightTons,
                transportOrder
            });
        }).RequireAuthorization();

        // --- Suivi des Missions en Temps Réel ---
        group.MapGet("/orders", async (Guid? shipperId, Guid? carrierId, TransportDbContext db, CancellationToken ct) =>
        {
            var query = db.TransportOrders.AsQueryable();
            if (shipperId.HasValue) query = query.Where(o => o.ShipperId == shipperId.Value);
            if (carrierId.HasValue) query = query.Where(o => o.CarrierId == carrierId.Value);
            return Results.Ok(await query.OrderByDescending(o => o.CreatedAtUtc).ToListAsync(ct));
        }).RequireAuthorization();

        group.MapPost("/orders/{orderId:guid}/status", async (
            Guid orderId,
            UpdateMissionStatusDto req,
            TransportDbContext db,
            IHubContext<TransportHub> hub,
            CancellationToken ct) =>
        {
            var order = await db.TransportOrders.FindAsync([orderId], ct);
            if (order is null) return Results.NotFound();

            order.UpdateMissionProgress(req.Status, req.LocationLabel);

            var evt = new MissionEvent(order.Id, req.Status, req.LocationLabel, req.Latitude, req.Longitude, req.Notes);
            db.MissionEvents.Add(evt);
            await db.SaveChangesAsync(ct);

            await hub.Clients.Group($"mission-{order.Id}")
                .SendAsync("MissionStatusUpdated", new { order.Id, status = req.Status.ToString(), req.LocationLabel, evt.CreatedAtUtc }, ct);

            return Results.Ok(new { order, missionEvent = evt });
        }).RequireAuthorization();

        group.MapGet("/orders/{orderId:guid}/timeline", async (Guid orderId, TransportDbContext db, CancellationToken ct) =>
        {
            var events = await db.MissionEvents
                .Where(e => e.TransportOrderId == orderId)
                .OrderBy(e => e.CreatedAtUtc)
                .ToListAsync(ct);
            return Results.Ok(events);
        }).RequireAuthorization();

        // --- Factures & Paiements Transporteur (Phase 2) ---
        group.MapGet("/invoices", async (Guid? carrierId, Guid? shipperId, TransportDbContext db, CancellationToken ct) =>
        {
            var query = db.TransportInvoices.AsQueryable();
            if (carrierId.HasValue) query = query.Where(x => x.CarrierId == carrierId.Value);
            if (shipperId.HasValue) query = query.Where(x => x.ShipperId == shipperId.Value);
            return Results.Ok(await query.OrderByDescending(x => x.IssuedAtUtc).ToListAsync(ct));
        }).RequireAuthorization();

        group.MapPost("/invoices", async (CreateTransportInvoiceDto req, TransportDbContext db, CancellationToken ct) =>
        {
            var order = await db.TransportOrders.FindAsync([req.TransportOrderId], ct);
            if (order is null) return Results.NotFound(new { error = "Bon de Commande Transport introuvable." });

            var invoiceNumber = $"FT-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(1000, 9999)}";
            var invoice = new TransportInvoice(
                invoiceNumber,
                order.Id,
                order.TransportOrderNumber,
                order.ShipperId,
                order.CarrierId,
                req.Amount > 0 ? req.Amount : order.AgreedPrice,
                string.IsNullOrWhiteSpace(req.CurrencyCode) ? order.CurrencyCode : req.CurrencyCode);

            db.TransportInvoices.Add(invoice);
            await db.SaveChangesAsync(ct);
            return Results.Created($"/api/transport/invoices/{invoice.Id}", invoice);
        }).RequireAuthorization();

        group.MapPost("/invoices/{id:guid}/pay", async (Guid id, TransportDbContext db, CancellationToken ct) =>
        {
            var invoice = await db.TransportInvoices.FindAsync([id], ct);
            if (invoice is null) return Results.NotFound();

            invoice.MarkPaid();
            await db.SaveChangesAsync(ct);
            return Results.Ok(invoice);
        }).RequireAuthorization();

        group.MapGet("/payments", async (Guid? carrierId, Guid? transportOrderId, TransportDbContext db, CancellationToken ct) =>
        {
            var query = db.TransportPayments.AsQueryable();
            if (carrierId.HasValue) query = query.Where(x => x.CarrierId == carrierId.Value);
            if (transportOrderId.HasValue) query = query.Where(x => x.TransportOrderId == transportOrderId.Value);
            return Results.Ok(await query.OrderByDescending(x => x.PaidAtUtc).ToListAsync(ct));
        }).RequireAuthorization();

        group.MapPost("/payments", async (CreateTransportPaymentDto req, TransportDbContext db, CancellationToken ct) =>
        {
            if (req.Amount <= 0)
                return Results.BadRequest(new { error = "Le montant doit être positif." });

            var order = await db.TransportOrders.FindAsync([req.TransportOrderId], ct);
            if (order is null) return Results.NotFound(new { error = "Bon de Commande Transport introuvable." });

            var paymentNumber = $"AVF-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(1000, 9999)}";
            var payment = new TransportPayment(
                paymentNumber,
                order.Id,
                order.TransportOrderNumber,
                order.CarrierId,
                req.PaymentType,
                req.Amount,
                string.IsNullOrWhiteSpace(req.CurrencyCode) ? order.CurrencyCode : req.CurrencyCode);

            db.TransportPayments.Add(payment);
            await db.SaveChangesAsync(ct);
            return Results.Created($"/api/transport/payments/{payment.Id}", payment);
        }).RequireAuthorization();

        return app;
    }

    /// <summary>
    /// Classement multicritère simple Lot 1 : Prix (60%), Note Transporteur (25%), Délai (15%).
    /// </summary>
    private static async Task RecalculateQuotationRankingsAsync(TransportDbContext db, Guid requestId, CancellationToken ct)
    {
        var quotes = await db.Quotations.Where(q => q.TransportRequestId == requestId).ToListAsync(ct);
        if (quotes.Count == 0) return;

        var minPrice = quotes.Min(q => q.ProposedPrice);
        var minHours = Math.Max(1, quotes.Min(q => q.EstimatedTransitHours));

        foreach (var q in quotes)
        {
            var priceScore = q.ProposedPrice > 0 ? (minPrice / q.ProposedPrice) * 60m : 0m;
            var ratingScore = (q.CarrierRatingSnapshot / 5.0m) * 25m;
            var speedScore = q.EstimatedTransitHours > 0 ? ((decimal)minHours / q.EstimatedTransitHours) * 15m : 0m;
            q.SetRankingScore(Math.Round(priceScore + ratingScore + speedScore, 4));
        }

        await db.SaveChangesAsync(ct);
    }
}
