// Supabase Edge Function: POST /functions/v1/analyze  { product: ProductInput }
// Secrets: ANTHROPIC_API_KEY, USDA_API_KEY (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided automatically)
import { analyze, PIPELINE_VERSION, type ProductInput } from '../_shared/pipeline.ts';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const SB_URL = Deno.env.get('SUPABASE_URL')!;
const SB_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const db = (path: string, init: RequestInit = {}) => fetch(`${SB_URL}/rest/v1/${path}`, { ...init, headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json', ...(init.headers || {}) } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  let p: ProductInput;
  try { p = (await req.json()).product; } catch { return json({ error: 'Bad JSON' }, 400); }
  if (!p?.id || !p?.name) return json({ error: 'product.id and product.name are required' }, 400);
  const key = `${p.id}:v${PIPELINE_VERSION}`;

  // Shared cache: every product is analyzed once for all users
  try {
    const r = await db(`analyses?id=eq.${encodeURIComponent(key)}&select=result`);
    if (r.ok) { const rows = await r.json(); if (rows[0]) return json({ analysis: rows[0].result, cached: true }); }
  } catch { /* cache table missing: carry on */ }

  const anthropicKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!anthropicKey) return json({ error: 'ANTHROPIC_API_KEY is not set' }, 500);
  try {
    const analysis = await analyze(p, { anthropicKey, usdaKey: Deno.env.get('USDA_API_KEY') || 'DEMO_KEY', model: Deno.env.get('ANALYSIS_MODEL') || undefined, fetch });
    db('analyses', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ id: key, product_id: p.id, result: analysis }) }).catch(() => {});
    return json({ analysis, cached: false });
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 502);
  }
});
