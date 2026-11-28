// Finds which Cardmarket idGame belongs to which game by reading the first few KB of each
// singles catalogue. Run it once, then add the ids you want to games.json.
import { sampleFromSnippet } from './lib.mjs';

const BASE = 'https://downloads.s3.cardmarket.com/productCatalog/productList';

async function head(id) {
  const res = await fetch(`${BASE}/products_singles_${id}.json`, { headers: { 'User-Agent': 'card-price-relay/1.0' } });
  if (!res.ok) { await res.body?.cancel(); return null; }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let text = '';
  while (text.length < 8192) {
    const { done, value } = await reader.read();
    if (done) break;
    text += dec.decode(value, { stream: true });
  }
  await reader.cancel();
  return text;
}

const ids = Array.from({ length: 60 }, (_, i) => i + 1);
const found = [];
for (let i = 0; i < ids.length; i += 6) {
  await Promise.all(ids.slice(i, i + 6).map(async id => {
    try {
      const text = await head(id);
      if (text) found.push({ id, ...sampleFromSnippet(text) });
    } catch { /* ignore */ }
  }));
}
found.sort((a, b) => a.id - b.id);
for (const f of found) console.log(`idGame ${f.id}: category "${f.category}", sample product "${f.name}"`);
if (!found.length) { console.error('No catalogue files reachable. Check the downloads page for the current URL.'); process.exit(1); }
