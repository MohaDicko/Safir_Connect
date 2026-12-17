using Microsoft.EntityFrameworkCore;
using Safir.Modules.Transport.Domain;

namespace Safir.Modules.Transport.Infrastructure;

public sealed class TransportDbContext(DbContextOptions<TransportDbContext> options) : DbContext(options)
{
    public DbSet<Shipper> Shippers => Set<Shipper>();
    public DbSet<Carrier> Carriers => Set<Carrier>();
    public DbSet<Vehicle> Vehicles => Set<Vehicle>();
    public DbSet<TransportRequest> TransportRequests => Set<TransportRequest>();
    public DbSet<Quotation> Quotations => Set<Quotation>();
    public DbSet<TransportOrder> TransportOrders => Set<TransportOrder>();
    public DbSet<MissionEvent> MissionEvents => Set<MissionEvent>();
    public DbSet<TransportInvoice> TransportInvoices => Set<TransportInvoice>();
    public DbSet<TransportPayment> TransportPayments => Set<TransportPayment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema("transport");

        modelBuilder.Entity<Shipper>(b =>
        {
            b.ToTable("shippers");
            b.HasKey(x => x.Id);
            b.Property(x => x.Name).HasMaxLength(200).IsRequired();
            b.Property(x => x.CountryCode).HasMaxLength(2).IsRequired();
        });

        modelBuilder.Entity<Carrier>(b =>
        {
            b.ToTable("carriers");
            b.HasKey(x => x.Id);
            b.Property(x => x.Name).HasMaxLength(200).IsRequired();
            b.Property(x => x.CountryCode).HasMaxLength(2).IsRequired();
            b.Property(x => x.Rating).HasPrecision(3, 2);
        });

        modelBuilder.Entity<Vehicle>(b =>
        {
            b.ToTable("vehicles");
            b.HasKey(x => x.Id);
            b.Property(x => x.PlateNumber).HasMaxLength(40).IsRequired();
            b.Property(x => x.MaxCapacityTons).HasPrecision(10, 2);
        });

        modelBuilder.Entity<TransportRequest>(b =>
        {
            b.ToTable("transport_requests");
            b.HasKey(x => x.Id);
            b.HasIndex(x => x.RequestNumber).IsUnique();
            b.Property(x => x.RequestNumber).HasMaxLength(60).IsRequired();
            b.Property(x => x.WeightTons).HasPrecision(18, 3);
            b.Property(x => x.RemainingWeightTons).HasPrecision(18, 3);
            b.Property(x => x.CurrencyCode).HasMaxLength(3).IsRequired();
        });

        modelBuilder.Entity<Quotation>(b =>
        {
            b.ToTable("quotations");
            b.HasKey(x => x.Id);
            b.Property(x => x.ProposedPrice).HasPrecision(18, 2);
            b.Property(x => x.CurrencyCode).HasMaxLength(3).IsRequired();
            b.Property(x => x.CarrierRatingSnapshot).HasPrecision(3, 2);
            b.Property(x => x.RankingScore).HasPrecision(10, 4);
        });

        modelBuilder.Entity<TransportOrder>(b =>
        {
            b.ToTable("transport_orders");
            b.HasKey(x => x.Id);
            b.HasIndex(x => x.TransportOrderNumber).IsUnique();
            b.Property(x => x.TransportOrderNumber).HasMaxLength(60).IsRequired();
            b.Property(x => x.AgreedPrice).HasPrecision(18, 2);
            b.Property(x => x.AssignedWeightTons).HasPrecision(18, 3);
            b.Property(x => x.CurrencyCode).HasMaxLength(3).IsRequired();
        });

        modelBuilder.Entity<MissionEvent>(b =>
        {
            b.ToTable("mission_events");
            b.HasKey(x => x.Id);
        });

        modelBuilder.Entity<TransportInvoice>(b =>
        {
            b.ToTable("transport_invoices");
            b.HasKey(x => x.Id);
            b.HasIndex(x => x.InvoiceNumber).IsUnique();
            b.Property(x => x.InvoiceNumber).HasMaxLength(60).IsRequired();
            b.Property(x => x.Amount).HasPrecision(18, 2);
            b.Property(x => x.CurrencyCode).HasMaxLength(3).IsRequired();
        });

        modelBuilder.Entity<TransportPayment>(b =>
        {
            b.ToTable("transport_payments");
            b.HasKey(x => x.Id);
            b.HasIndex(x => x.PaymentNumber).IsUnique();
            b.Property(x => x.PaymentNumber).HasMaxLength(60).IsRequired();
            b.Property(x => x.Amount).HasPrecision(18, 2);
            b.Property(x => x.CurrencyCode).HasMaxLength(3).IsRequired();
        });
    }
}
