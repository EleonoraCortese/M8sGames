import { existsSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const manifestPath = 'dist/manifest.webmanifest';
assert.ok(existsSync(manifestPath), `${manifestPath} mancante`);
const m = JSON.parse(readFileSync(manifestPath, 'utf8'));
assert.equal(m.name, 'Funny Games');
assert.equal(m.lang, 'it');
assert.equal(m.display, 'standalone');
assert.equal(m.orientation, 'portrait');
for (const size of ['192x192', '512x512']) {
  assert.ok(m.icons.some((i) => i.sizes === size), `icona ${size} mancante`);
}
for (const i of m.icons) assert.ok(existsSync(`dist/${i.src}`), `file icona ${i.src} mancante in dist`);

assert.ok(existsSync('dist/sw.js'), 'dist/sw.js mancante');
const sw = readFileSync('dist/sw.js', 'utf8');
assert.ok(/url:\s*"index\.html"/.test(sw), 'index.html non in precache');
assert.ok(/url:\s*"assets\/index-[^"]+\.js"/.test(sw), 'bundle JS non in precache');

console.log('PWA OK: manifest valido, sw.js presente, precache include index.html e bundle JS');
