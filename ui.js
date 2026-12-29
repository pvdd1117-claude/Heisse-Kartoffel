import * as L from './logic.js';
import { runTask } from './tasks.js';
import { unlock, tick, boom } from './sound.js';

const $ = (id) => document.getElementById(id);
const now = () => performance.now();

let game = null;
let task = null;
let cleanup = () => {};
let loop = 0;
let nextTickAt = 0;
let running = false;
let wakeLock = null;

function show(id) {
  for (const s of document.querySelectorAll('main > section')) s.hidden = s.id !== id;
}

// Setup -----------------------------------------------------------------
function addName(value = '') {
  const count = $('names').children.length;
  if (count >= 7) return;
  const input = document.createElement('input');
  input.value = value;
  input.maxLength = 14;
  input.placeholder = `Spieler ${count + 1}`;
  input.ariaLabel = input.placeholder;
  input.autocomplete = 'off';
  $('names').append(input);
  updateButtons();
}

function updateButtons() {
  const n = $('names').children.length;
  $('add').disabled = n >= 7;
  $('remove').disabled = n <= 2;
}

let rounds = 5;
function setRounds(n) {
  rounds = Math.min(20, Math.max(1, n));
  $('rounds').textContent = rounds;
}

// Spiel -----------------------------------------------------------------
const holder = () => game.players[game.current];

function ready() {
  $('ready-round').textContent = `Runde ${game.round + 1} von ${game.rounds}`;
  $('ready-name').textContent = holder().name;
  show('ready');
}

async function keepAwake() {
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { /* nur Komfort */ }
}

function startRound() {
  unlock();
  keepAwake();
  L.startRound(game, now());
  running = true;
  nextTickAt = now();
  clearInterval(loop);
  loop = setInterval(frame, 50);
  showTask();
}

function frame() {
  if (!running || game.pausedAt !== null) return;
  const t = now();
  if (L.expired(game, t)) return bang();
  if (t >= nextTickAt) {
    tick();
    $('potato-small').animate([{ scale: 1.25 }, { scale: 1 }], 150);
    nextTickAt = t + L.tickDelay(t - game.start);
  }
}

function showTask() {
  cleanup();
  task = L.nextTask(task);
  $('turn').textContent = holder().name;
  show('play');
  cleanup = runTask(task, $('task'), solved);
}

function solved() {
  if (!running) return;
  if (L.expired(game, now())) return bang();
  cleanup();
  const next = game.players[(game.current + 1) % game.players.length].name;
  $('pass-name').textContent = next;
  $('take').textContent = `Ich bin ${next} – her damit!`;
  show('pass');
}

function take() {
  if (!running) return;
  if (!L.pass(game, now())) return bang();
  showTask();
}

function list(ol) {
  ol.replaceChildren(...L.ranking(game).map((p) => {
    const li = document.createElement('li');
    li.textContent = `${p.place}. ${p.name}: ${p.score}`;
    return li;
  }));
}

function bang() {
  running = false;
  clearInterval(loop);
  cleanup();
  wakeLock?.release().catch(() => {});
  boom();
  navigator.vibrate?.([400, 100, 600]);
  $('loser').textContent = `${holder().name}: 1 Minuspunkt`;
  L.explode(game);
  list($('standings'));
  const next = $('next');
  next.textContent = L.gameOver(game) ? 'Zur Rangliste' : 'Nächste Runde';
  // Kurz sperren, damit hektisches Tippen den Knall nicht überspringt.
  next.disabled = true;
  setTimeout(() => { next.disabled = false; }, 1500);
  show('boom');
}

// Ereignisse ------------------------------------------------------------
$('add').onclick = () => addName();
$('remove').onclick = () => { $('names').lastElementChild.remove(); updateButtons(); };
$('less').onclick = () => setRounds(rounds - 1);
$('more').onclick = () => setRounds(rounds + 1);
$('start').onclick = () => {
  game = L.createGame([...$('names').children].map((i) => i.value), rounds);
  ready();
};
$('go').onclick = startRound;
$('take').onclick = take;
$('next').onclick = () => {
  if (!L.gameOver(game)) return ready();
  list($('final'));
  show('end');
};
$('again').onclick = () => show('setup');

document.addEventListener('visibilitychange', () => {
  if (!running) return;
  if (document.hidden) return L.pause(game, now());
  L.resume(game, now());
  nextTickAt = now();
  keepAwake();
});

addName();
addName();
setRounds(rounds);
show('setup');
navigator.serviceWorker?.register('./sw.js');
