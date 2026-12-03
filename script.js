/* Общий скрипт сайта Lumière */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const money = n => n.toLocaleString('ru-RU') + ' ₸';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // --- мобильное меню ---
  const burger = $('#burger'), links = $('#navLinks');
  if (burger) burger.addEventListener('click', () => links.classList.toggle('open'));

  // --- карточка фильма ---
  function cardHTML(m) {
    return `<article class="card" data-id="${m.id}" tabindex="0">
      <div class="poster"><img src="${m.poster}" alt="Постер: ${esc(m.title)}" loading="lazy">
        <span class="age">${m.age}</span><span class="score">★ ${m.rating}</span></div>
      <div class="info"><h3>${esc(m.title)}</h3><div class="meta">${m.genre} · ${m.year}</div></div></article>`;
  }
  function bindCards(container, onOpen) {
    container.addEventListener('click', e => { const c = e.target.closest('.card'); if (c) onOpen(+c.dataset.id); });
    container.addEventListener('keydown', e => { if (e.key === 'Enter') { const c = e.target.closest('.card'); if (c) onOpen(+c.dataset.id); } });
  }

  // --- модальное окно с описанием ---
  const movieModal = $('#movieModal');
  function openMovie(id) {
    const m = MOVIES.find(x => x.id === id); if (!m) return;
    $('#movieModalBox').innerHTML = `
      <button class="close" aria-label="Закрыть">×</button>
      <img src="${m.poster}" alt="Постер: ${esc(m.title)}">
      <div class="modal-body">
        <h2>${esc(m.title)}</h2>
        <div class="meta">${m.genre} · ${m.year} · ${m.duration} мин · ${m.age} · ★ ${m.rating}</div>
        <p>${esc(m.desc)}</p>
        <div class="meta">Сегодняшние сеансы:</div>
        <div class="times">${m.times.map(t => `<a class="time" href="schedule.html">${t}</a>`).join('')}</div>
        <a class="btn" href="schedule.html">Купить билет — от ${money(m.price)}</a>
      </div>`;
    movieModal.classList.add('open');
  }
  if (movieModal) {
    movieModal.addEventListener('click', e => { if (e.target === movieModal || e.target.classList.contains('close')) movieModal.classList.remove('open'); });
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') document.querySelectorAll('.modal.open').forEach(m => m.classList.remove('open'));
  });

  // --- главная ---
  const homeGrid = $('#homeGrid');
  if (homeGrid) {
    homeGrid.innerHTML = MOVIES.slice(1, 9).map(cardHTML).join('');
    bindCards(homeGrid, openMovie);
    $('#heroInfo').addEventListener('click', () => openMovie(1));
  }

  // --- афиша: поиск, фильтр, сортировка ---
  const grid = $('#moviesGrid');
  if (grid) {
    const genreSel = $('#genre');
    [...new Set(MOVIES.map(m => m.genre))].sort().forEach(g => genreSel.insertAdjacentHTML('beforeend', `<option>${g}</option>`));
    const render = () => {
      const q = $('#search').value.trim().toLowerCase(), g = genreSel.value, s = $('#sort').value;
      let list = MOVIES.filter(m => m.title.toLowerCase().includes(q) && (!g || m.genre === g));
      list.sort((a, b) => s === 'title' ? a.title.localeCompare(b.title, 'ru') : s === 'year' ? b.year - a.year : b.rating - a.rating);
      grid.innerHTML = list.map(cardHTML).join('');
      $('#count').textContent = 'Найдено фильмов: ' + list.length;
      $('#empty').style.display = list.length ? 'none' : 'block';
    };
    ['input', 'change'].forEach(ev => { $('#search').addEventListener(ev, render); genreSel.addEventListener(ev, render); $('#sort').addEventListener(ev, render); });
    bindCards(grid, openMovie);
    render();
  }

  // --- расписание и выбор мест ---
  const daysBox = $('#days');
  if (daysBox) {
    const sessionsBox = $('#sessions'), ticketModal = $('#ticketModal'), ticketBox = $('#ticketBox');
    const wd = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
    let dayIdx = 0;

    // псевдослучайные занятые места (одинаковые для одного сеанса)
    function takenSeats(seed) {
      let x = seed, set = new Set();
      for (let i = 0; i < 22; i++) { x = (x * 9301 + 49297) % 233280; set.add(x % 50); }
      return set;
    }
    function renderDays() {
      daysBox.innerHTML = days.map((d, i) => `<button class="day${i === dayIdx ? ' active' : ''}" data-i="${i}">${i === 0 ? 'Сегодня' : wd[d.getDay()]}<small>${d.getDate().toString().padStart(2, '0')}.${(d.getMonth() + 1).toString().padStart(2, '0')}</small></button>`).join('');
    }
    function renderSessions() {
      sessionsBox.innerHTML = MOVIES.map(m => `
        <div class="session"><img src="${m.poster}" alt="" loading="lazy">
          <div class="s-info"><h3>${esc(m.title)}</h3><div class="meta">${m.genre} · ${m.duration} мин · ${m.age} · ${money(m.price)}</div>
          <div class="times" style="margin:0">${m.times.map(t => `<button class="time" data-id="${m.id}" data-t="${t}">${t}</button>`).join('')}</div></div></div>`).join('');
    }
    daysBox.addEventListener('click', e => { const b = e.target.closest('.day'); if (b) { dayIdx = +b.dataset.i; renderDays(); } });
    sessionsBox.addEventListener('click', e => { const b = e.target.closest('.time'); if (b) openTicket(+b.dataset.id, b.dataset.t); });

    function openTicket(id, time) {
      const m = MOVIES.find(x => x.id === id), d = days[dayIdx];
      const taken = takenSeats(id * 100 + dayIdx * 7 + parseInt(time));
      const selected = new Set();
      const dateStr = `${d.getDate().toString().padStart(2, '0')}.${(d.getMonth() + 1).toString().padStart(2, '0')}`;
      ticketBox.innerHTML = `
        <button class="close" aria-label="Закрыть">×</button>
        <h2>${esc(m.title)}</h2>
        <div class="meta" style="color:var(--muted)">${dateStr} · ${time} · Зал ${(id % 4) + 1}</div>
        <div class="screen"></div><div class="screen-label">ЭКРАН</div>
        <div class="seats" id="seats"></div>
        <div class="legend"><span><i style="background:#20242f"></i>Свободно</span><span><i style="background:#f5b942"></i>Выбрано</span><span><i style="background:#3a1f24"></i>Занято</span></div>
        <div class="total"><div>Мест: <b id="cnt">0</b> · Итого: <strong id="sum">0 ₸</strong></div><button class="btn" id="buy" disabled>Забронировать</button></div>
        <div class="notice" id="ok"></div>`;
      const seatsEl = $('#seats', ticketBox);
      for (let i = 0; i < 50; i++) {
        const row = String.fromCharCode(65 + Math.floor(i / 10)), n = (i % 10) + 1;
        seatsEl.insertAdjacentHTML('beforeend', `<button class="seat${taken.has(i) ? ' taken' : ''}" data-i="${i}" ${taken.has(i) ? 'disabled' : ''} title="Ряд ${row}, место ${n}">${row}${n}</button>`);
      }
      const upd = () => { $('#cnt', ticketBox).textContent = selected.size; $('#sum', ticketBox).textContent = money(selected.size * m.price); $('#buy', ticketBox).disabled = !selected.size; };
      seatsEl.addEventListener('click', e => {
        const s = e.target.closest('.seat'); if (!s || s.disabled) return;
        const i = +s.dataset.i; selected.has(i) ? selected.delete(i) : selected.add(i);
        s.classList.toggle('sel'); upd();
      });
      $('#buy', ticketBox).addEventListener('click', () => {
        const names = [...selected].sort((a, b) => a - b).map(i => String.fromCharCode(65 + Math.floor(i / 10)) + ((i % 10) + 1)).join(', ');
        const ok = $('#ok', ticketBox);
        ok.textContent = `Бронь оформлена (демо): ${m.title}, ${dateStr} в ${time}, места ${names}. Сумма: ${money(selected.size * m.price)}.`;
        ok.style.display = 'block'; $('#buy', ticketBox).disabled = true;
        selected.forEach(i => { const el = seatsEl.children[i]; el.classList.remove('sel'); el.classList.add('taken'); el.disabled = true; });
      });
      ticketModal.classList.add('open');
    }
    ticketModal.addEventListener('click', e => { if (e.target === ticketModal || e.target.classList.contains('close')) ticketModal.classList.remove('open'); });
    renderDays(); renderSessions();
  }

  // --- форма контактов с валидацией ---
  const form = $('#contactForm');
  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const name = $('#name').value.trim(), email = $('#email').value.trim(), msg = $('#msg').value.trim();
      const eN = name.length < 2 ? 'Введите имя (минимум 2 символа)' : '';
      const eE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : 'Введите корректный email';
      const eM = msg.length < 10 ? 'Сообщение слишком короткое (минимум 10 символов)' : '';
      $('#errName').textContent = eN; $('#errEmail').textContent = eE; $('#errMsg').textContent = eM;
      const ok = $('#formOk');
      if (!eN && !eE && !eM) { ok.style.display = 'block'; form.reset(); } else ok.style.display = 'none';
    });
  }
})();
