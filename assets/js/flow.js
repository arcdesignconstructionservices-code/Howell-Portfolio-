/* 3D blocks that rebuild themselves for each section. They stay inside the opening screen of a section, never behind its text. */
(function flow() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || innerHeight < 520) return;
  const home = document.getElementById('home');
  // The text-free (or title-only) screen of each section, one per shape
  const stages = ['#about .band', '#resume .statement', '#portfolio .head', '#clients .head', '#services .head', '#contact .statement'].map(q => document.querySelector(q));
  if (!home || stages.some(s => !s)) return;
  document.body.classList.add('flow3d');

  const canvas = document.createElement('canvas');
  canvas.className = 'flow';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');

  const N = 48, TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
  const ease = t => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  const box = (x, y, z, w, h, d, blue = 0) => ({ x, y, z, w, h, d, blue });
  const make = fn => Array.from({ length: N }, (_, i) => fn(i));

  // Each shape gives every block a place. `t` is time, `k` is how far the section has been read.
  const shapes = [
    // The Person: tasks travelling along an automation line
    { yaw: -0.55, pitch: 0.42, dist: 30, x: 0.5, get: t => make(i => {
      const lane = i % 3, u = ((i / N) * 3 + t * 0.035) % 1;
      const x = lerp(-17, 17, u), done = x > 0 ? 1 : 0;
      return box(x, Math.sin(x * 0.28 + lane * 2) * 1.6, (lane - 1) * 4.5, 1.1, 0.5 + done * 0.5, 1.1, done);
    }) },
    // Experience: the whole stack, layer by layer
    { yaw: -0.7, pitch: 0.42, dist: 27, x: 0.72, labels: ['GitHub · Railway', 'SQL · PostgreSQL', 'TypeScript · React', 'AI automation'], get: t => make(i => {
      const layer = Math.floor(i / 12), n = i % 12;
      return box((n % 4 - 1.5) * 2.1, (layer - 1.5) * 3 + Math.sin(t * 0.9 + layer) * 0.18, (Math.floor(n / 4) - 1) * 2.1, 1.9, 0.45, 1.9, layer === 3 ? 1 : 0);
    }) },
    // The Work: a turning drum of project screens
    { yaw: 0, pitch: 0.26, dist: 29, x: 0.7, get: t => make(i => {
      const col = i % 16, row = Math.floor(i / 16), a = (col / 16) * TAU + t * 0.14;
      return box(Math.sin(a) * 8, (row - 1) * 3.3, Math.cos(a) * 8, 1.5 + Math.abs(Math.cos(a)) * 0.9, 2.4, 0.25 + Math.abs(Math.sin(a)) * 1.9, (col + row * 5) % 7 === 0 ? 1 : 0);
    }) },
    // Client work: four tools, each a screen of its own
    { yaw: -0.5, pitch: 0.16, dist: 30, x: 0.68, get: t => make(i => {
      const screen = Math.floor(i / 12), n = i % 12;
      const cx = (screen % 2 - 0.5) * 10.4, cy = (screen < 2 ? 1 : -1) * 4, cz = [2, -2, -1, 3][screen] + Math.sin(t * 0.8 + screen * 1.7) * 0.7;
      return box(cx + (n % 4 - 1.5) * 2.1, cy + (1 - Math.floor(n / 4)) * 1.9, cz, 1.95, 1.75, 0.2, n < 4 ? 1 : 0);
    }) },
    // Services: six jobs wired to one hub
    { yaw: 0.2, pitch: 0.62, dist: 30, x: 0.68, links: true, get: t => make(i => {
      const node = Math.floor(i / 7), n = i % 7;
      if (node >= 6) {
        const c = i - 42;
        return box((c % 2 - 0.5) * 1.5, (Math.floor(c / 2) % 3 - 1) * 1.2, (c < 3 ? -0.5 : 0.5) * 1.5, 1.4, 1.1, 1.4, 1);
      }
      const a = (node / 6) * TAU + t * 0.09, r = 8.5;
      const lift = Math.sin(t * 1.1 + node) * 0.5;
      const spot = [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]][n];
      return box(Math.sin(a) * r + spot[0] * 0.95, lift + spot[1] * 0.95, Math.cos(a) * r + spot[2] * 0.95, 0.85, 0.85, 0.85, n === 5 ? 1 : 0);
    }) },
    // Contact: the next floor comes down onto the tower
    { yaw: -0.7, pitch: 0.3, dist: 31, x: 0.72, get: (t, k) => make(i => {
      const floor = Math.floor(i / 4), n = i % 4;
      const next = floor === 11;
      const drop = next ? (1 - ease(k)) * 2.6 + Math.sin(t * 1.6) * 0.15 * (1 - k) : 0;
      return box((n % 2 - 0.5) * 2.5, -9 + floor * 1.3 + drop, (Math.floor(n / 2) - 0.5) * 2, 2.4, 1.05, 1.9, next ? 1 : 0);
    }) },
  ];

  let w = 0, h = 0;
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const pointer = { x: 0, y: 0 };
  addEventListener('pointermove', e => { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; }, { passive: true });

  let cam;
  const project = (x, y, z) => {
    const X = x * cam.cy - z * cam.sy, Z = x * cam.sy + z * cam.cy;
    const Y2 = y * cam.cp + Z * cam.sp, Z2 = Z * cam.cp - y * cam.sp;
    const k = cam.f / Math.max(cam.dist + Z2, 1);
    return [cam.ox + X * k, cam.oy - Y2 * k];
  };
  const EDGES = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  const corners = b => {
    const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, y0 = b.y - b.h / 2, y1 = b.y + b.h / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2;
    return [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]].map(p => project(...p));
  };
  const light = (path, rgb, alpha, width) => {
    ctx.strokeStyle = `rgba(${rgb}, ${alpha * 0.14})`; ctx.lineWidth = width * 5; ctx.stroke(path);
    ctx.strokeStyle = `rgba(${rgb}, ${alpha})`; ctx.lineWidth = width; ctx.stroke(path);
  };

  // Blocks part way between two shapes: they leave one after another, swirl, and settle
  const blend = (from, to, m) => from.map((a, i) => {
    const b = to[i], t = ease(clamp(m * 1.5 - (i / N) * 0.5));
    const arc = Math.sin(t * Math.PI), turn = arc * 1.1;
    const x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t);
    return box(
      x * Math.cos(turn) - z * Math.sin(turn), lerp(a.y, b.y, t) + arc * ((i % 5) - 2) * 1.1, x * Math.sin(turn) + z * Math.cos(turn),
      lerp(a.w, b.w, t), lerp(a.h, b.h, t), lerp(a.d, b.d, t), lerp(a.blue, b.blue, t));
  });

  let time = 0, last = performance.now(), smooth = 0, shown = -1;
  const frame = now => {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const vh = innerHeight;
    // Which opening screen is in view, and how much of it
    let s = -1, rect, most = 0;
    stages.forEach((el, n) => {
      const r = el.getBoundingClientRect(), seen = Math.min(r.bottom, vh) - Math.max(r.top, 0);
      if (seen > most) { most = seen; s = n; rect = r; }
    });
    canvas.style.opacity = s < 0 ? 0 : 1;
    if (s < 0) return;
    if (canvas.clientWidth !== w || canvas.clientHeight !== h) size();
    time += dt;

    // As a screen scrolls in, the blocks leave the previous shape and build this one
    const arriving = clamp((vh - rect.top) / (vh * 0.9));
    if (s !== shown) { shown = s; smooth = arriving; }
    smooth += (arriving - smooth) * Math.min(dt * 6, 1);
    const i = Math.max(s - 1, 0), m = s ? clamp(smooth) : 1;
    const a = shapes[i], b = shapes[s], e = ease(m);
    const changing = s ? Math.sin(m * Math.PI) : 0;
    const narrow = w < 860;
    const strength = narrow ? 0.8 : 1;

    const landed = clamp((vh * 0.7 - rect.top) / (vh * 0.7));
    const blocks = blend(a.get(time, landed), b.get(time, landed), m);
    const yaw = lerp(a.yaw, b.yaw, e) + Math.sin(time * 0.17) * 0.14 + pointer.x * 0.25 + changing * 0.5;
    const pitch = lerp(a.pitch, b.pitch, e) + pointer.y * 0.1;
    cam = {
      cy: Math.cos(yaw), sy: Math.sin(yaw), cp: Math.cos(pitch), sp: Math.sin(pitch),
      dist: lerp(a.dist, b.dist, e) - changing * 5,
      f: Math.min(w * (narrow ? 1.25 : 1), Math.max(rect.height, vh * 0.75) * 1.5) * 0.92,
      ox: w * (narrow ? 0.5 : lerp(a.x, b.x, e)),
      oy: rect.top + rect.height * (narrow && s ? 0.68 : 0.52),
    };

    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = strength;
    ctx.globalCompositeOperation = 'lighter';

    const plain = new Path2D(), lit = new Path2D(), fill = new Path2D();
    blocks.forEach(bl => {
      const c = corners(bl), path = bl.blue > 0.5 ? lit : plain;
      EDGES.forEach(([p, q]) => { path.moveTo(...c[p]); path.lineTo(...c[q]); });
      if (bl.blue > 0.5) { fill.moveTo(...c[4]); [5, 6, 7].forEach(n => fill.lineTo(...c[n])); fill.closePath(); }
    });
    ctx.fillStyle = 'rgba(48, 174, 240, .16)';
    ctx.fill(fill);
    light(plain, '200, 226, 248', 0.5, 1);
    light(lit, '48, 174, 240', 0.95, 1.5);

    // Wires to the hub, with a pulse running down each one
    const wired = a.links ? 1 - e * 2 : b.links ? e * 2 - 1 : 0;
    if (wired > 0) {
      const wires = new Path2D(), pulses = new Path2D();
      for (let n = 0; n < 6; n++) {
        const end = blocks[n * 7], p = project(end.x, end.y, end.z), o = project(0, 0, 0);
        wires.moveTo(...o); wires.lineTo(...p);
        const u = (time * 0.45 + n / 6) % 1, px = lerp(p[0], o[0], u), py = lerp(p[1], o[1], u);
        pulses.moveTo(px + 3.5, py); pulses.arc(px, py, 3.5, 0, TAU);
      }
      light(wires, '48, 174, 240', 0.55 * wired, 1);
      ctx.fillStyle = `rgba(226, 242, 255, ${wired})`;
      ctx.fill(pulses);
    }

    // Names on the layers of the stack
    const named = a.labels ? 1 - e * 3 : b.labels ? e * 3 - 2 : 0;
    if (named > 0 && !narrow) {
      const shape = a.labels ? a : b;
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = strength * named;
      ctx.font = '500 14px "Roboto Condensed", sans-serif';
      ctx.textAlign = 'left';
      shape.labels.forEach((text, layer) => {
        const y = (layer - 1.5) * 3;
        const spots = [[4.1, 3.1], [4.1, -3.1], [-4.1, 3.1], [-4.1, -3.1]].map(([x, z]) => project(x, y, z));
        const p = spots.reduce((best, q) => (q[0] > best[0] ? q : best));
        const x = Math.min(p[0] + 46, w - 150);
        ctx.fillStyle = '#5cc6f0';
        ctx.fillRect(p[0] + 4, p[1], x - p[0] - 12, 1);
        ctx.fillStyle = '#fff';
        ctx.fillText(text, x, p[1] + 5);
      });
    }
    // Nothing is drawn outside this screen; the edges fade so there is no hard cut
    ctx.globalCompositeOperation = 'destination-in';
    ctx.globalAlpha = 1;
    const fade = ctx.createLinearGradient(0, rect.top, 0, rect.bottom);
    [[0, 0], [0.14, 1], [0.86, 1], [1, 0]].forEach(([at, alpha]) => fade.addColorStop(at, `rgba(0, 0, 0, ${alpha})`));
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  };
  requestAnimationFrame(frame);
})();
