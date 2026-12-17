using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace Safir.Modules.Integrations.Notifications;

public sealed record WhatsAppDispatchResult(
    bool SentViaCloudApi,
    string Status,
    string RecipientPhone,
    string TemplateName,
    string MessagePreview);

public interface IWhatsAppNotificationService
{
    Task<WhatsAppDispatchResult> SendAsync(
        string recipientPhone,
        string templateName,
        string message,
        CancellationToken ct = default);
}

public sealed class WhatsAppNotificationService(
    HttpClient httpClient,
    IConfiguration configuration,
    ILogger<WhatsAppNotificationService> logger) : IWhatsAppNotificationService
{
    public async Task<WhatsAppDispatchResult> SendAsync(
        string recipientPhone,
        string templateName,
        string message,
        CancellationToken ct = default)
    {
        var accessToken = configuration["WhatsApp:AccessToken"];
        var phoneNumberId = configuration["WhatsApp:PhoneNumberId"];

        if (string.IsNullOrWhiteSpace(accessToken) || string.IsNullOrWhiteSpace(phoneNumberId))
        {
            logger.LogInformation(
                "[WhatsApp Simulated] To={Phone} Template={Template} Body={Message}",
                recipientPhone,
                templateName,
                message);

            return new WhatsAppDispatchResult(
                SentViaCloudApi: false,
                Status: "SIMULATED",
                RecipientPhone: recipientPhone,
                TemplateName: templateName,
                MessagePreview: message);
        }

        using var req = new HttpRequestMessage(
            HttpMethod.Post,
            $"https://graph.facebook.com/v21.0/{phoneNumberId}/messages");
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        req.Content = JsonContent.Create(new
        {
            messaging_product = "whatsapp",
            to = recipientPhone,
            type = "text",
            text = new { body = message }
        });

        var res = await httpClient.SendAsync(req, ct);
        if (!res.IsSuccessStatusCode)
        {
            var err = await res.Content.ReadAsStringAsync(ct);
            logger.LogWarning("WhatsApp Cloud API error ({Status}): {Error}", res.StatusCode, err);
            return new WhatsAppDispatchResult(false, "FAILED", recipientPhone, templateName, message);
        }

        return new WhatsAppDispatchResult(true, "SENT", recipientPhone, templateName, message);
    }
}
