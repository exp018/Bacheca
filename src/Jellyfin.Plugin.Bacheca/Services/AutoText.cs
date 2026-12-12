using System.Globalization;
using Jellyfin.Plugin.Bacheca.Models;

namespace Jellyfin.Plugin.Bacheca.Services;

/// <summary>
/// Testo in inglese degli annunci automatici: serve per i log, per chi usa le API e come riserva.
/// Le traduzioni mostrate agli utenti sono in Web/i18n.js, scelte in base alla lingua di Jellyfin.
/// </summary>
public static class AutoText
{
    /// <summary>Crea un annuncio automatico con i dati da tradurre e il testo inglese.</summary>
    public static Announcement Create(string source, string kind, AutoContent auto)
    {
        var (title, message) = English(auto);
        return new Announcement { Source = source, Kind = kind, Title = title, Message = message, Auto = auto };
    }

    public static (string Title, string Message) English(AutoContent a)
    {
        var single = a.Count <= 1;
        var names = string.Join(", ", a.Titles.Select(t => $"“{t}”"));
        if (names.Length == 0)
        {
            names = "A new title";
        }

        if (a.Count > a.Titles.Count && a.Titles.Count > 0)
        {
            names += $" and {a.Count - a.Titles.Count} more";
        }

        var collection = string.IsNullOrWhiteSpace(a.Collection) ? string.Empty : $" “{a.Collection}”";
        var days = a.Days == 1 ? "in 1 day" : $"in {a.Days} days";
        switch (a.Key)
        {
            case "movie":
                return ("🎬 New movie available", $"{names} has just been added to the library.");
            case "tv":
                return ("📺 New show available", $"{names} has just been added to the library."
                    + (string.IsNullOrWhiteSpace(a.Seasons) ? string.Empty : $" Seasons: {a.Seasons}."));
            case "added":
                return ("🗑️ Leaving soon", (single
                        ? $"{names} has been added to the collection{collection}."
                        : $"{a.Count} titles have been added to the collection{collection}: {names}.")
                    + (a.Days > 0 ? (single ? $" It will be removed {days}." : $" They will be removed {days}.") : string.Empty));
            case "soon":
                var when = a.Days > 0 ? days : "soon";
                return ("⏰ Last days to watch", single
                    ? $"{names} will be removed {when}. Watch it while you can!"
                    : $"These titles will be removed {when}: {names}.");
            case "handled":
                return ("👋 Title removed", single
                    ? $"{names} has been removed from the library."
                    : $"These titles have been removed from the library: {names}.");
            case "kept":
                return ("✅ No longer leaving", single
                    ? $"{names} has been taken out of the collection{collection} and stays in the library."
                    : $"These titles stay in the library: {names}.");
            case "expiry":
                var date = DateTimeOffset.FromUnixTimeSeconds(a.Expiry).UtcDateTime.ToString("yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture);
                return ("⏳ Your account is about to expire",
                    $"Your Jellyfin account expires on {date} UTC. To keep using it, ask the administrator to renew it.");
            default:
                return ("📢 Notice", string.Empty);
        }
    }
}
