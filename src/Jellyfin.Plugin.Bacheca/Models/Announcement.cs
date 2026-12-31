namespace Jellyfin.Plugin.Bacheca.Models;

/// <summary>
/// Un annuncio mostrato nella campanella.
/// </summary>
public class Announcement
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public string Title { get; set; } = string.Empty;

    public string Message { get; set; } = string.Empty;

    /// <summary>Link opzionale: "#/details?id=..." (pagina Jellyfin) oppure http(s)://...</summary>
    public string? Link { get; set; }

    /// <summary>Immagine opzionale: URL assoluto o percorso Jellyfin relativo (es. "Items/{id}/Images/Primary").</summary>
    public string? ImageUrl { get; set; }

    /// <summary>manuale | seerr | maintainerr | generico | jfago</summary>
    public string Source { get; set; } = "manuale";

    /// <summary>info | aggiunto | eliminazione | promemoria | rimosso | salvato | scadenza</summary>
    public string Kind { get; set; } = "info";

    public bool Pinned { get; set; }

    /// <summary>
    /// Destinatari. Se AdminOnly è false e UserIds è vuoto l'annuncio è per tutti;
    /// altrimenti lo vedono solo gli amministratori (se AdminOnly) e gli utenti in UserIds.
    /// </summary>
    public bool AdminOnly { get; set; }

    public List<Guid> UserIds { get; set; } = new();

    /// <summary>Etichetta interna per gli annunci automatici (es. "jfago:{utente}:{scadenza}").</summary>
    public string? Tag { get; set; }

    /// <summary>True se l'annuncio è visibile all'utente indicato.</summary>
    public bool IsVisibleTo(Guid userId, bool isAdmin)
    {
        if (!AdminOnly && (UserIds is null || UserIds.Count == 0))
        {
            return true;
        }

        return (AdminOnly && isAdmin) || (UserIds?.Contains(userId) ?? false);
    }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Dati degli annunci automatici, da cui la web UI compone il testo nella lingua dell'utente.
    /// Null per gli annunci manuali e per quelli creati prima della 1.2 (si mostra il testo salvato).
    /// </summary>
    public AutoContent? Auto { get; set; }

    /// <summary>Titoli di un avviso di Maintainerr, per toglierli quando non sono più in eliminazione. Non arriva agli utenti.</summary>
    public List<AnnouncedItem>? Items { get; set; }

    /// <summary>
    /// Giorni di calendario che mancano all'eliminazione (negativi se è passata), o null se l'annuncio non ne parla.
    /// Maintainerr conta i giorni dal momento in cui manda l'avviso.
    /// </summary>
    public int? DaysLeft()
    {
        return Auto is { Key: "added" or "soon", Days: > 0 }
            ? (CreatedAt.AddDays(Auto.Days).ToLocalTime().Date - DateTime.Today).Days
            : null;
    }

    /// <summary>Con un solo titolo ancora in libreria: copertina e link alla sua scheda.</summary>
    public void ShowItem()
    {
        if (Auto?.Count == 1 && Items?.Count == 1 && Guid.TryParse(Items[0].Id, out var itemId))
        {
            var id = itemId.ToString("N");
            ImageUrl = $"Items/{id}/Images/Primary?maxHeight=300";
            Link = LinkPrefix + id;
        }
    }

    internal const string LinkPrefix = "#/details?id=";
}

/// <summary>Un titolo citato da Maintainerr: id nella libreria e nome, se conosciuti.</summary>
public record AnnouncedItem(string? Id, string? Title);

/// <summary>
/// Contenuto di un annuncio automatico, senza testo in una lingua precisa.
/// </summary>
public class AutoContent
{
    /// <summary>movie | tv | added | soon | handled | kept | expiry</summary>
    public string Key { get; set; } = string.Empty;

    public const int MaxTitles = 8;

    /// <summary>Titoli da mostrare (al massimo i primi 8).</summary>
    public List<string> Titles { get; set; } = new();

    /// <summary>Numero totale di titoli.</summary>
    public int Count { get; set; }

    public int Days { get; set; }

    public string? Collection { get; set; }

    public string? Seasons { get; set; }

    /// <summary>Scadenza dell'account (unix), solo per jfa-go.</summary>
    public long Expiry { get; set; }
}

/// <summary>
/// Esito di un'operazione: testo inglese più codice e valori per tradurlo nella dashboard.
/// </summary>
public record Outcome(string Key, string Text, params string[] Args);

/// <summary>
/// Annuncio come lo vede un utente (con lo stato letto/non letto).
/// </summary>
public class AnnouncementView : Announcement
{
    public bool Read { get; set; }
}

/// <summary>
/// Ultimo webhook ricevuto da una sorgente, per verificare la configurazione.
/// </summary>
public class WebhookLog
{
    public string Source { get; set; } = string.Empty;

    public string Type { get; set; } = string.Empty;

    public string Result { get; set; } = string.Empty;

    /// <summary>Codice dell'esito, tradotto dalla dashboard.</summary>
    public string? ResultKey { get; set; }

    public string[] ResultArgs { get; set; } = Array.Empty<string>();

    public DateTime ReceivedAt { get; set; } = DateTime.UtcNow;
}

/// <summary>
/// Contenuto del file JSON su disco.
/// </summary>
public class StoreData
{
    public List<Announcement> Announcements { get; set; } = new();

    /// <summary>Per ogni utente (Guid come stringa) gli Id degli annunci letti.</summary>
    public Dictionary<string, HashSet<Guid>> ReadBy { get; set; } = new();

    public Dictionary<string, WebhookLog> LastWebhooks { get; set; } = new();

    /// <summary>Promemoria jfa-go già inviati: "utente:scadenza:giorni".</summary>
    public HashSet<string> JfaGoSent { get; set; } = new();

    /// <summary>Avvisi già mostrati sulle TV: "utente:dispositivo".</summary>
    public Dictionary<string, TvMark> TvMarks { get; set; } = new();
}

/// <summary>
/// Fin dove una TV ha già mostrato gli annunci di un utente.
/// </summary>
public class TvMark
{
    /// <summary>Data dell'annuncio più recente già mostrato.</summary>
    public DateTime Newest { get; set; }

    /// <summary>Gli annunci dopo questa data vengono mostrati ancora una volta alla prossima apertura dell'app.</summary>
    public DateTime? RepeatFrom { get; set; }

    public DateTime ShownAt { get; set; }
}

/// <summary>
/// Annunci da mostrare insieme su una TV e il segno da salvare dopo averli mostrati.
/// </summary>
public record TvBatch(IReadOnlyList<Announcement> Items, TvMark Mark);

/// <summary>
/// Un promemoria di scadenza calcolato da jfa-go, da consegnare a un solo utente.
/// </summary>
public record JfaGoReminder(Guid UserId, long Expiry, int Threshold, Announcement Announcement);

/// <summary>
/// Corpo della richiesta per creare un annuncio dalla dashboard o dal webhook generico.
/// </summary>
public class NewAnnouncementRequest
{
    public string? Title { get; set; }

    public string? Message { get; set; }

    public string? Link { get; set; }

    public string? ImageUrl { get; set; }

    public bool Pinned { get; set; }

    public bool AdminOnly { get; set; }

    /// <summary>Id utente come stringhe: Jellyfin li usa senza trattini, il parsing lo fa il controller.</summary>
    public List<string>? UserIds { get; set; }
}
