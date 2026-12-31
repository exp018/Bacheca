<p align="center"><img src="icon.png" alt="Bacheca icon" width="200"></p>

# 🔔 Bacheca – announcements for your Jellyfin users

**English** | [Italiano](README.it.md)

A bell with announcements and automatic notifications, right in the Jellyfin web interface.

## Installation

**Requirements:** Jellyfin 12.x. No other plugins are needed and no web UI files are modified, so it also works in Docker.
The bell appears in clients that use the server's web interface (browsers and some apps). Native TV apps show short notices instead (see [TV apps](#tv-apps)). The bell is hidden during video playback.

**From the plugin repository**

1. Go to **Dashboard → Plugins → Repositories → +** and add
   `https://raw.githubusercontent.com/exp018/Bacheca/main/manifest.json`
2. Open the **Catalog** and install **Bacheca**.
3. Restart Jellyfin and reload the web page (F5): the bell 🔔 appears in the top bar.

**Manually**

1. Download the zip from **Releases** and extract the DLL into a folder named `Bacheca_X.Y.Z.0` inside Jellyfin's `plugins` folder
   (e.g. `/config/data/plugins` in the linuxserver image).
2. Remove the folder of the previous version, if any, and restart Jellyfin.

## Features

![Preview](anteprima.png)

*Bacheca* is Italian for "notice board". It adds a **bell** to the top bar of the Jellyfin web interface, next to the search button, with:

- **announcements you write** from the dashboard (e.g. "🧩 JellyClip plugin added"), optionally pinned to the top, for everyone, for administrators only or for selected users;
- **automatic notifications from Seerr** when a requested movie or show becomes available;
- **automatic notifications from Maintainerr** when a title is scheduled for deletion or is about to be removed;
- **account expiry reminders from jfa-go**, visible only to the user concerned;
- a **generic webhook** for your own scripts.

Each user has their own read/unread state and a red badge with the number of new announcements. Clicking an announcement opens the title's page when it is in the library.

**Languages:** the bell, the automatic messages and the dashboard page follow the display language each user has chosen in Jellyfin: English, Italian, Spanish, French, German and Portuguese. Any other language falls back to English. Announcements you write yourself are shown as written.

### TV apps

Native apps such as Android TV cannot show the bell, so Bacheca briefly displays unread announcements on the screen:

- never during playback: announcements wait until the video ends or the app is next opened;
- each one is shown at most twice, because a notice lasts only a few seconds; several announcements become a single summary;
- a TV seen for the first time only gets the announcements of the last 7 days;
- the text is in the server's language, since the user's own language is only known to the web interface.

It works with apps that accept messages from the server, such as Android TV / Fire TV, LG webOS and Samsung Tizen. Roku and Swiftfin (Apple TV) do not.
You can turn it off in **Dashboard → Bacheca → Settings → TV**.

### Chat messages

If [jellyfin-helpdesk](https://github.com/exp018/jellyfin-helpdesk) 1.5 or later is installed, its unread messages appear in the bell too. Clicking them opens the chat; in TV layout, where the chat is hidden, you read them right there.

## Connect Seerr, Maintainerr and jfa-go

Open **Dashboard → Bacheca**: the webhook URLs, including the secret key, are in the "Connect Seerr and Maintainerr" section (click to copy).

> If Seerr/Maintainerr run in the **same Docker stack** as Jellyfin, use the internal address instead of the public one,
> e.g. `http://jellyfin:8096/Bacheca/Webhook/seerr?key=...` (the host is the service name in your docker-compose file).

**Seerr** → Settings → Notifications → **Webhook**
- Enable the agent and paste the URL `…/Bacheca/Webhook/seerr?key=…`
- Keep the **default JSON payload** (`notification_type`, `subject`, `image` and `{{media}}` are needed)
- Among the notification types, select **Media Available**
- Press **Test**: *Test received successfully* should appear in Dashboard → Bacheca → "Latest webhooks received".

**Maintainerr** (v2.15 or later) → **Services → Notifications** → **add an agent** of type **Webhook**
- URL `…/Bacheca/Webhook/maintainerr?key=…`
- Recommended types: **Media Added to Collection**, **Media About to be Handled**, **Media Removed from Collection** and **Media Handled**. The last two keep the announcements up to date: titles that are saved or deleted leave the "Leaving soon" ones, even if their own announcements are off in the settings
- **JSON Payload** (Maintainerr's example uses the Discord format; replace it with this):
  ```json
  {"notification_type": "{{notification_type}}", "subject": "{{subject}}", "message": "{{message}}", "image": "{{image}}"}
  ```
  Maintainerr adds the `collectionName`, `dayAmount` and `mediaItems` fields itself; if they are missing, the plugin takes the title from the message.
- Then edit each **rule** and select the new agent in its **Notifications** section.

**jfa-go** (account expiry): no webhook needed. In **Dashboard → Bacheca → Settings → jfa-go**, enter
the jfa-go address (e.g. `http://jfa-go:8056`) and its admin credentials, then press **Save and check now**.
Every user with an expiry date gets a reminder only they can see (by default 7, 3 and 1 days before). If the account is renewed, the reminder disappears.

You choose which events become announcements in **Dashboard → Bacheca → Settings**.
Identical events received within 12 hours are ignored, so there are no duplicates.

**Generic webhook** (scripts, cron jobs…):
```bash
curl -X POST "https://your-server/Bacheca/Webhook/generic?key=KEY" \
  -H "Content-Type: application/json" \
  -d '{"title":"🔧 Maintenance","message":"The server restarts tonight at 11 pm.","link":"https://status.example.com"}'
```
The key can also be sent in the `X-Bacheca-Key` header.

## API

| Method | Path | Access |
|---|---|---|
| GET | `/Bacheca` | user: list + unread count |
| POST | `/Bacheca/{id}/Letto` (mark read) · `/Bacheca/LeggiTutti` (mark all read) | user |
| GET | `/Bacheca/Admin` | admin: list with read counts and latest webhooks |
| POST | `/Bacheca` | admin: `{title, message, link, imageUrl, pinned, adminOnly, userIds}` |
| GET | `/Bacheca/JfaGo` · POST `/Bacheca/JfaGo/Sync` | admin: jfa-go status and immediate check |
| DELETE | `/Bacheca/{id}` · POST `/Bacheca/{id}/Fissa?pinned=true` (pin) | admin |
| POST | `/Bacheca/Webhook/{seerr\|maintainerr\|generic}?key=…` | external services |

Data is stored in `config/plugins/configurations/Bacheca.data.json`.
Unpinned announcements are deleted after 60 days and at most 200 are kept; both values can be changed in the settings.

## Troubleshooting

- **The bell does not appear**: restart Jellyfin and reload the page with F5 (on a TV, close and reopen the app). Look for `[Bacheca]` in the logs.
- **The GitHub build fails**: open the job in Actions and check the error.
- **A webhook does not arrive**: check "Latest webhooks received" in the plugin's dashboard page and the Jellyfin logs (search for `[Bacheca]`).

## Build and release

```bash
dotnet publish src/Jellyfin.Plugin.Bacheca/Jellyfin.Plugin.Bacheca.csproj -c Release -o out
```

The .NET 10 SDK is required.

Releases are **automatic**: change `<Version>` in the [`.csproj`](src/Jellyfin.Plugin.Bacheca/Jellyfin.Plugin.Bacheca.csproj), add a section for that version to [`CHANGELOG.md`](CHANGELOG.md) and push to `main`.
GitHub builds the plugin, creates the release and updates `manifest.json`. Pushes that do not change the version are only built and checked.
The repository must be **public**, otherwise Jellyfin cannot read the manifest.

## Translations

All texts are in [`Web/i18n.js`](src/Jellyfin.Plugin.Bacheca/Web/i18n.js). To add a language, copy the `en` block, change the language code and translate the values; missing texts fall back to English.
Then run `node tests/check_i18n.js` to check that nothing is missing. Corrections to the existing translations are welcome.

## Made with Claude

This plugin was developed with the help of [Claude](https://claude.com/claude-code), Anthropic's AI assistant, which wrote most of the code, tests and documentation.

## License

Released under the [GNU GPL v3](LICENSE).
