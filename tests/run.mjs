// Tutte le prove che non richiedono un Jellyfin vero. Le lancia anche la GitHub Action. Uso: node tests/run.mjs
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const tests = fileURLToPath(new URL('.', import.meta.url));
const host = join(tests, 'TestHost');
const url = 'http://127.0.0.1:5095';
const data = mkdtempSync(join(tmpdir(), 'bacheca-'));
const run = (command, ...args) => execFileSync(command, args, { stdio: 'inherit', cwd: host });

// Avvisi salvati dalla 1.3, per provare date e pulizia su dati vecchi.
const old = (id, daysAgo, auto, more) => ({
    Id: `00000000-0000-0000-0000-00000000000${id}`, Source: 'maintainerr', Kind: 'eliminazione', Title: 'x', Message: `vecchio ${id}`,
    CreatedAt: new Date(Date.now() - daysAgo * 86400000).toISOString(), Auto: { Key: 'added', Collection: 'Vecchia', ...auto }, ...more
});
writeFileSync(join(data, 'Bacheca.data.json'), JSON.stringify({
    Announcements: [
        old(1, 20, { Titles: ['Heat', 'Ran'], Count: 2, Days: 30 }),
        old(2, 20, { Titles: ['Tron'], Count: 1, Days: 30 }, { Link: '#/details?id=' + 'dd'.repeat(16) }),
        old(3, 33, { Titles: ['Passato'], Count: 1, Days: 30 }),
        old(4, 33, { Titles: ['Passato'], Count: 1, Days: 30 }, { Pinned: true })
    ]
}));

let server;
try {
    run('node', join(tests, 'check_i18n.js'));
    run('dotnet', 'build', '-v', 'q', '--nologo', '-clp:ErrorsOnly');
    server = spawn('dotnet', [join(host, 'bin', 'Debug', 'net10.0', 'Jellyfin.Plugin.Bacheca.dll')], {
        cwd: host, stdio: 'ignore', env: { ...process.env, BACHECA_TEST_URL: url, BACHECA_TEST_DATA: data }
    });
    for (let i = 0; ; i++) {
        try { await fetch(url + '/Bacheca/i18n.js'); break; } catch (error) {
            if (i === 60) throw error;
            await new Promise(resolve => setTimeout(resolve, 500));
        }
    }
    for (const test of ['web-test.mjs', 'maintainerr-test.mjs', 'cleanup-test.mjs']) run('node', join(tests, test), url);
    console.log('Tutte le prove superate');
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
} finally {
    if (server) {
        const closed = new Promise(resolve => server.once('exit', resolve));
        if (server.kill()) await closed;
    }
    rmSync(data, { recursive: true, force: true });
}
