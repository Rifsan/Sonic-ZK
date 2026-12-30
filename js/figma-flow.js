/* ==========================================================================
   SONIC-ZK Interactive Figma-Style Branching Flow Canvas
   Renders artboard frames, dynamic SVG Bezier connectors, pan/zoom,
   branch filtering, and a live Properties Inspector linked to the simulator.
   ========================================================================== */

window.SonicZK = window.SonicZK || {};

(function () {
  "use strict";

  const NODES = [
    /* Main Spine (Top Row) */
    {
      id: "m01",
      label: "01 · Ready to tap",
      size: "390 × 844",
      x: 42, y: 74,
      tone: "light",
      branches: ["all", "atm", "bal", "pos", "auth"],
      kicker: "MOBILE SCREEN 01",
      title: "Ready to tap.",
      desc: "Hold phone near ATM or POS NFC pad. Eyewear and clicker paired.",
      rows: [["Bone-Conduction", "85%"], ["Pocket Clicker", "Active"]],
      cta: "NFC Ready →",
      tokens: ["#F7F3EE", "#EAE2D8", "#4E3342"],
      interaction: "Tap phone on terminal NFC pad to establish an encrypted session and switch the public display to Screen B.",
      actionTab: "simulasi",
      actionLabel: "Open Screen 01"
    },
    {
      id: "m02",
      label: "02 · Auth & Security",
      size: "390 × 844",
      x: 288, y: 74,
      tone: "light",
      branches: ["all", "atm", "bal", "pos", "auth"],
      kicker: "MOBILE SCREEN 02",
      title: "Accessibility & Security",
      desc: "Select a local verification tier before starting the transaction.",
      rows: [["Tier 1", "Fingerprint"], ["Tier 2/3", "Gesture / Clicker"]],
      cta: "Save Preferences",
      tokens: ["#F7F3EE", "#4E3342", "#967486"],
      interaction: "Branches into three fallback-capable local authentication tiers so no PIN is ever typed on the public terminal.",
      actionTab: "simulasi",
      actionLabel: "Open Screen 02"
    },
    {
      id: "m03",
      label: "03 · Private Session",
      size: "390 × 844",
      x: 534, y: 74,
      tone: "dark",
      branches: ["all", "atm", "bal", "pos"],
      kicker: "OBSIDIAN PRIVACY · SCREEN 03",
      title: "Private Audio Active",
      desc: "Public terminal locks to dark Screen B. Three-way menu routes to eyewear.",
      wave: true,
      rows: [["L · C · R", "Spatial audio"], ["Screen B", "Locked"]],
      cta: "Cancel Transaction",
      tokens: ["#121112", "#967486", "#A83E2B"],
      interaction: "Hub node that splits into three directional branches: Left (Cash withdrawal), Center (Balance check), Right (POS payment).",
      actionTab: "simulasi",
      actionLabel: "Open Screen 03"
    },
    {
      id: "m04",
      label: "04 · ZK Authorization",
      size: "390 × 844",
      x: 1020, y: 74,
      tone: "light",
      branches: ["all", "atm", "pos"],
      kicker: "MOBILE SCREEN 04",
      title: "Confirming privately",
      desc: "Local match unlocks key; sends 192 B simulated proof with 0 bits of PIN.",
      rows: [["Local match", "PASS"], ["Nullifier", "Unique"]],
      cta: "Verifying 02 / 03",
      tokens: ["#F7F3EE", "#1F6E53", "#4E3342"],
      interaction: "Validates Auth_Local, Solvency_Range, and Nullifier_Freshness constraints strictly on the user's device.",
      actionTab: "audit",
      actionLabel: "Open ZK Audit"
    },
    {
      id: "m05",
      label: "05 · Audio Receipt",
      size: "390 × 844",
      x: 1246, y: 74,
      tone: "blush",
      branches: ["all", "atm", "pos"],
      kicker: "MOBILE SCREEN 05",
      title: "Rp 300,000 Authorized",
      desc: "Voice receipt played privately through bone-conduction eyewear.",
      rows: [["ZK Verified", "Yes"], ["Exposed PIN", "0 bit"]],
      cta: "Done",
      tokens: ["#F1E8ED", "#4E3342", "#1F6E53"],
      interaction: "Completes transaction flow and updates terminal display to Screen C (Cash Dispense / Complete).",
      actionTab: "demo3d",
      actionLabel: "Open 3D Stage 06–07"
    },

    /* Branch D: 3-Tier Auth Fallbacks (Bottom Left) */
    {
      id: "a1",
      label: "Tier 1 · Fingerprint",
      size: "Component",
      x: 64, y: 392,
      tone: "emerald",
      branches: ["all", "auth"],
      kicker: "PRIMARY BIOMETRIC",
      title: "Phone Fingerprint",
      desc: "Capacitive (static charge) or ultrasonic (3D sound wave). 0% camera load.",
      rows: [["Latency", "0 ms (TEE)"], ["Camera", "OFF"]],
      tokens: ["#EAF4EF", "#1F6E53", "#154A38"],
      interaction: "Preferred method when the user's smartphone includes a built-in fingerprint sensor.",
      actionTab: "simulasi",
      actionLabel: "Test Fingerprint"
    },
    {
      id: "a2",
      label: "Tier 2 · 3-Gesture",
      size: "Component",
      x: 278, y: 392,
      tone: "sand",
      branches: ["all", "auth"],
      kicker: "NO-SENSOR FALLBACK",
      title: "Secret Gesture Pattern",
      desc: "Short 3-step sequence: Left → Pinch → Right via on-device Edge-AI.",
      rows: [["Keypoints", "21"], ["Steps", "3 gestures"]],
      tokens: ["#EAE2D8", "#4E3342", "#685D62"],
      interaction: "Fallback when a smartphone lacks a fingerprint reader; avoids heavy 12-key air PIN grids.",
      actionTab: "arsitektur",
      actionLabel: "View Gesture Diagram"
    },
    {
      id: "a3",
      label: "Tier 3 · Pocket Clicker",
      size: "Component",
      x: 278, y: 604,
      tone: "dark",
      branches: ["all", "auth"],
      kicker: "LOW-LIGHT FALLBACK",
      title: "Pocket Clicker (BLE)",
      desc: "Three tactile buttons with raised center dot. Sequence: Short → Short → Hold.",
      rows: [["Link", "Bluetooth"], ["Light req.", "None"]],
      tokens: ["#121112", "#4E3342", "#E2DDD2"],
      interaction: "Physical fallback for dim lighting, gloves, or crowded queues where cameras fail.",
      actionTab: "demo3d",
      actionLabel: "View Headset & Remote 3D"
    },

    /* 3-Way Branches from Screen 03 */
    {
      id: "b_atm",
      label: "Branch A · Left",
      size: "Flow · ATM",
      x: 520, y: 384,
      wide: true,
      tone: "light",
      branches: ["all", "atm"],
      kicker: "LEFT CHANNEL · 100% L",
      title: "ATM Cash Withdrawal",
      desc: "3-way amount selector: Left Rp 100,000 · Center Rp 300,000 · Right Rp 500,000.",
      rows: [["Audio", "Left dominant"], ["Haptic", "100% L"]],
      cta: "→ Select Amount",
      tokens: ["#F7F3EE", "#4E3342", "#967486"],
      interaction: "Routes to amount selection and local verification, then triggers ATM Screen C cash dispense.",
      actionTab: "demo3d",
      actionLabel: "Play ATM Mission 3D"
    },
    {
      id: "b_bal",
      label: "Branch B · Center",
      size: "Flow · Private",
      x: 520, y: 602,
      wide: true,
      tone: "emerald",
      branches: ["all", "bal"],
      kicker: "CENTER CHANNEL · 100% C",
      title: "Private Balance Check",
      desc: "Reads balance through bone-conduction eyewear only. Public ATM stays dark.",
      rows: [["Terminal", "Screen B"], ["Public data", "0 bit"]],
      cta: "Voice Readout Only",
      tokens: ["#EAF4EF", "#1F6E53", "#121112"],
      interaction: "Terminal never displays the account balance; ends safely on the personal device without debiting.",
      actionTab: "simulasi",
      actionLabel: "Test Balance Check"
    },
    {
      id: "b_pos",
      label: "Branch C · Right",
      size: "Flow · POS",
      x: 786, y: 384,
      wide: true,
      tone: "terracotta",
      branches: ["all", "pos"],
      kicker: "RIGHT CHANNEL · 100% R",
      title: "POS Checkout Payment",
      desc: "Merchant sends bill total. Simplified 2-way prompt: Left Cancel · Right Pay.",
      rows: [["Kopi Senja", "Rp 45,000"], ["Segar Mart", "Rp 128,500"]],
      cta: "Cancel / Pay",
      tokens: ["#F9ECE8", "#A83E2B", "#4E3342"],
      interaction: "Reuses existing NFC checkout flow; Cancel terminates cleanly with zero charge.",
      actionTab: "demo3d",
      actionLabel: "Play Café / Grocery 3D"
    },
    {
      id: "atm_c",
      label: "Screen C · Dispense",
      size: "640 × 512",
      x: 786, y: 602,
      wide: true,
      tone: "blush",
      branches: ["all", "atm"],
      kicker: "ATM TERMINAL OUTPUT",
      title: "Verified. Take your cash.",
      desc: "Displays anonymous nullifier log and activates the cash dispenser slot.",
      rows: [["Nullifier", "7B4C…92E1"], ["PIN shown", "Never"]],
      cta: "Collect Cash",
      tokens: ["#F1E8ED", "#3B2330", "#1F6E53"],
      interaction: "Paired terminal view matching Figma Screen C and 3D Stage 06.",
      actionTab: "demo3d",
      actionLabel: "Open 3D Stage 06"
    }
  ];

  const EDGES = [
    { from: "m01", to: "m02", fromSide: "r", toSide: "l", label: "NFC tap", cls: "", branches: ["all", "atm", "bal", "pos", "auth"] },
    { from: "m02", to: "m03", fromSide: "r", toSide: "l", label: "Start session", cls: "", branches: ["all", "atm", "bal", "pos"] },
    { from: "m02", to: "a1",  fromSide: "b", toSide: "t", label: "Primary", cls: "is-branch-auth", branches: ["all", "auth"] },
    { from: "m02", to: "a2",  fromSide: "b", toSide: "t", label: "Fallback", cls: "is-branch-auth", branches: ["all", "auth"] },
    { from: "a2",  to: "a3",  fromSide: "b", toSide: "t", label: "Low light", cls: "is-branch-auth", branches: ["all", "auth"] },

    { from: "m03", to: "b_atm", fromSide: "b", toSide: "t", label: "Left · Withdraw", cls: "is-branch-atm", branches: ["all", "atm"] },
    { from: "m03", to: "b_bal", fromSide: "l", toSide: "l", label: "Center · Balance", cls: "is-branch-bal", branches: ["all", "bal"], curveOffset: -65 },
    { from: "m03", to: "b_pos", fromSide: "r", toSide: "t", label: "Right · POS", cls: "is-branch-pos", branches: ["all", "pos"] },

    { from: "b_atm", to: "m04", fromSide: "r", toSide: "b", label: "Confirm Rp 300k", cls: "is-branch-atm", branches: ["all", "atm"] },
    { from: "b_pos", to: "m04", fromSide: "r", toSide: "b", label: "Pay bill", cls: "is-branch-pos", branches: ["all", "pos"] },
    { from: "m04",   to: "m05", fromSide: "r", toSide: "l", label: "192 B OK", cls: "", branches: ["all", "atm", "pos"] },
    { from: "b_atm", to: "atm_c", fromSide: "b", toSide: "l", label: "Dispense", cls: "is-branch-atm", branches: ["all", "atm"] }
  ];

  let viewport = null;
  let stage = null;
  let svg = null;
  let activeBranch = "all";
  let selectedId = "m03";
  let zoom = 0.86;
  let panX = 18;
  let panY = 14;
  let dragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragPanX = 0;
  let dragPanY = 0;

  function applyTransform() {
    if (!stage) return;
    stage.style.transform = "translate(" + panX.toFixed(1) + "px, " + panY.toFixed(1) + "px) scale(" + zoom.toFixed(3) + ")";
    const readout = document.getElementById("fg-zoom-readout");
    if (readout) readout.textContent = Math.round(zoom * 100) + "%";
  }

  function fitView() {
    if (!viewport || !stage) return;
    const vw = viewport.clientWidth || 980;
    const vh = viewport.clientHeight || 590;
    zoom = Math.max(0.45, Math.min(1.0, Math.min((vw - 32) / 1460, (vh - 28) / 810)));
    panX = Math.max(10, (vw - 1460 * zoom) * 0.5);
    panY = Math.max(10, (vh - 810 * zoom) * 0.5);
    applyTransform();
  }

  function getAnchor(nodeEl, side) {
    const x = parseFloat(nodeEl.style.left) || 0;
    const y = parseFloat(nodeEl.style.top) || 0;
    const w = nodeEl.offsetWidth || 184;
    const h = nodeEl.offsetHeight || 170;
    if (side === "l") return { x: x, y: y + h * 0.52 };
    if (side === "r") return { x: x + w, y: y + h * 0.52 };
    if (side === "t") return { x: x + w * 0.5, y: y + 18 };
    return { x: x + w * 0.5, y: y + h };
  }

  function renderEdges() {
    if (!svg || !stage) return;
    const ns = "http://www.w3.org/2000/svg";
    svg.innerHTML = "";

    const defs = document.createElementNS(ns, "defs");
    [["fg-arrow", "#7D7478"], ["fg-arrow-active", "#0D99FF"], ["fg-arrow-atm", "#4E3342"], ["fg-arrow-bal", "#1F6E53"], ["fg-arrow-pos", "#A83E2B"]].forEach(function (m) {
      const marker = document.createElementNS(ns, "marker");
      marker.setAttribute("id", m[0]);
      marker.setAttribute("markerWidth", "8");
      marker.setAttribute("markerHeight", "8");
      marker.setAttribute("refX", "7");
      marker.setAttribute("refY", "4");
      marker.setAttribute("orient", "auto");
      const p = document.createElementNS(ns, "path");
      p.setAttribute("d", "M0,1 L7,4 L0,7 Z");
      p.setAttribute("fill", m[1]);
      marker.appendChild(p);
      defs.appendChild(marker);
    });
    svg.appendChild(defs);

    EDGES.forEach(function (e) {
      const fromEl = stage.querySelector('[data-fg-node="' + e.from + '"]');
      const toEl = stage.querySelector('[data-fg-node="' + e.to + '"]');
      if (!fromEl || !toEl) return;

      const a = getAnchor(fromEl, e.fromSide);
      const b = getAnchor(toEl, e.toSide);

      let c1x = a.x, c1y = a.y, c2x = b.x, c2y = b.y;
      if (e.curveOffset) {
        c1x = a.x + e.curveOffset;
        c2x = b.x + e.curveOffset;
      } else if (e.fromSide === "r" && e.toSide === "l") {
        const dx = Math.max(40, Math.abs(b.x - a.x) * 0.48);
        c1x = a.x + dx; c2x = b.x - dx;
      } else if (e.fromSide === "b" && e.toSide === "t") {
        const dy = Math.max(40, Math.abs(b.y - a.y) * 0.48);
        c1y = a.y + dy; c2y = b.y - dy;
      } else {
        c1x = a.x + (e.fromSide === "r" ? 65 : 0);
        c1y = a.y + (e.fromSide === "b" ? 65 : 0);
        c2x = b.x + (e.toSide === "l" ? -65 : 0);
        c2y = b.y + (e.toSide === "b" ? 65 : (e.toSide === "t" ? -65 : 0));
      }

      const d = "M " + a.x + " " + a.y + " C " + c1x + " " + c1y + ", " + c2x + " " + c2y + ", " + b.x + " " + b.y;
      const inBranch = e.branches.indexOf(activeBranch) !== -1;
      const touchesSel = e.from === selectedId || e.to === selectedId;

      const path = document.createElementNS(ns, "path");
      let cls = "fg-edge-path " + (e.cls || "");
      if (!inBranch) cls += " is-dimmed";
      else if (touchesSel) cls += " is-active";
      path.setAttribute("class", cls.trim());
      path.setAttribute("d", d);

      let markerId = "fg-arrow";
      if (inBranch && touchesSel) markerId = "fg-arrow-active";
      else if (e.cls === "is-branch-atm") markerId = "fg-arrow-atm";
      else if (e.cls === "is-branch-bal") markerId = "fg-arrow-bal";
      else if (e.cls === "is-branch-pos") markerId = "fg-arrow-pos";
      path.setAttribute("marker-end", "url(#" + markerId + ")");
      svg.appendChild(path);

      if (e.label) {
        const mx = 0.125 * a.x + 0.375 * c1x + 0.375 * c2x + 0.125 * b.x;
        const my = 0.125 * a.y + 0.375 * c1y + 0.375 * c2y + 0.125 * b.y;
        const g = document.createElementNS(ns, "g");
        g.setAttribute("class", "fg-edge-label" + (inBranch ? "" : " is-dimmed"));
        const lw = Math.max(46, e.label.length * 6.2 + 12);
        const rect = document.createElementNS(ns, "rect");
        rect.setAttribute("x", (mx - lw * 0.5).toFixed(1));
        rect.setAttribute("y", (my - 9).toFixed(1));
        rect.setAttribute("width", lw.toFixed(1));
        rect.setAttribute("height", "18");
        const txt = document.createElementNS(ns, "text");
        txt.setAttribute("x", mx.toFixed(1));
        txt.setAttribute("y", (my + 3.5).toFixed(1));
        txt.setAttribute("text-anchor", "middle");
        txt.textContent = e.label;
        g.appendChild(rect);
        g.appendChild(txt);
        svg.appendChild(g);
      }
    });
  }

  function renderInspector() {
    const n = NODES.find(function (x) { return x.id === selectedId; }) || NODES[0];
    const body = document.getElementById("fg-inspector-body");
    if (!body) return;

    const tokensHtml = (n.tokens || []).map(function (hex) {
      return '<span class="fg-token"><span class="fg-swatch" style="background:' + hex + '"></span>' + hex + '</span>';
    }).join("");

    body.innerHTML =
      '<div class="fg-insp-head">' +
        '<div class="fg-insp-label">Selected Frame</div>' +
        '<h3 class="fg-insp-title">' + n.label + '</h3>' +
        '<div class="fg-insp-dim">' + n.size + ' · ' + n.kicker + '</div>' +
      '</div>' +
      '<div>' +
        '<div class="fg-insp-label">Design Note</div>' +
        '<p class="fg-insp-desc">' + n.interaction + '</p>' +
      '</div>' +
      '<div>' +
        '<div class="fg-insp-label">Color Tokens</div>' +
        '<div class="fg-token-list">' + tokensHtml + '</div>' +
      '</div>' +
      '<div class="fg-insp-spacer"></div>' +
      '<button type="button" class="btn btn-plum" id="fg-jump-btn" style="width:100%;justify-content:center">' + n.actionLabel + ' →</button>';

    const jumpBtn = document.getElementById("fg-jump-btn");
    if (jumpBtn) {
      jumpBtn.addEventListener("click", function () {
        const tabBtn = document.getElementById("tab-" + n.actionTab);
        if (tabBtn) tabBtn.click();
      });
    }
  }

  function updateHighlights() {
    if (!stage) return;
    stage.querySelectorAll("[data-fg-node]").forEach(function (el) {
      const id = el.getAttribute("data-fg-node");
      const n = NODES.find(function (x) { return x.id === id; });
      el.classList.toggle("is-selected", id === selectedId);
      el.classList.toggle("is-dimmed", Boolean(n && n.branches.indexOf(activeBranch) === -1));
    });
    renderEdges();
    renderInspector();
  }

  function buildNodes() {
    if (!stage) return;
    stage.querySelectorAll(".fg-node, .fg-section-label").forEach(function (el) { el.remove(); });

    [
      { text: "MAIN SPINE · MOBILE FLOW (01 → 05)", x: 42, y: 28 },
      { text: "BRANCH D · ADAPTIVE AUTH FALLBACKS", x: 64, y: 346 },
      { text: "BRANCHES A / B / C · THREE-WAY ACTION TREE", x: 520, y: 346 }
    ].forEach(function (sec) {
      const lbl = document.createElement("div");
      lbl.className = "fg-section-label";
      lbl.style.left = sec.x + "px";
      lbl.style.top = sec.y + "px";
      lbl.textContent = sec.text;
      stage.appendChild(lbl);
    });

    NODES.forEach(function (n) {
      const el = document.createElement("div");
      el.className = "fg-node" + (n.wide ? " is-wide" : "");
      el.setAttribute("data-fg-node", n.id);
      el.style.left = n.x + "px";
      el.style.top = n.y + "px";

      const waveHtml = n.wave
        ? '<div class="fg-wave" aria-hidden="true">' + [9, 16, 11, 20, 14, 18, 10, 15, 8].map(function (h) { return '<i style="height:' + h + 'px"></i>'; }).join("") + '</div>'
        : "";
      const rowsHtml = (n.rows || []).map(function (r) {
        return '<div class="fg-mini-row"><span>' + r[0] + '</span><span>' + r[1] + '</span></div>';
      }).join("");
      const ctaHtml = n.cta ? '<div class="fg-mini-btn">' + n.cta + '</div>' : "";

      el.innerHTML =
        '<div class="fg-node-meta"><span>' + n.label + '</span><span class="fg-size">' + n.size + '</span></div>' +
        '<div class="fg-frame tone-' + n.tone + '">' +
          '<span class="fg-handle tl"></span><span class="fg-handle tr"></span>' +
          '<span class="fg-handle bl"></span><span class="fg-handle br"></span>' +
          '<div class="fg-kicker">' + n.kicker + '</div>' +
          '<h4 class="fg-title">' + n.title + '</h4>' +
          '<p class="fg-desc">' + n.desc + '</p>' +
          waveHtml + rowsHtml + ctaHtml +
        '</div>';

      el.addEventListener("click", function (ev) {
        ev.stopPropagation();
        selectedId = n.id;
        updateHighlights();
      });
      stage.appendChild(el);
    });
  }

  const FigmaFlow = {
    init: function () {
      viewport = document.getElementById("figma-viewport");
      stage = document.getElementById("figma-stage");
      svg = document.getElementById("figma-edges");
      if (!viewport || !stage || !svg) return;

      buildNodes();

      document.querySelectorAll("[data-fg-branch]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          activeBranch = btn.getAttribute("data-fg-branch");
          document.querySelectorAll("[data-fg-branch]").forEach(function (b) {
            b.setAttribute("aria-pressed", String(b.getAttribute("data-fg-branch") === activeBranch));
          });
          updateHighlights();
        });
      });

      const zIn = document.getElementById("fg-zoom-in");
      const zOut = document.getElementById("fg-zoom-out");
      const zFit = document.getElementById("fg-zoom-fit");
      if (zIn) zIn.addEventListener("click", function () { zoom = Math.min(1.4, zoom + 0.12); applyTransform(); });
      if (zOut) zOut.addEventListener("click", function () { zoom = Math.max(0.4, zoom - 0.12); applyTransform(); });
      if (zFit) zFit.addEventListener("click", fitView);

      /* Pointer drag-to-pan on canvas background */
      viewport.addEventListener("pointerdown", function (e) {
        if (e.target.closest(".fg-node")) return;
        dragging = true;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        dragPanX = panX;
        dragPanY = panY;
        viewport.setPointerCapture(e.pointerId);
      });
      viewport.addEventListener("pointermove", function (e) {
        if (!dragging) return;
        panX = dragPanX + (e.clientX - dragStartX);
        panY = dragPanY + (e.clientY - dragStartY);
        applyTransform();
      });
      viewport.addEventListener("pointerup", function () { dragging = false; });
      viewport.addEventListener("pointercancel", function () { dragging = false; });

      updateHighlights();
      fitView();
    },

    refresh: function () {
      if (!stage) return;
      window.requestAnimationFrame(function () {
        fitView();
        renderEdges();
      });
    }
  };

  window.SonicZK.FigmaFlow = FigmaFlow;
  document.addEventListener("DOMContentLoaded", function () {
    FigmaFlow.init();
  });
})();
