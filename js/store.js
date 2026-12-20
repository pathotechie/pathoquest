// All progress reads/writes go through here, so v2 sign-in can swap storage in one place.
/** @typedef {{box:0|1|2|3, due:number, history:boolean[]}} QState
 *  @typedef {{xp:number, q:Record<string,QState>, topicLog:Record<string,boolean[]>}} Progress */
const KEY = 'pq.progress.v1';
const fresh = () => ({ xp: 0, q: {}, topicLog: {} });
const defaultStorage = () => { try { return globalThis.localStorage; } catch { return undefined; } };

export function loadProgress(storage = defaultStorage()) {
  try {
    const raw = storage?.getItem(KEY);
    if (!raw) return fresh();
    const p = JSON.parse(raw, (k, v) => (k === 'due' && v === null ? Infinity : v));
    return { ...fresh(), ...p, q: p.q || {}, topicLog: p.topicLog || {} };
  } catch { return fresh(); }
}

export function saveProgress(p, storage = defaultStorage()) {
  try { storage?.setItem(KEY, JSON.stringify(p)); } catch {}
}
