// Synthesised sound, no audio files: a puttering prop engine that follows
// throttle, wind rush with speed, a chime through each ring and a soft
// thump on touchdown. Starts on the first user gesture, as browsers ask.
export function createAudio() {
  let ctx = null, engineOsc = null, engineGain = null, windGain = null, started = false;

  function ensureStarted() {
    if (started) return;
    started = true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 420;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0.0;
      engineOsc.connect(engineFilter).connect(engineGain).connect(ctx.destination);
      engineOsc.start();

      const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const wind = ctx.createBufferSource();
      wind.buffer = noiseBuffer;
      wind.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 900;
      windGain = ctx.createGain();
      windGain.gain.value = 0.0;
      wind.connect(windFilter).connect(windGain).connect(ctx.destination);
      wind.start();
    } catch (err) {
      ctx = null;
    }
  }

  function tone(freq, when, length, gainValue, type) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainValue, ctx.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + when + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + length + 0.02);
  }

  return {
    unlock() { ensureStarted(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    update(state) {
      if (!ctx || !engineOsc) return;
      const flying = state.mode === 'fly';
      engineOsc.frequency.value = 52 + state.throttle * 88;
      engineGain.gain.value = flying ? 0.028 + state.throttle * 0.05 : 0.012;
      windGain.gain.value = flying ? Math.min(0.06, state.speedKt / 2600) : 0.008;
    },
    ringChime() { tone(880, 0, 0.35, 0.12); tone(1318, 0.09, 0.45, 0.1); },
    stallBuzz() { tone(196, 0, 0.16, 0.07, 'square'); },
    touchdown() { tone(92, 0, 0.4, 0.16, 'triangle'); tone(523, 0.12, 0.5, 0.08); tone(784, 0.24, 0.7, 0.08); },
    crash() { tone(64, 0, 0.7, 0.2, 'triangle'); tone(48, 0.08, 0.9, 0.16, 'sawtooth'); },
  };
}
