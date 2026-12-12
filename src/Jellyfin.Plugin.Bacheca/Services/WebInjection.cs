using System.Reflection;
using System.Runtime.Loader;
using System.Text.Json;
using MediaBrowser.Common.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Bacheca.Services;

/// <summary>
/// Inserisce lo script della campanella nella pagina web di Jellyfin.
/// Il metodo principale è <see cref="ScriptInjectionMiddleware"/> (aggiunge lo script a index.html mentre viene servito,
/// senza modificare file: funziona anche con la web UI in sola lettura dentro Docker).
/// Se c'è il plugin "File Transformation" ci registriamo anche lì; il marcatore evita lo script doppio.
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
    private const string TransformationId = "0b6b8f0e-3c1e-4a51-9a0c-b4c4e1a0d7a1";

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
            "[Bacheca] Bell {Version}: script added to index.html while it is served{FileTransformation}",
            Version,
            TryRegisterFileTransformation() ? " (also registered with File Transformation)" : string.Empty);
        return Task.CompletedTask;
    }

    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;

    /// <summary>Chiamato da File Transformation ogni volta che serve index.html.</summary>
    public static string Transform(TransformPayload payload)
    {
        return InsertScript(payload.Contents ?? string.Empty);
    }

    public static string InsertScript(string html, string? prefix = null)
    {
        if (html.Contains(Marker, StringComparison.Ordinal))
        {
            return html;
        }

        var tag = BuildTag(prefix);
        var idx = html.LastIndexOf("</body>", StringComparison.OrdinalIgnoreCase);
        return idx < 0 ? html + tag : html.Insert(idx, tag);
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

    private bool TryRegisterFileTransformation()
    {
        try
        {
            var ftAssembly = AssemblyLoadContext.All
                .SelectMany(c => c.Assemblies)
                .FirstOrDefault(a => a.FullName?.Contains(".FileTransformation", StringComparison.Ordinal) ?? false);
            if (ftAssembly is null)
            {
                return false;
            }

            var register = ftAssembly
                .GetType("Jellyfin.Plugin.FileTransformation.PluginInterface")?
                .GetMethod("RegisterTransformation");
            var parameters = register?.GetParameters();
            if (register is null || parameters is null || parameters.Length != 1)
            {
                return false;
            }

            var json = JsonSerializer.Serialize(new Dictionary<string, string?>
            {
                ["id"] = TransformationId,
                ["fileNamePattern"] = "index.html",
                ["callbackAssembly"] = typeof(WebInjection).Assembly.FullName,
                ["callbackClass"] = typeof(WebInjection).FullName,
                ["callbackMethod"] = nameof(Transform)
            });

            // Il parametro è un Newtonsoft JObject del contesto di File Transformation:
            // lo costruiamo con JObject.Parse(string) via reflection.
            var jObjectType = parameters[0].ParameterType;
            var parse = jObjectType.GetMethod("Parse", BindingFlags.Public | BindingFlags.Static, new[] { typeof(string) });
            if (parse is null)
            {
                return false;
            }

            var payload = parse.Invoke(null, new object[] { json });
            register.Invoke(null, new[] { payload });
            return true;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "[Bacheca] Registration with File Transformation failed");
            return false;
        }
    }
}

/// <summary>Oggetto che File Transformation passa alla callback: { "contents": "..." }.</summary>
public class TransformPayload
{
    public string? Contents { get; set; }
}
