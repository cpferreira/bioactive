// Real studies from PubMed for a compound (+ the health area it's scored for), sorted by
// strength of evidence. Titles, authors, journal and year come from PubMed; Claude only
// writes the one-sentence plain-English summary and pulls the participant count from each abstract.

export const STUDIES_VERSION = 1;
export type StudyType = 'Meta-analysis' | 'Randomized trial' | 'Cohort study' | 'Animal study' | 'Cell study';
export type Study = { pmid: string; type: StudyType; strength: number; title: string; authors: string; journal: string; year: string; n: number | null; summary: string; url: string };
type Fetch = (url: string, init?: any) => Promise<{ ok: boolean; status: number; json(): Promise<any>; text(): Promise<string> }>;

// Plain search terms for each compound and health area
const COMPOUND_TERM: Record<string, string> = {
  'Live cultures': 'probiotics', Postbiotics: 'postbiotics', 'Prebiotic fiber': 'prebiotics OR inulin', Polyphenols: 'polyphenols',
  'Soluble fiber & plant sterols': 'phytosterols OR "soluble fiber"', 'Omega-3 fats': '"omega-3 fatty acids"', 'Fermentation peptides': '"bioactive peptides" AND fermented',
  'Dairy fats (CLA)': '"conjugated linoleic acid"', 'Fermentation compounds': '"fermented foods"', Choline: 'choline', 'Milk peptides': '"milk peptides"',
  'Caffeine & L-theanine': 'caffeine AND theanine', Anthocyanins: 'anthocyanins', Spermidine: 'spermidine', 'Glutathione precursors': 'glutathione AND (cysteine OR "N-acetylcysteine")',
  Sulforaphane: 'sulforaphane', 'Lutein & zeaxanthin': 'lutein AND zeaxanthin', 'Beta-carotene': '"beta carotene"', Astaxanthin: 'astaxanthin', Lycopene: 'lycopene', 'Dietary fiber': '"dietary fiber"',
};
const PILLAR_TERM: Record<string, string> = {
  Gut: '(gut OR "gastrointestinal microbiome")', Heart: '(cardiovascular OR cholesterol OR "blood pressure")', Inflammation: '(inflammation OR "C-reactive protein")',
  Brain: '(cognition OR brain)', Repair: '("oxidative stress" OR "DNA damage" OR autophagy)', Eyes: '(eye OR macular OR retina OR skin)',
};
const TYPES: { type: StudyType; strength: number; filter: string; max: number }[] = [
  { type: 'Randomized trial', strength: 4, filter: '"randomized controlled trial"[pt]', max: 3 },
  { type: 'Meta-analysis', strength: 4, filter: '"meta-analysis"[pt]', max: 2 },
  { type: 'Cohort study', strength: 3, filter: '("cohort studies"[mh] OR "observational study"[pt])', max: 2 },
  { type: 'Animal study', strength: 2, filter: '("animals"[mh] NOT "humans"[mh])', max: 2 },
  { type: 'Cell study', strength: 1, filter: '("in vitro techniques"[mh] OR "cells, cultured"[mh])', max: 1 },
];
const EU = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';

export function buildQuery(compound: string, pillar?: string) {
  const c = COMPOUND_TERM[compound] ?? `"${compound}"`;
  const p = pillar && PILLAR_TERM[pillar] ? ` AND ${PILLAR_TERM[pillar]}` : '';
  return `(${c})${p}`;
}

// PubMed only: titles, authors, journal, year (no summaries). Used directly by the app when no server is set up.
export async function searchPubMed(compound: string, pillar: string | undefined, fetch: Fetch, apiKey?: string): Promise<Study[]> {
  const key = apiKey ? `&api_key=${apiKey}` : '';
  const base = buildQuery(compound, pillar);
  const found: { pmid: string; type: StudyType; strength: number }[] = [];
  for (const t of TYPES) {
    const r = await fetch(`${EU}/esearch.fcgi?db=pubmed&retmode=json&sort=relevance&retmax=${t.max}&term=${encodeURIComponent(`${base} AND ${t.filter}`)}${key}`);
    if (!r.ok) continue;
    const ids: string[] = (await r.json()).esearchresult?.idlist ?? [];
    ids.forEach((pmid) => { if (!found.some((f) => f.pmid === pmid)) found.push({ pmid, type: t.type, strength: t.strength }); });
  }
  if (!found.length) return [];
  const r = await fetch(`${EU}/esummary.fcgi?db=pubmed&retmode=json&id=${found.map((f) => f.pmid).join(',')}${key}`);
  if (!r.ok) return [];
  const res = (await r.json()).result ?? {};
  return found.map((f) => {
    const d = res[f.pmid] ?? {};
    const names: string[] = (d.authors ?? []).map((a: any) => a.name);
    return {
      ...f, title: String(d.title ?? '').replace(/\.$/, ''), journal: d.source ?? '', year: String(d.pubdate ?? '').slice(0, 4),
      authors: names.length > 2 ? `${names[0]} et al.` : names.join(', '), n: null, summary: '', url: `https://pubmed.ncbi.nlm.nih.gov/${f.pmid}/`,
    };
  }).filter((s) => s.title);
}

// Abstracts → one-sentence summary + participant count
export async function summarize(studies: Study[], compound: string, fetch: Fetch, anthropicKey: string, model = 'claude-haiku-5-5', apiKey?: string): Promise<Study[]> {
  if (!studies.length) return studies;
  const key = apiKey ? `&api_key=${apiKey}` : '';
  const r = await fetch(`${EU}/efetch.fcgi?db=pubmed&rettype=abstract&retmode=xml&id=${studies.map((s) => s.pmid).join(',')}${key}`);
  const xml = r.ok ? await r.text() : '';
  const abstracts: Record<string, string> = {};
  for (const art of xml.split('<PubmedArticle>').slice(1)) {
    const id = art.match(/<PMID[^>]*>(\d+)<\/PMID>/)?.[1];
    const text = [...art.matchAll(/<AbstractText[^>]*>([\s\S]*?)<\/AbstractText>/g)].map((m) => m[1].replace(/<[^>]+>/g, '')).join(' ');
    if (id) abstracts[id] = text.slice(0, 2500);
  }
  const input = studies.map((s) => ({ pmid: s.pmid, type: s.type, title: s.title, abstract: abstracts[s.pmid] ?? '' }));
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': anthropicKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model, max_tokens: 1500,
      system: `For each study, write one neutral plain-English sentence (under 30 words) saying what it found about ${compound}, for a general reader. Say what was studied (people, animals or cells) and the result, including null or mixed results; never overstate. If the abstract is empty, summarize from the title only and keep it general. Also give the number of human participants (or null for animal/cell studies or if not stated). Reply with JSON only: [{"pmid": string, "summary": string, "n": number | null}]`,
      messages: [{ role: 'user', content: JSON.stringify(input) }],
    }),
  });
  if (!res.ok) return studies;
  const txt: string = ((await res.json()).content ?? []).map((c: any) => c.text ?? '').join('');
  try {
    const arr: { pmid: string; summary: string; n: number | null }[] = JSON.parse(txt.slice(txt.indexOf('['), txt.lastIndexOf(']') + 1));
    return studies.map((s) => { const a = arr.find((x) => String(x.pmid) === s.pmid); return a ? { ...s, summary: a.summary, n: typeof a.n === 'number' ? a.n : null } : s; });
  } catch { return studies; }
}

export const sortStudies = (s: Study[]) => [...s].sort((a, b) => b.strength - a.strength); // stable: trials, then meta-analyses, within strength 4
