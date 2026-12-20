// Pure render functions: data in, HTML string out. Every Sheet-derived string goes through esc().
import { rankFor } from '../xp.js';
import { heatmap } from '../stats.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => (/^https?:\/\//i.test(u || '') ? esc(u) : '');

export const MODULE_LABEL = { ihc: 'IHC Detective', mcq: 'MCQ', image: 'Image spotter', gross: 'Gross spotter' };
const LEVEL_LABEL = { weak: 'Weak', mid: 'Getting there', strong: 'Strong', untested: 'Not enough data' };
const pct = x => Math.round(x * 100);

function rankBlock(xp) {
  const r = rankFor(xp);
  return `<div class="rank"><div class="rank-row"><b>${r.name}</b><span>${xp} XP${r.next ? ` · ${r.next - xp} to next rank` : ''}</span></div>
    <div class="bar"><i style="width:${pct(r.progress)}%"></i></div></div>`;
}

export function renderHome({ progress, bank, source, timed, questCount, focus = '' }) {
  const topics = [...new Set(bank.map(q => q.topic))];
  const played = topics.filter(t => progress.topicLog[t]?.length);
  const notStarted = topics.filter(t => !played.includes(t)).sort();
  const heat = heatmap(progress, played);
  const count = (t, m) => bank.filter(q => q.topic === t && q.module === m).length;
  return `
  <section class="hero">
    <div class="hero-text">
      <p class="eyebrow">Today's Quest</p>
      <h2>${questCount ? `${questCount} questions picked for you` : 'Nothing due. Explore a module below.'}</h2>
      <p class="sub">${focus ? `${esc(focus)} only: reviews due, then new questions.` : "Reviews you're due for, your weakest topic, and something new."}</p>
      <div class="row">
        <button class="go" data-act="quest" ${questCount ? '' : 'disabled'}>Start today's Quest</button>
        <label class="switch"><input type="checkbox" id="timed" ${timed ? 'checked' : ''}> Timed (60s each)</label>
        <label class="focus">Focus <select id="focus"><option value="">All topics</option>${[...topics].sort().map(t => `<option value="${esc(t)}"${t === focus ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      </div>
    </div>
    ${rankBlock(progress.xp)}
  </section>
  ${source !== 'live' ? `<p class="note">Playing the offline copy of the question bank.</p>` : ''}
  <section>
    <h3>Your topic map</h3>
    ${played.length ? '' : '<p class="note">Play a quest to build your topic map.</p>'}
    <div class="heat">${heat.map(h => `
      <div class="heat-row lvl-${h.level}">
        <span class="t">${esc(h.topic)}</span>
        <span class="track"><i style="width:${h.acc == null ? 0 : pct(h.acc)}%"></i></span>
        <span class="v">${h.acc == null ? LEVEL_LABEL.untested : `${pct(h.acc)}% · ${LEVEL_LABEL[h.level]}`}</span>
      </div>`).join('')}</div>
    ${notStarted.length ? `<details class="later"><summary>${notStarted.length} topic${notStarted.length > 1 ? 's' : ''} not started yet</summary><p>${notStarted.map(esc).join(' · ')}</p></details>` : ''}
  </section>
  <section>
    <h3>Free play</h3>
    <div class="modgrid">${topics.map(t => `
      <div class="topic-card"><b>${esc(t)}</b><div class="mods">${Object.keys(MODULE_LABEL).filter(m => count(t, m)).map(m =>
        `<button data-act="free" data-topic="${esc(t)}" data-module="${m}">${MODULE_LABEL[m]} <small>${count(t, m)}</small></button>`).join('')}</div></div>`).join('')}
    </div>
  </section>
  <section>
    <h3>Backup my progress</h3>
    <div class="card backup">
      <p>Changing phones? Copy your backup code, send it to yourself, then paste it on the new device. No login needed.</p>
      <div class="row"><button data-act="backup">Copy my backup code</button></div>
      <div id="backup-out"></div>
      <label for="restore-code"><b>Restore from a code</b></label>
      <textarea id="restore-code" rows="3" placeholder="Paste a code starting with PQ1."></textarea>
      <div class="row"><button data-act="restore">Restore</button></div>
      <div id="restore-msg" role="status"></div>
    </div>
  </section>`;
}

function media(q) {
  if (q.image) return `<button class="img" data-act="zoom" aria-label="Zoom image"><img src="images/${encodeURIComponent(q.image)}" alt="${esc(MODULE_LABEL[q.module])} for this question" loading="eager"></button>`;
  if (q.module === 'image' || q.module === 'gross') return `<div class="img missing">Image unavailable</div>`;
  return '';
}

export function renderQuestion({ q, index, total, ordered, picked, timed, timeLeft, config, xpGained }) {
  const done = picked !== null;
  const right = picked === q.answer;
  const report = config.reportFormUrl
    ? `<a href="${esc(config.reportFormUrl)}?usp=pp_url&entry.${esc(config.reportFieldId)}=${encodeURIComponent(q.id)}" target="_blank" rel="noopener">🚩 Report an error</a>` : '';
  const explainer = safeUrl(q.explainer) ? `<a href="${safeUrl(q.explainer)}" target="_blank" rel="noopener">🎬 Watch the explainer</a>` : '';
  return `
  <div class="qhead"><span>${index + 1} / ${total}</span><span class="tag">${esc(q.topic)}</span><span class="tag">${MODULE_LABEL[q.module]}</span></div>
  ${timed ? `<div class="timer"><i id="timebar" style="width:${(timeLeft / config.timedSeconds) * 100}%"></i></div>` : ''}
  <div class="qgrid">
    <div class="card">
      ${media(q)}
      ${q.hook ? `<p class="hook">${esc(q.hook)}</p>` : ''}
      <p class="stem">${esc(q.stem)}</p>
    </div>
    <div class="card">
      ${q.module === 'ihc' && q.stains.length ? `<h4>Order stains <small>(each beyond the key panel costs XP)</small></h4>
        <div class="stains">${q.stains.map((s, k) => {
          const shown = ordered.includes(k) || done;
          return `<button class="stain ${shown ? (s.positive ? 'pos' : 'neg') : ''}" data-act="stain" data-k="${k}" ${shown ? 'disabled' : ''}>
            <b>${esc(s.name)}</b><small>${shown ? esc(s.result) : 'Order'}</small></button>`;
        }).join('')}</div>` : ''}
      <h4>${q.module === 'ihc' ? 'Your diagnosis' : 'Your answer'}</h4>
      <div class="opts">${q.options.map((o, k) => `<button data-act="pick" data-k="${k}" class="${done ? (o === q.answer ? 'right' : o === picked ? 'wrong' : '') : ''}" ${done ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
      ${done ? `<div class="reveal ${right ? 'ok' : 'no'}">
        <p class="verdict">${right ? `Correct · +${xpGained} XP` : picked === '' ? `Time's up. Answer: ${esc(q.answer)}` : `Not this time. Answer: ${esc(q.answer)}`}</p>
        ${q.keyStains.length ? `<p><b>Key stains:</b> ${q.keyStains.map(esc).join(', ')}. You ordered ${ordered.length}.</p>` : ''}
        ${q.explanation ? `<p>${esc(q.explanation)}</p>` : ''}
        ${q.pitfall ? `<p><b>Pitfall.</b> ${esc(q.pitfall)}</p>` : ''}
        ${q.outcome ? `<p class="outcome"><b>What happened.</b> ${esc(q.outcome)}</p>` : ''}
        <div class="links">${explainer}${report}</div>
      </div>
      <div class="row"><button class="go" data-act="next">${index + 1 < total ? 'Next' : 'Finish'}</button></div>` : ''}
    </div>
  </div>`;
}

export function renderSummary({ results, xpBefore, xpAfter, changes }) {
  const right = results.filter(r => r.correct).length;
  const before = rankFor(xpBefore).name, after = rankFor(xpAfter).name;
  return `
  <section class="card summary">
    <p class="eyebrow">Quest complete</p>
    <div class="big">${right} / ${results.length}</div>
    <p class="gain">+${xpAfter - xpBefore} XP</p>
    ${before !== after ? `<p class="promo">Promoted to <b>${after}</b></p>` : `<p>Rank: <b>${after}</b></p>`}
    ${changes.length ? `<p>${changes.map(c => `${esc(c.topic)}: ${LEVEL_LABEL[c.from]} → <b>${LEVEL_LABEL[c.to]}</b>`).join('<br>')}</p>` : ''}
    <ol class="review">${results.map(r => `<li class="${r.correct ? 'ok' : 'no'}">${esc(r.q.answer)} <small>${esc(r.q.topic)} · ${r.correct ? '+' + r.xp + ' XP' : 'review tomorrow'}</small></li>`).join('')}</ol>
    <div class="row"><button class="go" data-act="home">Back to home</button></div>
  </section>`;
}
