// Golden Hour Island Run — procedural sound.
// Every sound is synthesised with WebAudio: an engine hum whose
// pitch follows the throttle, wind noise that grows with speed, a
// two-note chime for a cleared gate, a soft thud for touchdown and
// a warning beep. No audio files, no network.
export function createAudio() {
  let context = null;
  let engineOsc = null;
  let engineGain = null;
  let windSource = null;
  let windGain = null;
  let windFilter = null;
  let muted = false;
  let started = false;

  function ensure() {
    if (started) return;
    started = true;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      context = new AudioContextClass();
      engineOsc = context.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 55;
      engineGain = context.createGain();
      engineGain.gain.value = 0;
      const engineFilter = context.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 420;
      engineOsc.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(context.destination);
      engineOsc.start();

      const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      windSource = context.createBufferSource();
      windSource.buffer = buffer;
      windSource.loop = true;
      windFilter = context.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 700;
      windGain = context.createGain();
      windGain.gain.value = 0;
      windSource.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(context.destination);
      windSource.start();
    } catch {
      context = null;
    }
  }

  function resume() {
    if (context && context.state === 'suspended') context.resume();
  }

  function tone(frequency, duration, type, volume, delay = 0) {
    if (!context || muted) return;
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, context.currentTime + delay);
    gain.gain.linearRampToValueAtTime(volume, context.currentTime + delay + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + delay + duration);
    osc.connect(gain);
    gain.connect(context.destination);
    osc.start(context.currentTime + delay);
    osc.stop(context.currentTime + delay + duration + 0.05);
  }

  return {
    // Call on the first user gesture; browsers block audio before it.
    unlock() {
      ensure();
      resume();
    },
    setMuted(value) {
      muted = value;
      if (engineGain) engineGain.gain.value = 0;
      if (windGain) windGain.gain.value = 0;
    },
    isMuted() {
      return muted;
    },
    // Continuous engine + wind, driven by the flight state.
    update(throttle, speed, airborne) {
      if (!context || muted || !airborne) {
        if (engineGain) engineGain.gain.value = 0;
        if (windGain) windGain.gain.value = 0;
        return;
      }
      engineOsc.frequency.value = 48 + throttle * 55 + speed * 0.25;
      engineGain.gain.setTargetAtTime(0.045 + throttle * 0.05, context.currentTime, 0.1);
      windFilter.frequency.value = 500 + speed * 6;
      windGain.gain.setTargetAtTime(Math.min(0.09, speed * 0.0006), context.currentTime, 0.2);
    },
    chime() {
      tone(880, 0.35, 'sine', 0.22);
      tone(1318, 0.5, 'sine', 0.18, 0.09);
    },
    thud() {
      tone(90, 0.25, 'sine', 0.3);
      tone(55, 0.3, 'triangle', 0.2, 0.02);
    },
    warning() {
      tone(660, 0.12, 'square', 0.08);
      tone(660, 0.12, 'square', 0.08, 0.18);
    },
    click() {
      tone(1200, 0.06, 'sine', 0.12);
    },
  };
}
