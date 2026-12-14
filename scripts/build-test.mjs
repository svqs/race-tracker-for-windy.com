// The private test plugin, "Race Tracker (test)": the same code, its own name (windy-plugin-racetrack-test, so it
// can never replace the public plugin), private (not in Windy's gallery: installed by its link, windy.com/plugins →
// Load plugin directly from URL), reading data/test/race.json instead of data/race.json (owner, 8 Dec 2026).
//   node scripts/build-test.mjs          → dist/ (then node scripts/package-plugin.mjs, as for the public plugin)
//   node scripts/build-test.mjs --serve  → served to Windy's developer mode, reading data/test/ from GitHub
// Windy's build reads src/pluginConfig.ts from disk, so the test settings are written there for the build and the
// file is put back afterwards, whatever happens.
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const FILE = 'src/pluginConfig.ts';
const serve = process.argv.includes('--serve');
const original = readFileSync(FILE, 'utf8');
const test = original
    .replace(/name: 'windy-plugin-racetrack'/, "name: 'windy-plugin-racetrack-test'")
    .replace(/title: '[^']*'/, "title: 'Race Tracker (test)'")
    .replace(/description: '[^']*'/, "description: 'Test version of Race Tracker with the live dashboard and the boat\\'s own instruments. Not for the public yet.'")
    .replace(/routerPath: '[^']*'/, "routerPath: '/racetrack-test'")
    .replace(/private: false/, 'private: true');
if (test === original || !test.includes('windy-plugin-racetrack-test') || !test.includes('private: true')) {
    throw new Error('src/pluginConfig.ts has changed: update scripts/build-test.mjs');
}
const restore = () => writeFileSync(FILE, original);
process.on('SIGINT', () => { restore(); process.exit(130); });
process.on('SIGTERM', () => { restore(); process.exit(143); });
writeFileSync(FILE, test);
// a clean dist/ like npm run build (package-plugin.mjs packs dist/package.json too; 14 Dec: the first publish of the
// test plugin stopped at "Missing dist/package.json")
if (!serve) { rmSync('dist', { recursive: true, force: true }); mkdirSync('dist'); }
let code = 1;
try {
    const r = spawnSync('npx', ['rollup', '-c', ...(serve ? ['-w'] : [])], {
        stdio: 'inherit', shell: process.platform === 'win32',
        env: { ...process.env, RT_EDITION: 'test', ...(serve ? { REAL_DATA: '1' } : { SERVE: 'false' }) },
    });
    code = r.status ?? 1;
    if (code === 0 && !serve) {copyFileSync('package.json', 'dist/package.json');}
} finally {
    restore();
}
process.exit(code);
