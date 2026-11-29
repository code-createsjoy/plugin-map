// Build only the reviewed pure upstream drawing sources; never imports/executes vendored code.
// lot-map MIT, Copyright (c) 2026 Aleksei Volodin. See vendor/lot-map/LICENSE.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { stripTypeScriptTypes } = require('node:module');
const root = path.resolve(__dirname, '..');
const vendor = path.join(root, 'vendor', 'lot-map');
const sha = '0e831203adf3d3c9625d8e76d070ca077755ccd3';
function source(name) { return fs.readFileSync(path.join(vendor, name), 'utf8'); }
function strip(text) {
  return stripTypeScriptTypes(text.replace(/^import[^\n]*\n/gm, '').replace(/^export /gm, ''), { mode: 'strip' });
}
const liveFocus = require('./live-focus.cjs');
const setup = source('setup.ts').split('// ---- what the person set')[0];
if (!setup.includes('export const STATIONS') || !setup.includes('function ring')) throw Error('Upstream station markers changed');
// Exact two pure helpers from hooks/classify.ts at the pinned SHA; no classifier or remote runtime dependencies.
const helpers = `function shortModel(model) {
  const m = /claude-([a-z]+)-(\\d+)(?:-(\\d+))?/.exec(model);
  return m === null ? model : \`\${m[1]} \${m[2]}\${m[3] !== undefined ? \`.\${m[3]}\` : ''}\`;
}
function formatTokens(tokens) {
  const n = Math.max(0, Math.round(tokens));
  if (n < 1000) return String(n);
  const k = Math.round(n / 1000);
  return k < 1000 ? \`\${k}k\` : \`\${Math.round(n / 1_000_000)}M\`;
}
`;
const output = `// GENERATED from lot-map v0.14.2 ${sha} (MIT).
// Copyright (c) 2026 Aleksei Volodin. See vendor/lot-map/LICENSE.
// Adaptation: TypeScript/import/export removal; factory isolation; exact classify helpers only.
function createLotRenderer() {
${helpers}
${strip(source('palette.ts'))}
${strip(setup)}
${strip(liveFocus(source('draw.ts'))).replace("recent.filter(e => now - e.startedAt < PULSE_MS", "recent.filter(e => !e.silentStart && now - e.startedAt < PULSE_MS").replace("recent.filter(e => e.endedAt !== undefined && e.from", "recent.filter(e => !e.silentEnd && e.endedAt !== undefined && e.from").replace("recent.filter(e => now - e.startedAt < GLOW_MS / 2)", "recent.filter(e => !e.silentStart && now - e.startedAt < GLOW_MS / 2)")}
return {drawMap, routeOf, shownOf, STATIONS, MAP_ASPECT, PULSE_MS, GLOW_MS, ALARM_MS, SWITCH_MS, DONE_MS, TRAIL_HOLD_MS, TRAIL_FADE_MS};
}
`;
fs.writeFileSync(path.join(root, 'renderer.generated.js'), output);
const files = ['draw.ts', 'palette.ts', 'setup.ts', 'feed.ts', 'LICENSE'];
const manifest = { repository: 'https://github.com/alexeyw/lot-map', version: '0.14.2', commit: sha, license: 'MIT', copyright: 'Copyright (c) 2026 Aleksei Volodin', sourceFiles: files.map(name => ({ name, url: `https://raw.githubusercontent.com/alexeyw/lot-map/${sha}/${name === 'LICENSE' ? name : `hooks/${name}`}`, sha256: crypto.createHash('sha256').update(fs.readFileSync(path.join(vendor, name))).digest('hex') })), adaptation: 'TypeScript/import/export removal and factory isolation; three silentStart/silentEnd filters suppress hydrated event flights/beams; live-focus waiting loops,3s/2s route fade and keyed pulse groups are local adaptations. Pinned feed.ts foldRows is ported separately to feed.js. Exact formatTokens/shortModel helpers reproduced from pinned hooks/classify.ts.' };
fs.writeFileSync(path.join(vendor, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log('Built pinned lot-map renderer and source-hash manifest.');
