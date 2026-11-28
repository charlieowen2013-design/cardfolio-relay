// Downloads Cardmarket's public daily price guide + singles catalogue for each game in games.json,
// slims them, and writes data/<game>/latest.json, data/<game>/products.json and data/manifest.json.
// Exits non-zero if any game failed, but still writes the ones that succeeded.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { slimGuide, slimProducts } from './lib.mjs';

const BASE = 'https://downloads.s3.cardmarket.com/productCatalog';
const games = JSON.parse(await readFile(new URL('../games.json', import.meta.url), 'utf8'));
const outDir = new URL('../data/', import.meta.url);

async function getJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'card-price-relay/1.0', Accept: 'application/json' } });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.json();
}

const manifest = { generatedAt: new Date().toISOString(), games: {} };
let failed = 0;

for (const [key, g] of Object.entries(games)) {
  try {
    const rawGuide = await getJson(`${BASE}/priceGuide/price_guide_${g.idGame}.json`);
    const rawProducts = await getJson(`${BASE}/productList/products_singles_${g.idGame}.json`);
    const guide = slimGuide(rawGuide);
    const products = slimProducts(rawProducts);
    const sourceCreatedAt = rawGuide.createdAt ?? null;

    const dir = new URL(`${key}/`, outDir);
    await mkdir(dir, { recursive: true });
    await writeFile(new URL('latest.json', dir), JSON.stringify({ ...guide, sourceCreatedAt, generatedAt: manifest.generatedAt }));
    await writeFile(new URL('products.json', dir), JSON.stringify(products));
    manifest.games[key] = { ok: true, idGame: g.idGame, prices: guide.rows.length, products: products.rows.length, sourceCreatedAt };
    console.log(`${key}: ${guide.rows.length} priced, ${products.rows.length} products`);
  } catch (e) {
    failed++;
    manifest.games[key] = { ok: false, error: String(e.message ?? e) };
    console.error(`${key}: FAILED ${e.message ?? e}`);
  }
}

await mkdir(outDir, { recursive: true });
await writeFile(new URL('manifest.json', outDir), JSON.stringify(manifest, null, 2));
process.exit(failed ? 1 : 0);
