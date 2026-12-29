using MediaBrowser.Model.Plugins;

namespace Jellyfin.Plugin.Bacheca.Configuration;

/// <summary>
/// Impostazioni del plugin, modificabili dalla dashboard.
/// </summary>
public class PluginConfiguration : BasePluginConfiguration
{
    /// <summary>Chiave segreta che Seerr/Maintainerr devono mettere nell'URL del webhook.</summary>
    public string WebhookKey { get; set; } = string.Empty;

    /// <summary>Seerr: "film/serie ora disponibile".</summary>
    public bool SeerrMediaAvailable { get; set; } = true;

    /// <summary>Maintainerr: titolo aggiunto alla collezione (es. "in eliminazione").</summary>
    public bool MaintainerrAddedToCollection { get; set; } = true;

    /// <summary>Maintainerr: promemoria "verrà rimosso tra N giorni".</summary>
    public bool MaintainerrAboutToBeHandled { get; set; } = true;

    /// <summary>Maintainerr: titolo eliminato.</summary>
    public bool MaintainerrHandled { get; set; }

    /// <summary>Maintainerr: titolo tolto dalla collezione (non verrà più eliminato).</summary>
    public bool MaintainerrRemovedFromCollection { get; set; }

    /// <summary>jfa-go: avvisa gli utenti quando il loro account sta per scadere.</summary>
    public bool JfaGoEnabled { get; set; }

    /// <summary>Indirizzo di jfa-go, es. http://jfa-go:8056 (con l'eventuale percorso base).</summary>
    public string JfaGoUrl { get; set; } = string.Empty;

    /// <summary>Utente amministratore di jfa-go (o di Jellyfin se jfa-go usa il login di Jellyfin).</summary>
    public string JfaGoUsername { get; set; } = string.Empty;

    public string JfaGoPassword { get; set; } = string.Empty;

    /// <summary>Quanti giorni prima della scadenza avvisare, separati da virgola.</summary>
    public string JfaGoReminderDays { get; set; } = "7,3,1";

    /// <summary>Link facoltativo nell'avviso (es. la pagina "Il mio account" di jfa-go).</summary>
    public string JfaGoLink { get; set; } = string.Empty;

    /// <summary>Ogni quanti minuti leggere le scadenze da jfa-go.</summary>
    public int JfaGoIntervalMinutes { get; set; } = 60;

    /// <summary>Mostra gli annunci anche sulle app senza la campanella, come Android TV.</summary>
    public bool TvNotices { get; set; } = true;

    /// <summary>Gli annunci non fissati più vecchi di questi giorni vengono cancellati.</summary>
    public int RetentionDays { get; set; } = 60;

    /// <summary>Numero massimo di annunci conservati.</summary>
    public int MaxAnnouncements { get; set; } = 200;
}
