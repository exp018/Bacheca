// Titoli salvati o eliminati: spariscono dagli avvisi "In eliminazione". Si lancia con node tests/run.mjs, che prepara i dati vecchi.
import assert from 'node:assert/strict';

const base = process.argv[2];
const headers = { 'X-Test-User': '11111111-1111-1111-1111-111111111111', 'X-Test-Admin': '1' };
const id = pair => pair.repeat(16);

async function send(type, collectionName, items, dayAmount = '30') {
    const response = await fetch(`${base}/Bacheca/Webhook/maintainerr?key=chiave123`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notification_type: type, collectionName, dayAmount, message: '', mediaItems: JSON.stringify(items) })
    });
    assert.equal(response.status, 200);
    return JSON.stringify(await response.json());
}
const added = (...args) => send('MEDIA_ADDED_TO_COLLECTION', ...args);
const kept = (...args) => send('MEDIA_REMOVED_FROM_COLLECTION', ...args); // spento nelle impostazioni predefinite
const handled = (...args) => send('MEDIA_HANDLED', ...args);              // anche questo

/** Avvisi della collezione, come li riceve l'utente. */
async function list(collection) {
    const { Items, items } = await (await fetch(base + '/Bacheca', { headers })).json();
    return JSON.parse(JSON.stringify(Items || items), (key, value) => value && typeof value === 'object' && !Array.isArray(value)
        ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k[0].toLowerCase() + k.slice(1), v])) : value)
        .filter(a => (a.auto?.collection ?? null) === collection);
}
const titles = async collection => (await list(collection)).map(a => `${a.auto.titles.join('+')}/${a.auto.count}`);
function ok(name, actual, expected) {
    assert.deepEqual(actual, expected, name);
    console.log('ok', name);
}
const A = { mediaServerId: id('11'), title: 'A' }, B = { mediaServerId: id('22'), title: 'B' }, C = { mediaServerId: id('33'), title: 'C' };

await added('Uno', [A, B, C]);
assert.match(await kept('Altra', [A]), /disabled/i);
ok('stesso titolo in un\'altra collezione: non cambia', await titles('Uno'), ['A+B+C/3']);
assert.match(await kept('Uno', [{ mediaServerId: A.mediaServerId }]), /updated: 1/);
ok('titolo salvato: esce dall\'avviso', await titles('Uno'), ['B+C/2']);
await handled('Uno', [B]);
const [last] = await list('Uno');
ok('ne resta uno: torna il link alla scheda', [last.auto.titles, last.link], [['C'], '#/details?id=' + id('33')]);
await handled('Uno', [{ mediaServerId: id('33') }]);
ok('eliminati tutti: l\'avviso sparisce', await titles('Uno'), []);

await added('Due', [A], '30');
await added('Due', [A, B], '10');
ok('titolo rimesso in eliminazione: vale solo l\'avviso nuovo', await titles('Due'), ['A+B/2']);

await send('MEDIA_ABOUT_TO_BE_HANDLED', undefined, [C], '3');
ok('"ultimi giorni" arriva senza collezione', await titles(null), ['C/1']);
await handled('Tre', [C]);
ok('e si toglie lo stesso', await titles(null), []);

await added('Tanti', Array.from({ length: 10 }, (_, i) => ({ mediaServerId: id('4' + i), title: 'T' + i })));
await kept('Tanti', [0, 1, 2].map(i => ({ mediaServerId: id('4' + i) })));
ok('più di 8 titoli: compaiono quelli rimasti fuori', await titles('Tanti'), ['T3+T4+T5+T6+T7+T8+T9/7']);

ok('avvisi della 1.3: passata la data restano solo quelli fissati', (await titles('Vecchia')).sort(), ['Heat+Ran/2', 'Passato/1', 'Tron/1']);
await kept('Vecchia', [{ mediaServerId: id('55'), title: 'heat' }]);
await handled('Vecchia', [{ mediaServerId: id('dd') }]);
ok('avvisi della 1.3: riconosciuti dal titolo o dal link', (await titles('Vecchia')).sort(), ['Passato/1', 'Ran/1']);
