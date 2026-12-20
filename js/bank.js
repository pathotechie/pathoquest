import { parseCSV } from './csv.js';

/** @typedef {{id:string, module:'ihc'|'mcq'|'image'|'gross', topic:string, difficulty:string,
 *  hook:string, stem:string, image:string, options:string[], answer:string,
 *  stains:{name:string,result:string,positive:boolean}[], keyStains:string[],
 *  explanation:string, pitfall:string, outcome:string, explainer:string}} Question */

export const MODULES = ['ihc', 'mcq', 'image', 'gross'];
const COLS = ['id','module','topic','difficulty','hook','stem','image','options','answer','stains','key_stains','explanation','pitfall','outcome','explainer'];
const list = s => (s || '').split('|').map(x => x.trim()).filter(Boolean);
const isPositive = r => /\+|\bpos/i.test(r) && !/^\s*(neg|loss)/i.test(r);

/** Turn parsed CSV rows (header first) into validated questions. */
export function rowsToQuestions(rows) {
  const questions = [], errors = [], seen = new Set();
  if (!rows.length) return { questions, errors: ['The sheet is empty.'] };
  const head = rows[0].map(h => h.trim().toLowerCase().replace(/\s+/g, '_'));
  const idx = Object.fromEntries(COLS.map(c => [c, head.indexOf(c)]));
  rows.slice(1).forEach((r, n) => {
    const get = c => (idx[c] >= 0 ? (r[idx[c]] || '').trim() : '');
    const rowNo = n + 2, id = get('id');
    const fail = msg => errors.push(`Row ${rowNo} (${id || 'no id'}): ${msg}`);
    if (!id) return fail('missing id');
    if (seen.has(id)) return fail('duplicate id, kept the first one');
    const module = get('module').toLowerCase();
    if (!MODULES.includes(module)) return fail(`unknown module "${get('module')}"`);
    const options = list(get('options'));
    if (options.length !== 4) return fail(`needs exactly 4 options, found ${options.length}`);
    const answer = get('answer');
    if (!options.includes(answer)) return fail('answer must match one of the options exactly');
    if (!get('topic')) return fail('missing topic');
    seen.add(id);
    questions.push({
      id, module, topic: get('topic'), difficulty: get('difficulty'), hook: get('hook'), stem: get('stem'),
      image: get('image'), options, answer,
      stains: list(get('stains')).map(s => {
        const i = s.indexOf('=');
        const name = (i < 0 ? s : s.slice(0, i)).trim(), result = i < 0 ? 'Not given' : s.slice(i + 1).trim();
        return { name, result, positive: isPositive(result) };
      }),
      keyStains: list(get('key_stains')),
      explanation: get('explanation'), pitfall: get('pitfall'), outcome: get('outcome'), explainer: get('explainer'),
    });
  });
  return { questions, errors };
}

const fromText = t => rowsToQuestions(parseCSV(t || ''));

/** Load the bank: live Sheet CSV, else last cached copy, else bundled JSON. */
export async function loadBank({ fetchFn = globalThis.fetch, url, cache, fallbackUrl }) {
  if (url) {
    try {
      const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = setTimeout(() => ctl?.abort(), 8000);
      try {
        const res = await fetchFn(url, { signal: ctl?.signal, cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const text = await res.text();
        const { questions, errors } = fromText(text);
        if (questions.length) { try { cache?.set(text); } catch {} return { questions, errors, source: 'live' }; }
      } finally { clearTimeout(timer); }
    } catch {}
  }
  try { const r = fromText(cache?.get()); if (r.questions.length) return { ...r, source: 'cache' }; } catch {}
  const res = await fetchFn(fallbackUrl);
  return { questions: await res.json(), errors: [], source: 'bundled' };
}
