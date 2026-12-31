using System.Net.Mime;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Jellyfin.Plugin.Bacheca.Models;
using Jellyfin.Plugin.Bacheca.Services;
using MediaBrowser.Common.Api;
using MediaBrowser.Controller.Entities;
using MediaBrowser.Controller.Library;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Bacheca.Api;

/// <summary>
/// API della Bacheca.
///   Utenti:  GET /Bacheca (solo gli annunci destinati all'utente), POST /Bacheca/{id}/Letto, POST /Bacheca/LeggiTutti
///   Admin:   GET /Bacheca/Admin, POST /Bacheca, DELETE /Bacheca/{id}, POST /Bacheca/{id}/Fissa,
///            GET /Bacheca/JfaGo, POST /Bacheca/JfaGo/Sync
///   Webhook: POST /Bacheca/Webhook/{seerr|maintainerr|generic}?key=CHIAVE
///   Script:  GET /Bacheca/client.js (campanella + traduzioni), GET /Bacheca/i18n.js (solo traduzioni)
/// </summary>
[ApiController]
[Route("Bacheca")]
public class BachecaController : ControllerBase
{
    private const string UserIdClaim = "Jellyfin-UserId";
    private const string DeviceIdClaim = "Jellyfin-DeviceId";

    private readonly AnnouncementStore _store;
    private readonly IAuthorizationService _authorization;
    private readonly JfaGoSync _jfaGo;
    private readonly WebClients _webClients;
    private readonly ILibraryManager _library;
    private readonly ILogger<BachecaController> _logger;

    public BachecaController(AnnouncementStore store, IAuthorizationService authorization, JfaGoSync jfaGo, WebClients webClients, ILibraryManager library, ILogger<BachecaController> logger)
    {
        _store = store;
        _authorization = authorization;
        _jfaGo = jfaGo;
        _webClients = webClients;
        _library = library;
        _logger = logger;
    }

    // ------------------------------------------------------------ Utenti

    /// <param name="tv">True dall'interfaccia web in modalità TV: lì gli avvisi a schermo servono comunque.</param>
    [HttpGet]
    [Authorize]
    [Produces(MediaTypeNames.Application.Json)]
    public async Task<ActionResult> GetMine([FromQuery] bool tv = false)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        if (!tv)
        {
            _webClients.Touch(User.Claims.FirstOrDefault(c => c.Type == DeviceIdClaim)?.Value);
        }

        var items = _store.GetForUser(userId, await IsAdminAsync().ConfigureAwait(false));
        return Ok(new { Items = items, Unread = items.Count(i => !i.Read) });
    }

    [HttpPost("{id:guid}/Letto")]
    [Authorize]
    public async Task<ActionResult> MarkRead([FromRoute] Guid id)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        _store.MarkRead(userId, await IsAdminAsync().ConfigureAwait(false), new[] { id });
        return NoContent();
    }

    [HttpPost("LeggiTutti")]
    [Authorize]
    public async Task<ActionResult> MarkAllRead()
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        _store.MarkAllRead(userId, await IsAdminAsync().ConfigureAwait(false));
        return NoContent();
    }

    // ------------------------------------------------------------- Admin

    [HttpGet("Admin")]
    [Authorize(Policy = Policies.RequiresElevation)]
    [Produces(MediaTypeNames.Application.Json)]
    public ActionResult GetAdmin()
    {
        return Ok(_store.GetAdminOverview());
    }

    [HttpPost]
    [Authorize(Policy = Policies.RequiresElevation)]
    public ActionResult Create([FromBody] NewAnnouncementRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Title) && string.IsNullOrWhiteSpace(request.Message))
        {
            return BadRequest("Write at least a title or a message.");
        }

        var announcement = new Announcement
        {
            Source = "manuale",
            Kind = "info",
            Title = (request.Title ?? string.Empty).Trim(), // se vuoto la web UI mostra "Avviso" tradotto
            Message = (request.Message ?? string.Empty).Trim(),
            Link = WebhookParser.SafeLink(request.Link),
            ImageUrl = WebhookParser.SafeUrl(request.ImageUrl),
            Pinned = request.Pinned,
            AdminOnly = request.AdminOnly,
            UserIds = (request.UserIds ?? new List<string>())
                .Select(s => Guid.TryParse(s, out var g) ? g : Guid.Empty)
                .Where(g => g != Guid.Empty)
                .Distinct()
                .ToList()
        };
        _store.Add(announcement);
        return Ok(announcement);
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = Policies.RequiresElevation)]
    public ActionResult Delete([FromRoute] Guid id)
    {
        return _store.Delete(id) ? NoContent() : NotFound();
    }

    [HttpPost("{id:guid}/Fissa")]
    [Authorize(Policy = Policies.RequiresElevation)]
    public ActionResult Pin([FromRoute] Guid id, [FromQuery] bool pinned = true)
    {
        return _store.SetPinned(id, pinned) ? NoContent() : NotFound();
    }

    [HttpGet("JfaGo")]
    [Authorize(Policy = Policies.RequiresElevation)]
    [Produces(MediaTypeNames.Application.Json)]
    public ActionResult GetJfaGoStatus()
    {
        return Ok(JfaGoStatus(_jfaGo.LastResult));
    }

    /// <summary>Legge subito le scadenze da jfa-go (pulsante "Controlla ora" della dashboard).</summary>
    [HttpPost("JfaGo/Sync")]
    [Authorize(Policy = Policies.RequiresElevation)]
    [Produces(MediaTypeNames.Application.Json)]
    public async Task<ActionResult> SyncJfaGo()
    {
        var result = await _jfaGo.RunAsync(HttpContext.RequestAborted).ConfigureAwait(false);
        return Ok(JfaGoStatus(result));
    }

    private object JfaGoStatus(Outcome o)
    {
        return new { Result = o.Text, ResultKey = o.Key, ResultArgs = o.Args, LastRun = _jfaGo.LastRun };
    }

    // ----------------------------------------------------------- Webhook

    // Nessun parametro nella firma: così ASP.NET non legge il corpo prima di noi
    // (succederebbe con richieste inviate come form invece che come JSON).
    [HttpPost("Webhook/{source}")]
    [AllowAnonymous]
    public async Task<ActionResult> Webhook()
    {
        var source = (RouteData.Values["source"] as string) ?? string.Empty;
        string? key = Request.Query["key"].FirstOrDefault();
        var config = Plugin.Instance?.Configuration;
        if (config is null)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable);
        }

        key ??= Request.Headers["X-Bacheca-Key"].FirstOrDefault();
        if (!KeyMatches(key, config.WebhookKey))
        {
            _logger.LogWarning("[Bacheca] Webhook {Source} rejected: wrong key", source);
            return Unauthorized("Invalid key");
        }

        source = source.ToLowerInvariant();
        string body;
        using (var reader = new StreamReader(Request.Body, Encoding.UTF8))
        {
            body = await reader.ReadToEndAsync().ConfigureAwait(false);
        }

        JsonDocument doc;
        try
        {
            doc = JsonDocument.Parse(string.IsNullOrWhiteSpace(body) ? "{}" : body);
        }
        catch (JsonException)
        {
            _store.LogWebhook(source, "?", new Outcome("badjson", "Invalid JSON"));
            return BadRequest("Invalid JSON");
        }

        using (doc)
        {
            WebhookParser.ParseResult result;
            switch (source)
            {
                case "seerr":
                case "jellyseerr":
                case "overseerr":
                    source = "seerr";
                    result = WebhookParser.ParseSeerr(doc.RootElement, config);
                    break;
                case "maintainerr":
                    result = WebhookParser.ParseMaintainerr(doc.RootElement, config, FindTitle);
                    break;
                case "generic":
                case "generico":
                    source = "generico";
                    result = WebhookParser.ParseGeneric(doc.RootElement);
                    break;
                default:
                    return NotFound("Unknown source: use seerr, maintainerr or generic");
            }

            var updated = result.Gone.Count == 0 ? 0 : _store.Retract(result.Gone, result.Collection);
            var created = 0;
            foreach (var a in result.Announcements)
            {
                if (_store.Add(a))
                {
                    created++;
                }
            }

            var outcome = result.Announcements.Count == 0
                ? updated > 0
                    ? new Outcome("updated", $"Announcements updated: {updated}", $"{updated}")
                    : result.Note ?? new Outcome("ignored", "Event ignored.")
                : created == 0
                    ? new Outcome("duplicate", "Duplicate, ignored.")
                    : new Outcome("created", $"Announcements created: {created}", $"{created}");
            _store.LogWebhook(source, result.Type, outcome);
            return Ok(new { Type = result.Type, Result = outcome.Text });
        }
    }

    // ------------------------------------------------------------ Script

    [HttpGet("client.js")]
    [AllowAnonymous]
    public ActionResult GetClientScript() => Script("i18n.js", "client.js");

    /// <summary>Solo le traduzioni, per la pagina della dashboard.</summary>
    [HttpGet("i18n.js")]
    [AllowAnonymous]
    public ActionResult GetTranslations() => Script("i18n.js");

    private ActionResult Script(params string[] files)
    {
        var text = new StringBuilder();
        foreach (var file in files)
        {
            using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream($"{typeof(Plugin).Namespace}.Web.{file}");
            if (stream is null)
            {
                return NotFound();
            }

            using var reader = new StreamReader(stream);
            text.Append(reader.ReadToEnd()).Append('\n');
        }

        Response.Headers["Cache-Control"] = "no-cache";
        return Content(text.ToString(), "application/javascript; charset=utf-8");
    }

    // ------------------------------------------------------------ Helper

    /// <summary>Titolo di un elemento della libreria; per stagioni ed episodi c'è davanti la serie.</summary>
    private string? FindTitle(Guid id)
    {
        var item = id == Guid.Empty ? null : _library.GetItemById(id);
        var series = (item as IHasSeries)?.SeriesName;
        return string.IsNullOrWhiteSpace(series) ? item?.Name : $"{series} - {item!.Name}";
    }

    private bool TryGetUserId(out Guid userId)
    {
        var value = User.Claims.FirstOrDefault(c => c.Type == UserIdClaim)?.Value;
        return Guid.TryParse(value, out userId) && userId != Guid.Empty;
    }

    /// <summary>Stessa regola delle API di amministrazione (policy RequiresElevation di Jellyfin).</summary>
    private async Task<bool> IsAdminAsync()
    {
        var result = await _authorization.AuthorizeAsync(User, Policies.RequiresElevation).ConfigureAwait(false);
        return result.Succeeded;
    }

    private static bool KeyMatches(string? provided, string expected)
    {
        if (string.IsNullOrEmpty(provided) || string.IsNullOrEmpty(expected))
        {
            return false;
        }

        if (provided.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            provided = provided[7..];
        }

        var a = Encoding.UTF8.GetBytes(provided.Trim());
        var b = Encoding.UTF8.GetBytes(expected);
        return a.Length == b.Length && CryptographicOperations.FixedTimeEquals(a, b);
    }
}
