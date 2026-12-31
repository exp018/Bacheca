// Controlla le traduzioni: stesse chiavi e stessi segnaposto in tutte le lingue. Uso: node tests/check_i18n.js
const fs = require('fs');
const path = require('path');

let current = 'en';
global.window = { Intl };
global.document = { documentElement: { getAttribute: () => current } };
eval(fs.readFileSync(path.join(__dirname, '../src/Jellyfin.Plugin.Bacheca/Web/i18n.js'), 'utf8'));

const I = window.BachecaI18n;
const L = I.languages;
const holders = s => [...String(s).matchAll(/\{\w+\}/g)].map(m => m[0]).sort().join();
let errors = 0;
const fail = (...m) => { errors++; console.log('ERRORE', ...m); };

for (const l of Object.keys(L)) {
    for (const k of Object.keys(L.en)) {
        if (L[l][k] == null) fail(l, 'manca', k);
        else if (k !== 'quotes' && holders(L[l][k]) !== holders(L.en[k])) fail(l, 'segnaposto diversi', k);
    }
    for (const k of Object.keys(L[l])) if (!(k in L.en)) fail(l, 'chiave in più', k);

    current = l;
    const samples = [
        { key: 'movie', titles: ['Dune (2021)'], count: 1 },
        { key: 'tv', titles: ['Severance'], count: 1, seasons: '1, 2' },
        { key: 'added', titles: ['Interstellar'], count: 1, days: 30, collection: 'Film' },
        { key: 'soon', titles: ['A', 'B'], count: 10, days: 1 },
        { key: 'handled', titles: ['A'], count: 1 },
        { key: 'kept', titles: ['A'], count: 1 },
        { key: 'expiry', expiry: Date.now() / 1000 + 3 * 86400 }
    ];
    for (const auto of samples) {
        const a = I.announcement({ auto });
        if (process.argv.includes('-v')) console.log(l, '|', a.title, '|', a.message);
        if (/\{\w+\}|undefined|null/.test(a.title + a.message)) fail(l, 'testo incompleto', auto.key, a);
    }
}

// Il conto alla rovescia parte dalla data dell'avviso, non da oggi.
current = 'it';
for (const [ago, expected] of [[0, 'tra 60 giorni ('], [48, 'tra 12 giorni ('], [59, 'tra 1 giorno ('], [60, 'rimosso oggi.'], [61, 'rimosso a breve.']]) {
    const createdAt = new Date(Date.now() - ago * 86400000).toISOString();
    const { message } = I.announcement({ createdAt, auto: { key: 'added', titles: ['Dark'], count: 1, days: 60 } });
    if (!message.includes(expected)) fail('avviso di', ago, 'giorni fa:', message);
}

for (const [culture, expected] of [['de-AT', 'de'], ['pt-br', 'pt'], ['en-gb', 'en'], ['ja', 'en'], ['es_419', 'es']]) {
    current = culture;
    if (I.lang() !== expected) fail(culture, 'doveva usare', expected, 'invece di', I.lang());
    I.timeAgo(new Date(Date.now() - 2 * 86400000).toISOString());
}

console.log(errors ? errors + ' errori' : 'Traduzioni a posto: ' + Object.keys(L).join(', ') + ' (' + Object.keys(L.en).length + ' testi)');
process.exit(errors ? 1 : 0);
