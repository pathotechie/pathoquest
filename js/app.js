import { CONFIG } from '../config.js';
import { loadBank } from './bank.js';
import { loadProgress, saveProgress } from './store.js';
import { recordAnswer } from './srs.js';
import { buildDailyQuest, withShuffledOptions } from './quest.js';
import { xpFor, rankFor } from './xp.js';
import { exportCode, importCode } from './backup.js';
import { heatmap } from './stats.js';
import { renderHome, renderQuestion, renderSummary } from './ui/screens.js';

const app = document.getElementById('app');
const ls = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
};
const S = { bank: [], source: '', progress: loadProgress(), timed: ls.get('pq.timed') === '1', focus: ls.get('pq.focus') || '', run: null };
let tick = null;

const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const levels = () => Object.fromEntries(heatmap(S.progress, [...new Set(S.bank.map(q => q.topic))]).map(h => [h.topic, h.level]));
const stopTimer = () => { clearInterval(tick); tick = null; };

function home() {
  stopTimer(); S.run = null;
  if (S.focus && !S.bank.some(q => q.topic === S.focus)) S.focus = '';
  app.innerHTML = renderHome({ progress: S.progress, bank: S.bank, source: S.source, timed: S.timed, focus: S.focus,
    questCount: buildDailyQuest(S.bank, S.progress, Date.now(), Math.random, S.focus).length });
  scrollTo(0, 0);
}

function start(list) {
  if (!list.length) return;
  list = list.map(q => withShuffledOptions(q));
  S.run = { list, i: 0, ordered: [], picked: null, results: [], xp: 0, xpBefore: S.progress.xp, levelsBefore: levels(), deadline: 0 };
  show(true);
}

function show(fresh = false) {
  const r = S.run, q = r.list[r.i];
  if (fresh && S.timed) {
    r.deadline = Date.now() + CONFIG.timedSeconds * 1000;
    stopTimer();
    tick = setInterval(() => {
      const left = Math.max(0, (r.deadline - Date.now()) / 1000);
      const bar = document.getElementById('timebar');
      if (bar) bar.style.width = (left / CONFIG.timedSeconds) * 100 + '%';
      if (left <= 0) answer('');
    }, 250);
  }
  const timeLeft = S.timed ? Math.max(0, (r.deadline - Date.now()) / 1000) : CONFIG.timedSeconds;
  app.innerHTML = renderQuestion({ q, index: r.i, total: r.list.length, ordered: r.ordered, picked: r.picked,
    timed: S.timed && r.picked === null, timeLeft, config: CONFIG, xpGained: r.xp });
  if (fresh) scrollTo(0, 0);
}

function answer(choice) {
  const r = S.run; if (!r || r.picked !== null) return;
  stopTimer();
  const q = r.list[r.i], correct = choice === q.answer;
  r.picked = choice;
  r.xp = xpFor({ module: q.module, correct, timed: S.timed, stainsOrdered: r.ordered.length, keyStainCount: q.keyStains.length });
  S.progress = recordAnswer(S.progress, q, correct, Date.now());
  S.progress.xp += r.xp;
  saveProgress(S.progress);
  r.results.push({ q, correct, xp: r.xp });
  show();
}

function next() {
  const r = S.run;
  if (r.i + 1 >= r.list.length) {
    stopTimer();
    const after = levels();
    const changes = Object.keys(after).filter(t => after[t] !== r.levelsBefore[t]).map(t => ({ topic: t, from: r.levelsBefore[t], to: after[t] }));
    app.innerHTML = renderSummary({ results: r.results, xpBefore: r.xpBefore, xpAfter: S.progress.xp, changes });
    S.run = null; scrollTo(0, 0); return;
  }
  Object.assign(r, { i: r.i + 1, ordered: [], picked: null, xp: 0 });
  show(true);
}

function zoom(src) {
  const o = document.createElement('div');
  o.className = 'zoom'; o.innerHTML = `<img alt="Zoomed image"><button aria-label="Close">✕</button>`;
  o.querySelector('img').src = src;
  o.onclick = () => o.remove();
  document.body.append(o);
}

app.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const act = b.dataset.act, r = S.run;
  if (act === 'quest') start(buildDailyQuest(S.bank, S.progress, Date.now(), Math.random, S.focus));
  else if (act === 'free') start(shuffle(S.bank.filter(q => q.topic === b.dataset.topic && q.module === b.dataset.module)));
  else if (act === 'stain' && r && r.picked === null) { r.ordered.push(+b.dataset.k); show(); }
  else if (act === 'pick') answer(r.list[r.i].options[+b.dataset.k]);
  else if (act === 'next') next();
  else if (act === 'home') home();
  else if (act === 'zoom') zoom(b.querySelector('img').src);
  else if (act === 'backup') backup();
  else if (act === 'restore') restore();
  else if (act === 'restore-yes') { S.progress = S.pending; S.pending = null; saveProgress(S.progress); home(); }
  else if (act === 'restore-no') { S.pending = null; document.getElementById('restore-msg').textContent = ''; }
});

const say = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
async function backup() {
  const code = exportCode(S.progress);
  let copied = false;
  try { await navigator.clipboard.writeText(code); copied = true; } catch {}
  say('backup-out', `<p class="note">${copied ? 'Copied. Send it to yourself (WhatsApp, email) and keep it safe.' : 'Select and copy this code:'}</p>
    <textarea readonly rows="3" id="backup-code"></textarea>`);
  const t = document.getElementById('backup-code'); t.value = code; if (!copied) t.select();
}
function restore() {
  const msg = t => say('restore-msg', t);
  try {
    S.pending = importCode(document.getElementById('restore-code').value);
    const now = S.progress, then = S.pending;
    msg(`<p>Replace your current progress (<b>${now.xp} XP</b>, ${rankFor(now.xp).name}) with this backup (<b>${then.xp} XP</b>, ${rankFor(then.xp).name})?</p>
      <div class="row"><button class="go" data-act="restore-yes">Yes, restore</button><button data-act="restore-no">Cancel</button></div>`);
  } catch (e) { S.pending = null; msg(`<p class="err">${e.message}</p>`); }
}
app.addEventListener('change', e => {
  if (e.target.id === 'timed') { S.timed = e.target.checked; ls.set('pq.timed', S.timed ? '1' : '0'); }
  if (e.target.id === 'focus') { S.focus = e.target.value; ls.set('pq.focus', S.focus); home(); }
});
document.addEventListener('error', e => {
  if (e.target.tagName === 'IMG' && e.target.closest('.img')) e.target.closest('.img').outerHTML = '<div class="img missing">Image unavailable</div>';
}, true);
document.getElementById('brand').addEventListener('click', home);

// index.html?check : shows the owner which Sheet rows were skipped and why.
function checkView(errors) {
  const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  app.innerHTML = `<section class="card"><h2>Question bank check</h2>
    <p>Source: <b>${S.source}</b> · ${S.bank.length} questions loaded · ${errors.length} rows skipped.</p>
    ${errors.length ? `<ol>${errors.map(e => `<li>${esc(e)}</li>`).join('')}</ol>` : '<p>Every row is fine.</p>'}
    <div class="row"><button class="go" data-act="home">Play</button></div></section>`;
}

app.innerHTML = '<p class="note">Loading question bank…</p>';
loadBank({ url: CONFIG.sheetCsvUrl, fallbackUrl: 'data/bank.json',
  cache: { get: () => ls.get('pq.bank.csv'), set: t => ls.set('pq.bank.csv', t) } })
  .then(({ questions, errors, source }) => {
    S.bank = questions; S.source = source;
    if (errors.length) console.warn('Pathology Quest: rows skipped', errors);
    if (/[?&]check\b/.test(location.search)) return checkView(errors);
    home();
  })
  .catch(() => { app.innerHTML = '<p class="note">Could not load the question bank. Check your connection and reload.</p>'; });
