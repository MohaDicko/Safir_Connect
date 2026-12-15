namespace Safir.BuildingBlocks.Domain.ValueObjects;

/// <summary>
/// Représente un montant monétaire multi-devise (ISO 4217).
/// Défaut UEMOA : XOF (FCFA), extensible à toute devise (USD, EUR, CDF, NGN, MAD, etc.).
/// </summary>
public sealed record Money
{
    public const string DefaultCurrency = "XOF";

    public decimal Amount { get; }
    public string CurrencyCode { get; }

    private Money(decimal amount, string currencyCode)
    {
        if (amount < 0)
            throw new ArgumentOutOfRangeException(nameof(amount), "Le montant ne peut pas être négatif.");

        if (string.IsNullOrWhiteSpace(currencyCode) || currencyCode.Length != 3)
            throw new ArgumentException("Le code devise doit suivre la norme ISO 4217 (3 lettres).", nameof(currencyCode));

        Amount = amount;
        CurrencyCode = currencyCode.ToUpperInvariant();
    }

    public static Money Of(decimal amount, string currencyCode = DefaultCurrency) => new(amount, currencyCode);

    public static Money Zero(string currencyCode = DefaultCurrency) => new(0m, currencyCode);

    public Money Add(Money other)
    {
        if (CurrencyCode != other.CurrencyCode)
            throw new InvalidOperationException($"Impossible d'additionner {CurrencyCode} et {other.CurrencyCode}.");

        return new(Amount + other.Amount, CurrencyCode);
    }
}
