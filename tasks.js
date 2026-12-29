// Mini-Aufgaben. Jede baut sich in `box` auf, ruft `done()` genau einmal und gibt eine Aufräum-Funktion zurück.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const rand = (n) => Math.floor(Math.random() * n);

function wrong(button) {
  button.classList.remove('wrong');
  void button.offsetWidth; // Animation neu starten
  button.classList.add('wrong');
}

function tapButton(count, label, done) {
  let left = count;
  const b = el('button', { className: 'big', textContent: `${label} ${left}×` });
  b.onpointerdown = () => {
    if (left <= 0) return;
    left -= 1;
    b.textContent = `${label} ${left}×`;
    if (left === 0) done();
  };
  return b;
}

const tasks = {
  tippen(box, done) {
    box.append(el('h2', { textContent: 'Schnell tippen!' }), tapButton(10, 'Tippen', done));
  },

  rechnen(box, done) {
    let a = 2 + rand(11), b = 2 + rand(9);
    const minus = rand(2) === 1;
    if (minus && b > a) [a, b] = [b, a];
    const result = minus ? a - b : a + b;
    const options = shuffle([result, result + 1, result + 2 + rand(3), result - 1 - rand(2)]);
    const grid = el('div', { className: 'grid' });
    for (const value of options) {
      const btn = el('button', { textContent: value });
      btn.onclick = () => (value === result ? done() : wrong(btn));
      grid.append(btn);
    }
    box.append(el('h2', { textContent: `${a} ${minus ? '−' : '+'} ${b} = ?` }), grid);
  },

  farbe(box, done) {
    const colors = [['ROT', '#ff4d4d'], ['BLAU', '#3d8bff'], ['GELB', '#ffd60a'], ['WEISS', '#ffffff']];
    const [word, ink] = shuffle([...colors]);
    const grid = el('div', { className: 'grid' });
    for (const [name, hex] of shuffle([...colors])) {
      const btn = el('button', { className: 'swatch', ariaLabel: name });
      btn.style.background = hex;
      btn.onclick = () => (hex === ink[1] ? done() : wrong(btn));
      grid.append(btn);
    }
    const shown = el('div', { className: 'word', textContent: word[0] });
    shown.style.color = ink[1];
    box.append(el('h2', { textContent: 'Tippe die FARBE der Schrift' }), shown, grid);
  },

  zahlen(box, done) {
    let next = 1;
    const grid = el('div', { className: 'grid three' });
    for (const n of shuffle([1, 2, 3, 4, 5, 6])) {
      const btn = el('button', { textContent: n });
      btn.onclick = () => {
        if (n !== next) return wrong(btn);
        btn.disabled = true;
        if (++next > 6) done();
      };
      grid.append(btn);
    }
    box.append(el('h2', { textContent: 'Tippe 1 bis 6' }), grid);
  },

  schuetteln(box, done) {
    const NEEDED = 8;
    let hits = 0, last = 0, seen = false, finished = false;
    const meter = el('progress', { max: NEEDED, value: 0, ariaLabel: 'Schüttel-Fortschritt' });
    const finish = () => {
      if (finished) return;
      finished = true;
      stop();
      done();
    };
    const onMotion = (e) => {
      const a = e.accelerationIncludingGravity;
      if (!a || a.x === null) return;
      seen = true;
      // shortcut: fester Schwellwert (Schwerkraft ≈ 9,8), auf echten Handys nachstellen.
      if (Math.hypot(a.x, a.y, a.z) < 18 || e.timeStamp - last < 150) return;
      last = e.timeStamp;
      meter.value = ++hits;
      if (hits >= NEEDED) finish();
    };
    const showFallback = () => {
      if (!seen) box.append(el('p', { textContent: 'Kein Sensor? Dann tippen:' }), tapButton(10, 'Tippen', finish));
    };
    window.addEventListener('devicemotion', onMotion);
    const timer = setTimeout(showFallback, 1000);
    const stop = () => {
      window.removeEventListener('devicemotion', onMotion);
      clearTimeout(timer);
    };
    box.append(el('h2', { textContent: 'Handy schütteln!' }), meter);
    return stop;
  },
};

export function runTask(name, box, done) {
  box.replaceChildren();
  return tasks[name](box, done) || (() => {});
}
