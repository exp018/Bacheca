using Jellyfin.Plugin.Bacheca.Models;
using MediaBrowser.Controller.Library;
using Microsoft.Extensions.Hosting;

namespace Jellyfin.Plugin.Bacheca.Services;

/// <summary>
/// Quando un titolo sparisce dalla libreria, per qualunque motivo, lo toglie dagli avvisi di eliminazione:
/// così funziona anche se Maintainerr non manda gli eventi "Media Handled" e "Media Removed".
/// </summary>
public sealed class LibraryWatcher : IHostedService
{
    private readonly ILibraryManager _library;
    private readonly AnnouncementStore _store;

    public LibraryWatcher(ILibraryManager library, AnnouncementStore store)
    {
        _library = library;
        _store = store;
    }

    public Task StartAsync(CancellationToken cancellationToken)
    {
        _library.ItemRemoved += OnItemRemoved;
        return Task.CompletedTask;
    }

    public Task StopAsync(CancellationToken cancellationToken)
    {
        _library.ItemRemoved -= OnItemRemoved;
        return Task.CompletedTask;
    }

    private void OnItemRemoved(object? sender, ItemChangeEventArgs e)
    {
        // Solo l'id: un altro titolo con lo stesso nome non c'entra.
        _store.Retract(new[] { new AnnouncedItem(e.Item.Id.ToString("N"), null) });
    }
}
