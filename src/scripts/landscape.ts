export {};
const canvas = document.querySelector<HTMLCanvasElement>('.world canvas')!;
const ctx = canvas.getContext('2d')!;
const backdrop = document.createElement('canvas');
const bg = backdrop.getContext('2d')!;
const traveler = document.querySelector<HTMLButtonElement>('.traveler')!;
const [prev, next, motion] =
  document.querySelectorAll<HTMLButtonElement>('.controls button');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const scenes = [
  {
    name: 'Sunset Ridge',
    sky: ['#101514', '#252c27', '#62513c', '#ca7139', '#ff9b43', '#ffc872'],
    sun: ['#fff9ce', '#ffbe56'],
    cloud: ['#644336', '#ad5632', '#ff993f'],
    land: ['#c46838', '#934c32', '#563831', '#34302a', '#20251f'],
    water: ['#f39645', '#925032', '#302922'],
  },
  {
    name: 'Moonlit Lake',
    sky: ['#0c1210', '#172320', '#28433b', '#507060', '#839d78', '#c9d8a5'],
    sun: ['#fffde1', '#e6efba'],
    cloud: ['#30453c', '#4a6858', '#839777'],
    land: ['#778f72', '#506c5d', '#344d43', '#21372f', '#182621'],
    water: ['#b7ce97', '#486c5c', '#20372e'],
  },
  {
    name: 'Rose Valley',
    sky: ['#181513', '#39251c', '#7e3e2d', '#c9604a', '#ffab79', '#ffe1a2'],
    sun: ['#fffee1', '#ffdf98'],
    cloud: ['#753f2c', '#b85338', '#ffaa6f'],
    land: ['#bd5c45', '#8c4131', '#633126', '#3d2920', '#271e18'],
    water: ['#ffac72', '#a94a33', '#522920'],
  },
];
let scene = 0,
  w = 0,
  h = 0,
  sx = 0,
  sy = 0,
  px = 0,
  py = 0,
  sea = 0,
  small = false,
  seed = 0;
let time = 0,
  jump = -2,
  paused = reduced.matches,
  visible = true,
  frame = 0,
  last = 0;
let drift = 0;
const sparks: number[][] = [];
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const round = Math.round;
const stars: number[][] = [];
function rect(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  a: number,
  b: number,
  color: string | CanvasGradient,
) {
  c.fillStyle = color;
  c.fillRect(round(x), round(y), round(a), round(b));
}
function gradient(y: number, end: number, colors: string[]) {
  const g = bg.createLinearGradient(0, y, 0, end);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
function pine(x: number, y: number, size: number, color: string) {
  rect(bg, x, y - size, 1, size, color);
  for (let i = 2; i < size * 0.92; i++) {
    const spread = i * (0.13 + 0.095 * (((i * 10) / size) % 1));
    for (const side of [-1, 1]) {
      const length = spread * (0.53 + rand() * 0.65);
      for (let j = 0; j < length; j++) {
        rect(
          bg,
          x + j * side,
          y - size + i + j * 0.62 + rand() * size * 0.023,
          1,
          1 + rand() * size * 0.018,
          color,
        );
      }
    }
  }
}
function paint() {
  const p = scenes[scene];
  seed = 7283;
  stars.length = 0;
  const scale = small ? 0.66 : 1;
  const horizon = small ? 0.81 : 0.685;
  sea = round(h * horizon);
  sx = round(w * (small ? 0.57 : 0.696));
  sy = round(h * (small ? 0.661 : 0.46));
  px = round(w * (small ? 0.745 : 0.797));
  py = round(h * (small ? 0.844 : 0.764));
  const unit = small ? 0.78 : 1;
  Object.assign(traveler.style, {
    left: (px / w) * 100 + '%',
    top: (py / h) * 100 + '%',
    width: ((32 * unit) / w) * 100 + '%',
    height: ((48 * unit) / h) * 100 + '%',
  });
  // Keep the upper sky flat and build a narrow, stepped horizon.
  rect(bg, 0, 0, w, sea, p.sky[0]);
  const start = round(sy - h * (small ? 0.085 : 0.14));
  const bands = 16;
  for (let i = 1; i <= bands; i++) {
    const y = round(start + (sea - start) * i / (bands + 1));
    const tone = i / bands * (p.sky.length - 1);
    const index = Math.ceil(tone);
    bg.globalAlpha = 0.52;
    rect(bg, 0, y, w, sea - y, p.sky[index - 1]);
    bg.globalAlpha = (tone - index + 1) * 0.4;
    rect(bg, 0, y, w, sea - y, p.sky[index]);
  }
  bg.globalAlpha = 1;
  const r = round(h * (small ? 0.085 : 0.13));
  const halo = bg.createRadialGradient(sx, sy, 0, sx, sy, r * 2.55);
  halo.addColorStop(0, p.sun[1] + 'dd');
  halo.addColorStop(0.43, p.sun[1] + '55');
  halo.addColorStop(1, p.sun[1] + '00');
  rect(bg, 0, 0, w, h, halo);
  for (let i = 0; i < w * 0.7; i++) {
    const x = rand() * w,
      y = rand() * sy;
    if (Math.hypot(x - sx, y - sy) > r * 1.35)
      stars.push([x, y, rand() * 7, rand()]);
  }
  const sun = gradient(sy - r, sy + r, p.sun);
  for (let y = -r; y <= r; y++) {
    const width = round(Math.sqrt(r * r - y * y));
    if (
      scene !== 1 &&
      y > r * 0.18 &&
      (y % 6 === 0 || (y > r * 0.6 && y % 6 === 1))
    )
      continue;
    const cut =
      scene === 1
        ? Math.sqrt(Math.max(0, r * r - (y + r * 0.32) ** 2)) - r * 0.45
        : -width;
    rect(
      bg,
      sx - width,
      sy + y,
      scene === 1 && y < r * 0.68
        ? Math.max(0, Math.min(width * 2, width - cut))
        : 2 * width,
      1,
      sun,
    );
  }
  // Build layered cloud banks from clusters of stepped silhouettes.
  function cloud(x: number, y: number, size: number, alpha: number) {
    const heights = Array.from({ length: round(size) }, () => 0);
    for (let i = 0; i < 23; i++) {
      const center = rand() * size,
        radius = (0.035 + 0.14 * rand()) * size;
      const top =
        (0.03 + 0.14 * rand()) * size * Math.sin((Math.PI * center) / size);
      for (let j = 0; j < heights.length; j++) {
        const z = (j - center) / radius;
        if (Math.abs(z) < 1)
          heights[j] = Math.max(heights[j], round(top * Math.sqrt(1 - z * z)));
      }
    }
    bg.globalAlpha = alpha;
    heights.forEach((a, i) => {
      if (!a) return;
      rect(bg, x + i, y - a, 1, a, p.cloud[0]);
      const edge = round(
        a * (0.36 + 0.21 * Math.sin(i * 0.16) + 0.09 * Math.cos(i * 0.55)),
      );
      rect(bg, x + i, y - edge, 1, edge, p.cloud[1]);
      if (edge > 1) rect(bg, x + i, y - 1, 1, 1, p.cloud[2]);
    });
    for (let i = 0; i < 16; i++)
      rect(
        bg,
        x + rand() * size,
        y + rand() * 6 - 3,
        rand() * size * 0.28,
        1,
        p.cloud[1 + (i % 2)],
      );
    bg.globalAlpha = 1;
  }
  cloud(sx - r * 3.95, sy - r * 0.57, r * 2.8, 0.55);
  cloud(sx + r * 0.94, sy - r * 0.95, r * 3.7, 0.72);
  cloud(sx + r * 0.42, sy + r * 0.24, r * 2.9, 0.8);
  cloud(sx - r * 3.5, sy + r * 0.52, r * 3, 0.64);
  for (let i = 0; i < 22; i++)
    cloud(
      rand() * w,
      sy + r * (0.64 + rand() * 0.65),
      r * (0.45 + rand() * 1.2),
      0.5,
    );
  // Fractal ridge lines, with light falling on the sun-facing slopes.
  function ridge(layer: number, points: number[], base: number) {
    const rough = Array(w).fill(0);
    for (let stride = 32; stride >= 1; stride /= 2) {
      let a = rand(),
        b = rand();
      for (let x = 0; x < w; x++) {
        if (x % stride === 0) {
          a = b;
          b = rand();
        }
        rough[x] +=
          (a + ((b - a) * (x % stride)) / stride - 0.5) *
          Math.pow(stride, 0.8) *
          0.78;
      }
    }
    for (let x = 0; x < w; x++) {
      const pos = (x / w) * (points.length - 1),
        i = Math.floor(pos);
      const top = round(
        sea -
          scale *
            (points[i] + (pos - i) * (points[i + 1] - points[i]) + rough[x]),
      );
      if (top >= base || (layer === 3 && x > w * 0.52 && x < w * 0.86))
        continue;
      rect(bg, x, top, 1, base - top, p.land[layer]);
      if (layer < 3) {
        const lit = (points[i] - points[i + 1]) * Math.sign(sx - x) > 0;
        bg.globalAlpha = lit ? 0.36 : 0.11;
        const depth = Math.min(
          base - top,
          Math.max(0, rough[x] * 1.3 + rand() * 3),
        );
        rect(bg, x, top, 1, depth, layer ? p.land[layer - 1] : p.sky[4]);
        bg.globalAlpha = 1;
      }
      if (layer >= 2 && rand() < 0.52)
        pine(x, Math.min(base - 1, top + 1), 2 + rand() * layer, p.land[layer]);
    }
  }
  ridge(
    0,
    [38, 46, 32, 39, 22, 43, 54, 30, 39, 17, 23, 11, 32, 49, 28, 56, 47],
    sea,
  );
  ridge(
    1,
    [40, 35, 46, 32, 28, 25, 49, 34, 18, 26, 11, 5, 14, 23, 39, 31, 46],
    sea,
  );
  ridge(
    2,
    [36, 43, 40, 20, 30, 33, 18, 10, 16, 9, -3, -7, 5, 14, 21, 33, 26],
    sea,
  );
  rect(bg, 0, sea, w, h - sea, gradient(sea, h * 0.96, p.water));
  for (let i = 0; i < w * 1.5; i++) {
    const y = rand() * (h - sea),
      x = rand() * w;
    bg.globalAlpha = rand() * 0.43;
    rect(
      bg,
      x,
      sea + y,
      rand() * 11 + 1,
      1,
      rand() < 0.5 ? p.land[2] : p.sky[4],
    );
  }
  for (let i = 0; i < 420; i++) {
    const y = rand() * (h - sea);
    bg.globalAlpha = rand() * 0.73 * (1 - y / (h - sea));
    rect(
      bg,
      sx + (rand() - rand()) * (r * 0.83 + y * 0.4),
      sea + y,
      rand() * 8,
      1,
      p.sun[i % 2],
    );
  }
  bg.globalAlpha = 1;
  ridge(
    3,
    [18, 32, 26, 18, 12, 19, 9, 0, -6, -11, -26, -34, -16, -8, 7, 17, 24],
    sea + round(14 * scale),
  );
  ridge(
    4,
    [10, 18, 12, 16, 6, -2, 2, -9, -14, -28, -49, -50, -42, -31, -7, 10, 16],
    sea + round(27 * scale),
  );
  // Foreground islands, forest, stone and grass.
  const ink = '#101311';
  for (let i = 0; i < 130; i++) {
    const x = rand() * w,
      d = Math.abs(x / w - 0.65);
    if (d > 0.21) pine(x, h * 0.99, (d - 0.2) * 140 * scale + rand() * 28, ink);
  }
  for (const [x, size] of [
    [0.935, 119],
    [0.985, 156],
    [0.893, 80],
    [0.86, 58],
  ])
    pine(x * w, py + 22, size * scale, ink);
  for (let x = 0; x < w; x++) {
    const dx = (x - px) / unit;
    let y = py + Math.min(0, (30 - dx) * 0.22) + Math.sin(x * 0.13) * 1.7;
    if (dx < -27) y += 5 + Math.floor((-dx - 27) / 7) * 9;
    const shore =
      h * (small ? 0.85 + 0.14 * (x / w) : 0.715 + 0.235 * (x / w) ** 2 * 3);
    y = Math.min(y, h * (0.87 + 0.065 * Math.sin((x / w) * 8 - 2)), shore);
    if (x < w * 0.53 && rand() < 0.32) pine(x, y + 5, 6 + rand() * 19, ink);
    if ([0.355, 0.401, 0.448, 0.49].some((t) => x === round(t * w)))
      pine(x, y + 5, scale * (172 - (270 * x) / w), ink);
    y = round(y + rand() * 2);
    rect(bg, x, y, 1, h - y, ink);
    const edge = dx > -46 && dx < 42;
    if (edge) {
      rect(bg, x, y, 1, 1 + rand() * 2, p.cloud[1]);
      rect(bg, x, y + 2, 1, rand() * 6, p.land[3]);
      if (rand() < 0.28)
        rect(bg, x, y + 8 + rand() * 5, 1, rand() * 8, p.land[4]);
    }
    const blade = rand() * (edge ? 5 : 10);
    if (Math.abs(dx) > 8)
      for (let j = 0; j < blade; j++)
        rect(
          bg,
          x - j * 0.35,
          y - j,
          1,
          2,
          edge && j > blade - 2 ? p.cloud[2] : ink,
        );
  }
  const shade = bg.createLinearGradient(0, 0, w, 0);
  shade.addColorStop(0, '#101311ed');
  shade.addColorStop(0.35, '#131713d9');
  shade.addColorStop(0.61, '#15191200');
  if (!small) rect(bg, 0, 0, w, h, shade);
  else
    rect(
      bg,
      0,
      0,
      w,
      h,
      gradient(0, h * 0.59, ['#101311bb', '#101311c9', '#10131100']),
    );
  rect(bg, 0, 0, w, h, gradient(h * 0.83, h * 0.97, ['#10131100', ink]));
}
// The traveler faces the horizon. Each character represents one sprite pixel.
const sprite = [
  '     ###  ##',
  '   ###########',
  '  O############',
  ' O##############',
  ' ###############',
  'O####HH##########',
  'O###############',
  ' ##########H####',
  ' ###############',
  '  F############',
  '  FF##########',
  '   FFF#######',
  '  YRRRRRRRRRRR',
  '  ORRRRRRRRRRRR',
  '  RDDRRRRRRRDD',
  '  OHHDDDDDDHH##',
  ' OH##########H##',
  ' OH#BBBBBBBB#H##',
  ' O##BHHHHHHB####',
  ' O##BBBBBBBB####',
  ' OH#BBYYYYBB####',
  ' O##BBBBBBBB####',
  ' O##B######B##H#',
  ' O##BHHHHHHB####',
  ' F##BBBBBBBB##F#',
  '  ##BBBBBBBB###',
  '   ###########',
  '   #HHHH######',
  '   ###########',
  '   O#### #####',
  '   O#### #####',
  '   H#### #####',
  '   ##### #####',
  '  ###### #####',
  ' OHH#### #####H',
  ' ####### #######',
];
const colors: Record<string, string> = {
  '#': '#101311',
  O: '#ff9153',
  R: '#f54227',
  Y: '#ffba58',
  D: '#902b15',
  H: '#36362a',
  B: '#735135',
  F: '#ed7750',
};
function draw() {
  ctx.drawImage(backdrop, 0, 0);
  const p = scenes[scene];
  for (const [x, y, phase, size] of stars) {
    ctx.globalAlpha =
      (y < h * 0.12
        ? 0.28
        : small
          ? y < h * 0.46 && x < w * 0.78
            ? 0.13
            : 1
          : x < w * 0.42 && y > h * 0.21
            ? 0.1
            : 1) *
      (0.62 + 0.38 * Math.sin(time * 1.6 + phase)) *
      Math.min(1, size * 1.6);
    rect(ctx, x, y, 1, 1, '#ffebcf');
    if (size > 0.96) {
      rect(ctx, x - 1, y, 3, 1, '#ffe3be');
      rect(ctx, x, y - 2, 1, 5, '#ffe3be');
    }
  }
  ctx.globalAlpha = 1;
  const streak = (time + 1.4) % 9;
  if (streak < 3) {
    for (let i = 0; i < 34; i++) {
      ctx.globalAlpha = Math.sin((streak * Math.PI) / 3) * (1 - i / 34);
      rect(
        ctx,
        w * (small ? 0.95 : 0.66) - streak * 39 + i,
        h * (small ? 0.417 : 0.12) + streak * 17 - i * 0.44,
        1,
        1,
        '#ffe4c1',
      );
    }
  }
  for (let i = 0; i < 44; i++) {
    ctx.globalAlpha = 0.55 + 0.45 * Math.sin(i * 7 + time * 2);
    rect(
      ctx,
      sx + Math.sin(i * 13) * i * 0.9,
      sea + 3 + ((i * 17.27) % (h - sea)) * 0.51,
      1 + (i % 6),
      1,
      p.sun[0],
    );
  }
  ctx.globalAlpha = 1;
  if (scene === 2) {
    for (let i = 0; i < 16; i++) {
      const x = w * (0.46 + 0.54 * ((i * 0.618) % 1)) + 4 * Math.sin(i + time);
      const y = h * (0.67 - ((time * 0.021 + i * 0.785) % 1) * 0.53);
      rect(ctx, x - 1, y, 3, 4, '#ff874c');
      rect(ctx, x, y + 1, 1, 3, '#fff5b0');
      rect(ctx, x - 2, y + 4, 5, 1, '#ba3b49');
    }
  }
  const u = small ? 0.78 : 1;
  const lift = Math.max(0, 1 - ((time - jump - 0.36) / 0.36) ** 2) * 20;
  ctx.save();
  ctx.translate(px, round(py - lift));
  ctx.scale(u, u);
  for (let i = 0; i < 30; i++) {
    const y = -23 + Math.sin(i * 0.25 - time * 4) * 1.7 - i * 0.19;
    rect(ctx, 6 + i, y, 1, i > 25 ? 2 : 4, colors.R);
    rect(ctx, 6 + i, y, 1, 1, colors.O);
  }
  sprite.forEach((row, y) =>
    [...row].forEach((key, x) => {
      if (key !== ' ') rect(ctx, x - 8, y - 35, 1, 1, colors[key]);
    }),
  );
  ctx.restore();
  for (let i = 0; i < 47; i++) {
    const x = (Math.sin(i * 378) * 0.5 + 0.5) * w;
    const y = h * (0.98 - ((time * 0.034 + i * 0.618) % 1) * 0.28);
    ctx.globalAlpha = 0.45 + 0.45 * Math.sin(i + time * 2);
    rect(ctx, x + 5 * Math.sin(i + time * 0.6) + drift * 6, y, 1, 1, p.sun[1]);
  }
  ctx.globalAlpha = 1;
  while (sparks.length && time - sparks[0][2] > 1) sparks.shift();
  for (const [x, y, start, vx, vy] of sparks) {
    const age = time - start;
    ctx.globalAlpha = 1 - age;
    const dx = x + age * vx,
      dy = y + age * vy + age * age * 14;
    rect(ctx, dx, dy, 1, 1, p.sun[0]);
    if (age < 0.25) {
      rect(ctx, dx - 1, dy, 3, 1, p.sun[1]);
      rect(ctx, dx, dy - 1, 1, 3, p.sun[1]);
    }
  }
  ctx.globalAlpha = 1;
}
function loop(now: number) {
  frame = 0;
  if (!visible || paused) return;
  if (now - last >= 40) {
    time += Math.min(0.1, (now - last) / 1000);
    last = now;
    draw();
  }
  frame = requestAnimationFrame(loop);
}
function sync() {
  motion.toggleAttribute('data-paused', paused);
  motion.setAttribute(
    'aria-label',
    paused ? 'Play animation' : 'Pause animation',
  );
  if (!frame && !paused && visible) frame = requestAnimationFrame(loop);
  draw();
}
new ResizeObserver(() => {
  const ratio = canvas.clientWidth / canvas.clientHeight;
  small = matchMedia('(max-width:760px), (max-aspect-ratio:4/5)').matches;
  h =
    canvas.height =
    backdrop.height =
      small ? 380 : Math.max(270, Math.min(405, round(530 / ratio)));
  w = canvas.width = backdrop.width = round(h * ratio);
  paint();
  sync();
}).observe(canvas);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  sync();
}).observe(canvas);
motion.onclick = () => {
  paused = !paused;
  sync();
};
reduced.onchange = () => {
  paused = reduced.matches;
  sync();
};
function change(direction: number) {
  scene = (scene + direction + scenes.length) % scenes.length;
  document.querySelector('.controls span')!.textContent = scenes[scene].name;
  paint();
  draw();
  if (!paused)
    canvas.animate([{ opacity: 0.6 }, { opacity: 1 }], { duration: 450 });
}
prev.onclick = () => change(-1);
next.onclick = () => change(1);
traveler.onclick = () => {
  if (paused) {
    jump = time - 0.36;
    draw();
    setTimeout(() => {
      jump = -2;
      draw();
    }, 360);
    return;
  }
  jump = time;
  note(660, 0.32);
};
function sparkle(e: PointerEvent, count: number) {
  if (paused) return;
  const box = canvas.getBoundingClientRect();
  const x = (e.clientX / box.width) * w,
    y = ((e.clientY - box.top) / box.height) * h;
  for (let i = 0; i < count; i++)
    sparks.push([
      x,
      y,
      time,
      (Math.random() - 0.5) * (count > 1 ? 62 : 8),
      -Math.random() * (count > 1 ? 42 : 12),
    ]);
}
canvas.addEventListener('pointermove', (e) => {
  drift = e.clientX / innerWidth - 0.5;
  if (!sparks.length || time > sparks[sparks.length - 1][2]) sparkle(e, 1);
});
canvas.addEventListener('pointerdown', (e) => sparkle(e, 26));
const audio = document.querySelector<HTMLButtonElement>('#audio')!;
let ac: AudioContext | undefined,
  timer: number,
  step = 0;
function note(frequency: number, length: number) {
  if (!ac || audio.getAttribute('aria-pressed') !== 'true') return;
  const o = ac.createOscillator(),
    g = ac.createGain(),
    now = ac.currentTime;
  o.frequency.value = frequency;
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(0.045, now + length * 0.12);
  g.gain.exponentialRampToValueAtTime(0.00001, now + length);
  o.connect(g).connect(ac.destination);
  o.start();
  o.stop(now + length);
}
function playStep() {
  const root = [146.83, 110, 130.81][scene];
  note(root * [1, 1.5, 2, 2.5, 1.5, 2, 3, 2.5, 4, 3, 2.5, 2][step % 12], 4);
  if (step % 4 === 0) note(root / 2, 6);
  step++;
}
function setMusic(on: boolean) {
  clearInterval(timer);
  if (!on) {
    ac?.suspend();
    return;
  }
  ac ??= new AudioContext();
  ac.resume();
  playStep();
  timer = window.setInterval(playStep, 850);
}
audio.onclick = () => {
  const on = audio.getAttribute('aria-pressed') !== 'true';
  audio.setAttribute('aria-pressed', String(on));
  audio.querySelector('.sound-label')!.textContent = on
    ? 'Sound on'
    : 'Sound off';
  setMusic(on);
};
// Background tabs slow their timers down, which would turn the melody into stray notes.
document.addEventListener('visibilitychange', () => {
  if (audio.getAttribute('aria-pressed') === 'true')
    setMusic(!document.hidden);
});
