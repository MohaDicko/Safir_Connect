namespace Safir.BuildingBlocks.Domain.ValueObjects;

/// <summary>
/// Localisation géographique internationale (ISO 3166-1 alpha-2 pour le pays).
/// </summary>
public sealed record GeoLocation(
    string CountryCode,
    string City,
    string? Address = null,
    double? Latitude = null,
    double? Longitude = null);
