import { isDue, MASTERED } from './srs.js';
import { heatmap } from './stats.js';

export const QUEST_SIZE = 10;
export const MAX_REVIEWS = 6;
const WEAK_PICKS = 2;

const shuffle = (arr, rng) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

/** Daily Quest (optionally one focus topic): due reviews (<=6, oldest first) -> weakest topic (<=2) -> new -> other unmastered. */
export function buildDailyQuest(bank, p, now, rng = Math.random, focus = '') {
  if (focus) bank = bank.filter(q => q.topic === focus);
  const state = id => p.q[id];
  const picked = new Map();
  const add = (qs, max = Infinity) => {
    for (const q of qs) {
      if (picked.size >= QUEST_SIZE || max <= 0) break;
      if (!picked.has(q.id)) { picked.set(q.id, q); max--; }
    }
  };
  const live = bank.filter(q => state(q.id)?.box !== MASTERED);

  add(live.filter(q => isDue(state(q.id), now)).sort((a, b) => state(a.id).due - state(b.id).due), MAX_REVIEWS);

  const topics = [...new Set(bank.map(q => q.topic))];
  const weak = heatmap(p, topics).find(h => h.level === 'weak' || h.level === 'mid')
            || heatmap(p, topics).find(h => h.level !== 'untested');
  if (weak) add(shuffle(live.filter(q => q.topic === weak.topic), rng), WEAK_PICKS);

  add(shuffle(live.filter(q => !state(q.id)), rng));
  add(shuffle(live, rng));
  return shuffle([...picked.values()], rng);
}

/** Copy of q with its options in random order (the Sheet often lists the answer first). */
export const withShuffledOptions = (q, rng = Math.random) => ({ ...q, options: shuffle(q.options, rng) });
