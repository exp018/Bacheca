using System.Collections.Concurrent;

namespace Jellyfin.Plugin.Bacheca.Services;

/// <summary>
/// Dispositivi con la campanella attiva: vedono già gli annunci e non hanno bisogno degli avvisi a schermo.
/// </summary>
public class WebClients
{
    /// <summary>La campanella si aggiorna ogni 2 minuti, le schede nascoste anche più lentamente.</summary>
    private static readonly TimeSpan Window = TimeSpan.FromMinutes(5);

    private readonly ConcurrentDictionary<string, DateTime> _seen = new();

    public void Touch(string? deviceId)
    {
        if (!string.IsNullOrEmpty(deviceId))
        {
            _seen[deviceId] = DateTime.UtcNow;
        }
    }

    public bool IsActive(string deviceId) => _seen.TryGetValue(deviceId, out var last) && DateTime.UtcNow - last < Window;
}
