// Supabase Edge Function: POST /functions/v1/studies  { compound, pillar? }
// Secrets: ANTHROPIC_API_KEY (optional NCBI_API_KEY for higher PubMed rate limits)
import { searchPubMed, summarize, sortStudies, STUDIES_VERSION } from '../_shared/studies.ts';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const SB_URL = Deno.env.get('SUPABASE_URL')!; const SB_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const db = (path: string, init: RequestInit = {}) => fetch(`${SB_URL}/rest/v1/${path}`, { ...init, headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json', ...(init.headers || {}) } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  let body: { compound?: string; pillar?: string };
  try { body = await req.json(); } catch { return json({ error: 'Bad JSON' }, 400); }
  if (!body.compound) return json({ error: 'compound is required' }, 400);
  const key = `${body.compound}:${body.pillar ?? ''}:v${STUDIES_VERSION}`;
  try {
    const r = await db(`studies?id=eq.${encodeURIComponent(key)}&select=result,created_at`);
    if (r.ok) { const rows = await r.json(); if (rows[0] && Date.now() - Date.parse(rows[0].created_at) < 30 * 864e5) return json({ studies: rows[0].result, cached: true }); }
  } catch { /* no cache table */ }
  try {
    const ncbi = Deno.env.get('NCBI_API_KEY') || undefined;
    let studies = await searchPubMed(body.compound, body.pillar, fetch, ncbi);
    const ak = Deno.env.get('ANTHROPIC_API_KEY');
    if (ak) studies = await summarize(studies, body.compound, fetch, ak, Deno.env.get('ANALYSIS_MODEL') || undefined, ncbi);
    studies = sortStudies(studies);
    db('studies', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ id: key, result: studies, created_at: new Date().toISOString() }) }).catch(() => {});
    return json({ studies, cached: false });
  } catch (e) { return json({ error: String((e as Error).message || e) }, 502); }
});
