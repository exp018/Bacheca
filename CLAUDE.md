# CLAUDE.md – Contesto del progetto "Bacheca" (plugin Jellyfin)

Rispondi sempre in **italiano**.

## Obiettivo
Plugin per **Jellyfin 12.4** (server in Docker su un seedbox, insieme a Seerr, Maintainerr e jfa-go) che mostra agli utenti una
**campanella 🔔 con elenco di annunci** nell'header dell'interfaccia web:
- annunci **manuali** scritti dall'admin dalla dashboard (es. "Aggiunto il plugin JellyClip");
- notifiche **automatiche da Seerr** (evento MEDIA_AVAILABLE → "🎬 Nuovo film disponibile");
- notifiche **automatiche da Maintainerr** (MEDIA_ADDED_TO_COLLECTION → "🗑️ In eliminazione", MEDIA_ABOUT_TO_BE_HANDLED → "⏰ Ultimi giorni", ecc.);
- webhook **generico** `{title, message, link, image}`.

- avvisi di **scadenza account da jfa-go** (il plugin interroga jfa-go: jfa-go non ha webhook per le scadenze).

Scelte dell'utente: visualizzazione = **solo campanella con elenco**; gli annunci di Seerr/Maintainerr vanno **a tutti gli utenti**.
Gli annunci manuali hanno i **destinatari**: tutti, oppure "amministratori" e/o utenti scelti (`AdminOnly` + `UserIds` in `Announcement`,
filtro in `Announcement.IsVisibleTo`; "admin" = policy `RequiresElevation` valutata con `IAuthorizationService`).
Gli avvisi jfa-go sono visibili solo all'utente interessato.

## Struttura
- `src/Jellyfin.Plugin.Bacheca/`
  - `Plugin.cs` – classe plugin (GUID `ec0cbbdf-34b0-4f5f-a488-0f284dc0752e`), genera la chiave webhook al primo avvio, pagina dashboard.
  - `ServiceRegistrator.cs` – registra `AnnouncementStore` (singleton) e `WebInjection` (hosted service).
  - `Api/BachecaController.cs` – route `/Bacheca`: utenti (GET, `/{id}/Letto`, `/LeggiTutti`), admin con `Policies.RequiresElevation`
    (`/Admin`, POST, DELETE, `/{id}/Fissa`), webhook anonimo con chiave `/Webhook/{seerr|maintainerr|generic}?key=` (accetta anche `generico`) (o header `X-Bacheca-Key`),
    `/client.js` (script embedded).
    ⚠️ L'action Webhook **non ha parametri** di proposito: con parametri ASP.NET consumava il body delle richieste form-urlencoded.
  - `Services/AnnouncementStore.cs` – JSON in `PluginConfigurationsPath/Bacheca.data.json`; stato letto per utente; dedup 12h; pulizia per giorni/max.
  - `Services/WebhookParser.cs` – parsing payload Seerr (notification_type, subject, image, media.media_type, extra "Requested Seasons")
    e Maintainerr (notification_type o subject, collectionName, dayAmount, mediaItems = **stringa JSON**). `title` c'è solo se
    Maintainerr ha già i metadati: altrimenti il titolo si cerca nella libreria con `mediaServerId`, poi nel message (righe `* Titolo`, o `'Titolo'` tra apici).
    ⚠️ Con più titoli l'unico testo tra apici è il nome della collezione (la 1.3.0 mostrava quello). Prova: `node tests/maintainerr-test.mjs` (con il TestHost avviato).
    `ParseResult.Gone` = titoli salvati/eliminati: valgono anche se l'evento è spento nelle impostazioni.
  - Avvisi di eliminazione (`Auto.Key` `added`/`soon`): i giorni si contano da `CreatedAt` (`Announcement.DaysLeft()`, `deletionDay` in i18n.js); un giorno dopo
    la data spariscono (se non fissati). `AnnouncementStore.Retract` toglie i titoli salvati/eliminati, su webhook o quando spariscono dalla libreria
    (`Services/LibraryWatcher.cs`). `Announcement.Items` (id + titolo) c'è dalla 1.4; "ultimi giorni" arriva da Maintainerr senza collezione.
  - `Services/JfaGoSync.cs` – BackgroundService: ogni N minuti `GET /token/login` (Basic) + `GET /users` (Bearer) su jfa-go;
    per ogni utente non disabilitato con `expiry` (unix) crea un avviso fissato solo per lui alla soglia più stretta (default 7,3,1 giorni).
    `AnnouncementStore.SyncJfaGo` toglie gli avvisi se la scadenza cambia (rinnovo) e ricorda le soglie già inviate (`JfaGoSent`).
    Endpoint admin `GET /Bacheca/JfaGo` (stato) e `POST /Bacheca/JfaGo/Sync` (controlla ora).
  - `Services/TvNotifier.cs` – avvisi a schermo per le app senza campanella (Android TV): `ISessionManager.SendMessageCommand`, tutto in `Text`,
    `Header` vuoto e sempre `TimeoutMs` (senza, i client web aprono una finestra). Mai in riproduzione, dopo 16 s di TV ferma (la chat aspetta 10 s).
    Ogni annuncio al massimo 2 volte per TV (`StoreData.TvMarks`, regole in `AnnouncementStore.GetTvBatch`). `WebClients.cs` = dispositivi con la campanella
    attiva, esclusi; in modalità TV il client chiama `GET /Bacheca?tv=true` e non viene escluso. `TvText.cs` prende i testi da `Web/i18n.js` incorporato
    (lingua del server): le voci lì devono restare nel formato `'chiave': 'testo'`.
    Prova: `node tests/tv-test.mjs http://127.0.0.1:PORTA` su un Jellyfin **nuovo** (~3 minuti). Il TestHost non compila `TvNotifier`.
  - `Services/ScriptInjectionMiddleware.cs` + `WebInjection.cs` – **metodo principale** (come JellyClip): un `IStartupFilter` mette un middleware
    davanti alla pipeline che aggiunge `<script plugin="Bacheca" src="../Bacheca/client.js?v=VERSIONE" defer>` a `/web/` e `/web/index.html`
    mentre vengono serviti (toglie Accept-Encoding/ETag). Sul server dell'utente la web UI in Docker è in sola lettura e File Transformation
    all'inizio non c'era (dal 12/2026 c'è, lo usa EditorsChoice): con la 1.0/1.1.0 (solo File Transformation o modifica di index.html su disco) **la campanella non compariva**.
    ⚠️ **Non registrarsi in File Transformation**: il suo filtro è una regex e `index.html` prendeva anche i 17 `*-index-html.*.chunk.js` di Jellyfin Web
    (la 1.2.0 rompeva login e schede dei titoli appena File Transformation era installato). Basta il middleware, che convive con File Transformation.
    `InsertScript` non tocca contenuti senza `</body>`. `WebInjection` ripulisce index.html su disco.
  - `Web/client.js` – campanella: in Jellyfin **12.4 l'header è nuovo** (`<header>` React, niente `.headerRight`/`.headerUserButton`, z-index alto):
    si aggancia **subito prima** del primo **a/button dentro `header, .MuiAppBar-root, .skinHeader`** visibile nei 100px in alto tra: ricerca
    (`a[href^="#/search"]` – nelle librerie è `#/search?parentId=…`, `aria-label="Cerca"`), menu utente (`button[aria-controls="app-user-menu"]`),
    (mai input: nella Dashboard → Plugin c'è un campo con aria-label "Cerca" in cui la 1.1.4 si infilava)
    pulsante più a destra; altrimenti **nascosta** (niente pulsante flottante: la 1.1.4/1.1.5 lo mostrava in basso a destra sopra il video sulla TV).
    **Nascosta durante la riproduzione** (`inPlayer()`: hash `#/video`, `.videoPlayerContainer` visibile o `<video>` largo più di metà schermo). Nella pagina Film dell'utente la ricerca
    non è riconosciuta né dalla Bacheca né da JellyClip (1.1.3: la campanella flottante in alto copriva la ricerca). DOM reale di quella pagina non ancora visto.
    Icone in SVG/emoji (non usare il font Material Icons). Mock: `tests/TestHost/wwwroot/mock12.html`, `mock12lib.html`, `mock12unk.html`, `mock12dash.html`, `mock12player.html`, `mock12noheader.html`.
   
    badge, pannello, tema chiaro/scuro, polling 2 min, usa `window.ApiClient` e header `Authorization: MediaBrowser Token="..."`.
    Le risposte API sono PascalCase → il client le normalizza in camelCase.
    Messaggi della chat (plugin jellyfin-helpdesk ≥ 1.5, facoltativo): letti da `window.JellyfinHelpdesk` (`unread`, `open(id)`, `read(id)`) + evento
    `helpdesk:change`. La chat a sua volta controlla `window.__bachecaLoaded` per attivarsi in modalità TV: non rinominarlo.
  - `Web/i18n.js` – **traduzioni** (en, it, es, fr, de, pt; riserva inglese) per campanella e dashboard. Lingua = `<html lang>`, che la web UI imposta
    secondo le preferenze dell'utente (il client si aggiorna se cambia). `/Bacheca/client.js` serve i18n.js + client.js; `/Bacheca/i18n.js` solo le traduzioni.
    Gli annunci automatici salvano i **dati** in `Announcement.Auto` (`AutoContent`: Key, Titles, Days, Expiry…) e il testo lo compone il client;
    `Title`/`Message` sono il testo inglese di riserva (`Services/AutoText.cs`: aggiornarlo insieme a i18n.js). Annunci pre-1.2 o manuali: `Auto` null, testo com'è.
    Esiti di webhook/jfa-go: `Outcome` (codice + testo inglese + valori), tradotti con le chiavi `r.*`. Log ed errori API in inglese.
    Controllo: `node tests/check_i18n.js` (`-v` stampa gli esempi). Mock con lingua: `mock12.html?lang=de`, `mockconfig.html?lang=de` (dashboard).
  - `Configuration/config.html` – pagina dashboard: nuovo annuncio, elenco con fissa/elimina e "letto da N", URL webhook, ultimi webhook, impostazioni.
- `.github/workflows/release.yml` – **automatica a ogni push su main**: build e prove (`node tests/run.mjs`; se falliscono non si pubblica); se la `<Version>` del .csproj (tre numeri) non è in
  `manifest.json` crea la release `vX.Y.Z` e aggiorna il manifest (`scripts/update_manifest.py`, targetAbi `12.0.0.0`) con un commit del bot → poi serve `git pull`.
  Le novità vengono dalla sezione `## X.Y.Z` di `CHANGELOG.md` (`scripts/changelog.py`): senza sezione la Action fallisce.
- `README.md` (inglese, principale) e `README.it.md` (italiano): aggiornarli insieme.
- `icon.png` – icona ufficiale (512×512). Catalogo: `imageUrl` in `manifest.json`, scritto dalla Action (`--image-url`).
  Installazione manuale: copiare `icon.png` nella cartella del plugin e mettere `"imagePath": "icon.png"` in `meta.json`.
- `tests/run.mjs` – **tutte le prove senza Jellyfin vero** (traduzioni, TestHost, `web-test`, `maintainerr-test`, `cleanup-test`), pochi secondi: lanciarla a ogni modifica.
  `tests/FakeFileTransformation/` imita File Transformation (filtro regex) nel TestHost. Su un Jellyfin nuovo in Docker: `tests/library-test.mjs`, `tests/tv-test.mjs`.
- `tests/TestHost/` – host ASP.NET di prova che compila i sorgenti del plugin contro **stub** delle API Jellyfin (`Stubs.cs`, firme prese dal sorgente v12.4),
  con autenticazione finta (header `X-Test-User: <guid>`, `X-Test-Admin: 1`) e pagina `wwwroot/mock.html` che simula l'header di Jellyfin.

## Stato
- ✅ Compila contro gli stub, testato nel TestHost: tutti i webhook (Seerr film/serie/test/duplicato/eventi ignorati, Maintainerr singolo/multiplo/senza
  notification_type/fallback/disattivato/test, generico, JSON non valido, chiave errata), permessi utente/admin, letto/non letto, client.js servito,
  fallback su index.html, campanella provata in Chrome con Playwright.
- ✅ Compilato con i pacchetti NuGet ufficiali (`Jellyfin.Controller`/`Jellyfin.Model` 12.0.0, `ExcludeAssets=runtime`) con SDK .NET 10.0.404:
  0 errori, 0 avvisi, output = solo `Jellyfin.Plugin.Bacheca.dll`. Il `nuget.config` nella root aggiunge nuget.org (sull'SDK appena installato non c'era nessuna sorgente).
- ✅ In uso sul Jellyfin 12.4 dell'utente con installazione manuale: campanella, webhook di Seerr e Maintainerr.
- Ancora da provare sul server reale: avvisi jfa-go, annunci riservati visti da un utente non admin, la 1.1.6 sulla TV, la 1.2.0 multilingua.
- Repo: https://github.com/exp018/Bacheca (per Jellyfin deve essere pubblica). Autore dei commit: `exp018`, mai l'email personale dell'utente.

## Controllo a ogni aggiornamento (richiesto dall'utente)
Ogni versione va controllata anche sul **server principale** dell'utente, per evitare conflitti con altri plugin. L'indirizzo non va scritto
in questa repo (è pubblica): se non è nella memoria, chiederlo. Solo letture: installazione, riavvio e impostazioni li fa l'utente.
1. **Prima di pubblicare**: in `/web/` guardare quali altri plugin aggiungono script (oggi chat/Helpdesk, JellyClip ed EditorsChoice, con File Transformation)
   e provare in locale la nuova versione insieme a loro, con `index.html` e i chunk veri scaricati dal server.
2. **Dopo che l'utente ha installato e riavviato**: `/web/` e `/web/index.html` contengono il tag di Bacheca una volta sola, con la versione nuova,
   e ancora i tag degli altri plugin; `/Bacheca/client.js` risponde 200 ed è JavaScript valido; i chunk `*-index-html.*.chunk.js`
   non contengono `plugin="Bacheca"` e passano `node --check`.
3. Chiedere all'utente di guardare ciò che da fuori non si vede: login in incognito, scheda di un film e di una serie, campanella, player, console.

## Comandi utili
```bash
# Build vera (richiede accesso a NuGet)
dotnet build src/Jellyfin.Plugin.Bacheca/Jellyfin.Plugin.Bacheca.csproj -c Release

# Server di prova su http://127.0.0.1:5099 (dati in /tmp/bacheca-test-data, chiave webhook "chiave123")
cd tests/TestHost && dotnet run
curl -X POST "http://127.0.0.1:5099/Bacheca/Webhook/seerr?key=chiave123" -H "Content-Type: application/json" \
  -d '{"notification_type":"MEDIA_AVAILABLE","subject":"Dune (2021)","media":{"media_type":"movie"}}'
curl http://127.0.0.1:5099/Bacheca -H "X-Test-User: 11111111-1111-1111-1111-111111111111"
# Anteprima campanella: http://127.0.0.1:5099/mock.html
```
jfa-go finto: `python tests/fake_jfago.py` (porta 5098, admin/segreta) e TestHost avviato con `BACHECA_JFAGO_URL=http://127.0.0.1:5098`.

Installazione manuale (senza GitHub): `dotnet publish ... -o dist/Bacheca_X.Y.Z.0 -p:Version=X.Y.Z.0`, aggiungere `meta.json`,
copiare la cartella in `plugins` di Jellyfin e riavviare. `dist/` è generata ed è nel .gitignore.

Nota: in `tests/TestHost/Program.cs` il path dei dati usa `Path.GetTempPath()` (su Windows è la cartella temporanea dell'utente).
