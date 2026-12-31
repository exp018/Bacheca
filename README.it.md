<p align="center"><img src="icon.png" alt="Icona di Bacheca" width="200"></p>

# 🔔 Bacheca – annunci per gli utenti di Jellyfin

[English](README.md) | **Italiano**

Una campanella con annunci e notifiche automatiche, direttamente nell'interfaccia web di Jellyfin.

## Installazione

Requisiti: **Jellyfin 12.x**. Non servono altri plugin e non viene modificato nessun file della web UI, quindi funziona anche in Docker.
La campanella si vede sui client che usano l'interfaccia web del server (browser e alcune app). Le app native per TV mostrano invece brevi avvisi (vedi [App per TV](#app-per-tv)).
Durante la riproduzione dei video è nascosta.

**Dal repository dei plugin**

1. **Dashboard → Plugin → Repository → +** e aggiungi
   `https://raw.githubusercontent.com/exp018/Bacheca/main/manifest.json`
2. **Catalogo** → installa **Bacheca**.
3. Riavvia Jellyfin e ricarica la pagina web (F5): in alto compare la campanella 🔔.

**A mano**

1. Scarica lo zip dalle **Releases** ed estrai la DLL in una cartella `Bacheca_X.Y.Z.0` dentro `plugins` di Jellyfin
   (es. `/config/data/plugins` nell'immagine linuxserver).
2. Togli l'eventuale cartella della versione precedente e riavvia Jellyfin.

## Funzioni

![Anteprima](anteprima.png)

Aggiunge una **campanella** in alto nell'interfaccia di Jellyfin, accanto alla ricerca, con:

- **annunci scritti da te** dalla dashboard (es. "🧩 Aggiunto il plugin JellyClip"), anche fissati in cima, per tutti, per i soli amministratori o per utenti scelti;
- **notifiche automatiche da Seerr**: "🎬 Nuovo film disponibile – «Dune: Part Two» è appena stato aggiunto";
- **notifiche automatiche da Maintainerr**: "🗑️ In eliminazione – «Interstellar» è stato aggiunto alla collezione «Film in eliminazione». Verrà rimosso tra 30 giorni";
- **avvisi di scadenza dell'account da jfa-go**, visibili solo all'utente interessato;
- un **webhook generico** per i tuoi script.

Ogni utente ha il suo stato letto/non letto, un badge rosso con il numero di annunci nuovi, e cliccando un annuncio si apre la scheda del film (quando è in libreria).

**Lingue:** campanella, messaggi automatici e pagina della dashboard seguono la lingua che ogni utente ha scelto in Jellyfin: italiano, inglese, spagnolo, francese, tedesco e portoghese. Per le altre lingue si usa l'inglese. Gli annunci scritti da te restano come li hai scritti.

### App per TV

Le app native come Android TV non possono mostrare la campanella, quindi Bacheca fa comparire per qualche secondo gli annunci non letti sullo schermo:

- mai durante la riproduzione: gli annunci aspettano la fine del video o la prossima apertura dell'app;
- ognuno compare al massimo due volte, perché l'avviso dura pochi secondi; più annunci diventano un solo riepilogo;
- una TV vista per la prima volta riceve solo gli annunci degli ultimi 7 giorni;
- il testo è nella lingua del server, perché quella dell'utente la conosce solo l'interfaccia web.

Funziona con le app che accettano messaggi dal server, come Android TV / Fire TV, LG webOS e Samsung Tizen. Roku e Swiftfin (Apple TV) no.
Si può disattivare in **Dashboard → Bacheca → Impostazioni → TV**.

### Messaggi della chat

Se è installato [jellyfin-helpdesk](https://github.com/exp018/jellyfin-helpdesk) 1.5 o successivo, i suoi messaggi non letti compaiono anche nella campanella. Cliccandoli si apre la chat; in modalità TV, dove la chat è nascosta, si leggono direttamente lì.

## Collega Seerr e Maintainerr

Apri **Dashboard → Bacheca**: nella sezione "Collegamento con Seerr e Maintainerr" trovi gli indirizzi già pronti con la chiave segreta (clicca per copiarli).

> Se Seerr/Maintainerr sono nello **stesso stack Docker** di Jellyfin, usa l'indirizzo interno al posto di quello pubblico,
> es. `http://jellyfin:8096/Bacheca/Webhook/seerr?key=...` (il nome è quello del servizio nel docker-compose).

**Seerr** → Impostazioni → Notifiche → **Webhook**
- Attiva l'agente e incolla l'URL `…/Bacheca/Webhook/seerr?key=…`
- Lascia il **JSON Payload predefinito** (servono `notification_type`, `subject`, `image`, `{{media}}`)
- Tra i tipi di notifica spunta quella della **richiesta disponibile** (Media Available)
- Premi **Test**: in Dashboard → Bacheca → "Ultimi webhook ricevuti" deve comparire *Test ricevuto correttamente*.

**Maintainerr** (v2.15 o successiva) → **Services → Notifications** → **aggiungi un agente** di tipo **Webhook**
- URL `…/Bacheca/Webhook/maintainerr?key=…`
- Tipi consigliati: **Media Added to Collection**, **Media About to be Handled**, **Media Removed from Collection** e **Media Handled**. Gli ultimi due tengono aggiornati gli avvisi: i titoli salvati o eliminati escono da "In eliminazione", anche se i loro annunci sono spenti nelle impostazioni
- **JSON Payload** (l'esempio di Maintainerr è in formato Discord, sostituiscilo con questo):
  ```json
  {"notification_type": "{{notification_type}}", "subject": "{{subject}}", "message": "{{message}}", "image": "{{image}}"}
  ```
  I campi `collectionName`, `dayAmount` e `mediaItems` li aggiunge Maintainerr; se mancano il plugin ricava il titolo dal messaggio.
- Poi apri ogni **regola** (Rules → modifica) e nella sezione **Notifications** seleziona l'agente appena creato.

**jfa-go** (scadenza degli account): non serve un webhook. In **Dashboard → Bacheca → Impostazioni → jfa-go** inserisci
l'indirizzo di jfa-go (es. `http://jfa-go:8056`) e le credenziali admin di jfa-go, poi premi **Salva e controlla ora**.
Ogni utente con una scadenza riceve un avviso visibile solo a lui (di default 7, 3 e 1 giorno prima); se l'account viene rinnovato l'avviso sparisce.

Quali eventi diventano annunci lo decidi in **Dashboard → Bacheca → Impostazioni**.
Gli eventi uguali arrivati entro 12 ore vengono ignorati, così non ci sono doppioni.

**Webhook generico** (per script, cron, jfa-go…):
```bash
curl -X POST "https://tuo-server/Bacheca/Webhook/generic?key=CHIAVE" \
  -H "Content-Type: application/json" \
  -d '{"title":"🔧 Manutenzione","message":"Stasera alle 23 il server si riavvia.","link":"https://status.esempio.it"}'
```
La chiave si può passare anche nell'header `X-Bacheca-Key`.

## API

| Metodo | Percorso | Chi |
|---|---|---|
| GET | `/Bacheca` | utente: elenco + numero non letti |
| POST | `/Bacheca/{id}/Letto` · `/Bacheca/LeggiTutti` | utente |
| GET | `/Bacheca/Admin` | admin: elenco con "letto da N utenti" e ultimi webhook |
| POST | `/Bacheca` | admin: `{title, message, link, imageUrl, pinned, adminOnly, userIds}` |
| GET | `/Bacheca/JfaGo` · POST `/Bacheca/JfaGo/Sync` | admin: stato di jfa-go e controllo immediato |
| DELETE | `/Bacheca/{id}` · POST `/Bacheca/{id}/Fissa?pinned=true` | admin |
| POST | `/Bacheca/Webhook/{seerr\|maintainerr\|generic}?key=…` | servizi esterni |

I dati sono salvati in `config/plugins/configurations/Bacheca.data.json`.
Gli annunci non fissati si cancellano dopo 60 giorni e ne vengono conservati al massimo 200; puoi cambiare entrambi i valori nelle impostazioni.

## Problemi?

- **La campanella non compare**: riavvia Jellyfin e ricarica la pagina con F5 (sulla TV chiudi e riapri l'app). Nei log cerca `[Bacheca]`.
- **La build su GitHub fallisce**: apri il job in Actions e copia l'errore.
- **Il webhook non arriva**: guarda "Ultimi webhook ricevuti" nella dashboard del plugin e i log di Jellyfin (cerca `[Bacheca]`).

## Compilare e pubblicare una versione

```bash
dotnet publish src/Jellyfin.Plugin.Bacheca/Jellyfin.Plugin.Bacheca.csproj -c Release -o out
```

Serve l'SDK .NET 10.

La pubblicazione è **automatica**: cambia `<Version>` nel [`.csproj`](src/Jellyfin.Plugin.Bacheca/Jellyfin.Plugin.Bacheca.csproj), aggiungi la sezione di quella versione in [`CHANGELOG.md`](CHANGELOG.md) e fai push su `main`.
GitHub compila il plugin, crea la release e aggiorna `manifest.json`. Se la versione non cambia, il codice viene solo compilato e controllato.
Il repository deve essere **pubblico**, altrimenti Jellyfin non può leggere il manifest.

## Traduzioni

Tutti i testi sono in [`Web/i18n.js`](src/Jellyfin.Plugin.Bacheca/Web/i18n.js). Per aggiungere una lingua copia il blocco `en`, cambia il codice della lingua e traduci i valori; per i testi mancanti si usa l'inglese.
Poi controlla con `node tests/check_i18n.js`. Le correzioni alle traduzioni sono benvenute.

## Realizzato con Claude

Questo plugin è stato sviluppato con l'aiuto di [Claude](https://claude.com/claude-code), l'assistente AI di Anthropic, che ha scritto gran parte del codice, dei test e della documentazione.

## Licenza

Distribuito con licenza [GNU GPL v3](LICENSE).
