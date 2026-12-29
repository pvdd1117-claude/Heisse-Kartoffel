import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../logic.js';

const game = () => L.createGame(['Anna', 'Ben', ''], 2);

test('Spielerzahl 2 bis 7, leerer Name wird ersetzt', () => {
  assert.throws(() => L.createGame(['A'], 1));
  assert.throws(() => L.createGame(Array(8).fill('A'), 1));
  assert.equal(game().players[2].name, 'Spieler 3');
});

test('Timer liegt zwischen 20 und 60 Sekunden', () => {
  const g = game();
  L.startRound(g, 1000, () => 0);
  assert.equal(g.deadline, 21000);
  L.startRound(g, 1000, () => 0.999999);
  assert.ok(g.deadline > 60000 && g.deadline <= 61000);
  assert.equal(L.expired(g, g.deadline - 1), false);
  assert.equal(L.expired(g, g.deadline), true);
});

test('Pause hält die Restzeit fest', () => {
  const g = game();
  L.startRound(g, 0, () => 0);
  L.pause(g, 5000);
  assert.equal(L.expired(g, 999999), false);
  L.resume(g, 105000);
  assert.equal(g.deadline, 120000);
  assert.equal(g.start, 100000);
});

test('Reihenfolge reihum, nach dem Knall kein Weitergeben', () => {
  const g = game();
  L.startRound(g, 0, () => 0);
  for (const expected of [1, 2, 0]) {
    assert.equal(L.pass(g, 1), true);
    assert.equal(g.current, expected);
  }
  assert.equal(L.pass(g, 20000), false);
  assert.equal(g.current, 0);
});

test('Minuspunkt, Verlierer beginnt, Spielende, Gleichstand', () => {
  const g = game();
  g.current = 1;
  L.explode(g);
  assert.equal(g.players[1].score, -1);
  assert.equal(g.current, 1);
  assert.equal(L.gameOver(g), false);
  L.explode(g);
  assert.equal(L.gameOver(g), true);
  assert.deepEqual(L.ranking(g).map((p) => [p.name, p.place]), [['Anna', 1], ['Spieler 3', 1], ['Ben', 3]]);
});

test('Aufgabe wiederholt sich nicht direkt', () => {
  for (let r = 0; r < 1; r += 0.1) assert.notEqual(L.nextTask('farbe', () => r), 'farbe');
});

test('Ticken wird schneller und ist vor 20 s am Maximum', () => {
  const mid = () => 0.5;
  assert.ok(L.tickDelay(10000, mid) < L.tickDelay(0, mid));
  assert.equal(L.tickDelay(L.MIN_MS, mid), L.tickDelay(L.MAX_MS, mid));
});
