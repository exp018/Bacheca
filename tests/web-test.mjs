// Lo script va solo nella pagina principale, anche con File Transformation installato (la 1.2.0 rompeva i *-index-html.*.chunk.js).
// Uso: avviare tests/TestHost, poi node tests/web-test.mjs [http://127.0.0.1:5099]
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const base = process.argv[2] || 'http://127.0.0.1:5099';
const folder = new URL('./TestHost/wwwroot/web/', import.meta.url);
const get = async path => {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    return response.text();
};

for (const path of ['/web/', '/web/index.html']) {
    assert.equal((await get(path)).split('plugin="Bacheca"').length - 1, 1, `${path}: lo script deve esserci una volta sola`);
    console.log('ok', path);
}
const chunks = readdirSync(folder).filter(name => name.endsWith('.js'));
assert.ok(chunks.length > 0);
for (const name of chunks) {
    assert.equal(await get('/web/' + name), readFileSync(new URL(name, folder), 'utf8'), `${name} non va modificato`);
    console.log('ok', name);
}
new Function(await get('/Bacheca/client.js')); // JavaScript valido
console.log('ok client.js');
