/* The ending: client screens stacked as floors in 3D, with the visitor's project coming down on top. */
(function nextFloor() {
  const title = document.querySelector('#contact .statement');
  if (!title || matchMedia('(prefers-reduced-motion: reduce)').matches || innerHeight < 520 || typeof WORKS === 'undefined') return;

  const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
  const ease = t => t * t * (3 - 2 * t);

  // The title and the stack share one holder
  const stage = document.createElement('div');
  stage.className = 'stage3d';
  title.before(stage);
  stage.append(title);

  const box = document.createElement('div');
  box.className = 'scene3d';
  box.setAttribute('aria-hidden', 'true');
  const world = document.createElement('div');
  const floors = WORKS.filter(w => w.type === 'client').map(w => {
    const card = document.createElement('figure');
    const img = new Image();
    img.src = 'ARC%20Photos%20portfolio/' + w.imgs[0] + '.jpg'; img.alt = ''; img.loading = 'lazy';
    card.append(img);
    return card;
  });
  const next = document.createElement('figure');
  next.className = 'next';
  next.innerHTML = '<b>Your project</b>';
  floors.push(next);
  world.append(...floors);
  box.append(world);
  stage.append(box);

  const pointer = { x: 0, y: 0 };
  stage.addEventListener('pointermove', e => { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; }, { passive: true });

  let time = 0, last = performance.now(), smooth = 0;
  const frame = now => {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const r = stage.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    time += dt;
    smooth += (clamp((innerHeight - r.top) / (innerHeight * 0.95)) - smooth) * Math.min(dt * 6, 1);
    const u = Math.min(box.clientWidth, box.clientHeight * 1.2) / 100;
    world.style.transform = `rotateY(${pointer.x * 10}deg) rotateX(${-pointer.y * 7}deg)`;
    floors.forEach((card, i) => {
      const lift = card === next ? (1 - ease(smooth)) * 30 + Math.sin(time * 1.6) * 0.8 : 0;
      card.style.width = 46 * u + 'px';
      card.style.transform = `translate(-50%, -50%) rotateX(-24deg) rotateY(${-34 + Math.sin(time * 0.25) * 8}deg) translateY(${(16 - i * 8 - lift) * u}px) rotateX(90deg)`;
    });
  };
  requestAnimationFrame(frame);
})();
