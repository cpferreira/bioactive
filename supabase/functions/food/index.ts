// Supabase Edge Function: POST /functions/v1/food
// Food lookups go through here so the USDA key stays on the server, and results are cached for everyone.
//   { action: "search", q, types? }  → USDA FoodData Central search JSON
//   { action: "detail", fdcId }      → USDA food JSON
//   { action: "barcode", upc }       → USDA branded match (search JSON, 1 result) or { foods: [] }
// Secret: USDA_API_KEY
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const SB_URL = Deno.env.get('SUPABASE_URL')!; const SB_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const KEY = Deno.env.get('USDA_API_KEY') || 'DEMO_KEY';
const FDC = 'https://api.nal.usda.gov/fdc/v1';
const db = (path: string, init: RequestInit = {}) => fetch(`${SB_URL}/rest/v1/${path}`, { ...init, headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json', ...(init.headers || {}) } });

async function cached(key: string, days: number, get: () => Promise<unknown>) {
  try {
    const r = await db(`food_cache?key=eq.${encodeURIComponent(key)}&select=data,created_at`);
    if (r.ok) { const rows = await r.json(); if (rows[0] && Date.now() - Date.parse(rows[0].created_at) < days * 864e5) return rows[0].data; }
  } catch { /* no cache table yet */ }
  const data = await get();
  db('food_cache', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ key, data, created_at: new Date().toISOString() }) }).catch(() => {});
  return data;
}
async function usda(url: string) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`USDA ${r.status}`);
  return r.json();
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  let b: { action?: string; q?: string; types?: string; fdcId?: number; upc?: string };
  try { b = await req.json(); } catch { return json({ error: 'Bad JSON' }, 400); }
  try {
    if (b.action === 'search' && b.q && b.q.trim().length >= 2) {
      const types = b.types || 'Foundation,SR Legacy,Branded';
      const q = b.q.trim().toLowerCase();
      // Search results have no household measures for basic foods ("1 large" egg), so their
      // portions are fetched in one batch call and attached before caching.
      return json(await cached(`search2:${types}:${q}`, 7, async () => {
        const j: any = await usda(`${FDC}/foods/search?api_key=${KEY}&pageSize=15&dataType=${encodeURIComponent(types)}&query=${encodeURIComponent(q)}`);
        const ids = (j.foods || []).filter((d: any) => d.dataType !== 'Branded').map((d: any) => d.fdcId);
        if (ids.length) try {
          const r = await fetch(`${FDC}/foods?api_key=${KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fdcIds: ids, format: 'full' }) });
          if (r.ok) { const full: any[] = await r.json(); const by = new Map(full.map((f) => [f.fdcId, f.foodPortions])); for (const d of j.foods) if (by.get(d.fdcId)) d.foodPortions = by.get(d.fdcId); }
        } catch { /* list falls back to 100 g */ }
        return j;
      }));
    }
    if (b.action === 'detail' && b.fdcId) return json(await cached(`detail:${b.fdcId}`, 30, () => usda(`${FDC}/food/${Number(b.fdcId)}?api_key=${KEY}`)));
    if (b.action === 'barcode' && b.upc && /^\d{6,14}$/.test(b.upc)) {
      return json(await cached(`barcode:${b.upc}`, 30, async () => {
        const s = await usda(`${FDC}/foods/search?api_key=${KEY}&dataType=Branded&pageSize=3&query=${b.upc}`);
        const hit = (s.foods || []).find((x: any) => String(x.gtinUpc || '').replace(/^0+/, '') === b.upc!.replace(/^0+/, ''));
        return hit ? await usda(`${FDC}/food/${hit.fdcId}?api_key=${KEY}`) : { notFound: true };
      }));
    }
    return json({ error: 'Unknown action' }, 400);
  } catch (e) { return json({ error: String((e as Error).message || e) }, 502); }
});
