// Tests that the architecture diagrams show the Windows edition and stay honest about what is verified.
'use strict';

const assert = require('node:assert');
const fs = require('node:fs');

const read = file => fs.readFileSync(`./docs/${file}`, 'utf8');

// Whitepaper figure 2 (vi, en)
for (const [file, macLine, winLine] of [
  ['assets/fig-ecosystem-2026-11-vi.svg', 'app macOS · Studio IDE', 'bản Windows: chỉ Studio IDE'],
  ['assets/fig-ecosystem-2026-11-en.svg', 'macOS app · Studio IDE', 'Windows build: Studio IDE only'],
]) {
  const svg = read(file);
  assert.ok(svg.includes(macLine) && svg.includes(winLine), `${file}: Mac line and Windows line`);
  assert.strictEqual((svg.match(/<svg\b/g) || []).length, 1, `${file}: one svg element`);
  assert.strictEqual((svg.match(/<text\b/g) || []).length, (svg.match(/<\/text>/g) || []).length, `${file}: text tags are balanced`);
  assert.strictEqual((svg.match(/<rect\b/g) || []).length, 5, `${file}: five boxes, none added or lost`);
  // the three lines inside the Yana-studio box (y 300 to 384) fit in it
  const ys = [...svg.matchAll(/<text x="450\.0" y="([\d.]+)"[^>]*>(Yana-studio|[^<]*(?:Studio IDE)[^<]*)<\/text>/g)].map(match => Number(match[1]));
  assert.ok(ys.length === 3 && ys.every(y => y > 300 && y < 384), `${file}: three lines inside the box`);
}

// Architecture pages (vi, en, ko): a Windows node next to Wheelbot, in the same row, not inside the "verified" node
for (const file of ['architecture.html', 'architecture-en.html', 'architecture-ko.html']) {
  const html = read(file);
  const row = /<div class="diagram-row">(?:(?!<div class="diagram-row">)[\s\S])*?Wheelbot[\s\S]*?<\/div>\s*<\/div>/.exec(html)?.[0] || '';
  assert.ok(row.includes('Studio · Windows'), `${file}: Windows node in the last row`);
  assert.strictEqual((row.match(/diagram-node tier-surface/g) || []).length, 3, `${file}: three surfaces in the last row`);
  const verified = /<strong>Studio · (?:Runtime CLI|런타임 CLI)<\/strong><span>[^<]*<\/span>/.exec(html)?.[0] || '';
  assert.ok(verified && !/Windows/.test(verified), `${file}: the verified Studio node does not claim Windows`);
  assert.ok(/not code-signed|chưa ký số|코드 서명 없음/.test(row), `${file}: says the Windows build is not signed`);
}
console.log('architecture windows: PASS');
