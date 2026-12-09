(function () {
  const form = document.getElementById('startForm');
  const nameInput = document.getElementById('playerName');
  const errorEl = document.getElementById('authError');

  // Подставляем имя и сложность из прошлой сессии, если они уже сохранены
  const saved = window.CosmosStorage.getSession();
  if (saved) {
    if (saved.playerName) nameInput.value = saved.playerName;
    const radio = document.querySelector('input[name="difficulty"][value="' + saved.difficulty + '"]');
    if (radio) radio.checked = true;
  }

  nameInput.addEventListener('input', function () {
    errorEl.textContent = '';
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    const name = nameInput.value.trim();

    if (name.length < 2) {
      errorEl.textContent = 'Введите имя длиной не менее 2 символов.';
      nameInput.focus();
      return;
    }

    const selectedDiff = document.querySelector('input[name="difficulty"]:checked');
    const diffKey = selectedDiff ? selectedDiff.value : 'medium';

    window.CosmosStorage.saveSession(name, diffKey);
    window.location.href = 'game.html';
  });
})();