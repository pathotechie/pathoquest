/** Accuracy over the last 20 answers. <3 answers = untested; <0.6 weak; <0.8 mid; else strong. */
export function topicStrength(log) {
  const recent = (log || []).slice(-20);
  if (recent.length < 3) return { acc: null, level: 'untested' };
  const acc = recent.filter(Boolean).length / recent.length;
  return { acc, level: acc < 0.6 ? 'weak' : acc < 0.8 ? 'mid' : 'strong' };
}

/** One row per topic, weakest first, untested last. */
export function heatmap(p, topics) {
  return topics
    .map(topic => ({ topic, ...topicStrength(p.topicLog[topic]) }))
    .sort((a, b) => (a.acc ?? 2) - (b.acc ?? 2) || a.topic.localeCompare(b.topic));
}
