export const RANKS = [
  { name: 'Junior Resident', at: 0 },
  { name: 'Senior Resident', at: 500 },
  { name: 'Consultant', at: 2000 },
  { name: 'Signed Out', at: 5000 },
];

/** 10 per correct (IHC: 20 minus 2 per stain beyond the key stains, floor 10); +5 timed; wrong = 0. */
export function xpFor({ module, correct, timed = false, stainsOrdered = 0, keyStainCount = 0 }) {
  if (!correct) return 0;
  const base = module === 'ihc' ? Math.max(10, 20 - 2 * Math.max(0, stainsOrdered - keyStainCount)) : 10;
  return base + (timed ? 5 : 0);
}

export function rankFor(xp) {
  let i = RANKS.length - 1;
  while (i > 0 && xp < RANKS[i].at) i--;
  const next = RANKS[i + 1];
  if (!next) return { name: RANKS[i].name, next: null, progress: 1 };
  return { name: RANKS[i].name, next: next.at, progress: (xp - RANKS[i].at) / (next.at - RANKS[i].at) };
}
