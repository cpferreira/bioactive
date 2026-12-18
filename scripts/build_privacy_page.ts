// Writes docs/privacy.html from src/legal.ts, for GitHub Pages (Settings → Pages → main branch, /docs folder).
// Run: npx tsx scripts/build_privacy_page.ts
import { writeFileSync } from 'node:fs';
import { PRIVACY, EFFECTIVE, DISCLAIMER } from '../src/legal';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const body = PRIVACY.map((s) => `<h2>${esc(s.title)}</h2>\n${s.body.map((p) => `<p>${esc(p)}</p>`).join('\n')}`).join('\n');
writeFileSync('docs/privacy.html', `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bioactive · Privacy policy</title>
<style>body{max-width:680px;margin:0 auto;padding:40px 20px;font:16px/1.6 -apple-system,system-ui,sans-serif;color:#111;background:#fff}
h1{font:400 40px/1.1 Georgia,serif;margin:0 0 6px}h2{font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#666;margin:36px 0 8px;font-weight:500}
.date{color:#666;margin:0 0 24px}@media (prefers-color-scheme:dark){body{background:#0b0b0b;color:#eee}h2,.date{color:#999}}</style></head>
<body><h1>Privacy policy</h1><p class="date">Bioactive · effective ${EFFECTIVE}</p>
${body}
<h2>Health information</h2><p>${esc(DISCLAIMER)}</p>
</body></html>
`);
console.log('wrote docs/privacy.html');
