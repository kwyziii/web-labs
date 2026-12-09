window.CosmosStorage = (function () {
  const KEYS = {
    SESSION: 'cosmos_current_session',
    LAST_RESULT: 'cosmos_last_result',
    RATING: 'cosmos_rating_list'
  };

  const DIFFICULTIES = {
    easy: {
      key: 'easy',
      label: 'Лёгкий',
      multiplier: 1.0,
      totalTime: 180,
      speedFactor: 1.0,
      tolerance: 0.9
    },
    medium: {
      key: 'medium',
      label: 'Средний',
      multiplier: 1.3,
      totalTime: 150,
      speedFactor: 1.25,
      tolerance: 0.65
    },
    hard: {
      key: 'hard',
      label: 'Сложный',
      multiplier: 1.6,
      totalTime: 120,
      speedFactor: 1.55,
      tolerance: 0.48
    }
  };

  function safeParse(raw, fallback) {
    try {
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function saveSession(playerName, difficultyKey) {
    const diff = DIFFICULTIES[difficultyKey] || DIFFICULTIES.medium;
    const session = {
      playerName: playerName.trim(),
      difficulty: diff.key
    };
    localStorage.setItem(KEYS.SESSION, JSON.stringify(session));
    return session;
  }

  function getSession() {
    return safeParse(localStorage.getItem(KEYS.SESSION), null);
  }

  function getDifficultyConfig(key) {
    return DIFFICULTIES[key] || DIFFICULTIES.medium;
  }

  function getRating() {
    const list = safeParse(localStorage.getItem(KEYS.RATING), []);
    return Array.isArray(list) ? list : [];
  }

  function saveGameResult(resultObj) {
    const entry = Object.assign({ id: Date.now() }, resultObj);
    localStorage.setItem(KEYS.LAST_RESULT, JSON.stringify(entry));

    const list = getRating();
    list.push(entry);
    list.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      if (b.levelsPassed !== a.levelsPassed) return b.levelsPassed - a.levelsPassed;
      return a.timeSpent - b.timeSpent;
    });

    localStorage.setItem(KEYS.RATING, JSON.stringify(list.slice(0, 50)));
    return entry;
  }

  function getLastResult() {
    return safeParse(localStorage.getItem(KEYS.LAST_RESULT), null);
  }

  function clearRating() {
    localStorage.removeItem(KEYS.RATING);
    localStorage.removeItem(KEYS.LAST_RESULT);
  }

  return {
    DIFFICULTIES: DIFFICULTIES,
    saveSession: saveSession,
    getSession: getSession,
    getDifficultyConfig: getDifficultyConfig,
    getRating: getRating,
    saveGameResult: saveGameResult,
    getLastResult: getLastResult,
    clearRating: clearRating
  };
})();