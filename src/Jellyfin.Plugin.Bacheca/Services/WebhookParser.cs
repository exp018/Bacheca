using System.Text.Json;
using System.Text.RegularExpressions;
using Jellyfin.Plugin.Bacheca.Configuration;
using Jellyfin.Plugin.Bacheca.Models;

namespace Jellyfin.Plugin.Bacheca.Services;

/// <summary>
/// Trasforma i webhook di Seerr e Maintainerr in annunci (il testo viene tradotto dalla web UI, vedi Web/i18n.js).
/// </summary>
public static class WebhookParser
{
    public sealed record ParseResult(string Type, List<Announcement> Announcements, Outcome? Note = null)
    {
        /// <summary>Titoli non più in eliminazione, da togliere dagli avvisi già pubblicati.</summary>
        public IReadOnlyCollection<AnnouncedItem> Gone { get; init; } = Array.Empty<AnnouncedItem>();

        public string? Collection { get; init; }
    }

    private static readonly Outcome TestOk = new("test", "Test received successfully: no announcement created.");
    private static readonly Outcome Disabled = new("disabled", "Event disabled in the settings.");

    // ---------------------------------------------------------------- Seerr

    public static ParseResult ParseSeerr(JsonElement root, PluginConfiguration config)
    {
        var type = (Str(root, "notification_type") ?? string.Empty).Trim().ToUpperInvariant();
        var subject = Str(root, "subject") ?? string.Empty;
        var eventName = Str(root, "event") ?? string.Empty;

        if (type.Length == 0 && eventName.Contains("Available", StringComparison.OrdinalIgnoreCase))
        {
            type = "MEDIA_AVAILABLE";
        }

        if (type == "TEST_NOTIFICATION")
        {
            return new ParseResult(type, new(), TestOk);
        }

        if (type != "MEDIA_AVAILABLE")
        {
            return new ParseResult(type, new(), new Outcome("ignored", "Event ignored."));
        }

        if (!config.SeerrMediaAvailable)
        {
            return new ParseResult(type, new(), Disabled);
        }

        var mediaType = string.Empty;
        if (TryProp(root, "media", out var media) && media.ValueKind == JsonValueKind.Object)
        {
            mediaType = (Str(media, "media_type") ?? string.Empty).ToLowerInvariant();
        }

        var isTv = mediaType == "tv" || eventName.Contains("Series", StringComparison.OrdinalIgnoreCase);
        var title = subject.Trim();
        var announcement = AutoText.Create("seerr", "aggiunto", new AutoContent
        {
            Key = isTv ? "tv" : "movie",
            Titles = title.Length > 0 ? new() { title } : new(),
            Count = 1,
            Seasons = isTv ? ExtraValue(root, "Requested Seasons") : null
        });
        announcement.ImageUrl = SafeUrl(Str(root, "image"));
        announcement.Link = title.Length > 0 ? "#/search?query=" + Uri.EscapeDataString(StripYear(title)) : null;

        return new ParseResult(type, new() { announcement });
    }

    // ---------------------------------------------------------- Maintainerr

    /// <param name="findTitle">Titolo di un elemento della libreria dal suo id: Maintainerr spesso manda solo quello.</param>
    public static ParseResult ParseMaintainerr(JsonElement root, PluginConfiguration config, Func<Guid, string?> findTitle)
    {
        var type = (Str(root, "notification_type") ?? string.Empty).Trim().ToUpperInvariant();
        var subject = Str(root, "subject") ?? string.Empty;

        if (type.Length == 0)
        {
            type = subject switch
            {
                "Media Added to Collection" => "MEDIA_ADDED_TO_COLLECTION",
                "Media Removed from Collection" => "MEDIA_REMOVED_FROM_COLLECTION",
                "Media About to be Handled" => "MEDIA_ABOUT_TO_BE_HANDLED",
                "Media Handled" => "MEDIA_HANDLED",
                "Test Notification" => "TEST_NOTIFICATION",
                _ => subject
            };
        }

        if (type == "TEST_NOTIFICATION")
        {
            return new ParseResult(type, new(), TestOk);
        }

        var enabled = type switch
        {
            "MEDIA_ADDED_TO_COLLECTION" => config.MaintainerrAddedToCollection,
            "MEDIA_ABOUT_TO_BE_HANDLED" => config.MaintainerrAboutToBeHandled,
            "MEDIA_HANDLED" => config.MaintainerrHandled,
            "MEDIA_REMOVED_FROM_COLLECTION" => config.MaintainerrRemovedFromCollection,
            _ => (bool?)null
        };

        if (enabled is null)
        {
            return new ParseResult(type, new(), new Outcome("ignored", "Event ignored."));
        }

        var collection = Str(root, "collectionName")?.Trim();
        int.TryParse(Str(root, "dayAmount"), out var days);
        var items = ReadMaintainerrItems(root, findTitle);
        var titles = items.Select(i => i.Title).OfType<string>().ToList();
        if (titles.Count == 0)
        {
            titles = TitlesFromMessage(Str(root, "message") ?? string.Empty, collection);
            if (items.Count == 0 || items.Count == titles.Count)
            {
                items = titles.Select((t, i) => new AnnouncedItem(items.ElementAtOrDefault(i)?.Id, t)).ToList();
            }
        }

        // Gli avvisi già pubblicati si aggiornano anche se questo evento non ne crea di nuovi.
        var gone = type is "MEDIA_HANDLED" or "MEDIA_REMOVED_FROM_COLLECTION" ? items : new();
        ParseResult Result(List<Announcement> announcements, Outcome? note = null) =>
            new(type, announcements, note) { Gone = gone, Collection = collection };

        if (enabled == false)
        {
            return Result(new(), Disabled);
        }

        if (titles.Count == 0)
        {
            return Result(new(), new Outcome("notitle", "No title found in the webhook."));
        }

        var count = Math.Max(items.Count, titles.Count);
        var (key, kind) = type switch
        {
            "MEDIA_ADDED_TO_COLLECTION" => ("added", "eliminazione"),
            "MEDIA_ABOUT_TO_BE_HANDLED" => ("soon", "promemoria"),
            "MEDIA_HANDLED" => ("handled", "rimosso"),
            _ => ("kept", "salvato") // MEDIA_REMOVED_FROM_COLLECTION
        };
        var announcement = AutoText.Create("maintainerr", kind, new AutoContent
        {
            Key = key,
            Titles = titles.Take(AutoContent.MaxTitles).ToList(),
            Count = count,
            Days = Math.Max(0, days),
            Collection = string.IsNullOrEmpty(collection) ? null : collection
        });

        announcement.Items = items;
        if (type != "MEDIA_HANDLED")
        {
            announcement.ShowItem();
        }

        return Result(new() { announcement });
    }

    // ------------------------------------------------------------- Generico

    /// <summary>Webhook generico: {"title": "...", "message": "...", "link": "...", "image": "..."}</summary>
    public static ParseResult ParseGeneric(JsonElement root)
    {
        var title = Str(root, "title") ?? Str(root, "subject");
        var message = Str(root, "message") ?? Str(root, "text") ?? string.Empty;
        if (string.IsNullOrWhiteSpace(title) && string.IsNullOrWhiteSpace(message))
        {
            return new ParseResult("GENERIC", new(), new Outcome("needtext", "At least \"title\" or \"message\" is required."));
        }

        var announcement = new Announcement
        {
            Source = "generico",
            Kind = "info",
            Title = (title ?? string.Empty).Trim(), // se vuoto la web UI mostra "Avviso" tradotto
            Message = message.Trim(),
            Link = SafeLink(Str(root, "link")),
            ImageUrl = SafeUrl(Str(root, "image"))
        };
        return new ParseResult("GENERIC", new() { announcement });
    }

    // -------------------------------------------------------------- Helper

    /// <summary>
    /// Titoli presi dal testo di Maintainerr: righe "* Titolo" se sono più di uno, altrimenti 'Titolo' tra apici.
    /// Tra apici c'è anche il nome della collezione (con più titoli c'è solo quello): non è un titolo.
    /// </summary>
    private static List<string> TitlesFromMessage(string message, string? collection)
    {
        var found = Regex.Matches(message, @"^\* (.+?)\s*$", RegexOptions.Multiline).Select(m => m.Groups[1].Value).ToList();
        if (found.Count == 0)
        {
            found = Regex.Matches(message, @"(?<!\w)'(.+?)'(?!\w)")
                .Select(m => m.Groups[1].Value)
                .Where(t => !string.Equals(t.Trim(), collection?.Trim(), StringComparison.OrdinalIgnoreCase))
                .Take(1)
                .ToList();
        }

        return found
            .Select(t => Regex.Replace(t, @"\s*\(requested by .*\)$", string.Empty).Trim())
            .Where(t => t.Length > 0 && !t.StartsWith('{') && !Regex.IsMatch(t, @"^\d+ items? that no longer exists? in the media server$"))
            .ToList();
    }

    private static List<AnnouncedItem> ReadMaintainerrItems(JsonElement root, Func<Guid, string?> findTitle)
    {
        var result = new List<AnnouncedItem>();
        if (!TryProp(root, "mediaItems", out var el))
        {
            return result;
        }

        JsonElement array = el;
        JsonDocument? doc = null;
        try
        {
            if (el.ValueKind == JsonValueKind.String)
            {
                var raw = el.GetString();
                if (string.IsNullOrWhiteSpace(raw))
                {
                    return result;
                }

                doc = JsonDocument.Parse(raw);
                array = doc.RootElement;
            }

            if (array.ValueKind != JsonValueKind.Array)
            {
                return result;
            }

            foreach (var item in array.EnumerateArray())
            {
                if (item.ValueKind != JsonValueKind.Object)
                {
                    continue;
                }

                var id = Str(item, "mediaServerId");
                var title = Str(item, "title");
                if (string.IsNullOrWhiteSpace(title))
                {
                    title = Guid.TryParse(id, out var itemId) ? findTitle(itemId) : null;
                }

                // Senza titolo resta nel conteggio ("e altri N").
                result.Add(new AnnouncedItem(id, string.IsNullOrWhiteSpace(title) ? null : title.Trim()));
            }
        }
        catch (JsonException)
        {
            // payload non standard: si userà il fallback sul messaggio
        }
        finally
        {
            doc?.Dispose();
        }

        return result;
    }

    private static string StripYear(string title)
    {
        return Regex.Replace(title, @"\s*\(\d{4}\)\s*$", string.Empty).Trim();
    }

    private static string? ExtraValue(JsonElement root, string name)
    {
        if (!TryProp(root, "extra", out var extra) || extra.ValueKind != JsonValueKind.Array)
        {
            return null;
        }

        foreach (var e in extra.EnumerateArray())
        {
            if (e.ValueKind == JsonValueKind.Object
                && string.Equals(Str(e, "name"), name, StringComparison.OrdinalIgnoreCase))
            {
                return Str(e, "value");
            }
        }

        return null;
    }

    internal static string? SafeUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url))
        {
            return null;
        }

        url = url.Trim();
        return url.StartsWith("https://", StringComparison.OrdinalIgnoreCase)
               || url.StartsWith("http://", StringComparison.OrdinalIgnoreCase)
            ? url
            : null;
    }

    internal static string? SafeLink(string? link)
    {
        if (string.IsNullOrWhiteSpace(link))
        {
            return null;
        }

        link = link.Trim();
        return link.StartsWith("#/", StringComparison.Ordinal) ? link : SafeUrl(link);
    }

    private static bool TryProp(JsonElement obj, string name, out JsonElement value)
    {
        value = default;
        if (obj.ValueKind != JsonValueKind.Object)
        {
            return false;
        }

        foreach (var p in obj.EnumerateObject())
        {
            if (string.Equals(p.Name, name, StringComparison.OrdinalIgnoreCase))
            {
                value = p.Value;
                return true;
            }
        }

        return false;
    }

    private static string? Str(JsonElement obj, string name)
    {
        if (!TryProp(obj, name, out var v))
        {
            return null;
        }

        return v.ValueKind switch
        {
            JsonValueKind.String => v.GetString(),
            JsonValueKind.Number => v.GetRawText(),
            JsonValueKind.True => "true",
            JsonValueKind.False => "false",
            _ => null
        };
    }
}
