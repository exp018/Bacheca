using System.Text.Json;
using Jellyfin.Plugin.Bacheca.Models;
using MediaBrowser.Common.Configuration;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Bacheca.Services;

/// <summary>
/// Salva annunci e stato "letto" in un file JSON accanto alla configurazione del plugin.
/// </summary>
public class AnnouncementStore
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true,
        PropertyNameCaseInsensitive = true
    };

    private readonly object _lock = new();
    private readonly string _filePath;
    private readonly ILogger<AnnouncementStore> _logger;
    private StoreData? _data;

    public AnnouncementStore(IApplicationPaths paths, ILogger<AnnouncementStore> logger)
    {
        _logger = logger;
        _filePath = Path.Combine(paths.PluginConfigurationsPath, "Bacheca.data.json");
    }

    private StoreData Data
    {
        get
        {
            if (_data is not null)
            {
                return _data;
            }

            try
            {
                if (File.Exists(_filePath))
                {
                    _data = JsonSerializer.Deserialize<StoreData>(File.ReadAllText(_filePath), JsonOptions);
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "[Bacheca] Cannot read {Path}, starting empty", _filePath);
            }

            _data ??= new StoreData();
            return _data;
        }
    }

    private void Save()
    {
        try
        {
            var tmp = _filePath + ".tmp";
            File.WriteAllText(tmp, JsonSerializer.Serialize(Data, JsonOptions));
            File.Move(tmp, _filePath, true);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "[Bacheca] Cannot save {Path}", _filePath);
        }
    }

    private void Prune()
    {
        var config = Plugin.Instance?.Configuration;
        var days = Math.Max(1, config?.RetentionDays ?? 60);
        var max = Math.Max(10, config?.MaxAnnouncements ?? 200);
        var limit = DateTime.UtcNow.AddDays(-days);

        // Un giorno di margine dopo la data di eliminazione: Maintainerr lavora a orari fissi.
        Data.Announcements.RemoveAll(a => !a.Pinned && (a.CreatedAt < limit || a.DaysLeft() < -1));

        if (Data.Announcements.Count > max)
        {
            var toRemove = Data.Announcements
                .Where(a => !a.Pinned)
                .OrderBy(a => a.CreatedAt)
                .Take(Data.Announcements.Count - max)
                .Select(a => a.Id)
                .ToHashSet();
            Data.Announcements.RemoveAll(a => toRemove.Contains(a.Id));
        }

        var existing = Data.Announcements.Select(a => a.Id).ToHashSet();
        foreach (var set in Data.ReadBy.Values)
        {
            set.RemoveWhere(id => !existing.Contains(id));
        }
    }

    /// <summary>Aggiunge un annuncio. Ritorna false se un annuncio identico è arrivato nelle ultime 12 ore.</summary>
    public bool Add(Announcement announcement)
    {
        lock (_lock)
        {
            var since = DateTime.UtcNow.AddHours(-12);
            var duplicate = Data.Announcements.Any(a =>
                a.Source != "manuale"
                && a.Source == announcement.Source
                && a.Kind == announcement.Kind
                && a.Message == announcement.Message
                && a.CreatedAt > since);
            if (duplicate)
            {
                return false;
            }

            if (announcement is { Auto.Key: "added", Items: not null })
            {
                RetractItems(announcement.Items, announcement.Auto.Collection); // tornati in eliminazione: vale la data nuova
            }

            Data.Announcements.Add(announcement);
            Prune();
            Save();
            _logger.LogInformation("[Bacheca] New announcement ({Source}): {Title}", announcement.Source, announcement.Title);
            return true;
        }
    }

    /// <summary>
    /// Toglie dagli avvisi di eliminazione i titoli salvati o già eliminati; un avviso rimasto senza titoli sparisce.
    /// Ritorna quanti avvisi sono cambiati.
    /// </summary>
    public int Retract(IReadOnlyCollection<AnnouncedItem> gone, string? collection = null)
    {
        lock (_lock)
        {
            var changed = RetractItems(gone, collection);
            if (changed > 0)
            {
                Prune();
                Save();
                _logger.LogInformation("[Bacheca] Deletion announcements updated: {Count}", changed);
            }

            return changed;
        }
    }

    private int RetractItems(IReadOnlyCollection<AnnouncedItem> gone, string? collection)
    {
        var changed = 0;
        foreach (var a in Data.Announcements.Where(a => a.Auto is { Key: "added" or "soon" }).ToList())
        {
            var auto = a.Auto!;
            // "Ultimi giorni" arriva senza collezione: lì basta il titolo.
            if (!string.IsNullOrEmpty(collection) && !string.IsNullOrEmpty(auto.Collection) && collection != auto.Collection)
            {
                continue;
            }

            // Prima della 1.4 c'erano solo i nomi, e l'id nel link se il titolo era uno.
            var items = a.Items ?? auto.Titles.Select(t => new AnnouncedItem(
                auto.Titles.Count == 1 && a.Link?.StartsWith(Announcement.LinkPrefix, StringComparison.Ordinal) == true
                    ? a.Link[Announcement.LinkPrefix.Length..]
                    : null,
                t)).ToList();
            var left = items.Where(i => !gone.Any(g => IsSame(i, g))).ToList();
            if (left.Count == items.Count)
            {
                continue;
            }

            changed++;
            var titles = left.Select(i => i.Title).OfType<string>().Take(AutoContent.MaxTitles).ToList();
            if (titles.Count == 0)
            {
                Data.Announcements.Remove(a);
                continue;
            }

            // Oggetto nuovo: quello vecchio può essere in uso in una risposta.
            a.Items = left;
            a.Auto = new AutoContent
            {
                Key = auto.Key,
                Titles = titles,
                Count = left.Count + Math.Max(0, auto.Count - items.Count),
                Days = auto.Days,
                Collection = auto.Collection
            };
            (a.Title, a.Message) = AutoText.English(a.Auto);
            a.ShowItem();
        }

        return changed;
    }

    private static bool IsSame(AnnouncedItem a, AnnouncedItem b)
    {
        return Guid.TryParse(a.Id, out var idA) && Guid.TryParse(b.Id, out var idB)
            ? idA == idB
            : !string.IsNullOrEmpty(a.Title) && string.Equals(a.Title, b.Title, StringComparison.OrdinalIgnoreCase);
    }

    public bool Delete(Guid id)
    {
        lock (_lock)
        {
            var removed = Data.Announcements.RemoveAll(a => a.Id == id) > 0;
            if (removed)
            {
                Prune();
                Save();
            }

            return removed;
        }
    }

    public bool SetPinned(Guid id, bool pinned)
    {
        lock (_lock)
        {
            var item = Data.Announcements.FirstOrDefault(a => a.Id == id);
            if (item is null)
            {
                return false;
            }

            item.Pinned = pinned;
            Save();
            return true;
        }
    }

    public List<AnnouncementView> GetForUser(Guid userId, bool isAdmin)
    {
        lock (_lock)
        {
            Prune();
            Data.ReadBy.TryGetValue(userId.ToString("N"), out var read);
            return Data.Announcements
                .Where(a => a.IsVisibleTo(userId, isAdmin))
                .OrderByDescending(a => a.Pinned)
                .ThenByDescending(a => a.CreatedAt)
                .Select(a => ToView(a, read?.Contains(a.Id) ?? false))
                .ToList();
        }
    }

    public void MarkRead(Guid userId, bool isAdmin, IEnumerable<Guid> ids)
    {
        lock (_lock)
        {
            var key = userId.ToString("N");
            if (!Data.ReadBy.TryGetValue(key, out var set))
            {
                set = new HashSet<Guid>();
                Data.ReadBy[key] = set;
            }

            var existing = Data.Announcements
                .Where(a => a.IsVisibleTo(userId, isAdmin))
                .Select(a => a.Id)
                .ToHashSet();
            foreach (var id in ids)
            {
                if (existing.Contains(id))
                {
                    set.Add(id);
                }
            }

            Save();
        }
    }

    public void MarkAllRead(Guid userId, bool isAdmin)
    {
        lock (_lock)
        {
            Data.ReadBy[userId.ToString("N")] = Data.Announcements
                .Where(a => a.IsVisibleTo(userId, isAdmin))
                .Select(a => a.Id)
                .ToHashSet();
            Save();
        }
    }

    /// <summary>Elenco per la dashboard: annunci con il numero di utenti che li hanno letti.</summary>
    public object GetAdminOverview()
    {
        lock (_lock)
        {
            Prune();
            var items = Data.Announcements
                .OrderByDescending(a => a.Pinned)
                .ThenByDescending(a => a.CreatedAt)
                .Select(a => new
                {
                    a.Id,
                    a.Title,
                    a.Message,
                    a.Link,
                    a.ImageUrl,
                    a.Source,
                    a.Kind,
                    a.Pinned,
                    a.AdminOnly,
                    a.UserIds,
                    a.CreatedAt,
                    a.Auto,
                    ReadCount = Data.ReadBy.Values.Count(s => s.Contains(a.Id))
                })
                .ToList();

            return new
            {
                Items = items,
                LastWebhooks = Data.LastWebhooks.Values.OrderByDescending(w => w.ReceivedAt).ToList()
            };
        }
    }

    /// <summary>
    /// Applica il risultato di una lettura da jfa-go.
    /// activeExpiries: per ogni utente attivo con scadenza, la scadenza attuale (unix).
    /// Toglie gli avvisi di chi ha rinnovato/non ha più scadenza e aggiunge i promemoria nuovi.
    /// </summary>
    public (int Created, int Removed) SyncJfaGo(IReadOnlyList<JfaGoReminder> reminders, IReadOnlyDictionary<Guid, long> activeExpiries)
    {
        lock (_lock)
        {
            static string Tag(Guid user, long expiry) => $"jfago:{user:N}:{expiry}";
            var current = activeExpiries.Select(kv => Tag(kv.Key, kv.Value)).ToHashSet();

            // Avvisi non più validi (rinnovo, scadenza tolta, account disattivato o eliminato).
            var removed = Data.Announcements.RemoveAll(a => a.Source == "jfago" && (a.Tag is null || !current.Contains(a.Tag)));
            Data.JfaGoSent.RemoveWhere(k => !current.Contains("jfago:" + k[..k.LastIndexOf(':')]));

            var created = 0;
            foreach (var r in reminders)
            {
                var key = $"{r.UserId:N}:{r.Expiry}:{r.Threshold}";
                if (!Data.JfaGoSent.Add(key))
                {
                    continue;
                }

                // Un solo avviso per utente: il nuovo sostituisce quello precedente.
                var tag = Tag(r.UserId, r.Expiry);
                removed += Data.Announcements.RemoveAll(a => a.Source == "jfago" && a.Tag == tag);
                r.Announcement.Tag = tag;
                Data.Announcements.Add(r.Announcement);
                created++;
                _logger.LogInformation("[Bacheca] jfa-go expiry reminder for user {User}: {Title}", r.UserId, r.Announcement.Title);
            }

            if (created > 0 || removed > 0)
            {
                Prune();
                Save();
            }

            return (created, removed);
        }
    }

    /// <summary>
    /// Annunci non letti da mostrare ora su una TV, o null. Ognuno compare due volte al massimo: quando arriva
    /// (o alla prima apertura dell'app) e all'apertura successiva, perché l'avviso dura pochi secondi.
    /// </summary>
    public TvBatch? GetTvBatch(Guid userId, bool isAdmin, string deviceId, bool justOpened)
    {
        lock (_lock)
        {
            var now = DateTime.UtcNow;
            // Una TV mai vista non deve mostrare tutto l'archivio.
            var mark = Data.TvMarks.GetValueOrDefault(TvKey(userId, deviceId)) ?? new TvMark { Newest = now.AddDays(-7) };
            if (!justOpened && now - mark.ShownAt < TimeSpan.FromMinutes(10))
            {
                return null; // Tanti titoli aggiunti di fila diventano un solo avviso.
            }

            var repeating = justOpened && mark.RepeatFrom is not null && now - mark.ShownAt >= TimeSpan.FromMinutes(30);
            var from = repeating ? mark.RepeatFrom!.Value : mark.Newest;
            Data.ReadBy.TryGetValue(userId.ToString("N"), out var read);
            var items = Data.Announcements
                .Where(a => a.CreatedAt > from && a.IsVisibleTo(userId, isAdmin) && !(read?.Contains(a.Id) ?? false))
                .OrderByDescending(a => a.CreatedAt)
                .ToList();
            if (items.Count == 0)
            {
                return null;
            }

            var hasNew = items[0].CreatedAt > mark.Newest;
            return new TvBatch(items, new TvMark
            {
                Newest = hasNew ? items[0].CreatedAt : mark.Newest,
                RepeatFrom = !hasNew ? null : repeating ? mark.Newest : mark.RepeatFrom ?? mark.Newest,
                ShownAt = now
            });
        }
    }

    public void SaveTvMark(Guid userId, string deviceId, TvMark mark)
    {
        lock (_lock)
        {
            Data.TvMarks[TvKey(userId, deviceId)] = mark;
            var limit = DateTime.UtcNow.AddDays(-180);
            foreach (var old in Data.TvMarks.Where(m => m.Value.ShownAt < limit).Select(m => m.Key).ToList())
            {
                Data.TvMarks.Remove(old);
            }

            Save();
        }
    }

    private static string TvKey(Guid userId, string deviceId) => $"{userId:N}:{deviceId}";

    public void LogWebhook(string source, string type, Outcome result)
    {
        lock (_lock)
        {
            Data.LastWebhooks[source] = new WebhookLog
            {
                Source = source,
                Type = type,
                Result = result.Text,
                ResultKey = result.Key,
                ResultArgs = result.Args,
                ReceivedAt = DateTime.UtcNow
            };
            Save();
        }
    }

    private static AnnouncementView ToView(Announcement a, bool read)
    {
        return new AnnouncementView
        {
            Id = a.Id,
            Title = a.Title,
            Message = a.Message,
            Link = a.Link,
            ImageUrl = a.ImageUrl,
            Source = a.Source,
            Kind = a.Kind,
            Pinned = a.Pinned,
            CreatedAt = a.CreatedAt,
            Auto = a.Auto,
            Read = read
        };
    }
}
