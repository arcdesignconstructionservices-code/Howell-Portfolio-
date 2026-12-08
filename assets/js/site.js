/* Menu, project cards, gentle fades and the contact form (shared by both pages) */
(function () {
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  const btn = $('#menuBtn');
  const set = open => { document.body.classList.toggle('menu-open', open); btn.setAttribute('aria-expanded', open); };
  btn.addEventListener('click', () => set(!document.body.classList.contains('menu-open')));
  $('#menu').addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });

  // One card per project: client work first
  const list = $('#workList');
  if (list && typeof WORKS !== 'undefined') {
    const cover = w => (w.type === 'client' ? 'ARC%20Photos%20portfolio/' + w.slug + '.jpg' : 'assets/img/portfolio/' + w.slug + '.svg');
    list.innerHTML = WORKS.map(w =>
      `<li class="fade" data-type="${w.type}"><a href="portfolio-details.html?w=${w.slug}">
        <img src="${cover(w)}" alt="${esc(w.name)}" loading="lazy">
        <div><small>${esc(w.kind)}</small><h3>${esc(w.name)}</h3><p>${esc(w.blurb)}</p></div></a></li>`).join('');

    document.querySelectorAll('.filters button').forEach(b => b.addEventListener('click', () => {
      document.querySelectorAll('.filters button').forEach(x => x.classList.toggle('on', x === b));
      const f = b.dataset.filter;
      list.querySelectorAll('li').forEach(li => { li.hidden = f !== '*' && li.dataset.type !== f; });
    }));
  }

  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    io.unobserve(e.target);
  }));
  document.querySelectorAll('.fade').forEach(el => io.observe(el));

  // The form opens the visitor's email app addressed to Howell
  const form = $('#form');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(form);
    const body = `${f.get('message')}\n\n— ${f.get('name')} (${f.get('email')})`;
    location.href = `mailto:howellsayson@gmail.com?subject=${encodeURIComponent(f.get('subject'))}&body=${encodeURIComponent(body)}`;
  });
})();
