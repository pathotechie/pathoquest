// Spaced review: box 0 (1 day) -> box 1 (3 days) -> box 2 (7 days) -> box 3 (mastered).
export const DAY = 86400000;
const INTERVAL = [1, 3, 7];
export const MASTERED = 3;

/** @returns {import('./store.js').Progress} a new progress object */
export function recordAnswer(p, q, correct, now) {
  const prev = p.q[q.id];
  const early = correct && prev && prev.box < MASTERED && prev.due > now; // replay before due: no promotion
  const box = early ? prev.box : correct ? (prev ? Math.min(prev.box + 1, MASTERED) : 1) : 0;
  const due = early ? prev.due : box === MASTERED ? Infinity : now + INTERVAL[box] * DAY;
  const history = [...(prev?.history || []), correct].slice(-20);
  const log = [...(p.topicLog[q.topic] || []), correct].slice(-20);
  return { ...p, q: { ...p.q, [q.id]: { box, due, history } }, topicLog: { ...p.topicLog, [q.topic]: log } };
}

export const isDue = (s, now) => !!s && s.box < MASTERED && s.due <= now;
