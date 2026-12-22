using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.OpenApi.Models;
using Safir.Api.Infrastructure;
using Safir.Modules.Commerce;
using Safir.Modules.Commerce.Endpoints;
using Safir.Modules.Identity;
using Safir.Modules.Identity.Endpoints;
using Safir.Modules.Integrations;
using Safir.Modules.Integrations.Endpoints;
using Safir.Modules.Transport;
using Safir.Modules.Transport.Endpoints;
using Safir.Modules.Transport.Hubs;

var builder = WebApplication.CreateBuilder(args);

var port = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrWhiteSpace(port))
{
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");
}

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Safir Connect API",
        Version = "v1",
        Description = "API unifiée Safir Commerce & Safir Transport (Monolithe Modulaire, Multi-Pays, SAP-ready)"
    });

    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Entrez votre token JWT : Bearer {token}"
    });

    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        if (builder.Environment.IsProduction())
        {
            var configuredOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>();
            var allowedOrigins = configuredOrigins is { Length: > 0 }
                ? configuredOrigins
                : new[]
                {
                    "https://safirconnect.com",
                    "https://www.safirconnect.com",
                    "https://preprod.safirconnect.com",
                    "https://safir-connect.vercel.app"
                };

            policy.WithOrigins(allowedOrigins)
                .AllowAnyMethod()
                .AllowAnyHeader()
                .AllowCredentials();
        }
        else
        {
            policy.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader();
        }
    });
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(httpContext =>
    {
        var ip = httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        var limit = builder.Environment.IsEnvironment("Testing") ? 10_000 : 120;
        return RateLimitPartition.GetFixedWindowLimiter(ip, _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = limit,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0
        });
    });
});

builder.Services.AddSignalR();

builder.Services.AddMediatR(cfg =>
{
    cfg.RegisterServicesFromAssemblies(
        typeof(IdentityModule).Assembly,
        typeof(CommerceModule).Assembly,
        typeof(TransportModule).Assembly,
        typeof(IntegrationsModule).Assembly);
});

builder.Services
    .AddIdentityModule(builder.Configuration)
    .AddCommerceModule(builder.Configuration)
    .AddTransportModule(builder.Configuration)
    .AddIntegrationsModule(builder.Configuration);

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.Use(async (context, next) =>
{
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    context.Response.Headers["X-XSS-Protection"] = "0";
    context.Response.Headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()";
    await next();
});
app.UseCors("FrontendPolicy");
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/health", () => Results.Ok(new
{
    status = "healthy",
    service = "Safir.Api",
    timestampUtc = DateTime.UtcNow
}))
.WithName("HealthCheck");

app.MapIdentityEndpoints();
app.MapCommerceEndpoints();
app.MapTransportEndpoints();
app.MapIntegrationEndpoints();
app.MapHub<TransportHub>("/hubs/transport");

if (!app.Environment.IsEnvironment("Testing"))
{
    try
    {
        await DatabaseSeeder.SeedAsync(app.Services);
    }
    catch (Exception ex)
    {
        app.Logger.LogWarning(ex, "Base PostgreSQL indisponible au démarrage : Seeder ignoré.");
    }
}

app.Run();

public partial class Program { }
