(function () {
  const Storage = window.CosmosStorage;
  const session = Storage.getSession();

  if (!session || !session.playerName) {
    window.location.href = 'index.html';
    return;
  }

  const diff = Storage.getDifficultyConfig(session.difficulty);
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const ARENA_W = 720;
  const ARENA_H = 420;
  const ROUNDS_PER_LEVEL = 3;
  const MIN_SCORE_DEFEAT = -50;

  const ui = {
    player: document.getElementById('hudPlayer'),
    level: document.getElementById('hudLevel'),
    round: document.getElementById('hudRound'),
    difficulty: document.getElementById('hudDifficulty'),
    score: document.getElementById('hudScore'),
    penalties: document.getElementById('hudPenalties'),
    timer: document.getElementById('hudTimer'),
    taskTitle: document.getElementById('taskTitle'),
    taskInstruction: document.getElementById('taskInstruction'),
    taskSubTimer: document.getElementById('taskSubTimer'),
    arena: document.getElementById('gameArena'),
    feedback: document.getElementById('roundFeedback'),
    levelControls: document.getElementById('levelControls'),
    prevLevelBtn: document.getElementById('prevLevelBtn'),
    nextLevelBtn: document.getElementById('nextLevelBtn'),
    finishLevelBtn: document.getElementById('finishLevelBtn'),
    finishGameBtn: document.getElementById('finishGameBtn'),
    modal: document.getElementById('levelModal'),
    modalTitle: document.getElementById('modalTitle'),
    modalText: document.getElementById('modalText'),
    modalStats: document.getElementById('modalStats'),
    modalNextBtn: document.getElementById('modalNextBtn'),
    modalRetryBtn: document.getElementById('modalRetryBtn'),
    modalFinishBtn: document.getElementById('modalFinishBtn')
  };

  const state = {
    level: 1,
    round: 1,
    score: 0,
    penalties: 0,
    levelsPassed: 0,
    scoreAtLevelStart: 0,
    penaltiesAtLevelStart: 0,
    levelScore: 0,
    levelSuccessRounds: 0,
    timeLeft: diff.totalTime,
    totalTime: diff.totalTime,
    globalTimerId: null,
    cleanupCurrentRound: null,
    nextRoundTimerId: null,
    isFinished: false
  };

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function createSvgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        el.setAttribute(k, attrs[k]);
      });
    }
    return el;
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }

  function setFeedback(text, type) {
    ui.feedback.textContent = text;
    ui.feedback.className = 'feedback-bar';
    if (type === 'ok') ui.feedback.classList.add('feedback-bar--ok');
    if (type === 'error') ui.feedback.classList.add('feedback-bar--error');
  }

  function triggerShake() {
    ui.arena.classList.remove('arena--shake');
    void ui.arena.offsetWidth;
    ui.arena.classList.add('arena--shake');
  }

  function updateLevelNavButtons() {
    if (state.level > 1) {
      ui.prevLevelBtn.style.display = '';
      ui.prevLevelBtn.textContent = 'Вернуться к Уровню ' + (state.level - 1);
    } else {
      ui.prevLevelBtn.style.display = 'none';
    }

    if (state.level < 3) {
      ui.nextLevelBtn.style.display = '';
      ui.nextLevelBtn.textContent = 'Перейти к Уровню ' + (state.level + 1);
    } else {
      ui.nextLevelBtn.style.display = 'none';
    }
  }

  function updateHud() {
    ui.player.textContent = session.playerName;
    ui.level.textContent = state.level + ' / 3';
    ui.round.textContent = state.round + ' / ' + ROUNDS_PER_LEVEL;
    ui.difficulty.textContent = diff.label + ' (×' + diff.multiplier + ')';
    ui.score.textContent = state.score;
    ui.penalties.textContent = state.penalties;
    ui.timer.textContent = formatTime(state.timeLeft);
    updateLevelNavButtons();
  }

  function addScore(basePoints) {
    const delta = Math.round(basePoints * diff.multiplier);
    state.score += delta;
    state.levelScore += delta;
    updateHud();
    return delta;
  }

  function addPenalty(points) {
    const delta = Math.abs(Math.round(points));
    state.score -= delta;
    state.levelScore -= delta;
    state.penalties += 1;
    triggerShake();
    updateHud();

    if (state.score <= MIN_SCORE_DEFEAT) {
      finishGame('Счёт опустился до критической отметки (' + MIN_SCORE_DEFEAT + ' баллов).', false);
      return true;
    }
    return false;
  }

  function clearRound() {
    if (state.nextRoundTimerId) {
      clearTimeout(state.nextRoundTimerId);
      state.nextRoundTimerId = null;
    }
    if (typeof state.cleanupCurrentRound === 'function') {
      state.cleanupCurrentRound();
      state.cleanupCurrentRound = null;
    }
    ui.arena.innerHTML = '';
    ui.levelControls.innerHTML = '';
  }

  function startGlobalTimer() {
    stopGlobalTimer();
    state.globalTimerId = setInterval(function () {
      if (state.isFinished) return;
      state.timeLeft -= 1;
      updateHud();
      if (state.timeLeft <= 0) {
        finishGame('Время миссии истекло.', false);
      }
    }, 1000);
  }

  function stopGlobalTimer() {
    if (state.globalTimerId) {
      clearInterval(state.globalTimerId);
      state.globalTimerId = null;
    }
  }

  function startLevel(levelNum) {
    clearRound();
    ui.modal.classList.add('level-modal--hidden');
    state.level = levelNum;
    state.round = 1;
    state.scoreAtLevelStart = state.score;
    state.penaltiesAtLevelStart = state.penalties;
    state.levelScore = 0;
    state.levelSuccessRounds = 0;
    updateHud();
    startRound();
  }

  function startRound() {
    if (state.isFinished) return;
    clearRound();
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    updateHud();

    if (state.level === 1) {
      runLevel1Round();
    } else if (state.level === 2) {
      runLevel2Round();
    } else {
      runLevel3Round();
    }
  }

  function completeRound(wasSuccess, delayMs) {
    if (state.isFinished) return;
    if (wasSuccess) {
      state.levelSuccessRounds += 1;
    }

    state.nextRoundTimerId = setTimeout(function () {
      if (state.isFinished) return;
      if (state.round < ROUNDS_PER_LEVEL) {
        state.round += 1;
        startRound();
      } else {
        openLevelModal(false);
      }
    }, delayMs || 1100);
  }

  function openLevelModal(endedEarly) {
    clearRound();
    const passed = state.levelSuccessRounds >= 2 && state.levelScore > 0;

    if (passed && state.levelsPassed < state.level) {
      state.levelsPassed = state.level;
    }

    ui.modal.classList.remove('level-modal--hidden');

    if (passed) {
      ui.modalTitle.textContent = 'Уровень ' + state.level + ' пройден!';
      ui.modalText.textContent =
        state.level < 3
          ? 'Отличная работа! Доступ к следующему уровню открыт.'
          : 'Все 3 уровня успешно пройдены! Можно переходить к итогам.';
      ui.modalNextBtn.disabled = false;
      ui.modalNextBtn.textContent = state.level < 3 ? 'Следующий уровень' : 'Завершить и открыть рейтинг';
    } else {
      ui.modalTitle.textContent = endedEarly ? 'Уровень завершён досрочно' : 'Уровень ' + state.level + ' не пройден';
      ui.modalText.textContent =
        'Для перехода дальше нужно успешно пройти минимум 2 из 3 раундов и набрать больше 0 баллов за уровень.';
      ui.modalNextBtn.disabled = true;
      ui.modalNextBtn.textContent = 'Следующий уровень (заблокировано)';
    }

    ui.modalStats.textContent =
      'Успешных раундов: ' + state.levelSuccessRounds + ' из ' + ROUNDS_PER_LEVEL +
      ' • Баллов за уровень: ' + state.levelScore;
  }

  function finishGame(reason, isVictory) {
    if (state.isFinished) return;
    state.isFinished = true;
    clearRound();
    stopGlobalTimer();

    const now = new Date();
    const dateStr =
      String(now.getDate()).padStart(2, '0') + '.' +
      String(now.getMonth() + 1).padStart(2, '0') + '.' +
      now.getFullYear();

    Storage.saveGameResult({
      playerName: session.playerName,
      score: state.score,
      penalties: state.penalties,
      levelsPassed: state.levelsPassed,
      difficultyKey: diff.key,
      difficultyLabel: diff.label,
      timeSpent: state.totalTime - Math.max(0, state.timeLeft),
      reason: reason,
      isVictory: Boolean(isVictory),
      date: dateStr
    });

    window.location.href = 'rating.html';
  }

  const LEVEL1_OBJECTS = [
    { id: 'red', name: 'Красный астероид', color: '#ef4444', shape: 'circle' },
    { id: 'blue', name: 'Синий спутник', color: '#3b82f6', shape: 'square' },
    { id: 'yellow', name: 'Жёлтая комета', color: '#eab308', shape: 'diamond' },
    { id: 'green', name: 'Зелёный зонд', color: '#22c55e', shape: 'triangle' },
    { id: 'purple', name: 'Фиолетовый метеор', color: '#a855f7', shape: 'hex' }
  ];

  function runLevel1Round() {
    const roundSpeedBoost = 1 + (state.round - 1) * 0.12;
    const objectsPool = shuffle(LEVEL1_OBJECTS);
    const targetTemplate = objectsPool[0];
    const targetTime = (randInt(5, 9) * 0.5);
    const hideTimerAt = Math.max(0.7, 1.5 - (diff.speedFactor - 1) * 1.1);

    ui.taskTitle.textContent = 'Уровень 1: Орбитальный перехват';
    ui.taskInstruction.innerHTML =
      'Нажмите <strong>Пробел</strong> для старта и остановите <strong style="color:' +
      targetTemplate.color + '">' + targetTemplate.name +
      '</strong> ровно через <strong>' + targetTime.toFixed(1) +
      ' сек</strong> (двойной клик по фигуре или клик + Пробел).';
    ui.taskSubTimer.textContent = 'Ждём старт';
    setFeedback('Найдите нужную фигуру и нажмите «Пробел», чтобы запустить раунд.', '');

    const planet = document.createElement('div');
    planet.className = 'center-planet';
    planet.textContent = 'Планета';
    ui.arena.appendChild(planet);

    const cx = ARENA_W / 2;
    const cy = ARENA_H / 2;
    const baseAngle = Math.random() * Math.PI * 2;
    const items = [];
    let selectedId = null;
    let roundStarted = false;
    let roundActive = true;
    let startMs = 0;
    let lastMs = 0;
    let rafId = null;

    objectsPool.forEach(function (tpl, idx) {
      const angle = baseAngle + (idx * (Math.PI * 2)) / objectsPool.length + (Math.random() * 0.35 - 0.17);
      const startDist = 175 + Math.random() * 18;
      const sx = cx + Math.cos(angle) * (startDist * 1.55);
      const sy = cy + Math.sin(angle) * startDist;
      const dx = cx - sx;
      const dy = cy - sy;
      const totalDist = Math.hypot(dx, dy) - 42;

      const extraTime = Math.max(1.2, 2.4 / (diff.speedFactor * roundSpeedBoost));
      const travelSec = targetTime + extraTime * (tpl.id === targetTemplate.id ? 1 : (0.85 + Math.random() * 0.35));
      const speedPxPerSec = totalDist / travelSec;

      const el = document.createElement('div');
      el.className = 'space-obj space-obj--' + tpl.shape;
      el.style.left = (sx / ARENA_W) * 100 + '%';
      el.style.top = (sy / ARENA_H) * 100 + '%';

      const shapeEl = document.createElement('div');
      shapeEl.className = 'space-obj__shape';
      if (tpl.shape === 'triangle') {
        shapeEl.style.color = tpl.color;
      } else {
        shapeEl.style.backgroundColor = tpl.color;
      }

      const tagEl = document.createElement('span');
      tagEl.className = 'space-obj__tag';
      tagEl.textContent = tpl.name.split(' ')[0];

      el.appendChild(shapeEl);
      el.appendChild(tagEl);
      ui.arena.appendChild(el);

      const item = {
        id: tpl.id,
        name: tpl.name,
        el: el,
        x: sx,
        y: sy,
        vx: (dx / Math.hypot(dx, dy)) * speedPxPerSec,
        vy: (dy / Math.hypot(dx, dy)) * speedPxPerSec,
        stopped: false
      };

      el.addEventListener('click', function () {
        if (!roundActive) return;
        items.forEach(function (o) { o.el.classList.remove('space-obj--selected'); });
        selectedId = item.id;
        el.classList.add('space-obj--selected');
      });

      el.addEventListener('dblclick', function (e) {
        e.preventDefault();
        if (!roundActive) return;
        if (!roundStarted) {
          setFeedback('Сначала нажмите клавишу «Пробел», чтобы запустить раунд.', 'error');
          return;
        }
        attemptStop(item);
      });

      items.push(item);
    });

    function onKeyDown(e) {
      if (!roundActive || e.code !== 'Space') return;
      e.preventDefault();

      if (!roundStarted) {
        roundStarted = true;
        startMs = performance.now();
        lastMs = startMs;
        ui.taskSubTimer.textContent = '0.00 с';
        setFeedback('Раунд запущен! Секундомер скроется через ' + hideTimerAt.toFixed(1) + ' с — отсчитывайте время в уме!', '');
        rafId = requestAnimationFrame(tick);
        return;
      }

      if (!selectedId) {
        setFeedback('Сначала выделите нужную фигуру кликом (или сделайте по ней двойной клик).', 'error');
        return;
      }
      const found = items.find(function (o) { return o.id === selectedId; });
      if (found) attemptStop(found);
    }
    document.addEventListener('keydown', onKeyDown);

    function attemptStop(item) {
      roundActive = false;
      cancelAnimationFrame(rafId);
      item.stopped = true;
      item.el.classList.add('space-obj--stopped');

      const elapsed = (performance.now() - startMs) / 1000;
      ui.taskSubTimer.textContent = elapsed.toFixed(2) + ' с';

      if (item.id !== targetTemplate.id) {
        setFeedback('Ошибка! Вы остановили «' + item.name + '», а нужен был «' + targetTemplate.name + '» (-25 б.).', 'error');
        if (!addPenalty(25)) completeRound(false, 1300);
        return;
      }

      const delta = Math.abs(elapsed - targetTime);
      if (delta <= diff.tolerance * 0.4) {
        const pts = addScore(100);
        setFeedback('Идеально! Время: ' + elapsed.toFixed(2) + ' с (погрешность ' + delta.toFixed(2) + ' с). +' + pts + ' б.', 'ok');
        completeRound(true, 1200);
      } else if (delta <= diff.tolerance) {
        const pts = addScore(65);
        setFeedback('Хорошо! Время: ' + elapsed.toFixed(2) + ' с (погрешность ' + delta.toFixed(2) + ' с). +' + pts + ' б.', 'ok');
        completeRound(true, 1200);
      } else {
        setFeedback('Мимо по времени: ' + elapsed.toFixed(2) + ' с вместо ' + targetTime.toFixed(1) + ' с (-20 б.).', 'error');
        if (!addPenalty(20)) completeRound(false, 1300);
      }
    }

    function tick(now) {
      if (!roundActive || !roundStarted) return;
      const dt = (now - lastMs) / 1000;
      lastMs = now;
      const elapsed = (now - startMs) / 1000;

      if (elapsed <= hideTimerAt) {
        ui.taskSubTimer.textContent = elapsed.toFixed(2) + ' с';
      } else {
        ui.taskSubTimer.textContent = '?.?? с';
      }

      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        it.x += it.vx * dt;
        it.y += it.vy * dt;
        it.el.style.left = (it.x / ARENA_W) * 100 + '%';
        it.el.style.top = (it.y / ARENA_H) * 100 + '%';

        const distToCenter = Math.hypot(cx - it.x, cy - it.y);
        if (it.id === targetTemplate.id && distToCenter <= 42) {
          roundActive = false;
          ui.taskSubTimer.textContent = elapsed.toFixed(2) + ' с';
          setFeedback('Объект «' + targetTemplate.name + '» столкнулся с планетой! (-30 б.)', 'error');
          if (!addPenalty(30)) completeRound(false, 1300);
          return;
        }
      }

      rafId = requestAnimationFrame(tick);
    }

    state.cleanupCurrentRound = function () {
      roundActive = false;
      roundStarted = false;
      cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', onKeyDown);
    };
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const l2 = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
  }

  function runLevel2Round() {
    const roundSpeed = diff.speedFactor + (state.round - 1) * 0.1;
    const corridorWidth = Math.max(38, Math.round(70 - (roundSpeed - 1) * 28));
    const halfWidth = corridorWidth / 2;

    const p0 = { x: 75, y: randInt(95, 325), label: 'Старт' };
    const p1 = { x: 265, y: p0.y > 210 ? randInt(75, 175) : randInt(245, 345), label: 'Маяк 1' };
    const p2 = { x: 455, y: p1.y > 210 ? randInt(75, 175) : randInt(245, 345), label: 'Маяк 2' };
    const p3 = { x: 645, y: randInt(95, 325), label: 'Финиш' };
    const points = [p0, p1, p2, p3];

    const baseStep = Math.max(1.5, Number((3.0 / roundSpeed).toFixed(1)));
    const targetTimes = [
      0,
      Number(baseStep.toFixed(1)),
      Number((baseStep * 2).toFixed(1)),
      Number((baseStep * 3).toFixed(1))
    ];

    ui.taskTitle.textContent = 'Уровень 2: Звёздный лоцман';
    ui.taskInstruction.innerHTML =
      'Кликните по <strong>Старту</strong> и ведите корабль по дорожке: Маяк 1 — <strong>' +
      targetTimes[1] + ' с</strong>, Маяк 2 — <strong>' + targetTimes[2] +
      ' с</strong>, Финиш — <strong>' + targetTimes[3] + ' с</strong>.';
    ui.taskSubTimer.textContent = 'Ждём старт';
    setFeedback('Кликните по зелёной области «Старт», чтобы начать полёт по коридору.', '');

    const svg = createSvgEl('svg', { class: 'arena-svg', viewBox: '0 0 ' + ARENA_W + ' ' + ARENA_H });
    const pathD = 'M ' + points.map(function (p) { return p.x + ' ' + p.y; }).join(' L ');

    const corridorOuter = createSvgEl('path', {
      d: pathD,
      fill: 'none',
      stroke: 'rgba(59, 130, 246, 0.28)',
      'stroke-width': corridorWidth,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    });
    const corridorCenter = createSvgEl('path', {
      d: pathD,
      fill: 'none',
      stroke: 'rgba(147, 197, 253, 0.55)',
      'stroke-width': 2,
      'stroke-dasharray': '8 8'
    });
    svg.appendChild(corridorOuter);
    svg.appendChild(corridorCenter);

    const nodeCircles = [];
    points.forEach(function (pt, idx) {
      const g = createSvgEl('g');
      const fillColor = idx === 0 ? '#22c55e' : (idx === 3 ? '#f59e0b' : '#3b82f6');
      const circle = createSvgEl('circle', {
        cx: pt.x,
        cy: pt.y,
        r: idx === 0 ? 22 : 18,
        fill: fillColor,
        stroke: '#ffffff',
        'stroke-width': 2,
        class: idx > 0 ? 'beacon-pulse' : '',
        style: idx === 0 ? 'cursor:pointer' : ''
      });
      const label = createSvgEl('text', {
        x: pt.x,
        y: pt.y - 26,
        'text-anchor': 'middle',
        fill: '#f3f4f6',
        'font-size': 13
      });
      label.textContent = idx === 0 ? 'СТАРТ' : (pt.label + ' (' + targetTimes[idx] + ' с)');

      g.appendChild(circle);
      g.appendChild(label);
      svg.appendChild(g);
      nodeCircles.push(circle);
    });

    const ship = createSvgEl('circle', {
      cx: p0.x,
      cy: p0.y,
      r: 8,
      fill: '#fde047',
      stroke: '#0d0f12',
      'stroke-width': 2,
      style: 'pointer-events:none'
    });
    svg.appendChild(ship);
    ui.arena.appendChild(svg);

    let started = false;
    let finished = false;
    let startMs = 0;
    let nextIdx = 1;
    let goodCheckpoints = 0;
    let lastPenaltyMs = 0;
    let rafId = null;

    function getSvgCoords(e) {
      const rect = svg.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * ARENA_W,
        y: ((e.clientY - rect.top) / rect.height) * ARENA_H
      };
    }

    nodeCircles[0].addEventListener('click', function (e) {
      if (started || finished) return;
      started = true;
      startMs = performance.now();
      nodeCircles[0].style.cursor = 'default';
      const pos = getSvgCoords(e);
      ship.setAttribute('cx', pos.x);
      ship.setAttribute('cy', pos.y);
      setFeedback('Полёт начат! Держитесь внутри коридора и подходите к маякам точно по времени.', '');
      rafId = requestAnimationFrame(updateTimerLoop);
    });

    function updateTimerLoop(now) {
      if (!started || finished) return;
      const elapsed = (now - startMs) / 1000;
      ui.taskSubTimer.textContent = elapsed.toFixed(2) + ' с';

      if (elapsed > targetTimes[3] + 3.5) {
        finished = true;
        setFeedback('Вы не успели долететь до финиша вовремя (-25 б.).', 'error');
        if (!addPenalty(25)) completeRound(false, 1200);
        return;
      }
      rafId = requestAnimationFrame(updateTimerLoop);
    }

    svg.addEventListener('mousemove', function (e) {
      if (!started || finished) return;
      const pos = getSvgCoords(e);
      ship.setAttribute('cx', pos.x);
      ship.setAttribute('cy', pos.y);

      let minDist = Infinity;
      for (let i = 0; i < points.length - 1; i++) {
        const d = distToSegment(pos.x, pos.y, points[i].x, points[i].y, points[i + 1].x, points[i + 1].y);
        if (d < minDist) minDist = d;
      }

      if (minDist > halfWidth) {
        corridorOuter.setAttribute('stroke', 'rgba(239, 68, 68, 0.5)');
        const now = performance.now();
        if (now - lastPenaltyMs > 650) {
          lastPenaltyMs = now;
          setFeedback('Выход за пределы звёздной дорожки! (-10 б.)', 'error');
          if (addPenalty(10)) {
            finished = true;
            return;
          }
        }
      } else {
        corridorOuter.setAttribute('stroke', 'rgba(59, 130, 246, 0.28)');
      }

      const targetPt = points[nextIdx];
      const distToTarget = Math.hypot(pos.x - targetPt.x, pos.y - targetPt.y);
      if (distToTarget <= 26) {
        const elapsed = (performance.now() - startMs) / 1000;
        const delta = Math.abs(elapsed - targetTimes[nextIdx]);
        const okTol = diff.tolerance + 0.15;

        nodeCircles[nextIdx].classList.remove('beacon-pulse');

        if (delta <= okTol) {
          goodCheckpoints += 1;
          nodeCircles[nextIdx].setAttribute('fill', '#22c55e');
          const pts = addScore(delta <= okTol * 0.45 ? 55 : 35);
          setFeedback(targetPt.label + ' пройден точно! (' + elapsed.toFixed(2) + ' с, +' + pts + ' б.)', 'ok');
        } else {
          nodeCircles[nextIdx].setAttribute('fill', '#ef4444');
          setFeedback(targetPt.label + ' пройден не вовремя: ' + elapsed.toFixed(2) + ' с вместо ' + targetTimes[nextIdx] + ' с (-15 б.).', 'error');
          if (addPenalty(15)) {
            finished = true;
            return;
          }
        }

        nextIdx += 1;
        if (nextIdx >= points.length) {
          finished = true;
          cancelAnimationFrame(rafId);
          const roundOk = goodCheckpoints >= 2;
          setFeedback(
            'Финиш! Точных отметок: ' + goodCheckpoints + ' из 3.',
            roundOk ? 'ok' : 'error'
          );
          completeRound(roundOk, 1200);
        }
      }
    });

    svg.addEventListener('mouseleave', function () {
      if (!started || finished) return;
      const now = performance.now();
      if (now - lastPenaltyMs > 650) {
        lastPenaltyMs = now;
        corridorOuter.setAttribute('stroke', 'rgba(239, 68, 68, 0.5)');
        setFeedback('Курсор покинул игровое поле во время полёта! (-15 б.)', 'error');
        if (addPenalty(15)) finished = true;
      }
    });

    state.cleanupCurrentRound = function () {
      finished = true;
      cancelAnimationFrame(rafId);
    };
  }

  const PLANET_STYLES = [
    { name: 'Марс', color: '#ef4444' },
    { name: 'Нептун', color: '#3b82f6' },
    { name: 'Венера', color: '#eab308' },
    { name: 'Титан', color: '#22c55e' },
    { name: 'Кеплер', color: '#a855f7' }
  ];

  const LEVEL3_RULES = [
    {
      id: 'size_asc',
      text: 'от самой <strong>маленькой</strong> планеты к самой <strong>большой</strong>',
      sortFn: function (a, b) { return a.radius - b.radius; }
    },
    {
      id: 'size_desc',
      text: 'от самой <strong>большой</strong> планеты к самой <strong>маленькой</strong>',
      sortFn: function (a, b) { return b.radius - a.radius; }
    },
    {
      id: 'sector_asc',
      text: 'по <strong>возрастанию</strong> номера сектора',
      sortFn: function (a, b) { return a.sector - b.sector; }
    },
    {
      id: 'sector_desc',
      text: 'по <strong>убыванию</strong> номера сектора',
      sortFn: function (a, b) { return b.sector - a.sector; }
    },
    {
      id: 'left_to_right',
      text: 'строго <strong>слева направо</strong>',
      sortFn: function (a, b) { return a.x - b.x; }
    }
  ];

  let lastRuleId = null;

  function runLevel3Round() {
    const planetCount = state.round === 1 ? 4 : 5;
    const availableRules = LEVEL3_RULES.filter(function (r) { return r.id !== lastRuleId; });
    const rule = availableRules[randInt(0, availableRules.length - 1)];
    lastRuleId = rule.id;

    ui.taskTitle.textContent = 'Уровень 3: Прокладка гиперкурса';
    ui.taskInstruction.innerHTML =
      'Выберите все планеты в порядке: ' + rule.text +
      ' (ЛКМ — выбрать, ПКМ — отменить последнюю).';
    ui.taskSubTimer.textContent = '0 / ' + planetCount;
    setFeedback('Кликайте по планетам в правильном порядке, затем запустите ракету.', '');

    const radii = shuffle([16, 21, 26, 31, 36]).slice(0, planetCount);
    const styles = shuffle(PLANET_STYLES).slice(0, planetCount);
    const usedSectors = new Set();
    const planets = [];

    for (let i = 0; i < planetCount; i++) {
      let x = 0;
      let y = 0;
      let tries = 0;
      do {
        x = randInt(80, ARENA_W - 80);
        y = randInt(75, ARENA_H - 75);
        tries++;
      } while (
        tries < 120 &&
        planets.some(function (p) {
          return Math.hypot(p.x - x, p.y - y) < 115 || Math.abs(p.x - x) < 42;
        })
      );

      let sector = randInt(10, 95);
      while (usedSectors.has(sector)) sector = randInt(10, 95);
      usedSectors.add(sector);

      planets.push({
        id: i,
        name: styles[i].name,
        color: styles[i].color,
        radius: radii[i],
        sector: sector,
        x: x,
        y: y
      });
    }

    const expectedIds = planets.slice().sort(rule.sortFn).map(function (p) { return p.id; });
    const selectedIds = [];
    let isFlying = false;
    let rafId = null;

    const svg = createSvgEl('svg', { class: 'arena-svg', viewBox: '0 0 ' + ARENA_W + ' ' + ARENA_H });
    const previewGroup = createSvgEl('g');
    const trailPath = createSvgEl('polyline', {
      fill: 'none',
      stroke: '#38bdf8',
      'stroke-width': 3.5,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    });
    const planetsGroup = createSvgEl('g');

    svg.appendChild(previewGroup);
    svg.appendChild(trailPath);
    svg.appendChild(planetsGroup);
    ui.arena.appendChild(svg);

    const launchBtn = document.createElement('button');
    launchBtn.type = 'button';
    launchBtn.className = 'btn btn--primary';
    launchBtn.textContent = 'Запустить ракету';
    launchBtn.disabled = true;

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn btn--secondary';
    resetBtn.textContent = 'Сбросить курс';

    ui.levelControls.appendChild(launchBtn);
    ui.levelControls.appendChild(resetBtn);

    function getControlPoint(a, b, idx) {
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const sign = idx % 2 === 0 ? 1 : -1;
      const offset = Math.min(65, len * 0.28) * sign;
      return {
        x: mx + (-dy / len) * offset,
        y: my + (dx / len) * offset
      };
    }

    const badgeEls = {};

    function renderSelection() {
      previewGroup.innerHTML = '';
      ui.taskSubTimer.textContent = selectedIds.length + ' / ' + planetCount;
      launchBtn.disabled = selectedIds.length !== planetCount || isFlying;

      planets.forEach(function (p) {
        const orderIndex = selectedIds.indexOf(p.id);
        badgeEls[p.id].textContent = orderIndex !== -1 ? String(orderIndex + 1) : '';
      });

      for (let i = 0; i < selectedIds.length - 1; i++) {
        const a = planets[selectedIds[i]];
        const b = planets[selectedIds[i + 1]];
        const c = getControlPoint(a, b, i);
        const curve = createSvgEl('path', {
          d: 'M ' + a.x + ' ' + a.y + ' Q ' + c.x + ' ' + c.y + ' ' + b.x + ' ' + b.y,
          fill: 'none',
          stroke: 'rgba(148, 163, 184, 0.5)',
          'stroke-width': 2,
          'stroke-dasharray': '6 6'
        });
        previewGroup.appendChild(curve);
      }
    }

    planets.forEach(function (p) {
      const g = createSvgEl('g', { style: 'cursor:pointer' });

      const circle = createSvgEl('circle', {
        cx: p.x,
        cy: p.y,
        r: p.radius,
        fill: p.color,
        stroke: '#ffffff',
        'stroke-width': 2
      });

      const sectorText = createSvgEl('text', {
        x: p.x,
        y: p.y + p.radius + 16,
        'text-anchor': 'middle',
        fill: '#e5e7eb',
        'font-size': 13
      });
      sectorText.textContent = p.name + ' • #' + p.sector;

      const orderText = createSvgEl('text', {
        x: p.x,
        y: p.y + 5,
        'text-anchor': 'middle',
        fill: '#0d0f12',
        'font-size': 16,
        'font-weight': 'bold',
        style: 'pointer-events:none'
      });

      badgeEls[p.id] = orderText;
      g.appendChild(circle);
      g.appendChild(sectorText);
      g.appendChild(orderText);
      planetsGroup.appendChild(g);

      g.addEventListener('click', function () {
        if (isFlying) return;
        if (selectedIds.indexOf(p.id) === -1) {
          selectedIds.push(p.id);
          renderSelection();
        }
      });
    });

    svg.addEventListener('contextmenu', function (e) {
      e.preventDefault();
      if (isFlying || selectedIds.length === 0) return;
      selectedIds.pop();
      renderSelection();
      setFeedback('Последняя точка маршрута отменена (ПКМ).', '');
    });

    resetBtn.addEventListener('click', function () {
      if (isFlying) return;
      selectedIds.length = 0;
      renderSelection();
    });

    launchBtn.addEventListener('click', function () {
      if (isFlying || selectedIds.length !== planetCount) return;
      isFlying = true;
      launchBtn.disabled = true;
      resetBtn.disabled = true;
      setFeedback('Ракета запущена! Прокладываем кривую траекторию...', '');

      const rocket = createSvgEl('polygon', {
        points: '14,0 -10,-8 -6,0 -10,8',
        fill: '#fde047',
        stroke: '#ffffff',
        'stroke-width': 1.5
      });
      svg.appendChild(rocket);

      const segments = [];
      for (let i = 0; i < selectedIds.length - 1; i++) {
        const a = planets[selectedIds[i]];
        const b = planets[selectedIds[i + 1]];
        segments.push({ a: a, b: b, c: getControlPoint(a, b, i) });
      }

      const secPerSegment = Math.max(0.35, 0.72 / diff.speedFactor);
      const trailPoints = [];
      let segIndex = 0;
      let segStartMs = performance.now();

      function flyStep(now) {
        if (!isFlying) return;
        const seg = segments[segIndex];
        let t = (now - segStartMs) / (secPerSegment * 1000);
        if (t > 1) t = 1;

        const inv = 1 - t;
        const x = inv * inv * seg.a.x + 2 * inv * t * seg.c.x + t * t * seg.b.x;
        const y = inv * inv * seg.a.y + 2 * inv * t * seg.c.y + t * t * seg.b.y;

        const tx = 2 * inv * (seg.c.x - seg.a.x) + 2 * t * (seg.b.x - seg.c.x);
        const ty = 2 * inv * (seg.c.y - seg.a.y) + 2 * t * (seg.b.y - seg.c.y);
        const angleDeg = (Math.atan2(ty, tx) * 180) / Math.PI;

        rocket.setAttribute('transform', 'translate(' + x + ',' + y + ') rotate(' + angleDeg + ')');
        trailPoints.push(x.toFixed(1) + ',' + y.toFixed(1));
        trailPath.setAttribute('points', trailPoints.join(' '));

        if (t < 1) {
          rafId = requestAnimationFrame(flyStep);
          return;
        }

        segIndex += 1;
        if (segIndex < segments.length) {
          segStartMs = now;
          rafId = requestAnimationFrame(flyStep);
        } else {
          evaluateRoute();
        }
      }

      rafId = requestAnimationFrame(flyStep);
    });

    function evaluateRoute() {
      let exact = true;
      let matched = 0;
      for (let i = 0; i < expectedIds.length; i++) {
        if (selectedIds[i] === expectedIds[i]) {
          matched += 1;
        } else {
          exact = false;
        }
      }

      if (exact) {
        trailPath.setAttribute('stroke', '#22c55e');
        const pts = addScore(140);
        setFeedback('Курс проложен безошибочно! +' + pts + ' б.', 'ok');
        completeRound(true, 1200);
      } else {
        trailPath.setAttribute('stroke', '#ef4444');
        const correctOrderNames = expectedIds.map(function (id) {
          return planets[id].name + ' (#' + planets[id].sector + ')';
        }).join(' → ');
        setFeedback(
          'Ошибка в порядке (' + matched + '/' + planetCount + '). Верный курс: ' + correctOrderNames + ' (-35 б.).',
          'error'
        );
        if (!addPenalty(35)) completeRound(false, 1800);
      }
    }

    state.cleanupCurrentRound = function () {
      isFlying = false;
      cancelAnimationFrame(rafId);
    };
  }

  ui.prevLevelBtn.addEventListener('click', function () {
    if (state.isFinished || state.level <= 1) return;
    startLevel(state.level - 1);
  });

  ui.nextLevelBtn.addEventListener('click', function () {
    if (state.isFinished || state.level >= 3) return;
    startLevel(state.level + 1);
  });

  ui.finishLevelBtn.addEventListener('click', function () {
    if (state.isFinished) return;
    openLevelModal(true);
  });

  ui.finishGameBtn.addEventListener('click', function () {
    finishGame('Игра завершена пользователем.', state.levelsPassed === 3);
  });

  ui.modalNextBtn.addEventListener('click', function () {
    if (ui.modalNextBtn.disabled) return;
    if (state.level < 3) {
      startLevel(state.level + 1);
    } else {
      finishGame('Победа! Все 3 уровня успешно пройдены.', true);
    }
  });

  ui.modalRetryBtn.addEventListener('click', function () {
    state.score = state.scoreAtLevelStart;
    state.penalties = state.penaltiesAtLevelStart;
    startLevel(state.level);
  });

  ui.modalFinishBtn.addEventListener('click', function () {
    finishGame('Игра завершена после уровня ' + state.level + '.', state.levelsPassed === 3);
  });

  updateHud();
  startGlobalTimer();
  startLevel(1);
})();