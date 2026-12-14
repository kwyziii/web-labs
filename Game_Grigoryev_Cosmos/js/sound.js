window.CosmosSound = (() => {
  let ctx = null;
  let enabled = true;

  function getCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, duration = 0.12, type = 'sine', volume = 0.12, delay = 0) {
    if (!enabled) return;
    const audio = getCtx();
    if (!audio) return;

    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  return {
    isEnabled: () => enabled,
    toggle: () => {
      enabled = !enabled;
      if (enabled) tone(520, 0.08, 'sine', 0.1);
      return enabled;
    },
    click: () => tone(520, 0.06, 'sine', 0.08),
    start: () => {
      tone(360, 0.09, 'triangle', 0.1, 0);
      tone(540, 0.12, 'triangle', 0.1, 0.08);
    },
    success: () => {
      tone(523, 0.1, 'sine', 0.12, 0);
      tone(784, 0.16, 'sine', 0.12, 0.09);
    },
    error: () => tone(170, 0.2, 'sawtooth', 0.1),
    win: () => {
      tone(523, 0.1, 'triangle', 0.12, 0);
      tone(659, 0.1, 'triangle', 0.12, 0.1);
      tone(784, 0.22, 'triangle', 0.14, 0.2);
    }
  };
})();