// Tests docs/assets/release-facts.js: the app facts shown on the download page come from one release.
'use strict';

const assert = require('node:assert');
const { appFacts, windowsFacts } = require('./docs/assets/release-facts.js');

const BASE = 'https://github.com/Horonomos-laps/Yana-studio/releases';
const SHA = 'a'.repeat(64);

function asset(tag, name, extra = {}) {
  return { name, size: 474865728, digest: `sha256:${SHA}`, browser_download_url: `${BASE}/download/${tag}/${name}`, ...extra };
}

function release(version, extra = {}) {
  const tag = `app-v${version}`;
  return {
    tag_name: tag,
    published_at: '2026-11-11T15:25:30Z',
    assets: [asset(tag, `Yana-${version}.dmg`), asset(tag, `Yana-${version}.zip`)],
    ...extra,
  };
}

// Empty and malformed input
assert.strictEqual(appFacts([]), null);
assert.strictEqual(appFacts(null), null);
assert.strictEqual(appFacts({ message: 'API rate limit exceeded' }), null);
assert.strictEqual(appFacts([{}]), null);

// Every field follows the same release
const facts = appFacts([release('1.1.0'), release('1.0.0')]);
assert.deepStrictEqual(facts, {
  version: '1.1.0',
  publishedAt: '2026-11-11T15:25:30Z',
  dmgUrl: `${BASE}/download/app-v1.1.0/Yana-1.1.0.dmg`,
  zipUrl: `${BASE}/download/app-v1.1.0/Yana-1.1.0.zip`,
  notesUrl: `${BASE}/tag/app-v1.1.0`,
  size: '475 MB',
  sha256: SHA,
});

// Drafts, pre-releases, foreign tags and releases without a .dmg are skipped
const skipped = [
  release('9.0.0', { draft: true }),
  release('8.0.0', { prerelease: true }),
  { tag_name: 'v7.0.0', assets: [] },
  release('6.0.0', { assets: [] }),
  release('1.0.0'),
];
assert.strictEqual(appFacts(skipped).version, '1.0.0');

// A download URL outside this repository is never offered
const foreign = release('2.0.0', { assets: [asset('app-v2.0.0', 'x.dmg', { browser_download_url: 'https://example.com/x.dmg' })] });
assert.strictEqual(appFacts([foreign]), null);

// Missing or malformed digest and missing zip give empty values, not the old ones
const bare = release('1.2.0', { assets: [asset('app-v1.2.0', 'Yana.dmg', { digest: 'sha256:<script>' })] });
assert.strictEqual(appFacts([bare]).sha256, '');
assert.strictEqual(appFacts([bare]).zipUrl, '');

// Over-long and traversal-like tags do not match
assert.strictEqual(appFacts([release('1.0.0/../..')]), null);
assert.strictEqual(appFacts([{ tag_name: 'app-v' + '1'.repeat(65536), assets: [] }]), null);

process.stdout.write('release facts: all checks passed\n');

// ---- Windows: its own win-v release, built with the Mac app and carrying the same number ----
const winRelease = (version, extra = {}) => {
  const tag = `win-v${version}`;
  return { tag_name: tag, published_at: '2026-11-11T16:00:00Z', assets: [asset(tag, `Yana-Studio-${version}-win-x64.zip`, { size: 190000000 }), asset(tag, `Yana-Studio-${version}-win-x64.zip.sha256`, { size: 100 })], ...extra };
};

assert.strictEqual(windowsFacts([]), null);
assert.strictEqual(windowsFacts(null), null);
assert.strictEqual(windowsFacts({ message: 'rate limit' }), null);
assert.strictEqual(windowsFacts([{}]), null);
assert.strictEqual(windowsFacts([release('1.1.3')]), null, 'a Mac release is not a Windows download');

const win = windowsFacts([winRelease('1.1.3')]);
assert.strictEqual(win.version, '1.1.3');
assert.strictEqual(win.zipUrl, `${BASE}/download/win-v1.1.3/Yana-Studio-1.1.3-win-x64.zip`);
assert.strictEqual(win.notesUrl, `${BASE}/tag/win-v1.1.3`, 'notes are the Windows release');
assert.strictEqual(win.size, '190 MB');
assert.strictEqual(win.sha256, SHA);

// the two lines never read each other
assert.strictEqual(appFacts([winRelease('1.1.3'), release('1.1.2')]).version, '1.1.2', 'the Mac block ignores Windows releases');
assert.strictEqual(windowsFacts([release('1.1.3'), winRelease('1.1.2')]).version, '1.1.2', 'the Windows block ignores Mac releases');

// newest Windows release without a zip is skipped, an older one that has it is used
assert.strictEqual(windowsFacts([winRelease('1.1.4', { assets: [] }), winRelease('1.1.3')]).version, '1.1.3');
// drafts, prereleases, release candidates and downloads from elsewhere are ignored
assert.strictEqual(windowsFacts([winRelease('1.1.3', { draft: true })]), null);
assert.strictEqual(windowsFacts([winRelease('1.1.3', { prerelease: true })]), null);
assert.strictEqual(windowsFacts([winRelease('1.1.3', { tag_name: 'win-v1.1.3-rc1' })]), null);
const otherHost = winRelease('1.1.3');
otherHost.assets[0].browser_download_url = 'https://evil.example/Yana-Studio-1.1.3-win-x64.zip';
assert.strictEqual(windowsFacts([otherHost]), null, 'a download from another address is refused');
const noDigest = winRelease('1.1.3');
delete noDigest.assets[0].digest;
assert.strictEqual(windowsFacts([noDigest]).sha256, '', 'no checksum is shown rather than a wrong one');

// ---- the three download pages carry a Windows block wired to those hooks ----
const fs = require('node:fs');
for (const page of ['download.html', 'download-en.html', 'download-ko.html']) {
  const html = fs.readFileSync(`./docs/${page}`, 'utf8');
  assert.strictEqual((html.match(/id="windows"/g) || []).length, 1, `${page}: one Windows block`);
  for (const hook of ['data-win-zip', 'data-win-sha', 'data-win-version', 'data-win-size', 'data-win-notes', 'data-win-soon', 'data-win-ready']) assert.ok(html.includes(hook), `${page}: ${hook}`);
  assert.ok(/data-win-ready hidden/.test(html), `${page}: the download part is hidden until a release exists`);
  assert.ok(/data-win-soon/.test(html), `${page}: shows "coming soon" first`);
  assert.ok(html.includes('SmartScreen'), `${page}: tells about the SmartScreen warning`);
  assert.ok(html.includes('Get-FileHash'), `${page}: shows how to check the checksum`);
  assert.ok(!/win-v\d/.test(html), `${page}: no hard-coded Windows release, the numbers come from the release`);
  assert.ok(html.includes('data-dl-dmg'), `${page}: the macOS download is still there`);
  assert.ok(html.includes('[hidden]{display:none!important}'), `${page}: hidden wins over inline display, or the unavailable download would show`);
  const sectionStart = html.indexOf('id="whats-new-113"');
  const pills = [...html.matchAll(/class="floating-hero-pill" style="margin-bottom: 12px;?">([^<]+)<\/p>/g)].filter(m => m.index > sectionStart).map(m => m[1]);
  assert.strictEqual(new Set(pills.slice(0, 2)).size, 2, `${page}: the new and the earlier block have different labels`);
  const newTitle = html.slice(sectionStart, html.indexOf('</h2>', sectionStart));
  assert.ok(newTitle.includes('1.1.3'), `${page}: the first block is the 1.1.3 one`);
  const notes = /id="whats-new-113"[\s\S]*?<div class="info-grid[\s\S]*?\n    <\/div>/.exec(html);
  assert.ok(notes, `${page}: a 1.1.3 section`);
  assert.strictEqual((notes[0].match(/class="info-card/g) || []).length, 6, `${page}: six cards`);
  assert.ok(!/menu bar|thanh menu|메뉴 막대/i.test(notes[0].replace(/\([^)]*menu bar[^)]*\)|\([^)]*thanh menu[^)]*\)|\([^)]*메뉴 막대[^)]*\)/gi, '')), `${page}: 1.1.3 notes say nothing new about the Swift app`);
}
console.log('windows release facts: PASS');
