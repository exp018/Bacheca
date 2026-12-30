// Titoli degli avvisi di Maintainerr, con i testi presi dal suo sorgente (v3.36).
// Uso: avviare tests/TestHost, poi node tests/maintainerr-test.mjs [http://127.0.0.1:5099]
import assert from 'node:assert/strict';

const base = process.argv[2] || 'http://127.0.0.1:5099';
const headers = { 'X-Test-User': '11111111-1111-1111-1111-111111111111', 'X-Test-Admin': '1' };
const DARK = 'aa'.repeat(16), BOYS = 'bb'.repeat(16), GONE = 'cc'.repeat(16); // vedi TestLibrary
let n = 0;

async function check(name, expected, { type = 'MEDIA_ADDED_TO_COLLECTION', items, message }) {
    // Nome sempre diverso, altrimenti scatta il controllo dei doppioni.
    const collection = `serie TV a scadenza tra: 60 giorni (${process.pid}-${++n})`;
    const response = await fetch(`${base}/Bacheca/Webhook/maintainerr?key=chiave123`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            notification_type: type, collectionName: collection, dayAmount: '60',
            mediaItems: items && JSON.stringify(items), message: message.replace('{c}', collection)
        })
    });
    assert.equal(response.status, 200, name);
    const all = (await (await fetch(`${base}/Bacheca/Admin`, { headers })).json());
    const found = (all.items || all.Items || all).find(a => (a.auto || a.Auto)?.[a.auto ? 'collection' : 'Collection'] === collection);
    const auto = found && Object.fromEntries(Object.entries(found.auto || found.Auto).map(([k, v]) => [k.toLowerCase(), v]));
    assert.deepEqual(auto ? { titles: auto.titles, count: auto.count } : null, expected, name);
    if (found) await fetch(`${base}/Bacheca/${found.id || found.Id}`, { method: 'DELETE', headers });
    console.log('ok', name);
}

const many = "📂 These media items have been added to '{c}'.\n\n";
await check('più titoli, solo id: dalla libreria', { titles: ['Dark', 'The Boys - Stagione 2'], count: 2 },
    { items: [{ mediaServerId: DARK }, { mediaServerId: BOYS }], message: many + '* Dark \n* The Boys - season 2' });
await check('uno non più in libreria: resta nel conteggio', { titles: ['Dark'], count: 2 },
    { items: [{ mediaServerId: DARK }, { mediaServerId: GONE }], message: many + '* Dark \n* 1 item that no longer exists in the media server' });
await check('nessuno in libreria: dalle righe del messaggio', { titles: ['Lost', 'Alien'], count: 2 },
    { items: [{ mediaServerId: GONE }, { mediaServerId: GONE }], message: many + '* Lost (requested by mario) \n* Alien' });
await check('mediaItems assente', { titles: ['Lost', 'Alien'], count: 2 }, { message: many + '* Lost \n* Alien' });
await check('un titolo con apostrofi', { titles: ["L'attacco dei giganti"], count: 1 },
    { items: [{ mediaServerId: GONE }], message: "📂 'L'attacco dei giganti' has been added to '{c}'." });
await check('title già presente', { titles: ['Dune'], count: 1 },
    { items: [{ mediaServerId: DARK, title: 'Dune' }], message: "📂 'Dune' has been added to '{c}'." });
await check('nessun titolo: niente avviso con il nome della lista', null,
    { items: [{ mediaServerId: GONE }, { mediaServerId: GONE }], message: many + '{media_items}' });
await check('elemento sparito: niente avviso', null,
    { items: [{ mediaServerId: GONE }], message: "✅ '1 item that no longer exists in the media server' has been handled by '{c}'.", type: 'MEDIA_ADDED_TO_COLLECTION' });
