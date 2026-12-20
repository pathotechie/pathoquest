// Backup code: a copy-paste string that carries progress to another device. No login, no server.
// Compact form: q -> {id: [box, due|null]}, topicLog -> {topic: "1011"}; history is not carried.
const PREFIX = 'PQ1.';
const toB64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const fromB64 = b => new TextDecoder().decode(Uint8Array.from(atob(b), c => c.charCodeAt(0)));

export function exportCode(p) {
  const q = Object.fromEntries(Object.entries(p.q).map(([id, s]) => [id, [s.box, Number.isFinite(s.due) ? s.due : null]]));
  const t = Object.fromEntries(Object.entries(p.topicLog).map(([k, v]) => [k, v.map(b => (b ? 1 : 0)).join('')]));
  return PREFIX + toB64(JSON.stringify({ x: p.xp, q, t }));
}

export function importCode(code) {
  const c = String(code).replace(/\s+/g, '');
  if (!c.startsWith(PREFIX)) throw new Error('That is not a Pathology Quest backup code.');
  try {
    const d = JSON.parse(fromB64(c.slice(PREFIX.length)));
    if (typeof d.x !== 'number' || typeof d.q !== 'object' || typeof d.t !== 'object') throw 0;
    const q = Object.fromEntries(Object.entries(d.q).map(([id, [box, due]]) => {
      if (![0, 1, 2, 3].includes(box)) throw 0;
      return [id, { box, due: due ?? Infinity, history: [] }];
    }));
    const topicLog = Object.fromEntries(Object.entries(d.t).map(([k, v]) => [k, [...String(v)].map(ch => ch === '1')]));
    return { xp: d.x, q, topicLog };
  } catch { throw new Error('This backup code looks damaged. Copy the whole code and try again.'); }
}
