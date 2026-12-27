using MediaBrowser.Common.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Bacheca.Services;

/// <summary>
/// Inserisce lo script della campanella nella pagina web di Jellyfin.
/// Il metodo principale è <see cref="ScriptInjectionMiddleware"/> (aggiunge lo script a index.html mentre viene servito,
/// senza modificare file: funziona anche con la web UI in sola lettura dentro Docker).
/// Non usiamo "File Transformation" nemmeno se è installato: il suo filtro è una regex e "index.html" prendeva anche
/// i file *-index-html.*.chunk.js, rompendo login e schede dei titoli (bug della 1.2.0).
/// Non modifichiamo più index.html su disco: se una versione vecchia l'aveva fatto, lo ripuliamo.
/// </summary>
public class WebInjection : IHostedService
{
    public const string Marker = "plugin=\"Bacheca\"";

    /// <summary>Vecchio tag scritto su disco dalla 1.0 (solo per ripulirlo).</summary>
    public const string ScriptTag = "<script plugin=\"Bacheca\" src=\"../Bacheca/client.js\" defer></script>";

    /// <summary>Versione del plugin, nell'indirizzo dello script per non usare copie vecchie in cache.</summary>
    public static readonly string Version = typeof(WebInjection).Assembly.GetName().Version?.ToString() ?? "1";

    /// <summary>Tag dello script; prefix è l'eventuale percorso base di Jellyfin (es. "/jellyfin").</summary>
    public static string BuildTag(string? prefix)
    {
        var src = string.IsNullOrEmpty(prefix) ? "../Bacheca/client.js" : prefix.TrimEnd('/') + "/Bacheca/client.js";
        return $"<script {Marker} src=\"{src}?v={Version}\" defer></script>";
    }

    private readonly IApplicationPaths _paths;
    private readonly ILogger<WebInjection> _logger;

    public WebInjection(IApplicationPaths paths, ILogger<WebInjection> logger)
    {
        _paths = paths;
        _logger = logger;
    }

    public Task StartAsync(CancellationToken cancellationToken)
    {
        // Se la 1.0 aveva modificato index.html su disco, lo ripuliamo.
        RemoveFromIndexFile(_paths.WebPath);

        _logger.LogInformation(
            "[Bacheca] Bell {Version}: script added to index.html while it is served",
            Version);
        return Task.CompletedTask;
    }

    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;

    /// <summary>Aggiunge lo script prima di &lt;/body&gt;. Senza &lt;/body&gt; non è la pagina principale: resta com'è.</summary>
    public static string InsertScript(string html, string? prefix = null)
    {
        if (html.Contains(Marker, StringComparison.Ordinal))
        {
            return html;
        }

        var tag = BuildTag(prefix);
        var idx = html.LastIndexOf("</body>", StringComparison.OrdinalIgnoreCase);
        return idx < 0 ? html : html.Insert(idx, tag);
    }

    public static void RemoveFromIndexFile(string? webPath)
    {
        try
        {
            if (string.IsNullOrEmpty(webPath))
            {
                return;
            }

            var file = Path.Combine(webPath, "index.html");
            if (!File.Exists(file))
            {
                return;
            }

            var html = File.ReadAllText(file);
            if (html.Contains(ScriptTag, StringComparison.Ordinal))
            {
                File.WriteAllText(file, html.Replace(ScriptTag, string.Empty, StringComparison.Ordinal));
            }
        }
        catch
        {
            // cartella in sola lettura: niente da fare
        }
    }
}
