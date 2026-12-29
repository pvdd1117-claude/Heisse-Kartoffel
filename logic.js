// Spielregeln ohne Oberfläche. Zeit (ms) und Zufall werden hineingereicht, damit alles testbar ist.
export const MIN_MS = 20000;
export const MAX_MS = 60000;
export const TASKS = ['tippen', 'rechnen', 'farbe', 'zahlen', 'schuetteln'];

export function createGame(names, rounds) {
  if (names.length < 2 || names.length > 7) throw new Error('2 bis 7 Spieler');
  return {
    players: names.map((n, i) => ({ name: n.trim() || `Spieler ${i + 1}`, score: 0 })),
    rounds, round: 0, current: 0, start: 0, deadline: 0, pausedAt: null,
  };
}

export function startRound(g, now, rnd = Math.random) {
  g.start = now;
  g.deadline = now + MIN_MS + rnd() * (MAX_MS - MIN_MS);
  g.pausedAt = null;
}

export const expired = (g, now) => g.pausedAt === null && now >= g.deadline;

export function pause(g, now) {
  if (g.pausedAt === null) g.pausedAt = now;
}

export function resume(g, now) {
  if (g.pausedAt === null) return;
  const away = now - g.pausedAt;
  g.start += away;
  g.deadline += away;
  g.pausedAt = null;
}

// Nach dem Knall zählt kein Weitergeben mehr.
export function pass(g, now) {
  if (expired(g, now)) return false;
  g.current = (g.current + 1) % g.players.length;
  return true;
}

// Halter bekommt den Minuspunkt und beginnt die nächste Runde.
export function explode(g) {
  g.players[g.current].score -= 1;
  g.round += 1;
}

export const gameOver = (g) => g.round >= g.rounds;

export function ranking(g) {
  const sorted = [...g.players].sort((a, b) => b.score - a.score);
  return sorted.map((p) => ({ ...p, place: sorted.findIndex((q) => q.score === p.score) + 1 }));
}

export function nextTask(previous, rnd = Math.random) {
  const pool = TASKS.filter((t) => t !== previous);
  return pool[Math.floor(rnd() * pool.length)];
}

// Hängt nur an der verstrichenen Zeit. Höchsttempo ist vor MIN_MS erreicht, verrät also nie die Restzeit.
export function tickDelay(elapsed, rnd = Math.random) {
  const base = Math.max(220, 1000 - elapsed * 0.045);
  return base * (0.85 + rnd() * 0.3);
}
