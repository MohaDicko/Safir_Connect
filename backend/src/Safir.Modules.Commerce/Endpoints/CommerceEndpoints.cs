using MediatR;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Safir.BuildingBlocks.Domain.ValueObjects;
using Safir.BuildingBlocks.Events;
using Safir.Modules.Commerce.Domain;
using Safir.Modules.Commerce.Infrastructure;

namespace Safir.Modules.Commerce.Endpoints;

public static class CommerceEndpoints
{
    public sealed record CreateFactoryRequest(Guid TenantId, string Name, string CountryCode, string City, string CurrencyCode = Money.DefaultCurrency);
    public sealed record CreateDistributorRequest(Guid TenantId, string Name, string CountryCode, string City, string? Address);
    public sealed record CreateProductRequest(string Sku, string Name, string Unit, decimal UnitPrice, string CurrencyCode = Money.DefaultCurrency);
    public sealed record OrderLineInput(
        Guid? ProductId,
        decimal Quantity,
        string? ProductName = null,
        decimal? UnitPrice = null,
        string? Unit = null);
    public sealed record CreatePurchaseOrderRequest(Guid FactoryId, Guid DistributorId, List<OrderLineInput> Lines, string? Notes);
    public sealed record UpdatePurchaseOrderRequest(string? Notes);
    public sealed record CreatePickupOrderRequest(Guid PurchaseOrderId, string PickupNumber, decimal QuantityTons, string CargoDescription);
    public sealed record FactoryExitRequest(string DeliveryNoteNumber, decimal DeliveredQuantityTons, string? InvoiceNumber, decimal? InvoiceAmount);
    public sealed record CreatePaymentRequest(Guid FactoryId, Guid DistributorId, decimal Amount, string CurrencyCode, string PaymentMethod, Guid? PurchaseOrderId, string? PurchaseOrderNumber);
    public sealed record CreateRebateRequest(Guid FactoryId, Guid DistributorId, string PeriodLabel, string Reason, decimal Amount, string CurrencyCode = Money.DefaultCurrency);

    public static IEndpointRouteBuilder MapCommerceEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/commerce").WithTags("Safir Commerce (Lot 1)");

        // --- Référentiels Usines, Distributeurs, Produits ---
        group.MapGet("/factories", async (CommerceDbContext db, CancellationToken ct) =>
            Results.Ok(await db.Factories.Where(f => f.IsActive).ToListAsync(ct)));

        group.MapPost("/factories", async (CreateFactoryRequest req, CommerceDbContext db, CancellationToken ct) =>
        {
            var factory = new Factory(req.TenantId, req.Name, req.CountryCode, req.City, req.CurrencyCode);
            db.Factories.Add(factory);
            await db.SaveChangesAsync(ct);
            return Results.Created($"/api/commerce/factories/{factory.Id}", factory);
        }).RequireAuthorization();

        group.MapGet("/factories/{factoryId:guid}/products", async (Guid factoryId, CommerceDbContext db, CancellationToken ct) =>
            Results.Ok(await db.Products.Where(p => p.FactoryId == factoryId && p.IsActive).ToListAsync(ct)));

        group.MapPost("/factories/{factoryId:guid}/products", async (Guid factoryId, CreateProductRequest req, CommerceDbContext db, CancellationToken ct) =>
        {
            var product = new Product(factoryId, req.Sku, req.Name, req.Unit, req.UnitPrice, req.CurrencyCode);
            db.Products.Add(product);
            await db.SaveChangesAsync(ct);
            return Results.Created($"/api/commerce/products/{product.Id}", product);
        }).RequireAuthorization();

        group.MapPost("/distributors", async (CreateDistributorRequest req, CommerceDbContext db, CancellationToken ct) =>
        {
            var distributor = new Distributor(req.TenantId, req.Name, req.CountryCode, req.City, req.Address);
            db.Distributors.Add(distributor);
            await db.SaveChangesAsync(ct);
            return Results.Created($"/api/commerce/distributors/{distributor.Id}", distributor);
        }).RequireAuthorization();

        // --- Commandes Distributeur (CRUD) ---
        group.MapGet("/purchase-orders", async (Guid? distributorId, Guid? factoryId, CommerceDbContext db, CancellationToken ct) =>
        {
            var query = db.PurchaseOrders.Include(x => x.Lines).AsQueryable();
            if (distributorId.HasValue) query = query.Where(x => x.DistributorId == distributorId.Value);
            if (factoryId.HasValue) query = query.Where(x => x.FactoryId == factoryId.Value);
            return Results.Ok(await query.OrderByDescending(x => x.CreatedAtUtc).ToListAsync(ct));
        }).RequireAuthorization();

        group.MapPost("/purchase-orders", async (CreatePurchaseOrderRequest req, CommerceDbContext db, CancellationToken ct) =>
        {
            var factory = await db.Factories.FindAsync([req.FactoryId], ct);
            if (factory is null) return Results.NotFound(new { error = "Usine introuvable." });

            var orderNumber = $"BC-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(1000, 9999)}";
            var po = new PurchaseOrder(orderNumber, req.FactoryId, req.DistributorId, factory.CurrencyCode, req.Notes);

            var productIds = req.Lines
                .Where(l => l.ProductId.HasValue)
                .Select(l => l.ProductId!.Value)
                .Distinct()
                .ToList();
            var products = await db.Products.Where(p => productIds.Contains(p.Id)).ToDictionaryAsync(p => p.Id, ct);
            var factoryProducts = await db.Products.Where(p => p.FactoryId == req.FactoryId).ToListAsync(ct);

            foreach (var line in req.Lines)
            {
                Product? product = null;
                if (line.ProductId.HasValue && products.TryGetValue(line.ProductId.Value, out var foundById))
                {
                    product = foundById;
                }
                else if (!string.IsNullOrWhiteSpace(line.ProductName))
                {
                    var normalizedName = line.ProductName.Trim();
                    product = factoryProducts.FirstOrDefault(p =>
                        string.Equals(p.Name, normalizedName, StringComparison.OrdinalIgnoreCase));

                    if (product is null)
                    {
                        var sku = $"PRD-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(1000, 9999)}";
                        product = new Product(
                            req.FactoryId,
                            sku,
                            normalizedName,
                            line.Unit ?? "TON",
                            line.UnitPrice ?? 80000m,
                            factory.CurrencyCode);
                        db.Products.Add(product);
                        factoryProducts.Add(product);
                    }
                }

                if (product is null)
                    return Results.BadRequest(new { error = "Produit introuvable ou nom de produit manquant." });

                po.AddLine(product.Id, product.Name, line.Quantity, product.Unit, product.UnitPrice);
            }

            db.PurchaseOrders.Add(po);
            await db.SaveChangesAsync(ct);
            return Results.Created($"/api/commerce/purchase-orders/{po.Id}", po);
        }).RequireAuthorization();

        group.MapPut("/purchase-orders/{id:guid}", async (Guid id, UpdatePurchaseOrderRequest req, CommerceDbContext db, CancellationToken ct) =>
        {
            var po = await db.PurchaseOrders.FindAsync([id], ct);
            if (po is null) return Results.NotFound();
            po.UpdateNotes(req.Notes);
            await db.SaveChangesAsync(ct);
            return Results.Ok(po);
        }).RequireAuthorization();

        // --- Bons d'Enlèvement (Lecture Distributeur + Passerelle Transport) ---
        group.MapGet("/pickup-orders", async (Guid? distributorId, Guid? factoryId, CommerceDbContext db, CancellationToken ct) =>
        {
            var query = db.PickupOrders.AsQueryable();
            if (distributorId.HasValue) query = query.Where(x => x.DistributorId == distributorId.Value);
            if (factoryId.HasValue) query = query.Where(x => x.FactoryId == factoryId.Value);
            return Results.Ok(await query.OrderByDescending(x => x.CreatedAtUtc).ToListAsync(ct));
        }).RequireAuthorization();

        group.MapPost("/pickup-orders/{id:guid}/request-transport", async (
            Guid id,
            CommerceDbContext db,
            IPublisher publisher,
            CancellationToken ct) =>
        {
            var pickup = await db.PickupOrders.FindAsync([id], ct);
            if (pickup is null) return Results.NotFound();

            var factory = await db.Factories.FindAsync([pickup.FactoryId], ct);
            var distributor = await db.Distributors.FindAsync([pickup.DistributorId], ct);
            if (factory is null || distributor is null) return Results.BadRequest(new { error = "Usine ou distributeur manquant." });

            pickup.MarkTransportRequested();
            await db.SaveChangesAsync(ct);

            var integrationEvent = new PickupOrderTransportRequestedIntegrationEvent(
                Guid.NewGuid(),
                DateTime.UtcNow,
                pickup.Id,
                pickup.PickupNumber,
                distributor.Id,
                distributor.Name,
                new GeoLocation(factory.CountryCode, factory.City, factory.Address),
                new GeoLocation(distributor.CountryCode, distributor.City, distributor.Address),
                pickup.QuantityTons,
                pickup.CargoDescription,
                factory.CurrencyCode);

            await publisher.Publish(integrationEvent, ct);
            return Results.Ok(new { message = "Besoin de transport transmis à Safir Transport.", pickupOrderId = pickup.Id });
        }).RequireAuthorization();

        // --- Actions Usine (Portail Usine / Connecteur ERP) ---
        group.MapPost("/factory/pickup-orders", async (CreatePickupOrderRequest req, CommerceDbContext db, CancellationToken ct) =>
        {
            var po = await db.PurchaseOrders.FindAsync([req.PurchaseOrderId], ct);
            if (po is null) return Results.NotFound(new { error = "Bon de commande introuvable." });

            po.ConfirmByFactory();
            var pickup = new PickupOrder(req.PickupNumber, po.Id, po.FactoryId, po.DistributorId, req.QuantityTons, req.CargoDescription);
            db.PickupOrders.Add(pickup);
            await db.SaveChangesAsync(ct);

            return Results.Created($"/api/commerce/pickup-orders/{pickup.Id}", pickup);
        }).RequireAuthorization();

        group.MapPatch("/factory/pickup-orders/{id:guid}/gate-entry", async (Guid id, CommerceDbContext db, CancellationToken ct) =>
        {
            var pickup = await db.PickupOrders.FindAsync([id], ct);
            if (pickup is null) return Results.NotFound();
            pickup.MarkAtFactoryGate();
            await db.SaveChangesAsync(ct);
            return Results.Ok(pickup);
        }).RequireAuthorization();

        group.MapPost("/factory/pickup-orders/{id:guid}/exit", async (Guid id, FactoryExitRequest req, CommerceDbContext db, CancellationToken ct) =>
        {
            var pickup = await db.PickupOrders.FindAsync([id], ct);
            if (pickup is null) return Results.NotFound();

            var factory = await db.Factories.FindAsync([pickup.FactoryId], ct);
            pickup.MarkLoadedAndExited();

            var bl = new DeliveryNote(req.DeliveryNoteNumber, pickup.Id, pickup.FactoryId, pickup.DistributorId, req.DeliveredQuantityTons);
            db.DeliveryNotes.Add(bl);

            Invoice? invoice = null;
            if (!string.IsNullOrWhiteSpace(req.InvoiceNumber) && req.InvoiceAmount.HasValue)
            {
                invoice = new Invoice(req.InvoiceNumber, bl.Id, pickup.FactoryId, pickup.DistributorId, req.InvoiceAmount.Value, factory?.CurrencyCode ?? Money.DefaultCurrency);
                db.Invoices.Add(invoice);
            }

            await db.SaveChangesAsync(ct);
            return Results.Ok(new { pickup, deliveryNote = bl, invoice });
        }).RequireAuthorization();

        // --- Reporting BL & Factures ---
        group.MapGet("/delivery-notes", async (Guid? distributorId, Guid? factoryId, CommerceDbContext db, CancellationToken ct) =>
        {
            var query = db.DeliveryNotes.AsQueryable();
            if (distributorId.HasValue) query = query.Where(x => x.DistributorId == distributorId.Value);
            if (factoryId.HasValue) query = query.Where(x => x.FactoryId == factoryId.Value);
            return Results.Ok(await query.OrderByDescending(x => x.IssuedAtUtc).ToListAsync(ct));
        }).RequireAuthorization();

        group.MapGet("/invoices", async (Guid? distributorId, Guid? factoryId, CommerceDbContext db, CancellationToken ct) =>
        {
            var query = db.Invoices.AsQueryable();
            if (distributorId.HasValue) query = query.Where(x => x.DistributorId == distributorId.Value);
            if (factoryId.HasValue) query = query.Where(x => x.FactoryId == factoryId.Value);
            return Results.Ok(await query.OrderByDescending(x => x.IssuedAtUtc).ToListAsync(ct));
        }).RequireAuthorization();

        // --- Paiements Distributeur & Solde Usine (Phase 2) ---
        group.MapGet("/payments", async (Guid? distributorId, Guid? factoryId, CommerceDbContext db, CancellationToken ct) =>
        {
            var query = db.Payments.AsQueryable();
            if (distributorId.HasValue) query = query.Where(x => x.DistributorId == distributorId.Value);
            if (factoryId.HasValue) query = query.Where(x => x.FactoryId == factoryId.Value);
            return Results.Ok(await query.OrderByDescending(x => x.PaidAtUtc).ToListAsync(ct));
        }).RequireAuthorization();

        group.MapPost("/payments", async (CreatePaymentRequest req, CommerceDbContext db, CancellationToken ct) =>
        {
            if (req.Amount <= 0)
                return Results.BadRequest(new { error = "Le montant du paiement doit être positif." });

            var paymentNumber = $"PAY-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(1000, 9999)}";
            var payment = new DistributorPayment(
                paymentNumber,
                req.FactoryId,
                req.DistributorId,
                req.Amount,
                req.CurrencyCode,
                req.PaymentMethod,
                req.PurchaseOrderId,
                req.PurchaseOrderNumber);

            db.Payments.Add(payment);
            await db.SaveChangesAsync(ct);
            return Results.Created($"/api/commerce/payments/{payment.Id}", payment);
        }).RequireAuthorization();

        group.MapPost("/payments/{id:guid}/recognize", async (Guid id, CommerceDbContext db, CancellationToken ct) =>
        {
            var payment = await db.Payments.FindAsync([id], ct);
            if (payment is null) return Results.NotFound();
            payment.MarkRecognized();
            await db.SaveChangesAsync(ct);
            return Results.Ok(payment);
        }).RequireAuthorization();

        // --- Ristournes / Avoirs Fin de Mois (Phase 2) ---
        group.MapGet("/rebates", async (Guid? distributorId, Guid? factoryId, CommerceDbContext db, CancellationToken ct) =>
        {
            var query = db.Rebates.AsQueryable();
            if (distributorId.HasValue) query = query.Where(x => x.DistributorId == distributorId.Value);
            if (factoryId.HasValue) query = query.Where(x => x.FactoryId == factoryId.Value);
            return Results.Ok(await query.OrderByDescending(x => x.IssuedAtUtc).ToListAsync(ct));
        }).RequireAuthorization();

        group.MapPost("/rebates", async (CreateRebateRequest req, CommerceDbContext db, CancellationToken ct) =>
        {
            if (req.Amount <= 0)
                return Results.BadRequest(new { error = "Le montant de l'avoir doit être positif." });

            var rebateNumber = $"AVO-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(1000, 9999)}";
            var rebate = new CreditNoteRebate(
                rebateNumber,
                req.FactoryId,
                req.DistributorId,
                req.PeriodLabel,
                req.Reason,
                req.Amount,
                req.CurrencyCode);

            db.Rebates.Add(rebate);
            await db.SaveChangesAsync(ct);
            return Results.Created($"/api/commerce/rebates/{rebate.Id}", rebate);
        }).RequireAuthorization();

        // --- Situation / Solde par Distributeur (Phase 2) ---
        group.MapGet("/balances", async (Guid? distributorId, Guid? factoryId, CommerceDbContext db, CancellationToken ct) =>
        {
            var invoicesQuery = db.Invoices.AsQueryable();
            var paymentsQuery = db.Payments.AsQueryable();
            var rebatesQuery = db.Rebates.AsQueryable();
            var pickupsQuery = db.PickupOrders.AsQueryable();

            if (distributorId.HasValue)
            {
                invoicesQuery = invoicesQuery.Where(x => x.DistributorId == distributorId.Value);
                paymentsQuery = paymentsQuery.Where(x => x.DistributorId == distributorId.Value);
                rebatesQuery = rebatesQuery.Where(x => x.DistributorId == distributorId.Value);
                pickupsQuery = pickupsQuery.Where(x => x.DistributorId == distributorId.Value);
            }
            if (factoryId.HasValue)
            {
                invoicesQuery = invoicesQuery.Where(x => x.FactoryId == factoryId.Value);
                paymentsQuery = paymentsQuery.Where(x => x.FactoryId == factoryId.Value);
                rebatesQuery = rebatesQuery.Where(x => x.FactoryId == factoryId.Value);
                pickupsQuery = pickupsQuery.Where(x => x.FactoryId == factoryId.Value);
            }

            var invoices = await invoicesQuery.ToListAsync(ct);
            var payments = await paymentsQuery.ToListAsync(ct);
            var rebates = await rebatesQuery.ToListAsync(ct);
            var pickups = await pickupsQuery.ToListAsync(ct);

            var keys = invoices.Select(x => (x.FactoryId, x.DistributorId))
                .Concat(payments.Select(x => (x.FactoryId, x.DistributorId)))
                .Concat(rebates.Select(x => (x.FactoryId, x.DistributorId)))
                .Concat(pickups.Select(x => (x.FactoryId, x.DistributorId)))
                .Distinct();

            var balances = keys.Select(k =>
            {
                var billed = invoices.Where(x => x.FactoryId == k.FactoryId && x.DistributorId == k.DistributorId).Sum(x => x.Amount);
                var paid = payments.Where(x => x.FactoryId == k.FactoryId && x.DistributorId == k.DistributorId).Sum(x => x.Amount);
                var recognizedPaid = payments
                    .Where(x => x.FactoryId == k.FactoryId && x.DistributorId == k.DistributorId && x.Status == "CONFIRMED")
                    .Sum(x => x.Amount);
                var rebated = rebates.Where(x => x.FactoryId == k.FactoryId && x.DistributorId == k.DistributorId).Sum(x => x.Amount);
                var consumedPickupTons = pickups.Where(x => x.FactoryId == k.FactoryId && x.DistributorId == k.DistributorId).Sum(x => x.QuantityTons);
                var consumedPickupsAmount = consumedPickupTons * 80_000m;
                return new
                {
                    k.FactoryId,
                    k.DistributorId,
                    TotalBilled = billed,
                    TotalPaid = paid,
                    RecognizedPayments = recognizedPaid,
                    TotalRebates = rebated,
                    ConsumedPickupOrdersAmount = consumedPickupsAmount,
                    AvailableCreditBalance = recognizedPaid + rebated - consumedPickupsAmount,
                    NetBalance = Math.Max(0m, billed - paid - rebated),
                    CurrencyCode = invoices.FirstOrDefault(x => x.FactoryId == k.FactoryId)?.CurrencyCode ?? Money.DefaultCurrency
                };
            }).ToList();

            return Results.Ok(balances);
        }).RequireAuthorization();

        return app;
    }
}
