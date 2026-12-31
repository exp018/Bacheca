using System.Reflection;
using System.Text.RegularExpressions;
using Jellyfin.Plugin.Bacheca.Models;

namespace Jellyfin.Plugin.Bacheca.Services;

/// <summary>
/// Testo breve degli avvisi sulla TV. Le traduzioni sono quelle di Web/i18n.js, lette dal file incorporato
/// per non tenerne una seconda copia. La lingua è quella del server: quella dell'utente la conosce solo la web UI.
/// </summary>
public static partial class TvText
{
    /// <summary>Android TV mostra al massimo due righe.</summary>
    private const int MaxLength = 120;

    private static readonly Lazy<Dictionary<string, Dictionary<string, string>>> Languages = new(Load);

    public static string Compose(IReadOnlyList<Announcement> items, string? culture)
    {
        if (items.Count == 1)
        {
            return Shorten(Single(items[0], culture));
        }

        var names = items
            .SelectMany(a => a.Auto is { Key: not "expiry" } auto && auto.Titles.Count > 0
                ? auto.Titles.Select(t => Quote(t, culture))
                : new[] { Title(a, culture) })
            .Distinct();
        return Shorten(T(culture, "toast.many", items.Count, string.Join(", ", names)));
    }

    /// <summary>Un testo tradotto; se manca nella lingua richiesta si usa l'inglese.</summary>
    public static string T(string? culture, string key, params object[] args)
    {
        var lang = (culture ?? string.Empty).Split('-', '_')[0].ToLowerInvariant();
        var text = Languages.Value.GetValueOrDefault(lang)?.GetValueOrDefault(key)
            ?? Languages.Value.GetValueOrDefault("en")?.GetValueOrDefault(key)
            ?? key;
        for (var i = 0; i < args.Length; i++)
        {
            text = text.Replace("{" + i + "}", args[i].ToString(), StringComparison.Ordinal);
        }

        return text;
    }

    private static string Single(Announcement a, string? culture)
    {
        var title = Title(a, culture);
        if (a.Auto is null)
        {
            return a.Message.Length == 0 ? title : $"{title}: {a.Message}";
        }

        if (a.Auto.Key == "expiry" || a.Auto.Titles.Count == 0)
        {
            return title;
        }

        var text = $"{title}: {string.Join(", ", a.Auto.Titles.Select(t => Quote(t, culture)))}";
        if (a.Auto.Count > a.Auto.Titles.Count)
        {
            text += T(culture, "more", a.Auto.Count - a.Auto.Titles.Count);
        }

        return a.DaysLeft() switch
        {
            null or < 0 => text,
            0 => $"{text} ({T(culture, "today")})",
            1 => $"{text} ({T(culture, "days_one")})",
            var days => $"{text} ({T(culture, "days", days)})"
        };
    }

    private static string Title(Announcement a, string? culture)
    {
        if (a.Auto is null)
        {
            return a.Title.Length > 0 ? a.Title : T(culture, "notice");
        }

        if (a.Auto.Key == "expiry")
        {
            var days = (DateTimeOffset.FromUnixTimeSeconds(a.Auto.Expiry).LocalDateTime.Date - DateTime.Today).Days;
            return days <= 0 ? T(culture, "expiry.today") : days == 1 ? T(culture, "expiry.tomorrow") : T(culture, "expiry.title", days);
        }

        var title = T(culture, a.Auto.Key + ".title");
        return title == a.Auto.Key + ".title" ? a.Title : title;
    }

    private static string Quote(string text, string? culture) => T(culture, "quotes.open") + text + T(culture, "quotes.close");

    private static string Shorten(string text)
    {
        var line = string.Join(' ', text.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries));
        if (line.Length <= MaxLength)
        {
            return line;
        }

        // Non spezza a metà un'emoji.
        var length = char.IsHighSurrogate(line[MaxLength - 1]) ? MaxLength - 1 : MaxLength;
        return line[..length].TrimEnd() + "…";
    }

    private static Dictionary<string, Dictionary<string, string>> Load()
    {
        using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream($"{typeof(Plugin).Namespace}.Web.i18n.js");
        if (stream is null)
        {
            return new();
        }

        using var reader = new StreamReader(stream);
        var result = new Dictionary<string, Dictionary<string, string>>();
        foreach (Match block in LanguageBlock().Matches(reader.ReadToEnd()))
        {
            var texts = new Dictionary<string, string>();
            foreach (Match entry in Entry().Matches(block.Groups[2].Value))
            {
                texts[entry.Groups[1].Value] = Regex.Unescape(entry.Groups[2].Value);
            }

            var quotes = Quotes().Match(block.Groups[2].Value);
            texts["quotes.open"] = quotes.Groups[1].Value;
            texts["quotes.close"] = quotes.Groups[2].Value;
            result[block.Groups[1].Value] = texts;
        }

        return result;
    }

    [GeneratedRegex(@"^    L\.(\w+) = \{(.*?)^    \};", RegexOptions.Singleline | RegexOptions.Multiline)]
    private static partial Regex LanguageBlock();

    [GeneratedRegex(@"(?<=[\s,{])'?([\w.]+)'?: '((?:\\.|[^'\\])*)'")]
    private static partial Regex Entry();

    [GeneratedRegex(@"quotes: \['(.*?)', '(.*?)'\]")]
    private static partial Regex Quotes();
}
