// Avvisi sulla TV provati su un Jellyfin NUOVO con il plugin installato (mai su quello vero), con app TV simulate via WebSocket.
// Dura circa tre minuti: le attese del plugin sono reali. Uso: node tests/tv-test.mjs http://127.0.0.1:8097
import assert from 'node:assert/strict';

const base = process.argv[2];
const PASSWORD = 'solo-per-i-test';
const PLUGIN = '/Plugins/ec0cbbdf34b04f5fa4880f284dc0752e/Configuration';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function call(auth, method, path, body) {
    const { token, device = 'setup', client = 'test' } = auth || {};
    const response = await fetch(base + path, {
        method,
        headers: {
            Authorization: `MediaBrowser Client="${client}", Device="${device}", DeviceId="${device}", Version="1"` + (token ? `, Token="${token}"` : ''),
            ...(body !== undefined && { 'Content-Type': 'application/json' })
        },
        body: body === undefined ? undefined : JSON.stringify(body)
    });
    const text = await response.text();
    assert.ok(response.ok, `${method} ${path}: ${response.status} ${text.slice(0, 200)}`);
    return text ? JSON.parse(text) : null;
}

async function login(name, device, client) {
    const data = await call({ device, client }, 'POST', '/Users/AuthenticateByName', { Username: name, Pw: PASSWORD });
    return { id: data.User.Id, token: data.AccessToken, device, client };
}

/** App TV: dichiara di saper mostrare messaggi e ascolta sul WebSocket, come Jellyfin per Android TV. */
async function openTv(name, device, client = 'Jellyfin Android TV') {
    const tv = { ...await login(name, device, client), texts: [] };
    await call(tv, 'POST', '/Sessions/Capabilities/Full', {
        PlayableMediaTypes: ['Video', 'Audio'], SupportedCommands: ['DisplayMessage'], SupportsMediaControl: true
    });
    tv.connect = () => new Promise((resolve, reject) => {
        tv.socket = new WebSocket(`${base.replace('http', 'ws')}/socket?ApiKey=${tv.token}&deviceId=${device}`);
        tv.socket.onopen = resolve;
        tv.socket.onerror = reject;
        tv.socket.onmessage = event => {
            const message = JSON.parse(event.data);
            if (message.MessageType === 'GeneralCommand' && message.Data.Name === 'DisplayMessage') {
                assert.ok(message.Data.Arguments.TimeoutMs, 'senza TimeoutMs le app web aprono una finestra');
                tv.texts.push(message.Data.Arguments.Text);
            }
        };
    });
    // Senza questo segnale il server chiude la connessione dopo un minuto.
    setInterval(() => { if (tv.socket.readyState === 1) tv.socket.send('{"MessageType":"KeepAlive"}'); }, 20000);
    const film = { ItemId: 'a'.repeat(32), PlaySessionId: device };
    tv.play = () => call(tv, 'POST', '/Sessions/Playing', { ...film, Item: { Id: film.ItemId, Name: 'Film', Type: 'Movie' } });
    tv.stop = () => call(tv, 'POST', '/Sessions/Playing/Stopped', film);
    await tv.connect();
    return tv;
}

async function until(condition, seconds, what) {
    for (const end = Date.now() + seconds * 1000; Date.now() < end; await sleep(200)) if (condition()) return;
    assert.fail('attesa scaduta: ' + what);
}

assert.equal((await call(null, 'GET', '/System/Info/Public')).StartupWizardCompleted, false, 'Serve un server nuovo: non eseguire sul server vero.');
await call(null, 'POST', '/Startup/Configuration', { UICulture: 'it', MetadataCountryCode: 'IT', PreferredMetadataLanguage: 'it' });
await call(null, 'GET', '/Startup/User');
await call(null, 'POST', '/Startup/User', { Name: 'admin', Password: PASSWORD });
await call(null, 'POST', '/Startup/Complete');
const admin = await login('admin', 'pc-admin', 'test');
const ids = {};
for (const name of ['Anna', 'Bruno', 'Carla', 'Dario']) ids[name] = (await call(admin, 'POST', '/Users/New', { Name: name, Password: PASSWORD })).Id;
const config = await call(admin, 'GET', PLUGIN);
assert.equal(config.TvNotices, true);
const seerr = (subject, type = 'movie') => call(null, 'POST', '/Bacheca/Webhook/seerr?key=' + config.WebhookKey,
    { notification_type: 'MEDIA_AVAILABLE', subject, media: { media_type: type } });
const write = (Title, Message, users) => call(admin, 'POST', '/Bacheca', { Title, Message, UserIds: users && users.map(u => ids[u]) });

const anna = await openTv('Anna', 'tv-anna');
const bruno = await openTv('Bruno', 'tv-bruno');
const carla = await openTv('Carla', 'web-carla', 'Jellyfin Web');
const dario = await openTv('Dario', 'tv-dario');
await bruno.play();
setInterval(() => call(carla, 'GET', '/Bacheca').catch(() => {}), 30000);
await call(carla, 'GET', '/Bacheca');
await seerr('Dune (2021)');
await call(admin, 'POST', '/Bacheca', { Title: 'Riservato', AdminOnly: true });
const letto = await write('Già letto', '', ['Dario']);
await call({ ...dario }, 'POST', `/Bacheca/${letto.Id}/Letto`);
await write('Manutenzione', 'Stasera\nil server si riavvia. ' + 'x'.repeat(200), ['Dario']);

const results = [];
const test = (name, body) => results.push(body().then(
    () => { console.log('ok    ' + name); return 0; },
    error => { console.log('FAIL  ' + name + '\n      ' + error.message); return 1; }));

test('TV ferma: un avviso; i nuovi arrivi ravvicinati si raccolgono alla riapertura', async () => {
    await until(() => anna.texts.length, 170, 'primo avviso');
    assert.deepEqual(anna.texts, ['🎬 Nuovo film disponibile: «Dune (2021)»']);
    await seerr('Severance', 'tv');
    await write('', 'Solo testo');
    await sleep(15000);
    assert.equal(anna.texts.length, 1, 'niente raffiche');
    anna.socket.close();
    await sleep(6000);
    await anna.connect();
    await until(() => anna.texts.length === 2, 30, 'riepilogo');
    assert.equal(anna.texts[1], '🔔 2 nuovi annunci: 📢 Avviso, «Severance»');
});

test('TV in riproduzione: niente fino alla fine', async () => {
    await sleep(165000);
    assert.deepEqual(bruno.texts, []);
    await bruno.stop();
    await until(() => bruno.texts.length, 30, 'avviso a fine film');
    assert.match(bruno.texts[0], /^🔔 3 nuovi annunci: .*«Dune \(2021\)»$/);
});

test('solo annunci destinati all\'utente e non letti', async () => {
    await until(() => dario.texts.length, 170, 'avviso');
    assert.equal(dario.texts[0], '🔔 2 nuovi annunci: Manutenzione, «Dune (2021)»');
});

test('chi ha la campanella non riceve il doppione', async () => {
    await sleep(175000);
    assert.equal(carla.socket.readyState, 1, 'connessione caduta: prova non valida');
    assert.deepEqual(carla.texts, []);
});

const failed = (await Promise.all(results)).reduce((a, b) => a + b, 0);
console.log(failed ? `\n${failed} test falliti` : '\nTutti i test superati');
process.exit(failed ? 1 : 0);
