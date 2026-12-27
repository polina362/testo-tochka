/* =========================================================
   Тесто&Точка — интерактив лендинга
   · звуки (клик / наведение / открытие окна / успех)
   · переключатель звука
   · рабочее модальное окно с формой предзаказа
   · адаптивное меню
   ========================================================= */

(function () {
  'use strict';

  /* ----------------------------------------------------
     1. ЗВУКИ
     Файлы генерирует main.py при первом запуске.
     ---------------------------------------------------- */
  const SOUND_FILES = {
    click:   'sounds/click.wav',
    hover:   'sounds/hover.wav',
    open:    'sounds/open.wav',
    success: 'sounds/success.wav'
  };

  const audioCache = {};
  let soundOn = localStorage.getItem('tt_sound') !== 'off';

  function getAudio(name) {
    if (!audioCache[name]) {
      const el = new Audio(SOUND_FILES[name]);
      el.preload = 'auto';
      audioCache[name] = el;
    }
    return audioCache[name];
  }

  /** Проиграть звук (с лёгким «перезапуском» для частых кликов). */
  function play(name) {
    if (!soundOn || !SOUND_FILES[name]) return;
    try {
      const src = getAudio(name);
      const el = src.paused ? src : src.cloneNode(true);
      el.volume = name === 'hover' ? 0.35 : 0.7;
      el.currentTime = 0;
      const promise = el.play();
      if (promise && promise.catch) promise.catch(function () {});
    } catch (e) { /* звук не критичен */ }
  }

  /* ----------------------------------------------------
     2. КНОПКА ВКЛЮЧЕНИЯ/ОТКЛЮЧЕНИЯ ЗВУКА
     ---------------------------------------------------- */
  const soundToggle = document.getElementById('soundToggle');
  const soundIcon = document.getElementById('soundIcon');

  /* иконки динамика: со звуковыми волнами / с крестиком (в цвете кнопки) */
  const ICON_ON =
    '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" focusable="false">' +
    '<path fill="currentColor" d="M4 9h3.4L13 4.6v14.8L7.4 15H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1Z"/>' +
    '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M15.8 9.2c1.1 1 1.1 4.6 0 5.6"/>' +
    '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M18.4 7.1c2.2 1.9 2.2 7.9 0 9.8"/>' +
    '</svg>';
  const ICON_OFF =
    '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" focusable="false">' +
    '<path fill="currentColor" d="M4 9h3.4L13 4.6v14.8L7.4 15H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1Z"/>' +
    '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M16 9.5l5 5"/>' +
    '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M21 9.5l-5 5"/>' +
    '</svg>';

  function renderSoundState() {
    if (!soundToggle) return;
    soundToggle.setAttribute('aria-pressed', String(soundOn));
    soundIcon.innerHTML = soundOn ? ICON_ON : ICON_OFF;
    soundToggle.title = soundOn ? 'Выключить звук' : 'Включить звук';
    soundToggle.setAttribute('aria-label', soundToggle.title);
  }

  if (soundToggle) {
    soundToggle.addEventListener('click', function () {
      soundOn = !soundOn;
      localStorage.setItem('tt_sound', soundOn ? 'on' : 'off');
      renderSoundState();
      if (soundOn) play('click');   // сразу слышим, что звук вернулся
    });
  }
  renderSoundState();

  /* ----------------------------------------------------
     3. ДЕЛЕГИРОВАНИЕ: клики и наведение по data-sound
     ---------------------------------------------------- */
  document.addEventListener('click', function (e) {
    const el = e.target.closest('[data-sound]');
    if (el && el.dataset.sound === 'click') play('click');
  }, true);

  let lastHover = null;
  document.addEventListener('mouseover', function (e) {
    const el = e.target.closest('[data-sound="hover"]');
    if (!el || el === lastHover) return;
    lastHover = el;
    play('hover');
  }, true);
  document.addEventListener('mouseout', function (e) {
    if (lastHover && !e.relatedTarget?.closest?.('[data-sound="hover"]')) lastHover = null;
  }, true);

  /* ----------------------------------------------------
     4. МОДАЛЬНОЕ ОКНО
     ---------------------------------------------------- */
  const modal = document.getElementById('orderModal');
  const modalForm = document.getElementById('modalForm');
  const modalSuccess = document.getElementById('modalSuccess');
  const form = document.getElementById('orderForm');
  const itemsSelect = document.getElementById('fItems');
  const dateInput = document.getElementById('fDate');
  let lastFocused = null;

  // минимальная дата — сегодня
  if (dateInput) {
    const today = new Date();
    const iso = today.getFullYear() + '-' +
      String(today.getMonth() + 1).padStart(2, '0') + '-' +
      String(today.getDate()).padStart(2, '0');
    dateInput.min = iso;
    dateInput.value = iso;
  }

  function openModal(preselectItems) {
    lastFocused = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    modalForm.hidden = false;
    modalSuccess.hidden = true;

    if (preselectItems && itemsSelect) {
      Array.from(itemsSelect.options).forEach(function (opt) {
        if (opt.text === preselectItems) itemsSelect.value = opt.value;
      });
    }
    play('open');
    setTimeout(function () { document.getElementById('fName').focus(); }, 60);
  }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocused) lastFocused.focus();
  }

  document.querySelectorAll('.js-open-modal').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openModal(btn.dataset.items || '');
    });
  });

  document.querySelectorAll('.js-close-modal').forEach(function (btn) {
    btn.addEventListener('click', closeModal);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });

  /* ----------------------------------------------------
     5. ОТПРАВКА ФОРМЫ (без сервера: заявки хранятся
        локально в localStorage — как раньше в orders.json)
     ---------------------------------------------------- */
  const ORDERS_KEY = 'tt_orders';
  const ORDER_MESSAGE = 'Заявка принята! Куратор «Тесто&Точка» согласует детали и подтвердит предзаказ.';

  function loadOrders() {
    try {
      const raw = localStorage.getItem(ORDERS_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  /** Сохранить заявку, вернуть её номер (как раньше — длина списка). */
  function saveOrder(order) {
    const orders = loadOrders();
    orders.push(order);
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    return orders.length;
  }

  function setError(name, message) {
    const slot = document.querySelector('[data-error-for="' + name + '"]');
    const field = slot ? slot.closest('.field') : null;
    if (slot) slot.textContent = message || '';
    if (field) field.classList.toggle('is-invalid', Boolean(message));
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      const payload = {
        name: form.elements.name.value.trim(),
        date: form.elements.date.value,
        items: form.elements.items.value,
        comment: form.elements.comment.value.trim()
      };

      setError('name', '');
      setError('date', '');

      if (payload.name.length < 2) {
        setError('name', 'Пожалуйста, представьтесь');
        form.elements.name.focus();
        play('hover');
        return;
      }
      if (!payload.date) {
        setError('date', 'Укажите дату получения');
        form.elements.date.focus();
        play('hover');
        return;
      }

      // та же проверка, что была на сервере: дата не в прошлом
      const today = new Date();
      const todayISO = today.getFullYear() + '-' +
        String(today.getMonth() + 1).padStart(2, '0') + '-' +
        String(today.getDate()).padStart(2, '0');
      if (payload.date < todayISO) {
        setError('date', 'Дата получения не может быть в прошлом');
        form.elements.date.focus();
        play('hover');
        return;
      }

      const submitBtn = document.getElementById('submitBtn');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Отправляем куратору…';

      // лёгкая задержка — как у настоящего запроса
      setTimeout(function () {
        let orderId;
        try {
          orderId = saveOrder({
            name: payload.name,
            date: payload.date,
            items: payload.items || 'Хлеб на закваске',
            comment: payload.comment,
            created_at: new Date().toISOString().slice(0, 19),
            status: 'new'
          });
        } catch (e) {
          setError('name', 'Не удалось отправить заявку. Попробуйте ещё раз.');
          submitBtn.disabled = false;
          submitBtn.textContent = 'Отправить заявку куратору';
          return;
        }

        // успех: показываем экран подтверждения + звонок
        modalForm.hidden = true;
        modalSuccess.hidden = false;
        document.getElementById('successText').textContent =
          ORDER_MESSAGE + ' Заявка №' + orderId + '.';
        play('success');
        form.reset();
        if (dateInput) dateInput.value = todayISO;
        submitBtn.disabled = false;
        submitBtn.textContent = 'Отправить заявку куратору';
      }, 400);
    });
  }

  /* ----------------------------------------------------
     6. МОБИЛЬНОЕ МЕНЮ
     ---------------------------------------------------- */
  const burger = document.getElementById('burger');
  const nav = document.getElementById('nav');

  if (burger && nav) {
    burger.addEventListener('click', function () {
      const open = nav.classList.toggle('is-open');
      burger.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      play('click');
    });

    nav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        nav.classList.remove('is-open');
        burger.classList.remove('is-open');
        burger.setAttribute('aria-expanded', 'false');
      });
    });
  }
})();
