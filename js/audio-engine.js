/* ==========================================================================
   SONIC-ZK Binaural 3D Spatial Audio Engine (Web Audio API)
   Asymmetric Left/Center/Right Panning + Simulated Bystander Mute
   ========================================================================== */

window.SonicZK = window.SonicZK || {};

(function () {
  "use strict";

  let ctx = null;
  let masterGain = null;
  let ambienceNode = null;
  let ambienceGain = null;
  let enabled = true;
  let perspective = "user";
  let eegLoad = 32;
  let preferredPanBias = 0;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.85;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume().catch(function () {});
    return ctx;
  }

  function startAmbience() {
    const c = ensureContext();
    if (!c || ambienceNode) return;
    const bufferSize = c.sampleRate * 2;
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.03 * white) / 1.03;
      lastOut = data[i];
      data[i] *= 2.8;
    }

    ambienceNode = c.createBufferSource();
    ambienceNode.buffer = buffer;
    ambienceNode.loop = true;

    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 420;
    filter.Q.value = 0.9;

    ambienceGain = c.createGain();
    ambienceGain.gain.value = perspective === "bystander" ? 0.065 : 0.006;

    ambienceNode.connect(filter);
    filter.connect(ambienceGain);
    ambienceGain.connect(masterGain);
    ambienceNode.start();
  }

  function updateAmbienceLevel() {
    if (!ambienceGain || !ctx) return;
    const target = !enabled ? 0 : perspective === "bystander" ? 0.065 : 0.006;
    ambienceGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
  }

  function cancelSpeech() {
    try { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); } catch (_) {}
  }

  function speak(text, options) {
    if (!enabled || perspective === "bystander") return;
    if (eegLoad > 75 && !(options && options.force)) return;
    try {
      if (!("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      // Read local amounts as rupiah instead of spelling the currency symbol.
      const spoken = text.replace(/\bRp\s+(\d+(?:,\d{3})*)/g, "$1 rupiah");
      const utter = new SpeechSynthesisUtterance(spoken);
      const voices = window.speechSynthesis.getVoices();
      const voice = voices.find(v => /^en-US$/i.test(v.lang)) ||
        voices.find(v => /^en(?:[-_]|$)/i.test(v.lang));
      if (voice) utter.voice = voice;
      utter.lang = voice ? voice.lang : "en-US";
      utter.rate = (options && options.rate) || 1.12;
      utter.pitch = (options && options.pitch) || 1.0;
      utter.volume = 0.9;
      window.speechSynthesis.speak(utter);
    } catch (_) {}
  }

  function playTone({ freq, endFreq, pan, duration, gain, type }) {
    if (!enabled || perspective === "bystander") return;
    const c = ensureContext();
    if (!c) return;

    const now = c.currentTime;
    const osc = c.createOscillator();
    const env = c.createGain();
    const panner = c.createStereoPanner ? c.createStereoPanner() : null;

    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq || 440, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + (duration || 0.14));

    const peak = gain || 0.22;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(peak, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + (duration || 0.14));

    osc.connect(env);
    if (panner) {
      const p = Math.max(-1, Math.min(1, pan !== undefined ? pan : preferredPanBias * 0.25));
      panner.pan.setValueAtTime(p, now);
      env.connect(panner);
      panner.connect(masterGain);
    } else {
      env.connect(masterGain);
    }

    osc.start(now);
    osc.stop(now + (duration || 0.14) + 0.03);
  }

  const AudioEngine = {
    unlock: function () {
      ensureContext();
      startAmbience();
    },

    setEnabled: function (val) {
      enabled = Boolean(val);
      if (!enabled) cancelSpeech();
      updateAmbienceLevel();
    },

    isEnabled: function () { return enabled; },

    setPerspective: function (mode) {
      perspective = mode === "bystander" ? "bystander" : "user";
      if (perspective === "bystander") {
        cancelSpeech();
        ensureContext();
        startAmbience();
      }
      updateAmbienceLevel();
    },

    getPerspective: function () { return perspective; },

    setEegLoad: function (load) {
      eegLoad = Math.max(0, Math.min(100, Number(load) || 0));
      if (eegLoad > 75) cancelSpeech();
    },

    setDirectionBias: function (dir) {
      preferredPanBias = dir === "left" ? -0.88 : (dir === "right" ? 0.88 : 0);
    },

    playDirectionCue: function (dir) {
      const dirs = (window.SonicZK.DATA && window.SonicZK.DATA.SPATIAL_DIRECTIONS) || {};
      const item = dirs[dir] || { pan: 0, freq: 560, spoken: "Center." };
      preferredPanBias = item.pan;
      if (perspective === "bystander") return;
      playTone({ freq: item.freq, pan: item.pan, duration: 0.22, gain: 0.24, type: "sine" });
      speak(item.spoken);
    },

    /* Asymmetric dual-channel spatial pulse (dominant side louder) */
    playSpatialOption: function (opt, customSpeech) {
      if (!opt || perspective === "bystander") return;
      const aL = (opt.audio && opt.audio[0] ? opt.audio[0] : 50) / 100;
      const aR = (opt.audio && opt.audio[2] ? opt.audio[2] : 50) / 100;
      // Left ear tone scaled by Left intensity
      playTone({ freq: opt.pitch, pan: -0.92, duration: eegLoad > 75 ? 0.11 : 0.22, gain: Math.max(0.03, aL * 0.24), type: "sine" });
      // Right ear tone scaled by Right intensity
      playTone({ freq: opt.pitch, pan:  0.92, duration: eegLoad > 75 ? 0.11 : 0.22, gain: Math.max(0.03, aR * 0.24), type: "sine" });
      // Second confirmation pulse slightly higher on dominant direction
      setTimeout(function () {
        playTone({ freq: opt.pitch * 1.18, pan: opt.pan, duration: 0.12, gain: 0.18, type: "triangle" });
      }, 115);

      if (eegLoad <= 75 || customSpeech) {
        speak(customSpeech || opt.spoken, { rate: 1.18, force: Boolean(customSpeech) });
      }
    },

    playFingerprintScan: function (sensorType) {
      if (perspective === "bystander") return;
      if (sensorType === "ultrasonic") {
        playTone({ freq: 920, endFreq: 1480, pan: 0, duration: 0.22, gain: 0.16, type: "sine" });
      } else {
        playTone({ freq: 480, endFreq: 640, pan: 0, duration: 0.12, gain: 0.20, type: "triangle" });
      }
    },

    playClickerTone: function (kind) {
      if (perspective === "bystander") return;
      if (kind === "L") {
        playTone({ freq: 340, endFreq: 320, pan: -0.25, duration: 0.28, gain: 0.22, type: "triangle" });
      } else {
        playTone({ freq: 680, endFreq: 740, pan: 0.25, duration: 0.08, gain: 0.22, type: "square" });
      }
    },

    playBoundaryKnock: function (pan) {
      playTone({ freq: 195, endFreq: 95, pan: pan || 0, duration: 0.075, gain: 0.18, type: "triangle" });
    },

    playPinchClick: function (pan, pitch) {
      playTone({ freq: (pitch || 520) * 1.15, endFreq: (pitch || 520) * 1.45, pan: pan || 0, duration: 0.075, gain: 0.22, type: "square" });
    },

    stopSpeech: cancelSpeech,
    guide: function (message) { speak(message, { force: true }); },

    playNfcLock: function (message) {
      if (perspective === "bystander") return;
      playTone({ freq: 587.33, pan: -0.25, duration: 0.18, gain: 0.2, type: "sine" });
      setTimeout(function () {
        playTone({ freq: 880, pan: 0.25, duration: 0.28, gain: 0.2, type: "sine" });
      }, 95);
      speak(message || "Private session active. Choose left to withdraw cash, center to check your balance or right to pay.");
    },

    playZkVerified: function () {
      if (perspective === "bystander") return;
      [
        { freq: 523.25, pan: -0.5, delay: 0 },
        { freq: 659.25, pan: 0.0, delay: 90 },
        { freq: 783.99, pan: 0.5, delay: 180 },
        { freq: 1046.5, pan: 0.0, delay: 290 }
      ].forEach(function (n) {
        setTimeout(function () {
          playTone({ freq: n.freq, pan: n.pan, duration: 0.36, gain: 0.18, type: "sine" });
        }, n.delay);
      });
      speak("Zero-knowledge proof verified. Transaction approved.", { force: true });
    },

    playErrorBuzz: function (reason) {
      if (perspective === "bystander") return;
      playTone({ freq: 185, endFreq: 135, pan: -0.3, duration: 0.18, gain: 0.26, type: "sawtooth" });
      setTimeout(function () {
        playTone({ freq: 165, endFreq: 110, pan: 0.3, duration: 0.22, gain: 0.26, type: "sawtooth" });
      }, 170);
      speak(reason || "Proof rejected privately.", { force: true });
    },

    playSpatialSweep: function () {
      if (perspective === "bystander") {
        startAmbience();
        return;
      }
      [
        { pan: -0.9, freq: 430, delay: 0 },
        { pan: 0,    freq: 560, delay: 260 },
        { pan: 0.9,  freq: 700, delay: 520 }
      ].forEach(function (c) {
        setTimeout(function () {
          playTone({ freq: c.freq, pan: c.pan, duration: 0.2, gain: 0.22, type: "sine" });
        }, c.delay);
      });
      speak("Testing left, center and right.");
    }
  };

  window.SonicZK.AudioEngine = AudioEngine;
})();
