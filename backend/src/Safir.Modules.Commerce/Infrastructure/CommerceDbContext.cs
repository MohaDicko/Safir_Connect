using Microsoft.EntityFrameworkCore;
using Safir.Modules.Commerce.Domain;

namespace Safir.Modules.Commerce.Infrastructure;

public sealed class CommerceDbContext(DbContextOptions<CommerceDbContext> options) : DbContext(options)
{
    public DbSet<Factory> Factories => Set<Factory>();
    public DbSet<Distributor> Distributors => Set<Distributor>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<PurchaseOrder> PurchaseOrders => Set<PurchaseOrder>();
    public DbSet<PurchaseOrderLine> PurchaseOrderLines => Set<PurchaseOrderLine>();
    public DbSet<PickupOrder> PickupOrders => Set<PickupOrder>();
    public DbSet<DeliveryNote> DeliveryNotes => Set<DeliveryNote>();
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<DistributorPayment> Payments => Set<DistributorPayment>();
    public DbSet<CreditNoteRebate> Rebates => Set<CreditNoteRebate>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema("commerce");

        modelBuilder.Entity<Factory>(b =>
        {
            b.ToTable("factories");
            b.HasKey(x => x.Id);
            b.Property(x => x.Name).HasMaxLength(200).IsRequired();
            b.Property(x => x.CountryCode).HasMaxLength(2).IsRequired();
            b.Property(x => x.City).HasMaxLength(120).IsRequired();
            b.Property(x => x.CurrencyCode).HasMaxLength(3).IsRequired();
        });

        modelBuilder.Entity<Distributor>(b =>
        {
            b.ToTable("distributors");
            b.HasKey(x => x.Id);
            b.Property(x => x.Name).HasMaxLength(200).IsRequired();
            b.Property(x => x.CountryCode).HasMaxLength(2).IsRequired();
            b.Property(x => x.City).HasMaxLength(120).IsRequired();
        });

        modelBuilder.Entity<Product>(b =>
        {
            b.ToTable("products");
            b.HasKey(x => x.Id);
            b.Property(x => x.Sku).HasMaxLength(60).IsRequired();
            b.Property(x => x.Name).HasMaxLength(200).IsRequired();
            b.Property(x => x.Unit).HasMaxLength(20).IsRequired();
            b.Property(x => x.UnitPrice).HasPrecision(18, 2);
            b.Property(x => x.CurrencyCode).HasMaxLength(3).IsRequired();
        });

        modelBuilder.Entity<PurchaseOrder>(b =>
        {
            b.ToTable("purchase_orders");
            b.HasKey(x => x.Id);
            b.HasIndex(x => x.OrderNumber).IsUnique();
            b.Property(x => x.OrderNumber).HasMaxLength(60).IsRequired();
            b.Property(x => x.CurrencyCode).HasMaxLength(3).IsRequired();
            b.Property(x => x.TotalAmount).HasPrecision(18, 2);
            b.HasMany(x => x.Lines).WithOne().HasForeignKey(l => l.PurchaseOrderId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<PurchaseOrderLine>(b =>
        {
            b.ToTable("purchase_order_lines");
            b.HasKey(x => x.Id);
            b.Property(x => x.Quantity).HasPrecision(18, 3);
            b.Property(x => x.UnitPrice).HasPrecision(18, 2);
            b.Ignore(x => x.LineTotal);
        });

        modelBuilder.Entity<PickupOrder>(b =>
        {
            b.ToTable("pickup_orders");
            b.HasKey(x => x.Id);
            b.HasIndex(x => x.PickupNumber).IsUnique();
            b.Property(x => x.PickupNumber).HasMaxLength(60).IsRequired();
            b.Property(x => x.QuantityTons).HasPrecision(18, 3);
        });

        modelBuilder.Entity<DeliveryNote>(b =>
        {
            b.ToTable("delivery_notes");
            b.HasKey(x => x.Id);
            b.HasIndex(x => x.DeliveryNoteNumber).IsUnique();
            b.Property(x => x.DeliveryNoteNumber).HasMaxLength(60).IsRequired();
            b.Property(x => x.DeliveredQuantityTons).HasPrecision(18, 3);
        });

        modelBuilder.Entity<Invoice>(b =>
        {
            b.ToTable("invoices");
            b.HasKey(x => x.Id);
            b.HasIndex(x => x.InvoiceNumber).IsUnique();
            b.Property(x => x.InvoiceNumber).HasMaxLength(60).IsRequired();
            b.Property(x => x.Amount).HasPrecision(18, 2);
            b.Property(x => x.CurrencyCode).HasMaxLength(3).IsRequired();
        });

        modelBuilder.Entity<DistributorPayment>(b =>
        {
            b.ToTable("distributor_payments");
            b.HasKey(x => x.Id);
            b.HasIndex(x => x.PaymentNumber).IsUnique();
            b.Property(x => x.PaymentNumber).HasMaxLength(60).IsRequired();
            b.Property(x => x.Amount).HasPrecision(18, 2);
            b.Property(x => x.CurrencyCode).HasMaxLength(3).IsRequired();
        });

        modelBuilder.Entity<CreditNoteRebate>(b =>
        {
            b.ToTable("credit_note_rebates");
            b.HasKey(x => x.Id);
            b.HasIndex(x => x.RebateNumber).IsUnique();
            b.Property(x => x.RebateNumber).HasMaxLength(60).IsRequired();
            b.Property(x => x.Amount).HasPrecision(18, 2);
            b.Property(x => x.CurrencyCode).HasMaxLength(3).IsRequired();
        });
    }
}
