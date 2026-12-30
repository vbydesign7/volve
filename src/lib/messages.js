// Slack-style messages: shared channel history (seed) merged with what this job seeker sent. Pure and unit-tested.
export const dmId = (personId) => `dm:${personId}`;

/** All messages in a conversation, oldest first: seed messages (relative times) plus this user's own. */
export function threadFor(channel, seed, mine = {}, now = Date.now()) {
  const fromSeed = seed
    .filter((m) => m.channel === channel)
    .map((m, i) => ({ id: `seed-${channel}-${i}`, from: m.from, text: m.text, at: new Date(now - m.minutesAgo * 60000).toISOString() }));
  return [...fromSeed, ...(mine[channel] || [])].sort((a, b) => new Date(a.at) - new Date(b.at));
}

/** Messages from other people newer than the last time this conversation was opened. */
export function unreadCount(channel, seed, mine, readAt = {}, now = Date.now()) {
  const since = readAt[channel] ? new Date(readAt[channel]).getTime() : 0;
  return threadFor(channel, seed, mine, now).filter((m) => m.from !== 'me' && new Date(m.at).getTime() > since).length;
}

/** Direct-message list: people the user has messaged or opened, plus anyone who messaged them. */
export function dmList(seed, mine = {}, opened = []) {
  const ids = new Set(opened);
  for (const m of seed) if (m.channel.startsWith('dm:')) ids.add(m.channel.slice(3));
  for (const k of Object.keys(mine)) if (k.startsWith('dm:')) ids.add(k.slice(3));
  return [...ids];
}
