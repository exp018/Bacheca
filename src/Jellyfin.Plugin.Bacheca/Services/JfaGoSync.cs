using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Jellyfin.Plugin.Bacheca.Configuration;
using Jellyfin.Plugin.Bacheca.Models;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Bacheca.Services;

/// <summary>
/// Legge periodicamente gli utenti da jfa-go e crea, per chi ha l'account in scadenza,
/// un avviso visibile solo a lui. jfa-go non ha webhook per le scadenze, quindi lo interroghiamo noi:
///   GET {url}/token/login  (Basic utente:password) → {"token": "..."}
///   GET {url}/users        (Bearer token)          → {"users": [{"id", "name", "expiry", "disabled", ...}]}
/// </summary>
public class JfaGoSync : BackgroundService
{
    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(30) };

    private readonly AnnouncementStore _store;
    private readonly ILogger<JfaGoSync> _logger;
    private readonly SemaphoreSlim _running = new(1, 1);

    public JfaGoSync(AnnouncementStore store, ILogger<JfaGoSync> logger)
    {
        _store = store;
        _logger = logger;
    }

    /// <summary>Esito dell'ultima lettura, mostrato nella dashboard.</summary>
    public Outcome LastResult { get; private set; } = new("never", "Never run");

    public DateTime? LastRun { get; private set; }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // Lasciamo finire l'avvio di Jellyfin.
        await Delay(TimeSpan.FromMinutes(1), stoppingToken).ConfigureAwait(false);

        while (!stoppingToken.IsCancellationRequested)
        {
            var config = Plugin.Instance?.Configuration;
            if (config is { JfaGoEnabled: true })
            {
                await RunAsync(stoppingToken).ConfigureAwait(false);
            }

            var minutes = Math.Clamp(config?.JfaGoIntervalMinutes ?? 60, 5, 24 * 60);
            await Delay(TimeSpan.FromMinutes(minutes), stoppingToken).ConfigureAwait(false);
        }
    }

    /// <summary>Esegue subito una lettura (anche dalla dashboard). Ritorna l'esito.</summary>
    public async Task<Outcome> RunAsync(CancellationToken cancellationToken)
    {
        var config = Plugin.Instance?.Configuration;
        if (config is null)
        {
            return new Outcome("error", "Error: plugin not ready", "plugin not ready");
        }

        await _running.WaitAsync(cancellationToken).ConfigureAwait(false);
        try
        {
            LastResult = await SyncAsync(config, cancellationToken).ConfigureAwait(false);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "[Bacheca] Reading from jfa-go failed");
            LastResult = new Outcome("error", "Error: " + ex.Message, ex.Message);
        }
        finally
        {
            LastRun = DateTime.UtcNow;
            _running.Release();
        }

        return LastResult;
    }

    private async Task<Outcome> SyncAsync(PluginConfiguration config, CancellationToken ct)
    {
        var baseUrl = (config.JfaGoUrl ?? string.Empty).Trim().TrimEnd('/');
        if (!Uri.TryCreate(baseUrl, UriKind.Absolute, out var baseUri) || (baseUri.Scheme != "http" && baseUri.Scheme != "https"))
        {
            return new Outcome("jfaurl", "Error: invalid jfa-go address");
        }

        if (string.IsNullOrEmpty(config.JfaGoUsername) || string.IsNullOrEmpty(config.JfaGoPassword))
        {
            return new Outcome("jfacred", "Error: missing jfa-go username or password");
        }

        // 1. Token
        string token;
        using (var login = new HttpRequestMessage(HttpMethod.Get, baseUrl + "/token/login"))
        {
            var basic = Convert.ToBase64String(Encoding.UTF8.GetBytes(config.JfaGoUsername + ":" + config.JfaGoPassword));
            login.Headers.Authorization = new AuthenticationHeaderValue("Basic", basic);
            using var resp = await Http.SendAsync(login, ct).ConfigureAwait(false);
            if (resp.StatusCode == System.Net.HttpStatusCode.Unauthorized)
            {
                return new Outcome("jfadenied", "Error: jfa-go rejected the username/password");
            }

            resp.EnsureSuccessStatusCode();
            using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync(ct).ConfigureAwait(false));
            token = doc.RootElement.TryGetProperty("token", out var t) ? t.GetString() ?? string.Empty : string.Empty;
            if (token.Length == 0)
            {
                return new Outcome("jfatoken", "Error: jfa-go did not return a token");
            }
        }

        // 2. Utenti
        string body;
        using (var req = new HttpRequestMessage(HttpMethod.Get, baseUrl + "/users"))
        {
            req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            using var resp = await Http.SendAsync(req, ct).ConfigureAwait(false);
            resp.EnsureSuccessStatusCode();
            body = await resp.Content.ReadAsStringAsync(ct).ConfigureAwait(false);
        }

        var users = ParseUsers(body);
        var thresholds = ParseThresholds(config.JfaGoReminderDays);
        var now = DateTimeOffset.UtcNow;
        var active = new Dictionary<Guid, long>();
        var reminders = new List<JfaGoReminder>();

        foreach (var u in users)
        {
            if (u.Disabled || u.Expiry <= 0)
            {
                continue;
            }

            var expiry = DateTimeOffset.FromUnixTimeSeconds(u.Expiry);
            if (expiry <= now)
            {
                continue;
            }

            active[u.Id] = u.Expiry;
            var daysLeft = (int)Math.Ceiling((expiry - now).TotalDays);
            // La soglia più stretta che contiene i giorni rimasti (con 7,3,1 e 5 giorni rimasti → 7).
            var threshold = thresholds.Where(t => t >= daysLeft).DefaultIfEmpty(-1).Min();
            if (threshold < 0)
            {
                continue;
            }

            reminders.Add(new JfaGoReminder(u.Id, u.Expiry, threshold, BuildAnnouncement(u, config)));
        }

        var (created, removed) = _store.SyncJfaGo(reminders, active);
        return new Outcome(
            "jfaok",
            $"OK: {users.Count} users, {active.Count} with an expiry date, {created} new reminders, {removed} removed",
            $"{users.Count}",
            $"{active.Count}",
            $"{created}",
            $"{removed}");
    }

    private static Announcement BuildAnnouncement(JfaGoUser user, PluginConfiguration config)
    {
        // Giorni mancanti e data li calcola la web UI, nella lingua e nel fuso orario dell'utente.
        var announcement = AutoText.Create("jfago", "scadenza", new AutoContent { Key = "expiry", Expiry = user.Expiry });
        announcement.Link = WebhookParser.SafeLink(config.JfaGoLink);
        announcement.Pinned = true;
        announcement.UserIds = new List<Guid> { user.Id };
        return announcement;
    }

    internal static List<JfaGoUser> ParseUsers(string json)
    {
        var result = new List<JfaGoUser>();
        using var doc = JsonDocument.Parse(json);
        var root = doc.RootElement;
        var list = root.ValueKind == JsonValueKind.Array ? root
            : root.TryGetProperty("users", out var u) ? u : default;
        if (list.ValueKind != JsonValueKind.Array)
        {
            return result;
        }

        foreach (var item in list.EnumerateArray())
        {
            if (item.ValueKind != JsonValueKind.Object
                || !item.TryGetProperty("id", out var idEl)
                || !Guid.TryParse(idEl.GetString(), out var id))
            {
                continue;
            }

            long expiry = 0;
            if (item.TryGetProperty("expiry", out var e) && e.ValueKind == JsonValueKind.Number)
            {
                e.TryGetInt64(out expiry);
            }

            var disabled = item.TryGetProperty("disabled", out var d) && d.ValueKind == JsonValueKind.True;
            var name = item.TryGetProperty("name", out var n) ? n.GetString() ?? string.Empty : string.Empty;
            result.Add(new JfaGoUser(id, name, expiry, disabled));
        }

        return result;
    }

    internal static List<int> ParseThresholds(string? value)
    {
        var list = (value ?? string.Empty)
            .Split(new[] { ',', ';', ' ' }, StringSplitOptions.RemoveEmptyEntries)
            .Select(s => int.TryParse(s, out var n) ? n : 0)
            .Where(n => n is > 0 and <= 365)
            .Distinct()
            .ToList();
        return list.Count > 0 ? list : new List<int> { 7, 3, 1 };
    }

    private static async Task Delay(TimeSpan delay, CancellationToken ct)
    {
        try
        {
            await Task.Delay(delay, ct).ConfigureAwait(false);
        }
        catch (OperationCanceledException)
        {
        }
    }

    internal record JfaGoUser(Guid Id, string Name, long Expiry, bool Disabled);
}
