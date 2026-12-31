// Un titolo cancellato da Jellyfin esce dagli avvisi di eliminazione (LibraryWatcher). Dura circa un minuto.
// Serve un Jellyfin NUOVO (mai quello vero) con il plugin e due serie finte in /media/tv, cioè file vuoti:
//   Dark (2017)/Season 01/Dark S01E01.mkv   The Boys (2019)/Season 02/The Boys S02E01.mkv
// Uso: node tests/library-test.mjs http://127.0.0.1:8097
import assert from 'node:assert/strict';

const base = process.argv[2];
const PASSWORD = 'solo-per-i-test';
const COLLECTION = 'serie TV a scadenza tra: 60 giorni';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let token;

async function call(method, path, body) {
    const response = await fetch(base + path, {
        method,
        headers: {
            Authorization: 'MediaBrowser Client="test", Device="test", DeviceId="test", Version="1"' + (token ? `, Token="${token}"` : ''),
            'Content-Type': 'application/json'
        },
        body: body === undefined ? undefined : JSON.stringify(body)
    });
    const text = await response.text();
    assert.ok(response.ok, `${method} ${path}: ${response.status} ${text.slice(0, 200)}`);
    return text ? JSON.parse(text) : null;
}

assert.equal((await call('GET', '/System/Info/Public')).StartupWizardCompleted, false, 'Serve un server nuovo: non eseguire sul server vero.');
await call('POST', '/Startup/Configuration', { UICulture: 'it', MetadataCountryCode: 'IT', PreferredMetadataLanguage: 'it' });
await call('GET', '/Startup/User');
await call('POST', '/Startup/User', { Name: 'admin', Password: PASSWORD });
await call('POST', '/Startup/Complete');
token = (await call('POST', '/Users/AuthenticateByName', { Username: 'admin', Pw: PASSWORD })).AccessToken;
await call('POST', '/Library/VirtualFolders?name=Serie&collectionType=tvshows&paths=/media/tv&refreshLibrary=true', { LibraryOptions: { PathInfos: [{ Path: '/media/tv' }] } });

let dark, season;
for (let i = 0; i < 60 && !(dark && season); i++) {
    await sleep(1000);
    const { Items } = await call('GET', '/Items?recursive=true&includeItemTypes=Series,Season');
    dark = Items.find(x => x.Type === 'Series' && /Dark/.test(x.Name));
    season = Items.find(x => x.Type === 'Season' && /Boys/.test(x.SeriesName));
}
assert.ok(dark && season, 'serie finte non trovate in /media/tv');

const { WebhookKey } = await call('GET', '/Plugins/ec0cbbdf34b04f5fa4880f284dc0752e/Configuration');
await call('POST', '/Bacheca/Webhook/maintainerr?key=' + WebhookKey, {
    notification_type: 'MEDIA_ADDED_TO_COLLECTION', collectionName: COLLECTION, dayAmount: '60',
    message: `📂 These media items have been added to '${COLLECTION}'.`,
    mediaItems: JSON.stringify([{ mediaServerId: dark.Id }, { mediaServerId: season.Id }])
});
const auto = async () => (await call('GET', '/Bacheca')).Items.map(a => [a.Auto.Titles, a.Auto.Count, a.Link ?? null]);
assert.deepEqual(await auto(), [[['Dark', 'The Boys - Stagione 2'], 2, null]]);
console.log('ok titoli dalla libreria');

await call('DELETE', '/Items/' + dark.Id);
await sleep(2000);
assert.deepEqual(await auto(), [[['The Boys - Stagione 2'], 1, '#/details?id=' + season.Id]]);
console.log('ok titolo cancellato: resta solo l\'altro');

await call('DELETE', '/Items/' + season.Id);
await sleep(2000);
assert.deepEqual(await auto(), []);
console.log('ok cancellati tutti: l\'avviso sparisce');
