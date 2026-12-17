using System.Security.Claims;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Safir.BuildingBlocks.Domain.ValueObjects;
using Safir.Modules.Identity.Domain;
using Safir.Modules.Identity.Infrastructure;
using Safir.Modules.Identity.Services;

namespace Safir.Modules.Identity.Endpoints;

public static class IdentityEndpoints
{
    public sealed record RegisterRequest(
        string Email,
        string Password,
        string FullName,
        string PhoneNumber,
        string Role,
        string OrganizationName,
        TenantType TenantType,
        string CountryCode = "ML",
        string CurrencyCode = Money.DefaultCurrency,
        bool MustChangePassword = false);

    public sealed record LoginRequest(string Email, string Password);
    public sealed record ChangePasswordRequest(string NewPassword);
    public sealed record CreateTenantRequest(
        string Name,
        TenantType Type,
        string CountryCode = "ML",
        string CurrencyCode = Money.DefaultCurrency,
        FactoryIntegrationMode? IntegrationMode = null);
    public sealed record UpdateIntegrationModeRequest(FactoryIntegrationMode IntegrationMode);
    public sealed record CreateTenantUserRequest(string Email, string Password, string FullName, string PhoneNumber, string Role, bool MustChangePassword = true);

    public static IEndpointRouteBuilder MapIdentityEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/identity").WithTags("Identity & Auth");

        group.MapPost("/register", async (
            RegisterRequest req,
            IdentityDbContext db,
            TokenService tokenService,
            CancellationToken ct) =>
        {
            if (!SafirRoles.All.Contains(req.Role))
                return Results.BadRequest(new { error = $"Rôle invalide. Rôles autorisés : {string.Join(", ", SafirRoles.All)}" });

            var normalizedEmail = req.Email.Trim().ToLowerInvariant();
            if (await db.Users.AnyAsync(u => u.Email == normalizedEmail, ct))
                return Results.Conflict(new { error = "Un compte existe déjà avec cet email." });

            var tenant = new Tenant(req.OrganizationName, req.TenantType, req.CountryCode, req.CurrencyCode);
            var user = new AppUser(
                tenant.Id,
                normalizedEmail,
                req.FullName,
                req.PhoneNumber,
                TokenService.HashPassword(req.Password),
                req.Role,
                req.MustChangePassword);

            db.Tenants.Add(tenant);
            db.Users.Add(user);
            await db.SaveChangesAsync(ct);

            var token = tokenService.GenerateAccessToken(user, tenant);
            return Results.Created($"/api/identity/users/{user.Id}", new
            {
                accessToken = token,
                user = new { user.Id, user.Email, user.FullName, user.Role, tenantId = tenant.Id, tenant.Name, tenant.CountryCode, tenant.DefaultCurrencyCode }
            });
        });

        group.MapPost("/login", async (
            LoginRequest req,
            IdentityDbContext db,
            TokenService tokenService,
            CancellationToken ct) =>
        {
            var normalizedEmail = req.Email.Trim().ToLowerInvariant();
            var user = await db.Users.Include(u => u.Tenant)
                .FirstOrDefaultAsync(u => u.Email == normalizedEmail && u.IsActive, ct);

            if (user is null || user.Tenant is null || !TokenService.VerifyPassword(req.Password, user.PasswordHash))
                return Results.Unauthorized();

            var token = tokenService.GenerateAccessToken(user, user.Tenant);
            return Results.Ok(new
            {
                accessToken = token,
                user = new
                {
                    user.Id,
                    user.Email,
                    user.FullName,
                    user.Role,
                    user.MustChangePassword,
                    tenantId = user.Tenant.Id,
                    tenantName = user.Tenant.Name,
                    user.Tenant.CountryCode,
                    user.Tenant.DefaultCurrencyCode
                }
            });
        });

        group.MapPost("/change-password", async (
            ChangePasswordRequest req,
            ClaimsPrincipal principal,
            IdentityDbContext db,
            CancellationToken ct) =>
        {
            if (string.IsNullOrWhiteSpace(req.NewPassword))
                return Results.BadRequest(new { error = "Le nouveau mot de passe est requis." });

            var sub = principal.FindFirstValue(ClaimTypes.NameIdentifier) ?? principal.FindFirstValue("sub");
            if (!Guid.TryParse(sub, out var userId))
                return Results.Unauthorized();

            var user = await db.Users.FindAsync([userId], ct);
            if (user is null) return Results.NotFound();

            user.UpdatePassword(TokenService.HashPassword(req.NewPassword));
            await db.SaveChangesAsync(ct);
            return Results.Ok(new { message = "Mot de passe mis à jour avec succès.", mustChangePassword = false });
        }).RequireAuthorization();

        group.MapGet("/me", (ClaimsPrincipal principal) =>
        {
            return Results.Ok(new
            {
                userId = principal.FindFirstValue(ClaimTypes.NameIdentifier) ?? principal.FindFirstValue("sub"),
                email = principal.FindFirstValue(ClaimTypes.Email) ?? principal.FindFirstValue("email"),
                fullName = principal.FindFirstValue(ClaimTypes.Name),
                role = principal.FindFirstValue(ClaimTypes.Role),
                tenantId = principal.FindFirstValue("tenant_id"),
                tenantName = principal.FindFirstValue("tenant_name"),
                countryCode = principal.FindFirstValue("country_code"),
                currencyCode = principal.FindFirstValue("currency_code")
            });
        }).RequireAuthorization();

        // --- Endpoints Tour de Contrôle DSI (DSI_ADMIN) ---
        group.MapGet("/tenants", async (ClaimsPrincipal principal, IdentityDbContext db, CancellationToken ct) =>
        {
            var role = principal.FindFirstValue(ClaimTypes.Role);
            if (!string.Equals(role, SafirRoles.DsiAdmin, StringComparison.OrdinalIgnoreCase))
                return Results.Forbid();

            var tenants = await db.Tenants
                .OrderBy(t => t.Name)
                .Select(t => new { t.Id, t.Name, t.Type, t.CountryCode, t.DefaultCurrencyCode, t.IntegrationMode, t.IsActive })
                .ToListAsync(ct);

            return Results.Ok(tenants);
        }).RequireAuthorization();

        group.MapPost("/tenants", async (CreateTenantRequest req, ClaimsPrincipal principal, IdentityDbContext db, CancellationToken ct) =>
        {
            var role = principal.FindFirstValue(ClaimTypes.Role);
            if (!string.Equals(role, SafirRoles.DsiAdmin, StringComparison.OrdinalIgnoreCase))
                return Results.Forbid();

            var tenant = new Tenant(req.Name.Trim(), req.Type, req.CountryCode, req.CurrencyCode, req.IntegrationMode);
            db.Tenants.Add(tenant);
            await db.SaveChangesAsync(ct);
            return Results.Created($"/api/identity/tenants/{tenant.Id}", tenant);
        }).RequireAuthorization();

        group.MapPut("/tenants/{tenantId:guid}/integration-mode", async (
            Guid tenantId,
            UpdateIntegrationModeRequest req,
            ClaimsPrincipal principal,
            IdentityDbContext db,
            CancellationToken ct) =>
        {
            var role = principal.FindFirstValue(ClaimTypes.Role);
            if (!string.Equals(role, SafirRoles.DsiAdmin, StringComparison.OrdinalIgnoreCase))
                return Results.Forbid();

            var tenant = await db.Tenants.FindAsync([tenantId], ct);
            if (tenant is null) return Results.NotFound(new { error = "Entreprise introuvable." });
            if (tenant.Type != TenantType.Factory)
                return Results.BadRequest(new { error = "Seules les usines ont un mode d'intégration." });

            tenant.SetIntegrationMode(req.IntegrationMode);
            await db.SaveChangesAsync(ct);
            return Results.Ok(new { tenant.Id, tenant.Name, tenant.IntegrationMode });
        }).RequireAuthorization();

        group.MapPost("/tenants/{tenantId:guid}/users", async (
            Guid tenantId,
            CreateTenantUserRequest req,
            ClaimsPrincipal principal,
            IdentityDbContext db,
            CancellationToken ct) =>
        {
            var callerRole = principal.FindFirstValue(ClaimTypes.Role);
            if (!string.Equals(callerRole, SafirRoles.DsiAdmin, StringComparison.OrdinalIgnoreCase))
                return Results.Forbid();

            if (!SafirRoles.All.Contains(req.Role))
                return Results.BadRequest(new { error = "Rôle invalide." });

            var tenant = await db.Tenants.FindAsync([tenantId], ct);
            if (tenant is null) return Results.NotFound(new { error = "Entreprise introuvable." });

            var normalizedEmail = req.Email.Trim().ToLowerInvariant();
            if (await db.Users.AnyAsync(u => u.Email == normalizedEmail, ct))
                return Results.Conflict(new { error = "Un compte existe déjà avec cet email." });

            var user = new AppUser(
                tenant.Id,
                normalizedEmail,
                req.FullName,
                req.PhoneNumber,
                TokenService.HashPassword(req.Password),
                req.Role,
                req.MustChangePassword);

            db.Users.Add(user);
            await db.SaveChangesAsync(ct);
            return Results.Created($"/api/identity/users/{user.Id}", new { user.Id, user.Email, user.FullName, user.Role, user.TenantId, user.MustChangePassword });
        }).RequireAuthorization();

        group.MapGet("/users", async (ClaimsPrincipal principal, IdentityDbContext db, CancellationToken ct) =>
        {
            var role = principal.FindFirstValue(ClaimTypes.Role);
            if (!string.Equals(role, SafirRoles.DsiAdmin, StringComparison.OrdinalIgnoreCase))
                return Results.Forbid();

            var users = await db.Users.Include(u => u.Tenant)
                .OrderByDescending(u => u.CreatedAtUtc)
                .Select(u => new
                {
                    u.Id,
                    u.Email,
                    u.FullName,
                    u.Role,
                    u.IsActive,
                    tenantName = u.Tenant != null ? u.Tenant.Name : "",
                    countryCode = u.Tenant != null ? u.Tenant.CountryCode : "ML",
                    currencyCode = u.Tenant != null ? u.Tenant.DefaultCurrencyCode : "XOF"
                })
                .ToListAsync(ct);

            return Results.Ok(users);
        }).RequireAuthorization();

        group.MapPatch("/users/{id:guid}/status", async (
            Guid id,
            bool isActive,
            ClaimsPrincipal principal,
            IdentityDbContext db,
            CancellationToken ct) =>
        {
            var role = principal.FindFirstValue(ClaimTypes.Role);
            if (!string.Equals(role, SafirRoles.DsiAdmin, StringComparison.OrdinalIgnoreCase))
                return Results.Forbid();

            var user = await db.Users.FindAsync([id], ct);
            if (user is null) return Results.NotFound();

            user.SetActiveStatus(isActive);
            await db.SaveChangesAsync(ct);
            return Results.Ok(new { user.Id, user.IsActive });
        }).RequireAuthorization();

        return app;
    }
}
