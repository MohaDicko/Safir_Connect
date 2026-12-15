namespace Safir.BuildingBlocks.Domain.ValueObjects;

public enum WeightUnit
{
    Kilogram = 1,
    MetricTon = 2
}

/// <summary>
/// Représente un poids normalisable en kilogrammes ou tonnes métriques.
/// </summary>
public sealed record Weight
{
    public decimal Value { get; }
    public WeightUnit Unit { get; }

    private Weight(decimal value, WeightUnit unit)
    {
        if (value <= 0)
            throw new ArgumentOutOfRangeException(nameof(value), "Le poids doit être strictement positif.");

        Value = value;
        Unit = unit;
    }

    public static Weight FromMetricTons(decimal tons) => new(tons, WeightUnit.MetricTon);
    public static Weight FromKilograms(decimal kg) => new(kg, WeightUnit.Kilogram);

    public decimal ToMetricTons() => Unit == WeightUnit.MetricTon ? Value : Value / 1000m;
    public decimal ToKilograms() => Unit == WeightUnit.Kilogram ? Value : Value * 1000m;
}
