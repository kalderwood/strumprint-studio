// Strumprint Studio · copies the public training library (Supabase view `library_samples`) into
// training/library/<year-month>.jsonl, one sample per line, plus training/library/summary.json.
// Each run rewrites the files from scratch, so samples that players deleted also leave the next copy.
// Needs Node 18 or later (built-in fetch). Apache License 2.0; the data itself is CC0 1.0.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs';

function config() {
  let url = process.env.SUPABASE_URL || '', key = process.env.SUPABASE_ANON_KEY || '';
  if (!url || !key) {
    try {
      const js = readFileSync('config.js', 'utf8');
      url = url || (js.match(/supabaseUrl\s*:\s*['"]([^'"]*)['"]/) || [])[1] || '';
      key = key || (js.match(/supabaseAnonKey\s*:\s*['"]([^'"]*)['"]/) || [])[1] || '';
    } catch (e) {}
  }
  return { url: url.replace(/\/$/, ''), key };
}

const { url, key } = config();
if (!url || !key) {
  console.log('Supabase is not connected yet (config.js is empty and no secrets are set). Nothing to copy.');
  process.exit(0);
}

const PAGE = 1000;
const rows = [];
for (let from = 0; ; from += PAGE) {
  const res = await fetch(`${url}/rest/v1/library_samples?select=id,kind,instrument,payload,created_at&order=id.asc`, {
    headers: { apikey: key, Authorization: `Bearer ${key}`, Range: `${from}-${from + PAGE - 1}`, 'Range-Unit': 'items' }
  });
  if (!res.ok) {
    const body = await res.text();
    if (res.status === 540 || /paused|not found|ENOTFOUND/i.test(body)) {
      console.error('The Supabase project looks paused. Restore it in the Supabase dashboard, then run this again.');
    } else {
      console.error(`Supabase answered ${res.status}: ${body.slice(0, 300)}`);
    }
    process.exit(1);
  }
  const page = await res.json();
  rows.push(...page);
  if (page.length < PAGE) break;
}

const dir = 'training/library';
if (existsSync(dir)) for (const f of readdirSync(dir)) if (f.endsWith('.jsonl')) rmSync(`${dir}/${f}`);
mkdirSync(dir, { recursive: true });

const byMonth = {};
for (const r of rows) (byMonth[(r.created_at || '').slice(0, 7) || 'undated'] ||= []).push(r);
for (const [month, list] of Object.entries(byMonth)) {
  writeFileSync(`${dir}/${month}.jsonl`, list.map(r => JSON.stringify(r)).join('\n') + '\n');
}

const count = (k) => rows.filter(r => r.kind === k).length;
const summary = {
  license: 'CC0-1.0',
  source: 'Strumprint Studio shared training library (Supabase view library_samples)',
  samples: rows.length,
  kinds: { fix: count('fix'), position: count('position'), taught: count('taught'), chord: count('chord'), camera: count('camera') },
  instruments: [...new Set(rows.map(r => r.instrument).filter(Boolean))].sort(),
  months: Object.keys(byMonth).sort()
};
writeFileSync(`${dir}/summary.json`, JSON.stringify(summary, null, 2) + '\n');
console.log(`Copied ${rows.length} samples in ${summary.months.length} monthly files.`);
