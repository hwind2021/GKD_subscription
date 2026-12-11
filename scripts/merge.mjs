import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import JSON5 from 'json5';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = join(__dirname, '..', 'dist');
const MERGED = join(__dirname, '..', '.merged');
mkdirSync(MERGED, { recursive: true });

const SOURCES = [
  { name: 'Lin-arm/GKD_subscription', url: 'https://raw.githubusercontent.com/Lin-arm/GKD_subscription/main/dist/gkd.json5', type: 'primary' },
  { name: 'Lin-arm/gkd-Rules', url: 'https://raw.githubusercontent.com/Lin-arm/gkd-Rules/main/dist/gkd.json5', type: 'supplementary' },
];

async function fetchUrl(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.text();
}

const fetched = [];
for (const src of SOURCES) {
  try {
    console.log(`[fetch] ${src.name}`);
    const text = await fetchUrl(src.url);
    const data = JSON5.parse(text);
    fetched.push({ ...src, data });
    writeFileSync(join(MERGED, src.name.replace(/[/\.]/g, '_') + '.json5'), JSON.stringify(data, null, 2));
    console.log(`[fetch] ${src.name} OK, ${Object.keys(data.apps || {}).length} apps`);
  } catch (e) {
    console.warn(`[fetch] ${src.name} failed: ${e.message}`);
  }
}

if (fetched.length === 0) {
  console.error('All sources failed');
  process.exit(1);
}

// Merge: primary + supplementary overwrite
const primary = fetched.find(s => s.type === 'primary') || fetched[0];
const merged = JSON.parse(JSON.stringify(primary.data));

for (const src of fetched) {
  if (src.type === 'primary') continue;
  for (const [pkg, rules] of Object.entries(src.data.apps || {})) {
    if (merged.apps[pkg]) {
      console.log(`[merge] overwrite: ${pkg} from ${src.name}`);
    } else {
      console.log(`[merge] new: ${pkg} from ${src.name}`);
    }
    merged.apps[pkg] = rules;
  }
}

// Update metadata
merged.name = 'hwind2021的GKD订阅';
merged.id = 2063576960;
merged.checkUpdateUrl = './gkd.version.json5';

writeFileSync(join(DIST, 'gkd.json5'), JSON.stringify(merged, null, 2));

// Version file
const versionInfo = {
  version: Date.now(),
  buildTime: new Date().toISOString(),
  sources: fetched.map(s => ({ name: s.name, apps: Object.keys(s.data.apps || {}).length }))
};
writeFileSync(join(DIST, 'gkd.version.json5'), JSON.stringify(versionInfo, null, 2));

console.log(`[done] ${Object.keys(merged.apps || {}).length} apps, ${Object.keys(merged.globalGroups || {}).length} global groups`);
