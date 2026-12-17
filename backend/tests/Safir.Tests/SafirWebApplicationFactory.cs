using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Safir.Modules.Commerce.Infrastructure;
using Safir.Modules.Identity.Infrastructure;
using Safir.Modules.Transport.Infrastructure;

namespace Safir.Tests;

public sealed class SafirWebApplicationFactory : WebApplicationFactory<Program>
{
    private readonly string _dbSuffix = Guid.NewGuid().ToString("N");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");

        builder.ConfigureServices(services =>
        {
            ReplaceDbContext<IdentityDbContext>(services, $"identity-{_dbSuffix}");
            ReplaceDbContext<CommerceDbContext>(services, $"commerce-{_dbSuffix}");
            ReplaceDbContext<TransportDbContext>(services, $"transport-{_dbSuffix}");
        });
    }

    private static void ReplaceDbContext<TContext>(IServiceCollection services, string dbName)
        where TContext : DbContext
    {
        services.RemoveAll<DbContextOptions<TContext>>();
        services.RemoveAll<IDbContextOptionsConfiguration<TContext>>();
        services.AddDbContext<TContext>(options => options.UseInMemoryDatabase(dbName));
    }
}
