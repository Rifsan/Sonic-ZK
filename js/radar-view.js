/* ==========================================================================
   SONIC-ZK 3-Sector Asymmetric Acoustic-AR Radar + Live Session Waveform
   Visualizes Left / Center / Right dominant audio & haptic intensity
   ========================================================================== */

window.SonicZK = window.SonicZK || {};

(function () {
  "use strict";

  let canvas = null;
  let ctx = null;
  let rafId = null;
  let width = 460;
  let height = 275;
  let activeDir = "center"; // "left" | "center" | "right"
  let menuPhase = "service"; // "service" | "amount"
  let perspective = "user";
  let eyesFree = false;
  let onSectorSelect = null;

  let waveCanvas = null;
  let waveCtx = null;
  let waveRafId = null;
  let waveW = 320;
  let waveH = 92;
  let waveEnergy = 0.65;

  function resize() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function resizeWaveform() {
    if (!waveCanvas) return;
    const rect = waveCanvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    waveW = rect.width;
    waveH = rect.height;
    waveCanvas.width = Math.round(waveW * dpr);
    waveCanvas.height = Math.round(waveH * dpr);
    waveCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawFrame(t) {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    const cx = width * 0.5;
    const headY = height * 0.78;
    const bgGrad = ctx.createRadialGradient(cx, headY - 25, 10, cx, headY - 25, width * 0.65);
    bgGrad.addColorStop(0, perspective === "bystander" ? "rgba(168, 62, 43, 0.14)" : "rgba(150, 116, 134, 0.24)");
    bgGrad.addColorStop(1, "#141213");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const radius = Math.min(width * 0.43, height * 0.62);
    const items = window.SonicZK.DATA.optionsFor(menuPhase);
    const isPayment = menuPhase === "payment";

    const activeOpt = items.find(function (i) { return i.dir === activeDir; }) || items[1];
    const audioProfile = activeOpt ? activeOpt.audio : [30, 100, 30];

    // Draw 3 spatial sectors (Left, Center, Right)
    const sectors = isPayment ? [
      { dir: "left", a0: Math.PI * 1.05, a1: Math.PI * 1.50, mid: Math.PI * 1.275, idx: 0 },
      { dir: "right", a0: Math.PI * 1.50, a1: Math.PI * 1.95, mid: Math.PI * 1.725, idx: 2 }
    ] : [
      { dir: "left",   a0: Math.PI * 1.05, a1: Math.PI * 1.35, mid: Math.PI * 1.20, idx: 0 },
      { dir: "center", a0: Math.PI * 1.35, a1: Math.PI * 1.65, mid: Math.PI * 1.50, idx: 1 },
      { dir: "right",  a0: Math.PI * 1.65, a1: Math.PI * 1.95, mid: Math.PI * 1.80, idx: 2 }
    ];

    sectors.forEach(function (sec) {
      const opt = items.find(item => item.dir === sec.dir);
      const intensity = perspective === "bystander" ? 0.08 : (audioProfile[sec.idx] / 100);
      const isSelected = sec.dir === activeDir;

      // Sector wedge fill proportional to intensity
      ctx.beginPath();
      ctx.moveTo(cx, headY);
      ctx.arc(cx, headY, radius * (0.62 + intensity * 0.42), sec.a0, sec.a1);
      ctx.closePath();
      ctx.fillStyle = perspective === "bystander"
        ? "rgba(80, 72, 76, 0.16)"
        : (isSelected ? "rgba(196, 155, 176, 0.34)" : "rgba(150, 116, 134, 0.09)");
      ctx.fill();
      ctx.strokeStyle = isSelected && perspective === "user"
        ? "#E4C7D6"
        : "rgba(243, 238, 240, 0.16)";
      ctx.lineWidth = isSelected ? 2 : 1;
      ctx.stroke();

      // Pulsing acoustic wave arcs in active sector
      if (perspective === "user" && isSelected) {
        for (let k = 0; k < 2; k++) {
          const p = ((t * 0.0014 + k * 0.5) % 1);
          ctx.beginPath();
          ctx.arc(cx, headY, 34 + p * (radius * 0.72), sec.a0 + 0.04, sec.a1 - 0.04);
          ctx.strokeStyle = "rgba(228, 199, 214, " + ((1 - p) * 0.85).toFixed(2) + ")";
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
      }

      // Sector label
      const lr = radius * 0.76;
      const lx = cx + Math.cos(sec.mid) * lr;
      const ly = headY + Math.sin(sec.mid) * lr;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (perspective === "bystander") {
        ctx.fillStyle = "rgba(184, 172, 178, 0.35)";
        ctx.font = "700 10px ui-monospace, Consolas, monospace";
        ctx.fillText("—", lx, ly);
      } else if (eyesFree) {
        ctx.fillStyle = isSelected ? "#FFFFFF" : "#9F969A";
        ctx.font = "700 10px ui-monospace, Consolas, monospace";
        ctx.fillText(sec.dir.toUpperCase() + " " + audioProfile[sec.idx] + "%", lx, ly);
      } else if (opt) {
        ctx.fillStyle = isSelected ? "#FFFFFF" : "#C9BCC2";
        ctx.font = "700 10px ui-monospace, Consolas, monospace";
        ctx.fillText(opt.dirLabel + " · " + audioProfile[sec.idx] + "%", lx, ly - 8);
        ctx.font = "600 11px Inter, -apple-system, sans-serif";
        ctx.fillText(opt.shortTitle || opt.title, lx, ly + 8);
      }
    });

    // User head & asymmetric bone-conduction ear arcs
    ctx.beginPath();
    ctx.arc(cx, headY, 20, 0, Math.PI * 2);
    ctx.fillStyle = "#221A1F";
    ctx.strokeStyle = "#C49BB0";
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();

    if (perspective === "user") {
      const leftGain = audioProfile[0] / 100;
      const rightGain = audioProfile[2] / 100;
      // Left ear arc
      ctx.beginPath();
      ctx.arc(cx - 22, headY, 6 + leftGain * 5, Math.PI * 0.65, Math.PI * 1.35);
      ctx.strokeStyle = "rgba(228, 199, 214, " + Math.max(0.25, leftGain).toFixed(2) + ")";
      ctx.lineWidth = 1.5 + leftGain * 3;
      ctx.stroke();
      // Right ear arc
      ctx.beginPath();
      ctx.arc(cx + 22, headY, 6 + rightGain * 5, -Math.PI * 0.35, Math.PI * 0.35);
      ctx.strokeStyle = "rgba(228, 199, 214, " + Math.max(0.25, rightGain).toFixed(2) + ")";
      ctx.lineWidth = 1.5 + rightGain * 3;
      ctx.stroke();
    }

    ctx.font = "700 9px ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#F3EEF0";
    ctx.textAlign = "center";
    ctx.fillText("USER", cx, headY + 1);

    // Top telemetry strip
    ctx.textAlign = "left";
    ctx.font = "600 10px ui-monospace, Consolas, monospace";
    ctx.fillStyle = perspective === "bystander" ? "#FCA5A5" : "#E4C7D6";
    const statusText = perspective === "bystander"
      ? "SIMULASI PENGAMAT · PANDUAN DIBISUKAN"
      : "SPASIAL " + activeDir.toUpperCase() + " · L " + audioProfile[0] + (isPayment ? "%" : "% · C " + audioProfile[1] + "%") + " · R " + audioProfile[2] + "%";
    ctx.fillText(statusText, 12, 16);

    // Bystander marker bottom right
    ctx.textAlign = "right";
    ctx.fillStyle = perspective === "bystander" ? "#FCA5A5" : "#9F969A";
    ctx.fillText("PUBLIK 1,0 m · BELUM DIUKUR", width - 12, height - 10);

    rafId = window.requestAnimationFrame(drawFrame);
  }

  function drawWaveform(t) {
    if (!waveCtx) return;
    waveCtx.clearRect(0, 0, waveW, waveH);

    const bars = 33;
    const gap = waveW / bars;
    const barW = Math.max(2, Math.min(3.2, gap * 0.38));
    const midY = waveH / 2;
    waveEnergy = Math.max(0.55, waveEnergy * 0.96);

    for (let i = 0; i < bars; i++) {
      const distFromCenter = Math.abs(i - (bars - 1) / 2) / ((bars - 1) / 2);
      const envelope = Math.max(0.14, 1 - Math.pow(distFromCenter, 1.35));

      let amp;
      if (perspective === "bystander") {
        amp = 2;
      } else {
        // Skew waveform energy subtly toward activeDir (Left / Center / Right)
        const pos = i / (bars - 1);
        const dirBias = activeDir === "left" ? (1.25 - pos * 0.85) : (activeDir === "right" ? (0.4 + pos * 0.85) : 1.0);
        const wave = Math.abs(Math.sin(t * 0.0042 + i * 0.52) * Math.cos(t * 0.0021 - i * 0.28));
        amp = (4 + wave * (waveH * 0.40) * waveEnergy * dirBias) * envelope;
      }

      const x = i * gap + (gap - barW) / 2;
      waveCtx.fillStyle = perspective === "bystander" ? "#4C4448" : (amp > waveH * 0.22 ? "#E06B58" : "#967486");
      waveCtx.fillRect(x, midY - amp, barW, amp * 2);
    }

    waveRafId = window.requestAnimationFrame(drawWaveform);
  }

  const RadarView = {
    init: function (canvasId, onSelect) {
      canvas = document.getElementById(canvasId);
      onSectorSelect = onSelect;
      if (!canvas) return;
      ctx = canvas.getContext("2d");
      resize();

      canvas.addEventListener("click", function (e) {
        if (!onSectorSelect) return;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const rel = x / rect.width;
        const dir = menuPhase === "payment" ? (rel < 0.5 ? "left" : "right") : rel < 0.34 ? "left" : (rel > 0.66 ? "right" : "center");
        onSectorSelect(dir);
      });

      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(drawFrame);
    },

    initWaveform: function (canvasId) {
      waveCanvas = document.getElementById(canvasId);
      if (!waveCanvas) return;
      waveCtx = waveCanvas.getContext("2d");
      resizeWaveform();
      if (waveRafId) window.cancelAnimationFrame(waveRafId);
      waveRafId = window.requestAnimationFrame(drawWaveform);
    },

    pulseWaveform: function () { waveEnergy = 1.25; },

    resize: function () {
      resize();
      resizeWaveform();
    },

    resizeWaveform: resizeWaveform,

    setState: function (opts) {
      if (opts.activeDir) activeDir = opts.activeDir;
      if (opts.menuPhase) menuPhase = opts.menuPhase;
      if (opts.perspective) perspective = opts.perspective;
      if (typeof opts.eyesFree === "boolean") eyesFree = opts.eyesFree;
    }
  };

  window.SonicZK.RadarView = RadarView;
})();
