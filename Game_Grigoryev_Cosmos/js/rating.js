(function () {
  const Storage = window.CosmosStorage;
  const lastResultBox = document.getElementById('lastResultBox');
  const ratingBody = document.getElementById('ratingBody');
  const playAgainBtn = document.getElementById('playAgainBtn');
  const clearRatingBtn = document.getElementById('clearRatingBtn');

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }

  function renderLastResult() {
    const last = Storage.getLastResult();
    if (!last) {
      lastResultBox.innerHTML =
        '<h1 class="result-banner__title">Рейтинг пилотов</h1>' +
        '<p class="result-banner__reason">Завершённых игр в текущей сессии пока нет. Запустите игру с главной страницы!</p>';
      return;
    }

    const title = last.isVictory ? 'Миссия выполнена!' : 'Игра завершена';
    lastResultBox.innerHTML =
      '<h1 class="result-banner__title">' + title + ' — ' + escapeHtml(last.playerName) + '</h1>' +
      '<p class="result-banner__reason">' + escapeHtml(last.reason) + '</p>' +
      '<div class="result-grid">' +
        '<div class="hud__item"><span class="hud__label">Итоговый счёт</span><strong class="hud__value hud__value--accent">' + last.score + '</strong></div>' +
        '<div class="hud__item"><span class="hud__label">Штрафы</span><strong class="hud__value hud__value--danger">' + last.penalties + '</strong></div>' +
        '<div class="hud__item"><span class="hud__label">Пройдено уровней</span><strong class="hud__value">' + last.levelsPassed + ' / 3</strong></div>' +
        '<div class="hud__item"><span class="hud__label">Сложность</span><strong class="hud__value">' + escapeHtml(last.difficultyLabel) + '</strong></div>' +
        '<div class="hud__item"><span class="hud__label">Затрачено времени</span><strong class="hud__value">' + formatTime(last.timeSpent) + '</strong></div>' +
      '</div>';
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderTable() {
    const list = Storage.getRating();
    const last = Storage.getLastResult();
    ratingBody.innerHTML = '';

    if (list.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 8;
      td.className = 'empty-row';
      td.textContent = 'Таблица рейтинга пока пуста.';
      tr.appendChild(td);
      ratingBody.appendChild(tr);
      return;
    }

    list.forEach(function (item, idx) {
      const tr = document.createElement('tr');
      if (last && item.id === last.id) {
        tr.classList.add('is-current');
      }

      const cells = [
        idx + 1,
        item.playerName,
        item.score,
        item.penalties,
        item.levelsPassed + ' / 3',
        item.difficultyLabel,
        formatTime(item.timeSpent),
        item.date || '—'
      ];

      cells.forEach(function (val) {
        const td = document.createElement('td');
        td.textContent = val;
        tr.appendChild(td);
      });

      ratingBody.appendChild(tr);
    });
  }

  playAgainBtn.addEventListener('click', function () {
    const session = Storage.getSession();
    if (session && session.playerName) {
      window.location.href = 'game.html';
    } else {
      window.location.href = 'index.html';
    }
  });

  clearRatingBtn.addEventListener('click', function () {
    if (confirm('Очистить всю таблицу рейтинга?')) {
      Storage.clearRating();
      renderLastResult();
      renderTable();
    }
  });

  renderLastResult();
  renderTable();
})();