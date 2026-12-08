/* Real project screens as solid 3D panels, arranged differently on the opening screen of each section. */
(function flow() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || innerHeight < 520 || typeof WORKS === 'undefined') return;

  const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
  const ease = t => t * t * (3 - 2 * t);
  const TAU = Math.PI * 2;

  const clientShot = (slug, n = 0) => 'ARC%20Photos%20portfolio/' + WORKS.find(w => w.slug === slug).imgs[n] + '.jpg';
  const client = WORKS.filter(w => w.type === 'client');
  const own = WORKS.filter(w => w.type !== 'client').map(w => ({ img: 'assets/img/portfolio/' + w.slug + '.svg' }));
  const screens = [
    ['arc-gateway', 0], ['arc-inventory', 0], ['arc-procurement', 0], ['arc-payroll', 0], ['arc-gateway', 2],
    ['arc-procurement', 1], ['arc-payroll', 1], ['arc-inventory', 1], ['arc-procurement', 3],
  ].map(([slug, n]) => ({ img: clientShot(slug, n) }));

  // `at` places one panel: u is one hundredth of the scene, k runs 0 to 1 as it scrolls in, t is time
  const move = (u, x, y, z, rx = 0, ry = 0, rz = 0) =>
    `translate3d(${x * u}px, ${y * u}px, ${z * u}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`;

  const scenes = [
    // The Person: screens travelling past in a curve
    { stage: '#about .band', width: 22, items: screens, full: true, at: (i, n, u, k, t) => {
      const x = (((i / n) + t * 0.025) % 1) * 150 - 75;
      return { transform: move(u, x, (1 - k) * 18, -Math.abs(x) * 0.55 + 10, 0, -x * 0.7), opacity: clamp((72 - Math.abs(x)) / 20) };
    } },
    // Experience: the stack, pulled apart layer by layer
    { stage: '#resume .statement', width: 50, items: [
      { img: clientShot('arc-gateway', 1), label: 'GitHub · Railway' },
      { img: clientShot('arc-inventory', 2), label: 'SQL · PostgreSQL' },
      { img: clientShot('arc-procurement', 2), label: 'TypeScript · React' },
      { img: clientShot('arc-gateway', 0), label: 'AI automation' },
    ], at: (i, n, u, k, t) => {
      const d = (i - 1.5) * (0.15 + 0.85 * k);
      return { transform: move(u, d * 13, -d * 15 + Math.sin(t * 0.9 + i) * 0.7, d * 13, 8, -30 + (1 - k) * 40) };
    } },
    // The Work: a turning carousel of projects
    { stage: '#portfolio .head', width: 46, items: own, at: (i, n, u, k, t) => {
      const a = (i / n) * 360 + t * 9 + (1 - k) * 160;
      return { transform: `translateZ(${-52 * u}px) rotateX(-9deg) rotateY(${a}deg) translateZ(${(60 + (1 - k) * 30) * u}px)` };
    } },
    // Client work: the four tools
    { stage: '#clients .head', width: 43, items: client.map(w => ({ img: clientShot(w.slug), label: w.name })), at: (i, n, u, k, t) => {
      const sx = i % 2 ? 1 : -1, sy = i < 2 ? -1 : 1, far = 1 - k;
      return { transform: move(u, sx * (22.5 + far * 40), sy * (16 + far * 26), [4, -6, -2, 8][i] + Math.sin(t * 0.8 + i * 1.7) * 2 - far * 30, -sy * far * 30, -sx * (14 + far * 50)) };
    } },
    // Services: a hand of screens, one per service
    { stage: '#services .head', width: 44, items: ['AI automation', 'Internal platforms', 'Data & integrations', 'Websites', 'PWAs & mobile', 'Deploy & operate']
      .map((label, i) => ({ img: [screens[0], screens[5], screens[7], { img: 'assets/img/portfolio/tgocorp.svg' }, { img: 'assets/img/portfolio/tgo-ticketing.svg' }, screens[4]][i].img, label })),
    at: (i, n, u, k, t) => {
      const s = i - 2.5;
      return { transform: move(u, s * 12 * k, s * 7.5 * k + Math.sin(t + i) * 0.6, i * 5, 0, -22, s * 3 * k) };
    } },
    // Contact: screens stacked as floors, and the next one coming down
    { stage: '#contact .statement', width: 44, items: [...screens.slice(0, 6), { label: 'Your project', next: true }], at: (i, n, u, k, t) => {
      const next = i === n - 1;
      const lift = next ? (1 - k) * 34 + Math.sin(t * 1.6) * 0.8 : 0;
      return { transform: `rotateX(-24deg) rotateY(${-34 + Math.sin(t * 0.25) * 8}deg) translateY(${(22 - i * 7.4 - lift) * u}px) rotateX(90deg)` };
    } },
  ];

  document.body.classList.add('flow3d');

  scenes.forEach(scene => {
    let stage = document.querySelector(scene.stage);
    if (!stage) return;
    // Titles sit beside the screens, so give them a shared full-height holder
    if (!stage.classList.contains('band')) {
      const holder = document.createElement('div');
      holder.className = 'stage3d';
      stage.before(holder);
      holder.append(stage);
      stage = holder;
    }
    scene.el = stage;
    scene.box = document.createElement('div');
    scene.box.className = 'scene3d' + (scene.full ? ' full' : '');
    scene.box.setAttribute('aria-hidden', 'true');
    scene.world = document.createElement('div');
    scene.cards = scene.items.map(item => {
      const card = document.createElement('figure');
      if (item.next) card.className = 'next';
      if (item.img) {
        const img = new Image();
        img.src = item.img; img.alt = ''; img.loading = 'lazy';
        card.append(img);
      }
      if (item.label) card.insertAdjacentHTML('beforeend', `<b>${item.label.replace(/&/g, '&amp;')}</b>`);
      scene.world.append(card);
      return card;
    });
    scene.box.append(scene.world);
    stage.append(scene.box);
    scene.smooth = 0;
  });

  const pointer = { x: 0, y: 0 };
  addEventListener('pointermove', e => { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; }, { passive: true });

  let time = 0, last = performance.now();
  const frame = now => {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += dt;
    const vh = innerHeight;
    scenes.forEach(scene => {
      if (!scene.el) return;
      const r = scene.el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const arriving = clamp((vh - r.top) / (vh * 0.95));
      scene.smooth += (arriving - scene.smooth) * Math.min(dt * 6, 1);
      const w = scene.box.clientWidth, h = scene.box.clientHeight;
      const u = Math.min(w, h * (scene.full ? 2.4 : 1.1)) / 100;
      const k = ease(scene.smooth);
      scene.world.style.transform = `rotateY(${pointer.x * 10}deg) rotateX(${-pointer.y * 7}deg)`;
      scene.cards.forEach((card, i) => {
        const place = scene.at(i, scene.cards.length, u, k, time);
        card.style.width = scene.width * u + 'px';
        card.style.transform = 'translate(-50%, -50%) ' + place.transform;
        card.style.opacity = place.opacity ?? 1;
      });
    });
  };
  requestAnimationFrame(frame);
})();
