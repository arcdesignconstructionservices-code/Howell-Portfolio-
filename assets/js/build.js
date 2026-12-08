/* "The Build": scrolling raises a tower, one floor for each thing Howell has built. */
(function theBuild() {
  const sec = document.getElementById('home');
  if (!sec) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Without motion, or on very short screens, the opening stays a single still screen
  const calm = still || innerHeight < 520;
  if (calm) sec.classList.add('still');

  const canvas = sec.querySelector('canvas'), ctx = canvas.getContext('2d');
  const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
  const ease = t => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  const span = (p, from, to) => ease(clamp((p - from) / (to - from)));
  const TAU = Math.PI * 2;

  // One floor per project: own platforms and websites first, client tools on top
  const floors = [...WORKS.filter(x => x.type !== 'client'), ...WORKS.filter(x => x.type === 'client')].map(x => ({
    name: x.name, kind: x.kind, text: x.blurb, link: 'portfolio-details.html?w=' + x.slug,
    image: x.type === 'client' ? 'ARC%20Photos%20portfolio/' + x.slug + '.jpg' : 'assets/img/portfolio/' + x.slug + '.svg',
  }));
  const N = floors.length;

  // Where each part of the story starts, as a share of the section's scroll
  const BASE = 0.09, FIRST = 0.17, LAST = 0.66, SCREENS = 0.69, MAP = 0.8, END = 0.92;

  const card = sec.querySelector('.bd-card');
  const chapters = [...sec.querySelectorAll('[data-from]')];
  const strip = sec.querySelector('.bd-strip'), track = strip.firstElementChild;
  WORKS.filter(x => x.type === 'client').forEach(x => x.imgs.forEach(n => {
    const shot = new Image();
    shot.src = 'ARC%20Photos%20portfolio/' + n + '.jpg'; shot.alt = '';
    track.appendChild(shot);
  }));

  // Three stacked volumes, narrower as they rise
  const volume = i => (i < 6 ? { w: 4.4, d: 3.2, x: 0 } : i < 8 ? { w: 3.7, d: 2.9, x: 0.25 } : { w: 3.1, d: 2.5, x: -0.2 });
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // The map around the tower: city blocks on a grid, leaving the streets clear
  const blocks = [];
  for (let gx = -5; gx <= 5; gx++) {
    for (let gz = -5; gz <= 5; gz++) {
      if (Math.abs(gx) < 2 && Math.abs(gz) < 2) continue;
      if (rnd() < 0.45) continue;
      blocks.push({ x: gx * 3 + (rnd() - 0.5) * 0.5, z: gz * 3 + (rnd() - 0.5) * 0.5, w: 1 + rnd(), d: 1 + rnd(), h: 0.3 + rnd() * rnd() * 2.2, wait: rnd() });
    }
  }

  let w = 0, h = 0;
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const pointer = { x: 0, y: 0 };
  sec.addEventListener('pointermove', e => { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; }, { passive: true });

  // ---------- camera ----------
  let cam;
  const project = (x, y, z) => {
    const X = x * cam.cy - z * cam.sy, Z = x * cam.sy + z * cam.cy, Y = y - cam.look;
    const Y2 = Y * cam.cp + Z * cam.sp, Z2 = Z * cam.cp - Y * cam.sp;
    const k = cam.f / Math.max(cam.dist + Z2, 1);
    return [cam.ox + X * k, cam.oy - Y2 * k, Z2, k];
  };
  const path = pts => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  };
  // A line of light: a soft wide pass under a thin bright one
  const beam = (a, b, rgb, alpha, width = 1.4) => {
    if (alpha <= 0.01) return;
    path([project(...a), project(...b)]);
    ctx.strokeStyle = `rgba(${rgb}, ${alpha * 0.16})`; ctx.lineWidth = width * 6; ctx.stroke();
    ctx.strokeStyle = `rgba(${rgb}, ${alpha})`; ctx.lineWidth = width; ctx.stroke();
  };
  const dot = (p, r, rgb, alpha) => {
    const [x, y] = project(...p);
    ctx.fillStyle = `rgba(${rgb}, ${alpha * 0.18})`; ctx.beginPath(); ctx.arc(x, y, r * 3.2, 0, TAU); ctx.fill();
    ctx.fillStyle = `rgba(${rgb}, ${alpha})`; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  };
  const corners = (x, y, z, wd, dp) => [[x - wd / 2, y, z - dp / 2], [x + wd / 2, y, z - dp / 2], [x + wd / 2, y, z + dp / 2], [x - wd / 2, y, z + dp / 2]];

  const WHITE = '226, 242, 255', BLUE = '48, 174, 240';

  const drawTower = (p, time) => {
    const at = clamp((p - FIRST) / (LAST - FIRST)) * N;   // how many floors are up
    const done = span(p, LAST, LAST + 0.02);

    // Tall guide lines: they appear first, like the frame going up
    const rise = 0.5 + 0.5 * span(p, 0, BASE + 0.02);
    [[-2.5, 1.9], [-1.1, 1.9], [0.4, 1.9], [2.5, 1.9], [2.5, -1.9], [-2.5, -1.9]].forEach(([x, z], i) => {
      beam([x, -0.4, z], [x, -0.4 + (N + 3) * rise * (1 - i * 0.04), z], WHITE, 0.34 - span(p, MAP, END) * 0.2, 1);
    });

    // Foundation: a bright box with lamps round it
    const base = span(p, BASE - 0.02, BASE + 0.05);
    if (base > 0) {
      const low = corners(0, -0.4, 0, 5.4, 4.2), high = corners(0, -0.4 + 0.4 * base, 0, 5.4, 4.2);
      for (let i = 0; i < 4; i++) {
        beam(low[i], low[(i + 1) % 4], BLUE, base);
        beam(high[i], high[(i + 1) % 4], BLUE, base);
        beam(low[i], high[i], BLUE, base);
        for (let n = 0; n < 6; n++) {
          const a = low[i], b = low[(i + 1) % 4];
          dot([lerp(a[0], b[0], n / 6), -0.4, lerp(a[2], b[2], n / 6)], 1.8, WHITE, base * (0.5 + 0.5 * Math.sin(time * 3 + i * 2 + n)));
        }
      }
    }

    for (let i = 0; i < N; i++) {
      const grow = clamp(at - i + 0.15);
      if (grow <= 0) break;
      const v = volume(i), y = i, top = y + 0.86 * ease(grow);
      const live = clamp(1 - Math.abs(at - 0.5 - i) * 1.4) * (1 - done);   // the floor being talked about
      const rgb = live > 0.3 ? BLUE : WHITE;
      const alpha = lerp(0.34, 1, Math.max(live, done * 0.55));
      const low = corners(v.x, y, 0, v.w, v.d), high = corners(v.x, top, 0, v.w, v.d);
      if (live > 0.05) {
        path(low.map(c => project(...c))); ctx.closePath();
        ctx.fillStyle = `rgba(${BLUE}, ${0.2 * live})`; ctx.fill();
        [0, 1].forEach(side => {
          const a = side ? 1 : 2, b = side ? 2 : 3;
          path([low[a], low[b], high[b], high[a]].map(c => project(...c))); ctx.closePath();
          ctx.fillStyle = `rgba(${BLUE}, ${0.09 * live})`; ctx.fill();
        });
      }
      for (let c = 0; c < 4; c++) {
        beam(low[c], low[(c + 1) % 4], rgb, alpha, live > 0.3 ? 2 : 1);
        beam(high[c], high[(c + 1) % 4], rgb, alpha * grow, live > 0.3 ? 2 : 1);
        beam(low[c], high[c], rgb, alpha, live > 0.3 ? 2 : 1);
      }
      // Window bars on the two near faces
      for (let n = 1; n < 6; n++) {
        const x = v.x - v.w / 2 + (v.w * n) / 6;
        beam([x, y, -v.d / 2], [x, top, -v.d / 2], rgb, alpha * 0.42, 0.8);
        beam([x, y, v.d / 2], [x, top, v.d / 2], rgb, alpha * 0.25, 0.8);
      }
    }
    // Roof light once it is finished
    if (done > 0) {
      const v = volume(N - 1);
      beam([v.x, N - 0.14, 0], [v.x, N - 0.14 + 2.4 * done, 0], BLUE, done, 2);
      dot([v.x, N - 0.14 + 2.4 * done, 0], 3.5, WHITE, done * (0.7 + 0.3 * Math.sin(time * 4)));
    }
  };

  const drawMap = (p, time) => {
    const show = span(p, MAP - 0.04, MAP + 0.05);
    if (show <= 0) return;
    for (let n = -5; n <= 5; n++) {
      const at = n * 3 + 1.5, reach = 17 * show;
      beam([at, -0.4, -reach], [at, -0.4, reach], BLUE, 0.3 * show, 1);
      beam([-reach, -0.4, at], [reach, -0.4, at], BLUE, 0.3 * show, 1);
      const t = ((time * 0.14 + n * 0.17) % 1 + 1) % 1;
      dot([at, -0.4, lerp(17, -17, t)], 2.2, BLUE, show);
      dot([lerp(-17, 17, t), -0.4, at], 2.2, BLUE, show);
    }
    // White blocks rise, furthest drawn first
    const faces = [];
    blocks.forEach(b => {
      const up = ease(clamp(show * 1.6 - b.wait * 0.6));
      if (up <= 0) return;
      const low = corners(b.x, -0.4, b.z, b.w, b.d), high = corners(b.x, -0.4 + b.h * up, b.z, b.w, b.d);
      const add = (pts, shade) => {
        const screen = pts.map(c => project(...c));
        faces.push({ screen, shade, depth: screen.reduce((s, q) => s + q[2], 0) / 4 });
      };
      add(high, 232);
      for (let i = 0; i < 4; i++) add([low[i], low[(i + 1) % 4], high[(i + 1) % 4], high[i]], i % 2 ? 150 : 190);
    });
    faces.sort((a, b) => b.depth - a.depth).forEach(f => {
      path(f.screen); ctx.closePath();
      ctx.fillStyle = `rgba(${f.shade}, ${f.shade + 8}, ${Math.min(f.shade + 22, 255)}, ${0.92 * show})`;
      ctx.fill();
    });
  };

  let shown = -1;
  const setCard = i => {
    if (i === shown) return;
    shown = i;
    const f = floors[i];
    card.classList.remove('swap'); void card.offsetWidth; card.classList.add('swap');
    card.querySelector('.bd-floor').textContent = `Floor ${String(i + 1).padStart(2, '0')} of ${N}`;
    card.querySelector('img').src = f.image;
    card.querySelector('img').alt = f.name;
    card.querySelector('small').textContent = f.kind;
    card.querySelector('h3').textContent = f.name;
    card.querySelector('p').textContent = f.text;
    card.querySelector('a').href = f.link;
  };

  const top = document.querySelector('.top');
  let smooth = 0, last = performance.now(), time = 0;
  const frame = now => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    requestAnimationFrame(frame);
    const r = sec.getBoundingClientRect();
    // Once the tower is past, the top bar gets a backing so text can scroll under it
    top.classList.toggle('solid', r.bottom < 90);
    if (r.bottom <= 0 || r.top >= innerHeight) return;
    if (canvas.clientWidth !== w || canvas.clientHeight !== h) size();
    time += dt;
    const target = calm ? 0 : clamp(-r.top / Math.max(r.height - innerHeight, 1));
    smooth += (target - smooth) * Math.min(dt * 7, 1);
    const p = smooth;

    const narrow = w < 860;
    const at = clamp((p - FIRST) / (LAST - FIRST)) * N;
    const whole = span(p, LAST, SCREENS + 0.04), map = span(p, MAP - 0.03, MAP + 0.08), end = span(p, END - 0.02, END + 0.05);
    // Climb with the building, step back to see it all, then look down on the map
    const yaw = -0.62 + p * 2.1 + pointer.x * 0.22;
    const pitch = lerp(lerp(0.2, 0.1, whole), 0.78, map) + pointer.y * 0.08;
    const dist = lerp(lerp(21, 31, whole), 46, map);
    const look = lerp(lerp(Math.max(at - 0.6, 1.4), N / 2, whole), 1, map);
    const unit = Math.min(w * (narrow ? 1.5 : 1), h * 1.55);
    cam = {
      cy: Math.cos(yaw), sy: Math.sin(yaw), cp: Math.cos(pitch), sp: Math.sin(pitch), dist, look,
      f: unit * 1.25,
      ox: w * (narrow ? 0.5 : lerp(lerp(0.5, 0.64, span(p, 0.06, 0.13)), 0.5, Math.max(whole, end))),
      oy: h * (narrow ? lerp(0.36, 0.45, whole) : 0.54),
    };

    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = 1 - (1 - span(p, 0.04, 0.11)) * 0.45 - span(p, SCREENS, SCREENS + 0.03) * (1 - span(p, MAP - 0.02, MAP + 0.01)) * 0.8 - end * 0.65;
    ctx.globalCompositeOperation = 'source-over';
    drawMap(p, time);
    ctx.globalCompositeOperation = 'lighter';
    drawTower(p, time);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

    chapters.forEach(el => el.classList.toggle('on', calm ? +el.dataset.from === 0 : target >= +el.dataset.from && target < +el.dataset.to));
    const onFloors = target >= FIRST && target < LAST;
    card.classList.toggle('on', onFloors);
    if (onFloors) setCard(Math.min(Math.floor((target - FIRST) / (LAST - FIRST) * N), N - 1));

    const slide = clamp((p - SCREENS) / (MAP - SCREENS));
    strip.classList.toggle('on', target >= SCREENS && target < MAP - 0.005);
    track.style.transform = `translateX(${-slide * Math.max(track.scrollWidth - strip.clientWidth, 0)}px)`;
  };
  requestAnimationFrame(frame);
})();
