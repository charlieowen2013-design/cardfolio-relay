// Pure parsing helpers for Cardmarket's public price guide and product catalogue files.
// Keys are matched tolerantly (case and punctuation ignored) so small naming differences
// such as "avg-foil" vs "avgFoil" vs "avg-holo" do not break the run. A truly different
// shape throws with the keys it saw, so the scheduled job fails loudly instead of publishing junk.

export const BASE_FIELDS = ['avg', 'low', 'trend', 'avg1', 'avg7', 'avg30'];
export const GUIDE_FIELDS = ['idProduct', ...BASE_FIELDS, ...BASE_FIELDS.map(f => f + 'Foil')];
export const PRODUCT_FIELDS = ['idProduct', 'name', 'idExpansion', 'idCategory'];

const norm = k => String(k).toLowerCase().replace(/[^a-z0-9]/g, '');

function normalise(row) {
  const n = {};
  for (const [k, v] of Object.entries(row)) n[norm(k)] = v;
  return n;
}

const num = v => {
  const x = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  return typeof x === 'number' && Number.isFinite(x) ? Math.round(x * 100) / 100 : null;
};

export function findRows(raw) {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === 'object') {
    for (const v of Object.values(raw)) {
      if (Array.isArray(v) && v.length && typeof v[0] === 'object') return v;
    }
  }
  throw new Error('No array of rows found in file');
}

export function slimGuide(raw) {
  const rows = findRows(raw);
  const out = [];
  let sawTrend = false;
  for (const r of rows) {
    const n = normalise(r);
    const id = Number(n.idproduct);
    if (!Number.isInteger(id)) continue;
    const row = [id];
    let any = false;
    for (const f of BASE_FIELDS) {
      const v = num(n[f]);
      row.push(v);
      if (v !== null) any = true;
      if (f === 'trend' && v !== null) sawTrend = true;
    }
    for (const f of BASE_FIELDS) {
      const v = num(n[f + 'foil'] ?? n[f + 'holo']);
      row.push(v);
      if (v !== null) any = true;
    }
    if (any) out.push(row);
  }
  if (!out.length || !sawTrend) {
    throw new Error(`Unexpected price guide shape. Sample keys: ${Object.keys(rows[0] ?? {}).join(', ')}`);
  }
  return { fields: GUIDE_FIELDS, rows: out };
}

export function slimProducts(raw) {
  const rows = findRows(raw);
  const out = [];
  for (const r of rows) {
    const n = normalise(r);
    const id = Number(n.idproduct);
    if (!Number.isInteger(id) || typeof n.name !== 'string') continue;
    out.push([id, n.name, Number(n.idexpansion) || 0, Number(n.idcategory) || 0]);
  }
  if (!out.length) {
    throw new Error(`Unexpected product catalogue shape. Sample keys: ${Object.keys(rows[0] ?? {}).join(', ')}`);
  }
  return { fields: PRODUCT_FIELDS, rows: out };
}

// Used by discovery: pull a category and a sample product name out of the start of a catalogue file.
export function sampleFromSnippet(text) {
  const category = /"categoryName"\s*:\s*"([^"]*)"/.exec(text)?.[1] ?? null;
  const name = /"name"\s*:\s*"([^"]*)"/.exec(text)?.[1] ?? null;
  return { category, name };
}
