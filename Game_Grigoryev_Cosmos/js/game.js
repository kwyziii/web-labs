(() => {
  const Storage = window.CosmosStorage;
  const Sprites = window.CosmosSprites;
  const Sound = window.CosmosSound;
  const session = Storage.getSession();

  if (!session || !session.playerName) {
    window.location.href = 'index.html';
    return;
  }

  const diff = Storage.getDifficultyConfig(session.difficulty);
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const W = 720;
  const H = 420;
  const ROUNDS = 3;
  const MIN_SCORE = -50;
  const $ = id => document.getElementById(id);

  const ui = {
    player: $('hudPlayer'),
    level: $('hudLevel'),
    round: $('hudRound'),
    difficulty: $('hudDifficulty'),
    score: $('hudScore'),
    penalties: $('hudPenalties'),
    timer: $('hudTimer'),
    taskTitle: $('taskTitle'),
    taskText: $('taskInstruction'),
    subTimer: $('taskSubTimer'),
    arena: $('gameArena'),
    feedback: $('roundFeedback'),
    controls: $('levelControls'),
    soundBtn: $('soundToggleBtn'),
    prevBtn: $('prevLevelBtn'),
    nextBtn: $('nextLevelBtn'),
    finishLevelBtn: $('finishLevelBtn'),
    finishGameBtn: $('finishGameBtn'),
    modal: $('levelModal'),
    modalTitle: $('modalTitle'),
    modalText: $('modalText'),
    modalStats: $('modalStats'),
    modalNextBtn: $('modalNextBtn'),
    modalRetryBtn: $('modalRetryBtn'),
    modalFinishBtn: $('modalFinishBtn')
  };

  const state = {
    level: 1,
    round: 1,
    score: 0,
    penalties: 0,
    levelsPassed: 0,
    startScore: 0,
    startPenalties: 0,
    levelScore: 0,
    levelWins: 0,
    timeLeft: diff.totalTime,
    timerId: null,
    nextRoundId: null,
    cleanup: null,
    finished: false
  };

  // Общие утилиты
  const pad = n => String(n).padStart(2, '0');
  const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const shuffle = arr => arr.slice().sort(() => Math.random() - 0.5);
  const fmtTime = sec => `${pad(Math.floor(Math.max(0, sec) / 60))}:${pad(Math.floor(Math.max(0, sec)) % 60)}`;
  const normAngle = a => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const angleDiff = (a, b) => {
    const d = Math.abs(normAngle(a) - normAngle(b));
    return d > Math.PI ? Math.PI * 2 - d : d;
  };

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    return el;
  }

  function svgImg(href, x, y, size, attrs = {}) {
    return svgEl('image', { x: x - size / 2, y: y - size / 2, width: size, height: size, href, ...attrs });
  }

  function getSvgPos(svg, e) {
    const r = svg.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * W,
      y: ((e.clientY - r.top) / r.height) * H
    };
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
    if (!l2) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2));
    return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
  }

  // Управление интерфейсом и прогрессом
  function setFeedback(text, type = '') {
    ui.feedback.textContent = text;
    ui.feedback.className = 'feedback-bar' + (type ? ` feedback-bar--${type}` : '');
  }

  function updateHud() {
    ui.player.textContent = session.playerName;
    ui.level.textContent = `${state.level} / 3`;
    ui.round.textContent = `${state.round} / ${ROUNDS}`;
    ui.difficulty.textContent = `${diff.label} (×${diff.multiplier})`;
    ui.score.textContent = state.score;
    ui.penalties.textContent = state.penalties;
    ui.timer.textContent = fmtTime(state.timeLeft);

    ui.prevBtn.style.display = state.level > 1 ? '' : 'none';
    ui.prevBtn.textContent = `Вернуться к Уровню ${state.level - 1}`;
    ui.nextBtn.style.display = state.level < 3 ? '' : 'none';
    ui.nextBtn.textContent = `Перейти к Уровню ${state.level + 1}`;
  }

  function addScore(base) {
    const pts = Math.round(base * diff.multiplier);
    state.score += pts;
    state.levelScore += pts;
    Sound.success();
    updateHud();
    return pts;
  }

  function addPenalty(pts) {
    state.score -= Math.abs(pts);
    state.levelScore -= Math.abs(pts);
    state.penalties += 1;
    Sound.error();
    ui.arena.classList.remove('arena--shake');
    void ui.arena.offsetWidth;
    ui.arena.classList.add('arena--shake');
    updateHud();

    if (state.score <= MIN_SCORE) {
      finishGame(`Счёт опустился до критической отметки (${MIN_SCORE} баллов).`, false);
      return true;
    }
    return false;
  }

  function clearRound() {
    clearTimeout(state.nextRoundId);
    if (state.cleanup) state.cleanup();
    state.cleanup = null;
    ui.arena.innerHTML = '';
    ui.controls.innerHTML = '';
  }

  function startLevel(num) {
    clearRound();
    ui.modal.classList.add('level-modal--hidden');
    state.level = num;
    state.round = 1;
    state.startScore = state.score;
    state.startPenalties = state.penalties;
    state.levelScore = 0;
    state.levelWins = 0;
    startRound();
  }

  function startRound() {
    if (state.finished) return;
    clearRound();
    document.activeElement?.blur?.();
    updateHud();
    [runLevel1, runLevel2, runLevel3][state.level - 1]();
  }

  function completeRound(ok, delay = 1200) {
    if (state.finished) return;
    if (ok) state.levelWins += 1;
    state.nextRoundId = setTimeout(() => {
      if (state.finished) return;
      if (state.round < ROUNDS) {
        state.round += 1;
        startRound();
      } else {
        openModal(false);
      }
    }, delay);
  }

  function openModal(early) {
    clearRound();
    const passed = state.levelWins >= 2 && state.levelScore > 0;
    if (passed && state.levelsPassed < state.level) state.levelsPassed = state.level;
    if (passed) Sound.win();

    ui.modal.classList.remove('level-modal--hidden');
    ui.modalNextBtn.disabled = !passed;
    ui.modalTitle.textContent = passed
      ? `Уровень ${state.level} пройден!`
      : (early ? 'Уровень завершён досрочно' : `Уровень ${state.level} не пройден`);
    ui.modalText.textContent = passed
      ? (state.level < 3 ? 'Миссия выполнена! Доступ к следующему сектору открыт.' : 'Все 3 космические миссии успешно пройдены!')
      : 'Для перехода дальше нужно пройти минимум 2 из 3 раундов и набрать больше 0 баллов за уровень.';
    ui.modalNextBtn.textContent = passed
      ? (state.level < 3 ? 'Следующий уровень' : 'Завершить и открыть рейтинг')
      : 'Следующий уровень (заблокировано)';
    ui.modalStats.textContent = `Успешных раундов: ${state.levelWins} из ${ROUNDS} • Баллов за уровень: ${state.levelScore}`;
  }

  function finishGame(reason, isVictory) {
    if (state.finished) return;
    state.finished = true;
    clearRound();
    clearInterval(state.timerId);

    const now = new Date();
    Storage.saveGameResult({
      playerName: session.playerName,
      score: state.score,
      penalties: state.penalties,
      levelsPassed: state.levelsPassed,
      difficultyKey: diff.key,
      difficultyLabel: diff.label,
      timeSpent: diff.totalTime - Math.max(0, state.timeLeft),
      reason,
      isVictory: Boolean(isVictory),
      date: `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`
    });

    window.location.href = 'rating.html';
  }

  // Уровень 1
  const L1_OBJECTS = [
    { id: 'asteroid', name: 'Астероид', sprite: Sprites.asteroid, color: '#d6d3d1' },
    { id: 'meteor', name: 'Метеорит', sprite: Sprites.meteor, color: '#fb923c' },
    { id: 'comet', name: 'Комета', sprite: Sprites.comet, color: '#38bdf8' },
    { id: 'satellite', name: 'Спутник', sprite: Sprites.satellite, color: '#93c5fd' },
    { id: 'probe', name: 'Зонд', sprite: Sprites.probe, color: '#4ade80' }
  ];

  const L1_PLANETS = [
    { name: 'Земля', sprite: Sprites.earth },
    { name: 'Марс', sprite: Sprites.mars },
    { name: 'Сатурн', sprite: Sprites.saturn }
  ];

  function runLevel1() {
    const mode = state.round;
    const planet = L1_PLANETS[mode - 1];
    const pool = shuffle(L1_OBJECTS);
    const target = pool[0];
    const targetTime = randInt(5, 9) * 0.5;
    const hideAt = Math.max(0.7, 1.5 - (diff.speedFactor - 1) * 1.1);
    const titles = ['Прямой подлёт (разные скорости)', 'Волновая траектория', 'Гравитационная спираль и дрейф планеты'];

    ui.taskTitle.textContent = `Уровень 1 • Раунд ${mode}: ${titles[mode - 1]}`;
    ui.taskText.innerHTML =
      `Нажмите <strong>Пробел</strong> для старта и остановите <strong style="color:${target.color}">${target.name}</strong> ` +
      `ровно через <strong>${targetTime.toFixed(1)} сек</strong> (двойной клик или клик + Пробел).`;
    ui.subTimer.textContent = 'Ждём старт';
    setFeedback(`Найдите «${target.name}» и нажмите «Пробел» для запуска.`);

    const baseCx = randInt(225, 495);
    const baseCy = randInt(135, 285);
    let cx = baseCx;
    let cy = baseCy;

    const planetEl = document.createElement('div');
    planetEl.className = 'center-planet';
    planetEl.style.left = `${(cx / W) * 100}%`;
    planetEl.style.top = `${(cy / H) * 100}%`;
    planetEl.innerHTML =
      `<img class="center-planet__img" src="${planet.sprite}" alt="${planet.name}" draggable="false">` +
      `<span class="center-planet__label">${planet.name}</span>`;
    ui.arena.appendChild(planetEl);

    const speeds = [1.0, 0.72, 1.35, 0.85, 1.52];
    const baseAng = Math.random() * Math.PI * 2;
    let selectedId = null;
    let started = false;
    let active = true;
    let startMs = 0;
    let rafId = null;

    const items = pool.map((tpl, idx) => {
      const ang = baseAng + (idx * Math.PI * 2) / pool.length + (Math.random() * 0.3 - 0.15);
      const rx = Math.max(175, Math.min(cx - 38, W - cx - 38, 250)) + 45;
      const ry = Math.max(120, Math.min(cy - 38, H - cy - 38, 165)) + 35;
      const sx = Math.max(38, Math.min(W - 38, cx + Math.cos(ang) * rx));
      const sy = Math.max(38, Math.min(H - 38, cy + Math.sin(ang) * ry));
      const baseTravel = targetTime + Math.max(1.3, 2.3 / diff.speedFactor);

      const el = document.createElement('div');
      el.className = 'space-obj';
      el.style.left = `${(sx / W) * 100}%`;
      el.style.top = `${(sy / H) * 100}%`;
      el.innerHTML =
        `<img class="space-obj__img" src="${tpl.sprite}" alt="${tpl.name}" draggable="false">` +
        `<span class="space-obj__tag">${tpl.name}</span>`;
      ui.arena.appendChild(el);

      const img = el.querySelector('img');
      img.style.transform = `rotate(${(Math.atan2(cy - sy, cx - sx) * 180 / Math.PI).toFixed(1)}deg)`;

      const item = {
        ...tpl, el, img, sx, sy, x: sx, y: sy, gone: false,
        startAng: Math.atan2(sy - cy, sx - cx),
        startDist: Math.hypot(sx - cx, sy - cy),
        travelSec: tpl.id === target.id ? baseTravel : Math.max(2.2, baseTravel / speeds[idx]),
        waveFreq: 2.2 + idx * 0.45,
        waveAmp: 26 + (idx % 3) * 12,
        sign: idx % 2 === 0 ? 1 : -1
      };

      el.addEventListener('click', () => {
        if (!active || item.gone) return;
        items.forEach(o => o.el.classList.remove('space-obj--selected'));
        selectedId = item.id;
        el.classList.add('space-obj--selected');
        Sound.click();
      });

      el.addEventListener('dblclick', e => {
        e.preventDefault();
        if (!active || item.gone) return;
        if (!started) return setFeedback('Сначала нажмите «Пробел», чтобы запустить раунд.', 'error');
        attemptStop(item);
      });

      return item;
    });

    function attemptStop(item) {
      active = false;
      cancelAnimationFrame(rafId);
      item.el.classList.add('space-obj--stopped');

      const elapsed = (performance.now() - startMs) / 1000;
      ui.subTimer.textContent = `${elapsed.toFixed(2)} с`;

      if (item.id !== target.id) {
        setFeedback(`Ошибка! Остановлен «${item.name}», нужен «${target.name}» (-25 б.).`, 'error');
        if (!addPenalty(25)) completeRound(false, 1300);
        return;
      }

      const delta = Math.abs(elapsed - targetTime);
      if (delta <= diff.tolerance) {
        const perfect = delta <= diff.tolerance * 0.4;
        const pts = addScore(perfect ? 100 : 65);
        setFeedback(`${perfect ? 'Идеальный' : 'Хороший'} перехват! Время: ${elapsed.toFixed(2)} с (погрешность ${delta.toFixed(2)} с). +${pts} б.`, 'ok');
        completeRound(true);
      } else {
        setFeedback(`Мимо по времени: ${elapsed.toFixed(2)} с вместо ${targetTime.toFixed(1)} с (-20 б.).`, 'error');
        if (!addPenalty(20)) completeRound(false, 1300);
      }
    }

    function onKeyDown(e) {
      if (!active || e.code !== 'Space') return;
      e.preventDefault();
      if (!started) {
        started = true;
        startMs = performance.now();
        Sound.start();
        ui.subTimer.textContent = '0.00 с';
        setFeedback(`Раунд запущен! Секундомер скроется через ${hideAt.toFixed(1)} с.`);
        rafId = requestAnimationFrame(tick);
        return;
      }
      const found = items.find(o => o.id === selectedId && !o.gone);
      if (found) attemptStop(found);
      else setFeedback('Выделите объект кликом или сделайте по нему двойной клик.', 'error');
    }
    document.addEventListener('keydown', onKeyDown);

    function tick(now) {
      if (!active || !started) return;
      const elapsed = (now - startMs) / 1000;
      ui.subTimer.textContent = elapsed <= hideAt ? `${elapsed.toFixed(2)} с` : '?.?? с';

      if (mode === 3) {
        cx = baseCx + Math.cos(elapsed * 0.85) * 44;
        cy = baseCy + Math.sin(elapsed * 0.85) * 32;
        planetEl.style.left = `${(cx / W) * 100}%`;
        planetEl.style.top = `${(cy / H) * 100}%`;
      }

      for (const it of items) {
        if (it.gone) continue;
        const prevX = it.x;
        const prevY = it.y;
        const p = Math.min(1, elapsed / it.travelSec);

        if (mode === 1) {
          it.x = it.sx + (cx - it.sx) * p;
          it.y = it.sy + (cy - it.sy) * p;
        } else if (mode === 2) {
          const dx = cx - it.sx;
          const dy = cy - it.sy;
          const len = Math.hypot(dx, dy) || 1;
          const wave = Math.sin(p * Math.PI * it.waveFreq) * it.waveAmp * (1 - p) * it.sign;
          it.x = it.sx + dx * p + (-dy / len) * wave;
          it.y = it.sy + dy * p + (dx / len) * wave;
        } else {
          const pe = p ** 1.15;
          const dist = Math.max(0, it.startDist * (1 - pe));
          const ang = it.startAng + it.sign * pe * 1.9;
          it.x = cx + Math.cos(ang) * dist;
          it.y = cy + Math.sin(ang) * dist;
        }

        if (Math.hypot(it.x - prevX, it.y - prevY) > 0.2) {
          it.img.style.transform = `rotate(${(Math.atan2(it.y - prevY, it.x - prevX) * 180 / Math.PI).toFixed(1)}deg)`;
        }
        it.el.style.left = `${(it.x / W) * 100}%`;
        it.el.style.top = `${(it.y / H) * 100}%`;

        if (Math.hypot(cx - it.x, cy - it.y) <= 38) {
          if (it.id === target.id) {
            active = false;
            ui.subTimer.textContent = `${elapsed.toFixed(2)} с`;
            setFeedback(`«${target.name}» столкнулся с планетой! (-30 б.)`, 'error');
            if (!addPenalty(30)) completeRound(false, 1300);
            return;
          }
          it.gone = true;
          it.el.style.display = 'none';
        }
      }

      rafId = requestAnimationFrame(tick);
    }

    state.cleanup = () => {
      active = false;
      cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', onKeyDown);
    };
  }

  // Уровень 2
  function runLevel2() {
    const mode = state.round;
    const count = randInt(mode + 3, mode + 4);
    const width = { easy: 40, medium: 34, hard: 30 }[diff.key];
    const fuelTime = Math.round((13 + count * 1.4) / Math.sqrt(diff.speedFactor));
    const titles = ['Узкий коридор', 'Метеоритный пояс', 'Пояс астероидов и чёрные дыры'];

    ui.taskTitle.textContent = `Уровень 2 • Раунд ${mode}: ${titles[mode - 1]} (${count} точек)`;
    ui.taskText.innerHTML =
      'Кликните по станции <strong>Старт</strong> и проведите ракету по узкому коридору через все маяки к <strong>Гиперпорталу</strong>' +
      (mode === 2 ? ', избегая летящих астероидов.' : mode === 3 ? ', обходя астероиды и активные чёрные дыры.' : '.');
    ui.subTimer.textContent = 'Ждём старт';
    setFeedback('Кликните по зелёной станции «Старт» для запуска двигателей.');

    let up = Math.random() > 0.5;
    const stepX = (W - 124) / (count - 1);
    const points = Array.from({ length: count }, (_, i) => {
      up = !up;
      return {
        x: Math.round(62 + i * stepX),
        y: up ? randInt(68, 170) : randInt(250, 352),
        label: i === 0 ? 'Старт' : i === count - 1 ? 'Портал' : `Маяк ${i}`
      };
    });

    const svg = svgEl('svg', { class: 'arena-svg', viewBox: `0 0 ${W} ${H}` });
    const d = 'M ' + points.map(p => `${p.x} ${p.y}`).join(' L ');
    const borderPath = svgEl('path', { d, fill: 'none', stroke: 'rgba(147,197,253,0.45)', 'stroke-width': width + 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    svg.append(
      borderPath,
      svgEl('path', { d, fill: 'none', stroke: 'rgba(15,23,42,0.92)', 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
      svgEl('path', { d, fill: 'none', stroke: 'rgba(56,189,248,0.4)', 'stroke-width': 2, 'stroke-dasharray': '7 7' })
    );

    const nodes = points.map((pt, i) => {
      const isStart = i === 0;
      const isEnd = i === count - 1;
      const img = svgImg(
        isStart ? Sprites.station : isEnd ? Sprites.portal : Sprites.beacon,
        pt.x, pt.y, isStart || isEnd ? 40 : 32,
        { class: i > 0 ? 'beacon-pulse' : '', style: isStart ? 'cursor:pointer' : 'pointer-events:none' }
      );
      const txt = svgEl('text', {
        x: pt.x, y: pt.y > 210 ? pt.y + 32 : pt.y - 24,
        'text-anchor': 'middle', fill: '#e2e8f0', 'font-size': 12, style: 'pointer-events:none'
      });
      txt.textContent = isStart ? 'СТАРТ' : isEnd ? 'ПОРТАЛ' : String(i);
      svg.append(img, txt);
      return img;
    });

    const asteroids = (mode === 2 ? [1, 2] : mode === 3 ? [1, 3] : [])
      .filter(i => i < count - 1)
      .map((seg, idx) => {
        const a = points[seg];
        const b = points[seg + 1];
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const img = svgImg(Sprites.asteroid, mx, my, 28, { style: 'pointer-events:none' });
        svg.appendChild(img);
        return { mx, my, nx: -(b.y - a.y) / len, ny: (b.x - a.x) / len, speed: (1.5 + idx * 0.4) * diff.speedFactor, phase: idx * 2.1, img };
      });

    const anomalies = (mode === 3 ? [2, count - 2] : [])
      .filter(i => i >= 1 && i < count - 1)
      .map((seg, idx) => {
        const x = (points[seg].x + points[seg + 1].x) / 2;
        const y = (points[seg].y + points[seg + 1].y) / 2;
        const img = svgImg(Sprites.blackhole, x, y, 42, { style: 'pointer-events:none' });
        svg.appendChild(img);
        return { x, y, phase: idx * 2.4, img };
      });

    let started = false;
    let finished = false;
    let startMs = 0;
    let lastMs = 0;
    let nextIdx = 1;
    let mistakes = 0;
    let lastPenaltyMs = 0;
    let sx = points[0].x;
    let sy = points[0].y;
    let mx = sx;
    let my = sy;
    let angle = Math.atan2(points[1].y - points[0].y, points[1].x - points[0].x) * 180 / Math.PI;
    let rafId = null;

    const ship = svgEl('g', {
      transform: `translate(${sx},${sy}) rotate(${angle.toFixed(1)})`,
      style: 'pointer-events:none'
    });
    ship.appendChild(svgImg(Sprites.rocket, 0, 0, 32));
    svg.appendChild(ship);
    ui.arena.appendChild(svg);

    function hitMistake(msg, pts) {
      const now = performance.now();
      if (now - lastPenaltyMs < 650) return;
      lastPenaltyMs = now;
      mistakes += 1;
      setFeedback(`${msg} (ошибок: ${mistakes}, -${pts} б.)`, 'error');
      if (addPenalty(pts)) finished = true;
    }

    nodes[0].addEventListener('click', e => {
      if (started || finished) return;
      started = true;
      startMs = performance.now();
      lastMs = startMs;
      Sound.start();
      nodes[0].style.cursor = 'default';
      ({ x: mx, y: my } = getSvgPos(svg, e));
      sx = mx;
      sy = my;
      setFeedback('Полёт начат! Пройдите маяки по порядку и долетите до гиперпортала.');
      rafId = requestAnimationFrame(loop);
    });

    svg.addEventListener('mousemove', e => {
      if (!started || finished) return;
      ({ x: mx, y: my } = getSvgPos(svg, e));
    });

    function loop(now) {
      if (!started || finished) return;
      const dt = Math.min(0.05, (now - lastMs) / 1000);
      lastMs = now;
      const elapsed = (now - startMs) / 1000;
      const remain = Math.max(0, fuelTime - elapsed);
      ui.subTimer.textContent = `${remain.toFixed(1)} с`;

      if (remain <= 0) {
        finished = true;
        setFeedback('Закончилось топливо на пролёт коридора (-25 б.).', 'error');
        if (!addPenalty(25)) completeRound(false);
        return;
      }

      const dx = mx - sx;
      const dy = my - sy;
      if (Math.hypot(dx, dy) > 2) {
        const targetAngle = Math.atan2(dy, dx) * 180 / Math.PI;
        const delta = ((((targetAngle - angle) % 360) + 540) % 360) - 180;
        angle += delta * (1 - Math.exp(-10 * dt));
      }
      const moveK = 1 - Math.exp(-22 * dt);
      sx += dx * moveK;
      sy += dy * moveK;
      ship.setAttribute('transform', `translate(${sx.toFixed(1)},${sy.toFixed(1)}) rotate(${angle.toFixed(1)})`);

      const minDist = Math.min(...points.slice(0, -1).map((p, i) => distToSegment(sx, sy, p.x, p.y, points[i + 1].x, points[i + 1].y)));
      if (minDist > width / 2) {
        borderPath.setAttribute('stroke', 'rgba(239,68,68,0.85)');
        hitMistake('Выход за границы узкого коридора!', 10);
        if (finished) return;
      } else {
        borderPath.setAttribute('stroke', 'rgba(147,197,253,0.45)');
      }

      const pt = points[nextIdx];
      if (Math.hypot(sx - pt.x, sy - pt.y) <= 24) {
        nodes[nextIdx].classList.remove('beacon-pulse');
        if (nextIdx < count - 1) {
          nodes[nextIdx].setAttribute('href', Sprites.beaconDone);
          setFeedback(`${pt.label} активирован! +${addScore(25)} б.`, 'ok');
          nextIdx += 1;
        } else {
          finished = true;
          cancelAnimationFrame(rafId);
          const ok = mistakes <= (diff.key === 'hard' ? 2 : 3);
          const pts = addScore(ok ? 70 : 30);
          setFeedback(
            ok ? `Гиперпортал достигнут чисто! Ошибок: ${mistakes}. +${pts} б.`
               : `Портал достигнут, но слишком много повреждений (${mistakes} ош.). Раунд не засчитан.`,
            ok ? 'ok' : 'error'
          );
          completeRound(ok);
          return;
        }
      }

      for (const a of asteroids) {
        const off = Math.sin(elapsed * a.speed + a.phase) * 58;
        const ax = a.mx + a.nx * off;
        const ay = a.my + a.ny * off;
        a.img.setAttribute('x', ax - 14);
        a.img.setAttribute('y', ay - 14);
        if (Math.hypot(sx - ax, sy - ay) < 20) hitMistake('Столкновение с астероидом!', 15);
        if (finished) return;
      }

      for (const an of anomalies) {
        const active = Math.sin(elapsed * 2.1 * diff.speedFactor + an.phase) > 0.15;
        an.img.setAttribute('opacity', active ? '1' : '0.22');
        if (active && Math.hypot(sx - an.x, sy - an.y) < 20) hitMistake('Корабль попал в активную чёрную дыру!', 15);
        if (finished) return;
      }

      rafId = requestAnimationFrame(loop);
    }

    svg.addEventListener('mouseleave', () => {
      if (!started || finished) return;
      borderPath.setAttribute('stroke', 'rgba(239,68,68,0.85)');
      hitMistake('Корабль покинул сектор полёта!', 15);
    });

    state.cleanup = () => {
      finished = true;
      cancelAnimationFrame(rafId);
    };
  }

  // Уровень 3
  const L3_PLANETS = [
    { key: 'mars', name: 'Марс', sprite: Sprites.mars, size: 34 },
    { key: 'earth', name: 'Земля', sprite: Sprites.earth, size: 38 },
    { key: 'jupiter', name: 'Юпитер', sprite: Sprites.jupiter, size: 42 },
    { key: 'saturn', name: 'Сатурн', sprite: Sprites.saturn, size: 46 },
    { key: 'neptune', name: 'Нептун', sprite: Sprites.neptune, size: 38 }
  ];

  const orbitSpeed = r => (0.95 / ((r / 100) ** 1.1)) * Math.sqrt(diff.speedFactor);

  function runLevel3() {
    const mode = state.round;
    const cx = W / 2;
    const cy = H / 2;
    const radii = mode === 3 ? [64, 102, 140, 178] : [72, 120, 168];
    const chosen = shuffle(L3_PLANETS).slice(0, radii.length);

    const svg = svgEl('svg', { class: 'arena-svg', viewBox: `0 0 ${W} ${H}` });
    const bgLayer = svgEl('g');
    const planetLayer = svgEl('g');
    svg.append(bgLayer, planetLayer);
    ui.arena.appendChild(svg);

    const sectorAngle = Math.random() * Math.PI * 2;
    const sectorHalf = mode === 2 ? 0.62 : 0.52;
    let sectorPath = null;

    if (mode >= 2) {
      const rOut = radii[radii.length - 1] + 24;
      const x1 = cx + Math.cos(sectorAngle - sectorHalf) * rOut;
      const y1 = cy + Math.sin(sectorAngle - sectorHalf) * rOut;
      const x2 = cx + Math.cos(sectorAngle + sectorHalf) * rOut;
      const y2 = cy + Math.sin(sectorAngle + sectorHalf) * rOut;
      sectorPath = svgEl('path', {
        d: `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rOut} ${rOut} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`,
        fill: 'rgba(56,189,248,0.16)', stroke: 'rgba(56,189,248,0.7)',
        'stroke-width': 2, 'stroke-dasharray': '6 4', style: 'pointer-events:none'
      });
      bgLayer.appendChild(sectorPath);
    }

    const rings = radii.map((r, i) => {
      const ring = svgEl('circle', { cx, cy, r, fill: 'none', stroke: 'rgba(148,163,184,0.35)', 'stroke-width': 2, 'stroke-dasharray': '5 5' });
      const txt = svgEl('text', { x: cx + 6, y: cy - r + 14, fill: 'rgba(148,163,184,0.85)', 'font-size': 11, style: 'pointer-events:none' });
      txt.textContent = `Орбита ${i + 1}`;
      bgLayer.append(ring, txt);
      return ring;
    });
    bgLayer.appendChild(svgImg(Sprites.sun, cx, cy, 56, { style: 'pointer-events:none' }));

    const targetOrder = chosen.map(p => p.key);
    let startOrder = shuffle(targetOrder);
    while (mode === 1 && startOrder.every((k, i) => k === targetOrder[i])) startOrder = shuffle(targetOrder);

    const planets = startOrder.map((key, idx) => {
      const tpl = chosen.find(p => p.key === key);
      const g = svgEl('g', { style: 'cursor:grab' });
      const ring = svgEl('circle', { cx: 0, cy: 0, r: tpl.size / 2 + 5, fill: 'none', stroke: 'transparent', 'stroke-width': 2.5 });
      const label = svgEl('text', { x: 0, y: tpl.size / 2 + 14, 'text-anchor': 'middle', fill: '#f1f5f9', 'font-size': 11, style: 'pointer-events:none' });
      g.append(
        svgEl('circle', { cx: 0, cy: 0, r: Math.max(24, tpl.size / 2 + 6), fill: 'transparent' }),
        ring,
        svgImg(tpl.sprite, 0, 0, tpl.size, { style: 'pointer-events:none' }),
        label
      );
      planetLayer.appendChild(g);

      return {
        ...tpl, g, ring, label, x: cx, y: cy,
        orbitIdx: idx,
        angle: mode === 1 ? Math.random() * Math.PI * 2 : normAngle(sectorAngle + Math.PI * 0.7 + idx * 1.4),
        dir: mode === 3 && idx === 1 ? -1 : 1,
        speedMod: 1.0,
        locked: false
      };
    });

    const limitSec = mode === 1 ? 45 : Math.round((mode === 2 ? 45 : 52) / Math.sqrt(diff.speedFactor));
    const startMs = performance.now();
    let active = true;
    let dragged = null;
    let dragStart = null;
    let moved = false;
    let rafId = null;

    if (mode === 1) {
      const list = targetOrder.map((k, i) => `<strong>${i + 1} — ${chosen.find(p => p.key === k).name}</strong>`).join(', ');
      ui.taskTitle.textContent = 'Уровень 3 • Раунд 1: Восстановление орбит';
      ui.taskText.innerHTML = `Перетащите вращающиеся планеты на нужные орбиты (от Солнца): ${list}.`;
      setFeedback('Зажмите ЛКМ и перетащите планеты на нужные орбиты (ПКМ замедляет планету).');

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn--primary';
      btn.textContent = 'Подтвердить орбиты';
      btn.addEventListener('click', () => {
        if (!active) return;
        active = false;
        cancelAnimationFrame(rafId);
        if (planets.every(p => targetOrder[p.orbitIdx] === p.key)) {
          setFeedback(`Орбиты восстановлены точно! +${addScore(140)} б.`, 'ok');
          completeRound(true);
        } else {
          setFeedback('Не все планеты находятся на заданных орбитах (-30 б.).', 'error');
          if (!addPenalty(30)) completeRound(false, 1300);
        }
      });
      ui.controls.appendChild(btn);
    } else {
      ui.taskTitle.textContent = `Уровень 3 • Раунд ${mode}: Парад ${radii.length} планет`;
      ui.taskText.innerHTML =
        `Поочерёдно зафиксируйте <strong>${radii.length} планеты</strong> в синем секторе` +
        (mode === 3 ? ' (одна летит навстречу!)' : '') +
        ': <strong>ЛКМ в секторе</strong> — поймать, <strong>ПКМ</strong> — замедлить, <strong>перетаскивание</strong> — сменить орбиту.';
      setFeedback('Замедлите планету ПКМ и кликните по ней ЛКМ внутри синего сектора (вне сектора ЛКМ ускоряет).');
    }

    function nearestOrbit(x, y) {
      const dist = Math.hypot(x - cx, y - cy);
      let best = -1;
      let min = Infinity;
      radii.forEach((r, i) => {
        if (mode >= 2 && planets.some(p => p.orbitIdx === i && p.locked)) return;
        const d = Math.abs(dist - r);
        if (d < min) { min = d; best = i; }
      });
      return best;
    }

    function renderPlanet(p) {
      const r = radii[p.orbitIdx];
      p.x = cx + Math.cos(p.angle) * r;
      p.y = cy + Math.sin(p.angle) * r;
      p.g.setAttribute('transform', `translate(${p.x.toFixed(1)},${p.y.toFixed(1)})`);

      if (mode === 1) {
        p.ring.setAttribute('stroke', targetOrder[p.orbitIdx] === p.key ? 'rgba(74,222,128,0.75)' : 'transparent');
        p.label.textContent = p.name;
      } else if (p.locked) {
        p.ring.setAttribute('stroke', '#22c55e');
        p.label.textContent = `${p.name} ✓`;
        p.g.style.cursor = 'default';
      } else {
        const inside = angleDiff(p.angle, sectorAngle) <= sectorHalf;
        p.ring.setAttribute('stroke', inside ? '#fde047' : 'transparent');
        p.label.textContent = `${p.name} ×${p.speedMod.toFixed(1)}`;
      }
    }

    function changeSpeed(p, delta) {
      p.speedMod = Math.max(0.15, Math.min(2.2, Number((p.speedMod + delta).toFixed(2))));
      Sound.click();
      renderPlanet(p);
      setFeedback(`${p.name}: скорость ×${p.speedMod.toFixed(1)}.`);
    }

    planets.forEach(p => {
      p.g.addEventListener('mousedown', e => {
        if (!active || p.locked || e.button !== 0) return;
        e.preventDefault();
        dragged = p;
        dragStart = getSvgPos(svg, e);
        moved = false;
        p.g.style.cursor = 'grabbing';
      });
      p.g.addEventListener('contextmenu', e => {
        e.preventDefault();
        if (active && !p.locked) changeSpeed(p, -0.35);
      });
      p.g.addEventListener('wheel', e => {
        e.preventDefault();
        if (active && !p.locked) changeSpeed(p, e.deltaY < 0 ? 0.25 : -0.25);
      }, { passive: false });
    });

    svg.addEventListener('contextmenu', e => e.preventDefault());

    function onMove(e) {
      if (!dragged || !active) return;
      const pos = getSvgPos(svg, e);
      if (Math.hypot(pos.x - dragStart.x, pos.y - dragStart.y) > 10) moved = true;
      if (!moved) return;

      const near = nearestOrbit(pos.x, pos.y);
      rings.forEach((ring, i) => ring.setAttribute('stroke', i === near ? '#fde047' : 'rgba(148,163,184,0.35)'));

      if (mode === 1) {
        dragged.x = pos.x;
        dragged.y = pos.y;
        dragged.angle = Math.atan2(pos.y - cy, pos.x - cx);
      } else {
        const d = Math.max(48, Math.min(196, Math.hypot(pos.x - cx, pos.y - cy)));
        dragged.x = cx + Math.cos(dragged.angle) * d;
        dragged.y = cy + Math.sin(dragged.angle) * d;
      }
      dragged.g.setAttribute('transform', `translate(${dragged.x.toFixed(1)},${dragged.y.toFixed(1)})`);
    }

    function onUp(e) {
      if (!dragged || !active) return;
      const p = dragged;
      dragged = null;
      if (!p.locked) p.g.style.cursor = 'grab';
      rings.forEach(ring => ring.setAttribute('stroke', 'rgba(148,163,184,0.35)'));

      if (moved) {
        const pos = getSvgPos(svg, e);
        const idx = nearestOrbit(pos.x, pos.y);
        if (idx !== -1 && idx !== p.orbitIdx) {
          const other = planets.find(o => o !== p && o.orbitIdx === idx && !o.locked);
          if (other) other.orbitIdx = p.orbitIdx;
          p.orbitIdx = idx;
          Sound.click();
          setFeedback(`${p.name} переведена на орбиту ${idx + 1}.`);
        }
        renderPlanet(p);
      } else if (mode >= 2) {
        if (angleDiff(p.angle, sectorAngle) <= sectorHalf) {
          p.locked = true;
          renderPlanet(p);
          const count = planets.filter(o => o.locked).length;
          if (count < planets.length) {
            Sound.success();
            setFeedback(`${p.name} зафиксирована в секторе! (${count} из ${planets.length})`, 'ok');
          } else {
            active = false;
            cancelAnimationFrame(rafId);
            sectorPath.setAttribute('fill', 'rgba(34,197,94,0.25)');
            sectorPath.setAttribute('stroke', '#4ade80');
            const ptsStr = [{ x: cx, y: cy }, ...planets.slice().sort((a, b) => a.orbitIdx - b.orbitIdx)]
              .map(pt => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ');
            bgLayer.appendChild(svgEl('polyline', {
              points: ptsStr, fill: 'none', stroke: '#4ade80', 'stroke-width': 3, 'stroke-dasharray': '6 4'
            }));
            setFeedback(`Парад из ${planets.length} планет собран! +${addScore(mode === 2 ? 160 : 190)} б.`, 'ok');
            completeRound(true);
          }
        } else {
          changeSpeed(p, 0.35);
        }
      }
    }

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);

    let lastMs = startMs;
    function tick(now) {
      if (!active) return;
      const dt = Math.min(0.05, (now - lastMs) / 1000);
      lastMs = now;
      const remain = Math.max(0, limitSec - (now - startMs) / 1000);
      ui.subTimer.textContent = `${remain.toFixed(1)} с`;

      if (remain <= 0) {
        active = false;
        setFeedback('Время синхронизации орбит истекло (-25 б.).', 'error');
        if (!addPenalty(25)) completeRound(false, 1300);
        return;
      }

      planets.forEach(p => {
        if (p.locked || (p === dragged && moved)) return;
        p.angle = normAngle(p.angle + orbitSpeed(radii[p.orbitIdx]) * p.speedMod * p.dir * dt);
        renderPlanet(p);
      });
      rafId = requestAnimationFrame(tick);
    }

    planets.forEach(renderPlanet);
    rafId = requestAnimationFrame(tick);

    state.cleanup = () => {
      active = false;
      dragged = null;
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }

  // Кнопки управления и старт
  ui.soundBtn.addEventListener('click', () => {
    const on = Sound.toggle();
    ui.soundBtn.textContent = on ? 'Звук: Вкл' : 'Звук: Выкл';
    ui.soundBtn.blur();
  });

  ui.prevBtn.addEventListener('click', () => !state.finished && state.level > 1 && startLevel(state.level - 1));
  ui.nextBtn.addEventListener('click', () => !state.finished && state.level < 3 && startLevel(state.level + 1));
  ui.finishLevelBtn.addEventListener('click', () => !state.finished && openModal(true));
  ui.finishGameBtn.addEventListener('click', () => finishGame('Игра завершена пользователем.', state.levelsPassed === 3));
  ui.modalFinishBtn.addEventListener('click', () => finishGame(`Игра завершена после уровня ${state.level}.`, state.levelsPassed === 3));
  ui.modalNextBtn.addEventListener('click', () => {
    if (ui.modalNextBtn.disabled) return;
    if (state.level < 3) startLevel(state.level + 1);
    else finishGame('Победа! Все 3 уровня успешно пройдены.', true);
  });
  ui.modalRetryBtn.addEventListener('click', () => {
    state.score = state.startScore;
    state.penalties = state.startPenalties;
    startLevel(state.level);
  });

  state.timerId = setInterval(() => {
    if (state.finished) return;
    state.timeLeft -= 1;
    updateHud();
    if (state.timeLeft <= 0) finishGame('Время миссии истекло.', false);
  }, 1000);

  updateHud();
  startLevel(1);
})();