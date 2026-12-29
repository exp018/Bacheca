using Jellyfin.Database.Implementations.Enums;
using MediaBrowser.Controller.Configuration;
using MediaBrowser.Controller.Library;
using MediaBrowser.Controller.Session;
using MediaBrowser.Model.Session;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Bacheca.Services;

/// <summary>
/// Mostra gli annunci sulle app senza la campanella (Android TV e altre), con il breve avviso a schermo previsto da
/// Jellyfin. Mai durante la riproduzione: si aspetta la fine del video o la prossima apertura dell'app.
/// </summary>
public sealed class TvNotifier : BackgroundService
{
    /// <summary>Dopo un riavvio dà tempo alle pagine web di farsi riconoscere da WebClients.</summary>
    private static readonly TimeSpan StartDelay = TimeSpan.FromSeconds(130);

    private static readonly TimeSpan Interval = TimeSpan.FromSeconds(4);

    /// <summary>
    /// Evita di comparire tra un episodio e l'altro o mentre l'app si apre. È un po' più di quanto aspetta
    /// jellyfin-helpdesk (10 s), così i messaggi della chat arrivano per primi.
    /// </summary>
    private static readonly TimeSpan IdleTime = TimeSpan.FromSeconds(16);

    private readonly AnnouncementStore _store;
    private readonly WebClients _webClients;
    private readonly ISessionManager _sessions;
    private readonly IUserManager _users;
    private readonly IServerConfigurationManager _configuration;
    private readonly ILogger<TvNotifier> _logger;

    /// <summary>Da quando ogni sessione è ferma, e se in questo periodo è già stata controllata.</summary>
    private Dictionary<string, (DateTime Since, bool Checked)> _idle = new();

    public TvNotifier(
        AnnouncementStore store,
        WebClients webClients,
        ISessionManager sessions,
        IUserManager users,
        IServerConfigurationManager configuration,
        ILogger<TvNotifier> logger)
    {
        _store = store;
        _webClients = webClients;
        _sessions = sessions;
        _users = users;
        _configuration = configuration;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        try
        {
            await Task.Delay(StartDelay, stoppingToken).ConfigureAwait(false);
            using var timer = new PeriodicTimer(Interval);
            do
            {
                try
                {
                    await CheckSessionsAsync(stoppingToken).ConfigureAwait(false);
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    // Un errore qui non deve fermare il server.
                    _logger.LogError(ex, "[Bacheca] TV notices check failed");
                }
            }
            while (await timer.WaitForNextTickAsync(stoppingToken).ConfigureAwait(false));
        }
        catch (OperationCanceledException)
        {
            // Arresto del server.
        }
    }

    private async Task CheckSessionsAsync(CancellationToken cancellationToken)
    {
        if (Plugin.Instance?.Configuration.TvNotices != true)
        {
            _idle = new();
            return;
        }

        var now = DateTime.UtcNow;
        var idle = _sessions.Sessions.Where(CanNotify).DistinctBy(s => s.Id).ToList();
        _idle = idle.ToDictionary(s => s.Id, s => _idle.TryGetValue(s.Id, out var known) ? known : (now, false));

        foreach (var session in idle)
        {
            var (since, alreadyChecked) = _idle[session.Id];
            if (now - since < IdleTime)
            {
                continue;
            }

            try
            {
                await NotifyAsync(session, !alreadyChecked, cancellationToken).ConfigureAwait(false);
                _idle[session.Id] = (since, true);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                // Es. connessione caduta: si riprova dopo una nuova attesa.
                _idle[session.Id] = (now, alreadyChecked);
                _logger.LogDebug(ex, "[Bacheca] Notice not delivered to {Device}", session.DeviceName);
            }
        }
    }

    private bool CanNotify(SessionInfo session) =>
        session.UserId != Guid.Empty
        && !string.IsNullOrEmpty(session.DeviceId)
        && session.NowPlayingItem is null
        && session.SupportedCommands.Contains(GeneralCommandType.DisplayMessage)
        && session.SessionControllers.Any(c => c.IsSessionActive)
        && !_webClients.IsActive(session.DeviceId);

    private async Task NotifyAsync(SessionInfo session, bool justOpened, CancellationToken cancellationToken)
    {
        if (_users.GetUserById(session.UserId) is not { } user)
        {
            return;
        }

        var isAdmin = user.Permissions.Any(p => p.Kind == PermissionKind.IsAdministrator && p.Value);
        var batch = _store.GetTvBatch(user.Id, isAdmin, session.DeviceId, justOpened);
        if (batch is null)
        {
            return;
        }

        // Tutto in Text: le app basate sull'interfaccia web ignorano Header.
        // Senza TimeoutMs mostrerebbero una finestra da chiudere a mano.
        await _sessions.SendMessageCommand(
            string.Empty,
            session.Id,
            new MessageCommand
            {
                Header = string.Empty,
                Text = TvText.Compose(batch.Items, _configuration.Configuration.UICulture),
                TimeoutMs = 6000
            },
            cancellationToken).ConfigureAwait(false);
        _store.SaveTvMark(user.Id, session.DeviceId, batch.Mark);
    }
}
