using System.Text;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;

namespace Jellyfin.Plugin.Bacheca.Services;

/// <summary>Mette <see cref="ScriptInjectionMiddleware"/> davanti alla pipeline di Jellyfin.</summary>
public sealed class ScriptInjectionStartupFilter : IStartupFilter
{
    public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next)
    {
        return app =>
        {
            app.UseMiddleware<ScriptInjectionMiddleware>();
            next(app);
        };
    }
}

/// <summary>
/// Aggiunge lo script della campanella a index.html della web UI mentre viene servito,
/// così non serve modificare nessun file (in Docker la cartella web è spesso in sola lettura).
/// </summary>
public sealed class ScriptInjectionMiddleware
{
    private readonly RequestDelegate _next;

    public ScriptInjectionMiddleware(RequestDelegate next) => _next = next;

    public async Task InvokeAsync(HttpContext context)
    {
        var path = context.Request.Path.Value ?? string.Empty;
        var webIdx = FindWebIndex(path);
        if (webIdx < 0 || !HttpMethods.IsGet(context.Request.Method))
        {
            await _next(context).ConfigureAwait(false);
            return;
        }

        // Vogliamo il corpo completo e non compresso, da poter modificare.
        context.Request.Headers.Remove("Accept-Encoding");
        context.Request.Headers.Remove("If-None-Match");
        context.Request.Headers.Remove("If-Modified-Since");

        var originalBody = context.Response.Body;
        await using var buffer = new MemoryStream();
        context.Response.Body = buffer;
        try
        {
            await _next(context).ConfigureAwait(false);
        }
        finally
        {
            context.Response.Body = originalBody;
        }

        buffer.Position = 0;
        var contentType = context.Response.ContentType ?? string.Empty;
        if (context.Response.StatusCode == StatusCodes.Status200OK
            && contentType.Contains("text/html", StringComparison.OrdinalIgnoreCase)
            && !context.Response.Headers.ContainsKey("Content-Encoding"))
        {
            var html = await new StreamReader(buffer, Encoding.UTF8).ReadToEndAsync().ConfigureAwait(false);
            html = WebInjection.InsertScript(html, context.Request.PathBase.Value + path[..webIdx]);

            var bytes = Encoding.UTF8.GetBytes(html);
            context.Response.Headers.Remove("ETag");
            context.Response.Headers.Remove("Last-Modified");
            context.Response.ContentLength = bytes.Length;
            await originalBody.WriteAsync(bytes).ConfigureAwait(false);
        }
        else
        {
            await buffer.CopyToAsync(originalBody).ConfigureAwait(false);
        }
    }

    /// <summary>Posizione di "/web" se il percorso è la pagina principale della web UI, altrimenti -1.</summary>
    private static int FindWebIndex(string path)
    {
        foreach (var suffix in new[] { "/web/index.html", "/web/" })
        {
            if (path.EndsWith(suffix, StringComparison.OrdinalIgnoreCase))
            {
                return path.Length - suffix.Length;
            }
        }

        return -1;
    }
}
