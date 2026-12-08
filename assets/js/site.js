/* Menu, project lists, reveals and the contact form (shared by both pages) */
(function () {
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  // Full-screen menu
  const btn = $('#menuBtn'), menu = $('#menu');
  if (btn && menu) {
    const set = open => {
      document.body.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', open);
    };
    btn.addEventListener('click', () => set(!document.body.classList.contains('menu-open')));
    menu.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  }

  const detail = w => 'portfolio-details.html?w=' + w.slug;
  const cover = w => (w.type === 'client' ? 'ARC%20Photos%20portfolio/' + w.slug + '.jpg' : 'assets/img/portfolio/' + w.slug + '.svg');

  // Platforms and websites as a list of rows, with a preview that follows the pointer
  const list = $('#workList');
  if (list && typeof WORKS !== 'undefined') {
    const mine = WORKS.filter(w => w.type !== 'client');
    list.innerHTML = mine.map((w, i) =>
      `<li class="rise" data-type="${w.type}"><a href="${detail(w)}" data-peek="${cover(w)}">
        <small>${String(i + 1).padStart(2, '0')}</small><h3>${esc(w.name)}</h3><p>${esc(w.blurb)}</p><span>${esc(w.kind)}</span><i class="bi bi-arrow-right"></i></a></li>`).join('');

    document.querySelectorAll('.filters button').forEach(b => b.addEventListener('click', () => {
      document.querySelectorAll('.filters button').forEach(x => x.classList.toggle('on', x === b));
      const f = b.dataset.filter;
      list.querySelectorAll('li').forEach(li => { li.hidden = f !== '*' && li.dataset.type !== f; });
    }));

    const peek = $('#peek');
    if (matchMedia('(hover: hover)').matches) {
      list.addEventListener('pointermove', e => {
        const a = e.target.closest('a');
        if (!a) return peek.classList.remove('on');
        if (peek.getAttribute('src') !== a.dataset.peek) peek.src = a.dataset.peek;
        peek.style.left = Math.min(e.clientX + 28, innerWidth - peek.offsetWidth - 20) + 'px';
        peek.style.top = Math.min(e.clientY + 18, innerHeight - peek.offsetHeight - 20) + 'px';
        peek.classList.add('on');
      });
      list.addEventListener('pointerleave', () => peek.classList.remove('on'));
      addEventListener('scroll', () => peek.classList.remove('on'), { passive: true });
    }
  }

  // Client tools as large screens that change on their own
  const shots = $('#clientList');
  if (shots && typeof WORKS !== 'undefined') {
    shots.innerHTML = WORKS.filter(w => w.type === 'client').map(w =>
      `<figure class="rise"><a class="frame" href="${detail(w)}" aria-label="${esc(w.name)}: view details">
        ${w.imgs.map((n, i) => `<img src="ARC%20Photos%20portfolio/${n}.jpg" alt="" loading="lazy"${i ? '' : ' class="on"'}>`).join('')}</a>
        <figcaption><div><h3>${esc(w.name)}</h3><p>${esc(w.blurb)}</p></div>
        <div class="links"><a href="${detail(w)}">View details <i class="bi bi-arrow-right"></i></a><a href="${w.url}" target="_blank" rel="noopener">Live <i class="bi bi-box-arrow-up-right"></i></a></div></figcaption></figure>`).join('');

    shots.querySelectorAll('.frame').forEach((frame, n) => {
      const imgs = [...frame.children];
      let i = 0, paused = false;
      frame.addEventListener('pointerenter', () => { paused = true; });
      frame.addEventListener('pointerleave', () => { paused = false; });
      setTimeout(() => setInterval(() => {
        if (paused || document.hidden) return;
        imgs[i].classList.remove('on');
        i = (i + 1) % imgs.length;
        imgs[i].classList.add('on');
      }, 3400), n * 700);
    });
  }

  // Things rise into place as they come on screen
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    io.unobserve(e.target);
    e.target.querySelectorAll('[data-to]').forEach(el => {
      const to = +el.dataset.to, t0 = performance.now();
      const step = t => {
        const k = Math.min((t - t0) / 1100, 1);
        el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.rise').forEach(el => io.observe(el));

  // The form opens the visitor's email app addressed to Howell
  const form = $('#form');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(form);
    const body = `${f.get('message')}\n\n— ${f.get('name')} (${f.get('email')})`;
    location.href = `mailto:howellsayson@gmail.com?subject=${encodeURIComponent(f.get('subject'))}&body=${encodeURIComponent(body)}`;
  });
})();
