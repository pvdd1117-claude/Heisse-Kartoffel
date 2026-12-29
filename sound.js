// Alle Töne werden live erzeugt, keine Audiodateien.
let ctx;

export function unlock() {
  ctx ??= new AudioContext();
  ctx.resume();
}

function play(source, from, to, volume, seconds, filter) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
  const freq = (filter || source).frequency;
  freq.setValueAtTime(from, ctx.currentTime);
  freq.exponentialRampToValueAtTime(to, ctx.currentTime + seconds);
  (filter ? source.connect(filter) : source).connect(gain).connect(ctx.destination);
  source.start();
  source.stop(ctx.currentTime + seconds);
}

export function tick() {
  if (!ctx) return;
  play(new OscillatorNode(ctx, { type: 'square' }), 1100, 700, 0.15, 0.05);
}

export function boom() {
  if (!ctx) return;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  play(new AudioBufferSourceNode(ctx, { buffer }), 2000, 60, 1, 1.2, new BiquadFilterNode(ctx, { type: 'lowpass' }));
  play(new OscillatorNode(ctx, { type: 'sine' }), 150, 30, 0.8, 0.8);
}
