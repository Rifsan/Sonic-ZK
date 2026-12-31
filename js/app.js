/* ==========================================================================
   SONIC-ZK Main Application Controller (Early Concept)
   3-Way Asymmetric Spatial Menu + 3-Tier Adaptive Verification + WebGL 3D
   ========================================================================== */

window.SonicZK = window.SonicZK || {};

(function () {
  "use strict";

  const state = {
    activeTab: "simulasi",
    scenarioId: "atm-withdraw",
    mobileScreen: 1,
    atmScreen: "A",
    menuPhase: "service", // service | amount | payment
    activeDir: "left",    // "left" | "center" | "right"
    selectedService: "withdraw",
    selectedAmount: 30,
    authMethod: "fingerprint", // "fingerprint" | "gesture" | "clicker"
    sensorType: "capacitive",  // "capacitive" | "ultrasonic"
    spatialDirection: "left",
    bleFallback: true,
    gestureInput: [],     // e.g. ["left", "pinch", "right"]
    clickerInput: [],     // e.g. ["S", "S", "L"]
    sessionSeconds: 0,
    sessionTimerId: null,
    isProving: false,
    autoDemoActive: false,
    scene3dInited: false,
    perspective: "user",
    eyesFree: false,
    highContrast: false,
    eegLoad: 32,
    walletBalance: 125,
    activeChallenge: null,
    lastProof: null,
    auditLog: []
  };

  function formatUSD(amount) {
    const n = Number(amount || 0);
    return "$" + n.toLocaleString("en-US", {
      minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
      maximumFractionDigits: 2
    });
  }

  function formatTimer(sec) {
    return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
  }

  function shortNullifier(hex) {
    if (!hex) return "7B4C…92E1";
    const clean = String(hex).replace(/^0x/i, "").toUpperCase();
    return clean.slice(0, 4) + "…" + clean.slice(-4);
  }

  function getScenario() {
    const list = window.SonicZK.DATA.SCENARIOS;
    return list.find(function (s) { return s.id === state.scenarioId; }) || list[0];
  }

  function getAuthMeta() {
    const list = window.SonicZK.DATA.AUTH_METHODS;
    return list.find(function (a) { return a.id === state.authMethod; }) || list[0];
  }

  function options() {
    return window.SonicZK.DATA.optionsFor(state.menuPhase);
  }

  function getActiveOption() {
    return options().find(item => item.dir === state.activeDir);
  }

  function getTxAmount() {
    return state.scenarioId === "atm-withdraw" ? state.selectedAmount : getScenario().amount;
  }

  function resetMenu() {
    state.menuPhase = getScenario().payment ? "payment" : "service";
    state.activeDir = "left";
    state.selectedService = getActiveOption().id;
    state.selectedAmount = window.SonicZK.DATA.AMOUNT_OPTIONS[1].amount;
  }

  function guidance() {
    const sc = getScenario();
    if (sc.payment) return sc.place + ". Total " + formatUSD(sc.amount) + ". Choose left to cancel or right to pay.";
    if (sc.id === "insufficient-balance") return "Insufficient funds test. Total " + formatUSD(sc.amount) + ".";
    if (state.menuPhase === "amount") return "Choose an amount. Left for $10, center for $30 or right for $50.";
    return "Choose left to withdraw cash, center to check your balance or right to pay or transfer money.";
  }

  function notifyUser(message) {
    document.getElementById("sim-guide-text").textContent = message;
    announce(message);
  }

  function cancelTransaction() {
    resetSimulation();
    const message = "Transaction canceled. Your balance is still " + formatUSD(state.walletBalance) + ".";
    notifyUser(message);
    window.SonicZK.AudioEngine.guide(message);
    document.getElementById("btn-mobile-nfc-pad").focus({ preventScroll: true });
  }

  function announce(text) {
    const live = document.getElementById("aria-announcer");
    if (live) {
      live.textContent = "";
      window.setTimeout(function () { live.textContent = text; }, 25);
    }
  }

  function appendEventLog(tag, message, kind) {
    const ul = document.getElementById("sim-event-log");
    if (!ul) return;
    const timeStr = new Date().toTimeString().slice(0, 8);
    const li = document.createElement("li");
    const cls = kind === "zk" ? "log-zk" : (kind === "warn" ? "log-warn" : (kind === "err" ? "log-err" : "log-audio"));
    li.innerHTML =
      '<span class="log-time">' + timeStr + '</span>' +
      '<span class="' + cls + '">[' + tag + ']</span>' +
      '<span>' + message + '</span>';
    ul.prepend(li);
    while (ul.children.length > 18) ul.removeChild(ul.lastChild);
  }

  /* ----------------------------------------------------------------------
     Session Timer & Scene3D Lazy Safe Init
     ---------------------------------------------------------------------- */
  function startSessionTimer() {
    stopSessionTimer();
    state.sessionSeconds = 0;
    const el = document.getElementById("session-timer-text");
    if (el) el.textContent = "00:00 • SIMULATION";
    state.sessionTimerId = window.setInterval(function () {
      state.sessionSeconds += 1;
      if (el) el.textContent = formatTimer(state.sessionSeconds) + " • SIMULATION";
    }, 1000);
  }

  function stopSessionTimer() {
    if (state.sessionTimerId) {
      window.clearInterval(state.sessionTimerId);
      state.sessionTimerId = null;
    }
  }

  function ensureScene3D() {
    if (state.scene3dInited || !window.SonicZK.Scene3D) return;
    state.scene3dInited = true;
    window.SonicZK.Scene3D.init("scene3d-canvas", updateScene3DCaption);

    updateScene3DCaption(1);
  }

  /* ----------------------------------------------------------------------
     Tab Navigation
     ---------------------------------------------------------------------- */
  function switchTab(tabId) {
    if (state.activeTab !== tabId) window.SonicZK.AudioEngine.stopSpeech();
    if (state.autoDemoActive && tabId !== "simulasi") resetSimulation();
    state.activeTab = tabId;
    document.querySelectorAll(".nav-tab").forEach(function (btn) {
      btn.setAttribute("aria-selected", String(btn.getAttribute("data-tab") === tabId));
    });
    document.querySelectorAll(".tab-panel").forEach(function (panel) {
      panel.classList.toggle("is-active", panel.id === "panel-" + tabId);
    });

    if (tabId === "simulasi") {
      window.requestAnimationFrame(function () {
        window.SonicZK.RadarView.resize();
        window.SonicZK.GestureEngine.resize();
      });
    } else if (tabId === "demo3d") {
      ensureScene3D();
      window.requestAnimationFrame(function () {
        if (window.SonicZK.Scene3D) window.SonicZK.Scene3D.resize();
      });
    } else if (tabId === "audit") {
      renderAuditView();
    } else if (tabId === "designflow") {
      if (window.SonicZK.FigmaFlow) window.SonicZK.FigmaFlow.refresh();
    }
  }

  /* ----------------------------------------------------------------------
     Mobile (01–05) & ATM (A–C) Screen State
     ---------------------------------------------------------------------- */
  function setDevices(mobileNum, atmCode) {
    state.mobileScreen = mobileNum;
    state.atmScreen = atmCode;

    document.querySelectorAll(".phone-screen").forEach(function (el) {
      el.classList.toggle("is-active", el.getAttribute("data-mobile-screen") === String(mobileNum));
    });
    document.querySelectorAll("[data-jump-mobile]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.getAttribute("data-jump-mobile") === String(mobileNum)));
    });
    document.querySelectorAll(".atm-screen").forEach(function (el) {
      el.classList.toggle("is-active", el.getAttribute("data-atm-screen") === atmCode);
    });
    document.querySelectorAll("[data-jump-atm]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.getAttribute("data-jump-atm") === atmCode));
    });

    if (mobileNum === 3) {
      window.requestAnimationFrame(function () {
        window.SonicZK.RadarView.resizeWaveform();
      });
    }
  }

  function setPerspective(mode) {
    state.perspective = mode === "bystander" ? "bystander" : "user";
    window.SonicZK.AudioEngine.setPerspective(state.perspective);
    document.querySelectorAll("[data-perspective]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-perspective") === state.perspective));
    });
    const simPanel = document.getElementById("panel-simulasi");
    if (simPanel) simPanel.classList.toggle("is-bystander", state.perspective === "bystander");
    window.SonicZK.RadarView.setState({ perspective: state.perspective });
    renderSpatialMenu();
    renderReceiptAndDispense();
    appendEventLog(
      "PRIVACY",
      state.perspective === "bystander"
        ? "Bystander mode. The simulation has muted the audio guide."
        : "User mode. Bone conduction is active.",
      state.perspective === "bystander" ? "warn" : "audio"
    );
  }

  /* ----------------------------------------------------------------------
     3-Way Asymmetric Spatial Menu & L/C/R Intensity Bars
     ---------------------------------------------------------------------- */
  function renderIntensityMeters() {
    const opt = getActiveOption();
    const isBystander = state.perspective === "bystander";
    const audioVals = isBystander ? [0, 0, 0] : opt.audio;
    const hapticVals = isBystander ? [0, 0, 0] : opt.haptic;

    const channels = ["L", "C", "R"];
    channels.forEach(function (ch, idx) {
      const aFill = document.getElementById("meter-audio-" + ch);
      const aPct = document.getElementById("meter-audio-pct-" + ch);
      const hFill = document.getElementById("meter-haptic-" + ch);
      const hPct = document.getElementById("meter-haptic-pct-" + ch);
      if (aFill) aFill.style.width = audioVals[idx] + "%";
      if (aPct) aPct.textContent = audioVals[idx] + "%";
      if (hFill) hFill.style.width = hapticVals[idx] + "%";
      if (hPct) hPct.textContent = hapticVals[idx] + "%";
    });

    const nodeMap = { left: "haptic-left", center: "haptic-center", right: "haptic-right" };
    Object.keys(nodeMap).forEach(function (dir) {
      const el = document.getElementById(nodeMap[dir]);
      if (!el) return;
      const fill = el.querySelector(".haptic-bar-fill");
      const val = dir === "left" ? hapticVals[0] : (dir === "center" ? hapticVals[1] : hapticVals[2]);
      if (fill) fill.style.width = val + "%";
      el.classList.toggle("is-pulsing", !isBystander && dir === state.activeDir);
    });
  }

  function renderSpatialMenu() {
    const container = document.getElementById("spatial-menu-grid");
    const phaseLabel = document.getElementById("spatial-phase-label");
    if (!container) return;

    const isAmount = state.menuPhase === "amount";
    const payment = state.menuPhase === "payment";
    const list = options();
    const sc = getScenario();
    const opt = getActiveOption();
    const phone = document.getElementById("phone-directions");
    const bill = document.getElementById("phone-bill");
    const confirm = document.getElementById("btn-spatial-confirm");
    const phoneCta = document.querySelector("#btn-m03-authorize span");
    const ready = isAmount || opt.id === "pay" || sc.id === "insufficient-balance";
    const action = ready ? getAuthMeta().cta : opt.id === "cancel" ? "Confirm cancellation" :
      opt.id === "balance" ? "Hear balance" : "Choose amount";
    phoneCta.textContent = action;
    document.querySelector(".m-private-action-box").hidden = payment && opt.id === "cancel";
    confirm.textContent = ready ? "Continue to verification" : action;
    document.getElementById("radar-title").textContent = payment ? "Checkout payment" : "ATM menu";
    phaseLabel.textContent = guidance();
    document.getElementById("phone-guide").textContent = payment
      ? "Listen to the total through your glasses or use the pocket clicker."
      : "Select an option, then confirm. Use the arrow keys and Space or tap an option.";
    bill.textContent = payment ? guidance() : isAmount ? "Selected amount " + opt.title :
      sc.id === "insufficient-balance" ? guidance() : opt.desc;
    container.classList.toggle("is-payment", payment);
    phone.classList.toggle("is-payment", payment);
    phone.hidden = sc.id === "insufficient-balance";
    const oldFocus = document.activeElement;
    const focusDir = oldFocus.dataset.spatialDir;
    const focusGroup = oldFocus.parentElement;
    phone.innerHTML = list.map(item =>
      '<button type="button" data-spatial-dir="' + item.dir + '" aria-pressed="' + (item.dir === state.activeDir) + '">' +
      '<small>' + item.dirLabel + '</small>' + (item.shortTitle || item.title) +
      '<span class="phone-meter"><i style="width:' + (state.perspective === "bystander" ? 0 : opt.haptic[{left:0,center:1,right:2}[item.dir]]) + '%"></i></span></button>'
    ).join("");

    container.innerHTML = list.map(function (item) {
      const active = item.dir === state.activeDir;
      const domPct = item.dir === "left" ? item.audio[0] : (item.dir === "center" ? item.audio[1] : item.audio[2]);
      return (
        '<button type="button" class="spatial-choice-card' + (active ? ' is-selected' : '') + '" data-spatial-dir="' + item.dir + '">' +
          '<span class="spatial-choice-dir">' + item.dirLabel + ' · ' + domPct + '%</span>' +
          '<span class="spatial-choice-title">' + item.title + '</span>' +
          '<span class="spatial-choice-sub">' + (isAmount ? "Strongest audio and vibration in the " + item.dirLabel.toLowerCase() + " channel" : item.desc) + '</span>' +
        '</button>'
      );
    }).join("");

    if (focusDir) focusGroup.querySelector('[data-spatial-dir="' + state.activeDir + '"]')?.focus({ preventScroll: true });
    document.querySelectorAll("[data-spatial-dir]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.dataset.spatialDir === state.activeDir));
      btn.addEventListener("click", function () {
        if (payment && btn.parentElement === phone && btn.dataset.spatialDir === "left") {
          cancelTransaction();
        } else selectSpatialDirection(btn.dataset.spatialDir);
      });
    });

    document.querySelectorAll("[data-remote]").forEach(btn => {
      btn.disabled = payment && btn.dataset.remote === "center";
      btn.setAttribute("aria-pressed", String(btn.dataset.remote === state.activeDir));
    });
    const btnPhaseBack = document.getElementById("btn-spatial-back");
    if (btnPhaseBack) btnPhaseBack.style.display = isAmount ? "inline-flex" : "none";

    window.SonicZK.RadarView.setState({
      activeDir: state.activeDir,
      menuPhase: state.menuPhase,
      perspective: state.perspective,
      eyesFree: state.eyesFree
    });

    renderIntensityMeters();
  }

  function selectSpatialDirection(dir) {
    if (state.isProving || state.lastProof) return;
    const opt = options().find(item => item.dir === dir);
    if (!opt) return;
    const audio = window.SonicZK.AudioEngine;
    audio.unlock();
    state.activeDir = dir;
    window.SonicZK.RadarView.pulseWaveform();
    window.SonicZK.GestureEngine.triggerVisual(dir === "center" ? "pinch" : dir, dir[0].toUpperCase());
    if (state.menuPhase === "amount") state.selectedAmount = opt.amount;
    else state.selectedService = opt.id;
    const speech = opt.id === "pay" ? getScenario().place + ", " + formatUSD(getTxAmount()) + ". " + opt.spoken : opt.spoken;
    audio.playSpatialOption(opt, speech);
    announce(speech);
    appendEventLog("MENU", opt.dirLabel + " · " + opt.title, "audio");
    renderScenarioContext();
    renderSpatialMenu();
    renderTelemetry();
  }

  function confirmSpatialChoice() {
    if (state.isProving || state.lastProof) return;
    const opt = getActiveOption();
    if (opt.id === "cancel") return cancelTransaction();
    if (!state.activeChallenge) {
      startNfcHandshake();
      selectSpatialDirection(opt.dir);
    }
    if (state.menuPhase === "service" && state.scenarioId !== "insufficient-balance") {
      if (opt.id === "balance") {
        const msg = "Private balance " + formatUSD(state.walletBalance) + ".";
        if (state.perspective === "user") {
          document.getElementById("phone-bill").textContent = msg;
          window.SonicZK.AudioEngine.guide(msg);
          announce(msg);
        }
        return;
      }
      state.menuPhase = "amount";
      state.activeDir = "center";
      state.selectedAmount = getActiveOption().amount;
      window.SonicZK.AudioEngine.playSpatialOption(getActiveOption(), guidance());
      notifyUser(guidance());
      renderScenarioContext();
      renderSpatialMenu();
      return;
    }
    const msg = "Confirm " + formatUSD(getTxAmount()) + " with " + getAuthMeta().shortLabel + ".";
    notifyUser(msg);
    window.SonicZK.AudioEngine.guide(msg);
    const target = state.authMethod === "fingerprint" ? "#btn-fp-verify" : "[data-auth-pane].is-active button";
    document.querySelector(target)?.focus();
  }

  function authorizePhone() {
    if (getScenario().payment && state.activeDir === "left") return cancelTransaction();
    if (state.scenarioId === "atm-withdraw" && state.menuPhase === "service") return confirmSpatialChoice();
    if (state.authMethod !== "fingerprint") return confirmSpatialChoice();
    submitZkTransaction();
  }

  /* ----------------------------------------------------------------------
     3-Tier Adaptive Verification Panel
     ---------------------------------------------------------------------- */
  function renderAdaptiveAuthPanel() {
    const auth = getAuthMeta();
    const badge = document.getElementById("active-auth-method-badge");
    const desc = document.getElementById("active-auth-desc");
    if (badge) badge.textContent = auth.shortLabel;
    if (desc) desc.textContent = auth.desc;

    document.querySelectorAll("[data-auth-pane]").forEach(function (pane) {
      pane.classList.toggle("is-active", pane.getAttribute("data-auth-pane") === state.authMethod);
    });
    document.querySelectorAll("[data-sensor-type]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.getAttribute("data-sensor-type") === state.sensorType));
    });

    // Gesture pattern slots
    const gEl = document.getElementById("gesture-pattern-slots");
    if (gEl) {
      const labelMap = { left: "LEFT", pinch: "PINCH", right: "RIGHT", up: "UP", down: "DOWN" };
      const slots = [0, 1, 2].map(function (i) {
        const v = state.gestureInput[i];
        return '<div class="pattern-slot' + (v ? ' is-filled' : '') + '">' + (v ? (labelMap[v] || v.toUpperCase()) : (i + 1)) + '</div>';
      }).join("");
      gEl.innerHTML = slots;
    }

    // Pocket clicker slots
    const cEl = document.getElementById("clicker-sequence-slots");
    if (cEl) {
      const slots = [0, 1, 2].map(function (i) {
        const v = state.clickerInput[i];
        const lbl = v === "S" ? "SHORT" : (v === "L" ? "HOLD" : String(i + 1));
        return '<div class="pattern-slot' + (v ? ' is-filled' : '') + '">' + lbl + '</div>';
      }).join("");
      cEl.innerHTML = slots;
    }
  }

  function renderScenarioContext() {
    const sc = getScenario();
    const txAmount = getTxAmount();
    document.querySelectorAll(".js-atm-id-full").forEach(function (el) { el.textContent = sc.merchantId + " • SONIC-ZK ENABLED"; });
    document.querySelectorAll(".js-atm-id").forEach(function (el) { el.textContent = sc.merchantId + " • SONIC-ZK"; });

    const ctxMerchant = document.getElementById("ctx-merchant");
    const ctxAmount = document.getElementById("ctx-amount");
    const ctxBalance = document.getElementById("ctx-balance");
    if (ctxMerchant) ctxMerchant.textContent = sc.merchantId;
    if (ctxAmount) ctxAmount.textContent = formatUSD(txAmount);
    if (ctxBalance) ctxBalance.textContent = formatUSD(state.walletBalance);

    document.getElementById("panel-simulasi").classList.toggle("at-checkout", Boolean(sc.payment));
  }

  function renderPreferencesUI() {
    document.querySelectorAll(".m-auth-row").forEach(function (row) {
      row.setAttribute("aria-checked", String(row.getAttribute("data-auth") === state.authMethod));
    });
    document.querySelectorAll(".m-dir-btn").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.getAttribute("data-dir") === state.spatialDirection));
    });
    const sw = document.getElementById("btn-ble-toggle");
    if (sw) {
      sw.setAttribute("aria-checked", String(state.bleFallback));
      const txt = sw.querySelector(".m-switch-txt");
      if (txt) txt.textContent = state.bleFallback ? "ON" : "OFF";
    }
    const authLabel = document.getElementById("m03-auth-badge");
    if (authLabel) authLabel.textContent = getAuthMeta().label.toUpperCase();
    renderAdaptiveAuthPanel();
    renderScenarioContext();
  }

  function renderReceiptAndDispense() {
    const sc = getScenario();
    const txAmount = getTxAmount();
    const proof = state.lastProof;
    const isOk = Boolean(proof?.verified);
    const nullifier = shortNullifier(proof ? proof.nullifierHash : "0x7B4C8891F02992E1");

    const rHeader = document.getElementById("receipt-header");
    const rBadge = document.getElementById("receipt-status-badge");
    const rAmt = document.getElementById("receipt-amount");
    const rTitle = document.getElementById("receipt-title");
    const rSub = document.getElementById("receipt-sub");
    const rZkp = document.getElementById("receipt-zkp-val");
    const rNull = document.getElementById("receipt-nullifier-val");
    const rVoice = document.getElementById("receipt-voice-val");

    if (rHeader) rHeader.classList.toggle("is-rejected", !isOk);
    if (rBadge) rBadge.textContent = isOk ? "✓ AUTHORIZED" : "✕ REJECTED PRIVATELY";
    if (rAmt) rAmt.textContent = formatUSD(txAmount);
    if (rTitle) rTitle.textContent = isOk ? sc.receiptTitle : "Authorization Declined Privately";
    if (rSub) {
      rSub.textContent = isOk ? sc.receiptSub : "Verification failed or funds were insufficient. Your data stays private.";
    }
    if (rZkp) rZkp.textContent = isOk ? "Yes" : "No";
    if (rNull) rNull.textContent = nullifier;
    if (rVoice) rVoice.textContent = state.perspective === "bystander" ? "Muted" : "Yes";

    const atmC = document.getElementById("atm-screen-c");
    const atmCEye = document.getElementById("atm-c-eyebrow");
    const atmCTitle = document.getElementById("atm-c-title");
    const atmCNull = document.getElementById("atm-c-nullifier");
    const atmCState = document.getElementById("atm-c-zkp-state");
    const atmCCollect = document.getElementById("atm-c-collect");
    const atmCSlot = document.getElementById("atm-c-slot");
    const atmCReady = document.getElementById("atm-c-ready");

    if (atmC) atmC.classList.toggle("is-rejected", !isOk);
    if (atmCEye) atmCEye.textContent = isOk ? "✓ SCREEN C / AUTHORIZED" : "✕ SCREEN C / DECLINED";
    if (atmCTitle) atmCTitle.textContent = isOk ? sc.dispenseHeadline : "Declined. Try again on your device.";
    if (atmCNull) atmCNull.textContent = "NULLIFIER LOG / " + nullifier;
    if (atmCState) atmCState.textContent = isOk ? "ZKP VERIFIED" : "PROOF REJECTED";
    if (atmCCollect) atmCCollect.textContent = isOk ? ("↓ " + sc.collectLabel) : "✕ NO FUNDS DISBURSED";
    if (atmCSlot) atmCSlot.textContent = isOk ? sc.slotLabel : "SESSION CLOSED";
    if (atmCReady) atmCReady.textContent = isOk ? (sc.payment ? "PAYMENT COMPLETE" : "COLLECTION READY") : "SESSION CLOSED";
    if (state.selectedService === "transfer" && isOk) {
      rTitle.textContent = "Transfer approved";
      rSub.textContent = "Simulated transfer complete.";
      atmCTitle.textContent = "Verified. Transfer complete.";
      atmCCollect.textContent = "TRANSFER COMPLETE";
      atmCSlot.textContent = "SESSION CLOSED";
      atmCReady.textContent = "TRANSFER COMPLETE";
    }
  }

  function renderZkInspector() {
    const constraintBox = document.getElementById("zk-constraints-list");
    const privBox = document.getElementById("zk-private-payload");
    const pubBox = document.getElementById("zk-public-payload");
    const metaBadge = document.getElementById("zk-meta-badge");
    if (!constraintBox || !privBox || !pubBox || !metaBadge) return;

    if (!state.lastProof) {
      metaBadge.textContent = "Awaiting proof";
      metaBadge.className = "badge badge-plum";
      constraintBox.innerHTML = [
        ["Auth_Local_Constraint", "SHA256(localAuthToken || salt) == authCommitment"],
        ["Solvency_Range_Constraint", "privateBalance - txAmount >= 0 (range proof)"],
        ["Nullifier_Freshness_Constraint", "nullifierHash ∉ SpentNullifierSet"]
      ].map(function (c) {
        return (
          '<div class="constraint-row">' +
            '<div class="constraint-meta"><span class="constraint-name">' + c[0] + '</span><span class="constraint-expr">' + c[1] + '</span></div>' +
            '<span class="badge badge-plum">PENDING</span>' +
          '</div>'
        );
      }).join("");

      privBox.textContent = JSON.stringify({
        auth_method: state.authMethod,
        sensor_type: state.authMethod === "fingerprint" ? state.sensorType : "fallback",
        wallet_balance_usd: state.walletBalance,
        secret_storage: "Secure Enclave / TEE (local)"
      }, null, 2);

      pubBox.textContent = JSON.stringify({
        status: "Not yet sent to the ATM or POS",
        biometric_exposed: "NONE (0 bits)",
        pin_or_pattern_exposed: "NONE (0 bits)",
        balance_exposed: "NONE (0 bits)"
      }, null, 2);
      return;
    }

    const proof = state.lastProof;
    metaBadge.textContent = (proof.verified ? "VERIFIED" : "REJECTED") + " · " + proof.provingTimeMs + " ms · 192 B";
    metaBadge.className = "badge " + (proof.verified ? "badge-emerald" : "badge-coral");

    constraintBox.innerHTML = proof.constraints.map(function (c) {
      return (
        '<div class="constraint-row ' + (c.passed ? "is-pass" : "is-fail") + '">' +
          '<div class="constraint-meta"><span class="constraint-name">' + c.label + '</span><span class="constraint-expr">' + c.expression + ' — ' + c.detail + '</span></div>' +
          '<span class="badge ' + (c.passed ? "badge-emerald" : "badge-coral") + '">' + (c.passed ? "PASS" : "FAIL") + '</span>' +
        '</div>'
      );
    }).join("");

    privBox.textContent = JSON.stringify(proof.privateWitness, null, 2);
    pubBox.textContent = JSON.stringify(proof.publicPayload, null, 2);
  }

  function renderTelemetry() {
    const m = window.SonicZK.GestureEngine.getMetrics();
    const confEl = document.getElementById("tel-confidence");
    const latEl = document.getElementById("tel-latency");
    const gestEl = document.getElementById("tel-gesture");
    if (confEl) confEl.textContent = m.confidence.toFixed(1) + "%";
    if (latEl) latEl.textContent = state.authMethod === "fingerprint" ? "0 ms (TEE)" : (m.latencyMs + " ms");
    if (gestEl) gestEl.textContent = m.activeGesture;

    const eegBadge = document.getElementById("eeg-mode-badge");
    const eegVal = document.getElementById("eeg-load-value");
    if (eegVal) eegVal.textContent = state.eegLoad + "%";
    if (eegBadge) {
      eegBadge.textContent = state.eegLoad > 75 ? "Short tones" : "Spatial audio and speech";
      eegBadge.className = "badge " + (state.eegLoad > 75 ? "badge-amber" : "badge-plum");
    }

    const walletEl = document.getElementById("private-wallet-balance");
    if (walletEl) walletEl.textContent = formatUSD(state.walletBalance);
    const ctxBal = document.getElementById("ctx-balance");
    if (ctxBal) ctxBal.textContent = formatUSD(state.walletBalance);
  }

  /* ----------------------------------------------------------------------
     Core Flow Transitions
     ---------------------------------------------------------------------- */
  function startNfcHandshake() {
    if (state.isProving) return;
    resetMenu();
    window.SonicZK.AudioEngine.unlock();
    state.autoDemoActive = false;
    const sc = getScenario();
    const txAmount = getTxAmount();
    state.activeChallenge = window.SonicZK.ZKProver.createChallenge(sc.merchantId, txAmount);
    state.gestureInput = [];
    state.clickerInput = [];
    state.lastProof = null;

    setDevices(3, "B");
    startSessionTimer();
    window.SonicZK.RadarView.pulseWaveform();
    window.SonicZK.AudioEngine.playNfcLock(guidance());
    notifyUser(guidance());
    appendEventLog("NFC", "Connection established. Phone screen 03 and ATM screen B are now in private mode.", "audio");
    renderSpatialMenu();
    renderAdaptiveAuthPanel();
    renderScenarioContext();
    renderZkInspector();
  }

  function setChecklistStep(idx, status) {
    const row = document.getElementById("m04-row-" + idx);
    if (!row) return;
    row.classList.remove("is-pass", "is-fail");
    const icon = row.querySelector(".m-zk-icon");
    if (status === "pass") { row.classList.add("is-pass"); if (icon) icon.textContent = "✓"; }
    else if (status === "fail") { row.classList.add("is-fail"); if (icon) icon.textContent = "✕"; }
    else { if (icon) icon.textContent = "·"; }
  }

  async function submitZkTransaction(overrideToken) {
    window.SonicZK.AudioEngine.unlock();
    if (state.isProving || state.lastProof) return;
    if (!state.activeChallenge) {
      startNfcHandshake();
      return;
    }
    if (getScenario().payment && state.activeDir !== "right") return cancelTransaction();
    if (state.scenarioId === "atm-withdraw" && state.menuPhase !== "amount") return confirmSpatialChoice();
    const session = state.activeChallenge;
    const sc = getScenario();
    const txAmount = getTxAmount();
    session.amount_usd = txAmount;
    const auth = getAuthMeta();
    let tokenToUse = overrideToken;
    if (!tokenToUse) {
      if (state.authMethod === "fingerprint") tokenToUse = auth.secretToken;
      else if (state.authMethod === "gesture") tokenToUse = state.gestureInput.join("-");
      else tokenToUse = state.clickerInput.join("-");
    }

    state.isProving = true;
    stopSessionTimer();
    setDevices(4, "B");
    setChecklistStep(1, "pending");
    setChecklistStep(2, "pending");
    setChecklistStep(3, "pending");
    const pFill = document.getElementById("m04-progress-fill");
    const pTxt = document.getElementById("m04-progress-text");
    if (pFill) pFill.style.width = "33%";
    if (pTxt) pTxt.textContent = "01 / 03";

    window.SonicZK.GestureEngine.triggerVisual("double-pinch", "K");
    renderTelemetry();
    appendEventLog("ZK", "Generating a local zk-SNARK proof using " + auth.shortLabel + ".", "zk");

    await new Promise(function (r) { setTimeout(r, 240); });
    if (session !== state.activeChallenge) return;
    const gm = window.SonicZK.GestureEngine.getMetrics();
    const proof = await window.SonicZK.ZKProver.generateProof({
      authMethod: auth.id,
      sensorType: state.sensorType,
      authToken: tokenToUse,
      expectedToken: auth.secretToken,
      salt: window.SonicZK.DATA.DEFAULT_WALLET.salt,
      balance: state.walletBalance,
      amount: txAmount,
      merchantId: state.activeChallenge.merchant_id,
      nonce: state.activeChallenge.challenge_nonce,
      gestureConfidence: gm.confidence,
      eegFocus: 100 - state.eegLoad
    });

    if (session !== state.activeChallenge) return;
    setChecklistStep(1, proof.constraints[0].passed ? "pass" : "fail");
    if (pFill) pFill.style.width = "66%";
    if (pTxt) pTxt.textContent = "02 / 03";
    await new Promise(function (r) { setTimeout(r, 240); });
    if (session !== state.activeChallenge) return;

    setChecklistStep(2, proof.constraints[1].passed && proof.constraints[2].passed ? "pass" : "fail");
    if (pFill) pFill.style.width = "100%";
    if (pTxt) pTxt.textContent = "03 / 03";
    await new Promise(function (r) { setTimeout(r, 220); });
    if (session !== state.activeChallenge) return;

    setChecklistStep(3, proof.verified ? "pass" : "fail");
    await new Promise(function (r) { setTimeout(r, 200); });
    if (session !== state.activeChallenge) return;

    state.lastProof = proof;
    state.isProving = false;

    if (proof.verified) {
      state.walletBalance = Math.max(0, state.walletBalance - txAmount);
      window.SonicZK.AudioEngine.playZkVerified();
      window.SonicZK.GestureEngine.pulseHaptics("ALL");
      appendEventLog("ZK", "VERIFIED (" + proof.provingTimeMs + " ms, 192 B, simulated).", "zk");
    } else {
      const failedNames = proof.constraints.filter(function (c) { return !c.passed; }).map(function (c) { return c.label; });
      const errMsg = failedNames.includes("Auth_Local_Constraint")
        ? "Local verification failed (" + auth.shortLabel + " did not match)."
        : "Insufficient funds. Your balance stays private.";
      window.SonicZK.AudioEngine.playErrorBuzz(errMsg);
      appendEventLog("ZK", "REJECTED (" + failedNames.join(", ") + ").", "err");
    }

    state.auditLog.unshift({
      id: "TX-" + String(state.auditLog.length + 1).padStart(3, "0"),
      timestamp: new Date().toLocaleTimeString("en-US"),
      merchantId: state.activeChallenge.merchant_id,
      authMethod: auth.shortLabel,
      amount: txAmount,
      nullifierShort: shortNullifier(proof.nullifierHash),
      proofSizeBytes: proof.proofSizeBytes,
      provingTimeMs: proof.provingTimeMs,
      status: proof.verified ? "VERIFIED" : "REJECTED",
      exposed: "0 bits"
    });

    renderReceiptAndDispense();
    renderScenarioContext();
    renderZkInspector();
    renderTelemetry();
    renderAuditView();
    setDevices(5, "C");
    notifyUser(proof.verified ? "Simulated transaction approved." : "Transaction declined. Your balance is unchanged.");
  }

  async function runAutoDemo() {
    if (state.autoDemoActive || state.isProving) return;
    switchTab("simulasi");
    setPerspective("user");
    startNfcHandshake();
    const session = state.activeChallenge;
    state.autoDemoActive = true;
    const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
    await pause(900);
    if (session !== state.activeChallenge) return;
    if (getScenario().payment) {
      selectSpatialDirection("right");
    } else if (state.scenarioId === "atm-withdraw") {
      selectSpatialDirection("left");
      confirmSpatialChoice();
      await pause(800);
      if (session !== state.activeChallenge) return;
      selectSpatialDirection("center");
    }
    await pause(1000);
    if (session !== state.activeChallenge) return;
    await submitZkTransaction(getAuthMeta().secretToken);
    if (session !== state.activeChallenge) return;
    notifyUser("Demo complete. Check the result on your phone and in the ZK audit tab.");
    state.autoDemoActive = false;
  }

  function resetSimulation() {
    state.autoDemoActive = false;
    stopSessionTimer();
    state.isProving = false;
    resetMenu();
    window.SonicZK.AudioEngine.stopSpeech();
    state.gestureInput = [];
    state.clickerInput = [];
    state.activeChallenge = null;
    state.lastProof = null;
    setDevices(1, "A");
    renderSpatialMenu();
    renderAdaptiveAuthPanel();
    renderScenarioContext();
    renderReceiptAndDispense();
    renderZkInspector();
    renderTelemetry();
    const notice = document.getElementById("sim-guide-text");
    if (notice) notice.textContent = "Tap the NFC pad. " + guidance();
    appendEventLog("SYS", "Session reset to phone screen 01 and ATM screen A.", "audio");
  }

  /* ----------------------------------------------------------------------
     Demo 3D, Tutorial, Research & Audit Rendering
     ---------------------------------------------------------------------- */
  function updateScene3DCaption(stageNum) {
    const stages = window.SonicZK.DATA.SCENE3D_STAGES || [];
    const item = stages.find(function (s) { return s.stage === stageNum; }) || stages[0];
    if (!item) return;
    const titleEl = document.getElementById("scene3d-stage-title");
    const capEl = document.getElementById("scene3d-stage-caption");
    if (titleEl) titleEl.textContent = "Stage " + item.code + " — " + item.title;
    if (capEl) capEl.textContent = item.caption;
    document.querySelectorAll("[data-3d-stage]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(Number(btn.getAttribute("data-3d-stage")) === stageNum));
    });
  }

  function renderScene3DControls() {
    const stageBar = document.getElementById("scene3d-stage-bar");
    if (!stageBar) return;
    stageBar.innerHTML = window.SonicZK.DATA.SCENE3D_STAGES.map(function (s) {
      return (
        '<button type="button" class="stage3d-btn" data-3d-stage="' + s.stage + '" aria-pressed="' + String(s.stage === 1) + '">' +
          '<span class="stage3d-code">' + s.code + '</span>' +
          '<span class="stage3d-name">' + s.title + '</span>' +
        '</button>'
      );
    }).join("");

    stageBar.querySelectorAll("[data-3d-stage]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ensureScene3D();
        const s = Number(btn.getAttribute("data-3d-stage"));
        window.SonicZK.Scene3D.setStage(s);
        window.SonicZK.Scene3D.setPlaying(true);
        const playBtn = document.getElementById("btn-3d-play");
        if (playBtn) { playBtn.setAttribute("aria-pressed", "true"); playBtn.textContent = "Pause animation"; }
      });
    });
  }

  function handleTutorialAction(key) {
    if (key === "open-prefs") { switchTab("simulasi"); setDevices(2, "A"); }
    else if (key === "start-nfc") { switchTab("simulasi"); startNfcHandshake(); }
    else if (key === "bystander-mode") { switchTab("simulasi"); setPerspective("bystander"); }
    else if (key === "auto-demo") { runAutoDemo(); }
    else if (key === "insufficient-test") {
      resetSimulation();
      state.scenarioId = "insufficient-balance";
      const sel = document.getElementById("scenario-select");
      if (sel) sel.value = state.scenarioId;
      switchTab("simulasi");
      startNfcHandshake();
      submitZkTransaction(getAuthMeta().secretToken);
    }
  }

  function renderTutorialView() {
    const grid = document.getElementById("tutorial-steps-grid");
    if (!grid) return;
    grid.innerHTML = window.SonicZK.DATA.TUTORIAL_STEPS.map(function (step) {
      return (
        '<article class="tutorial-card">' +
          '<div class="tutorial-card-head"><span class="tutorial-num">STEP ' + step.num + '</span><h3 class="tutorial-title">' + step.title + '</h3></div>' +
          '<dl class="tutorial-dl">' +
            '<div><dt>Goal</dt><dd>' + step.goal + '</dd></div>' +
            '<div><dt>Steps</dt><dd>' + step.action + '</dd></div>' +
            '<div><dt>What this demonstrates</dt><dd>' + step.proof + '</dd></div>' +
          '</dl>' +
          '<button type="button" class="btn btn-sm btn-plum tutorial-cta" data-tutorial-action="' + step.actionKey + '">' + step.ctaLabel + '</button>' +
        '</article>'
      );
    }).join("");

    grid.querySelectorAll("[data-tutorial-action]").forEach(function (btn) {
      btn.addEventListener("click", function () { handleTutorialAction(btn.getAttribute("data-tutorial-action")); });
    });
  }

  function renderResearchView() {
    const gapBody = document.getElementById("research-gap-tbody");
    if (gapBody) {
      gapBody.innerHTML = window.SonicZK.DATA.RESEARCH_GAP.map(function (row, idx) {
        const hi = idx === window.SonicZK.DATA.RESEARCH_GAP.length - 1;
        return (
          '<tr style="' + (hi ? 'background:var(--bg-surface-blush);font-weight:700' : '') + '">' +
            '<td>' + row.system + '</td><td>' + row.approach + '</td><td>' + row.tactileFree + '</td>' +
            '<td>' + row.noAudioLeak + '</td><td>' + row.zeroKnowledge + '</td><td>' + row.publicPos + '</td>' +
          '</tr>'
        );
      }).join("");
    }

    const sensorBody = document.getElementById("sensor-comparison-tbody");
    if (sensorBody) {
      sensorBody.innerHTML = window.SonicZK.DATA.SENSOR_COMPARISON.map(function (row) {
        return (
          '<tr><td><strong>' + row.sensor + '</strong></td><td>' + row.principle + '</td>' +
          '<td>' + row.wetFinger + '</td><td>' + row.spoofing + '</td><td>' + row.fit + '</td></tr>'
        );
      }).join("");
    }

    const bciBody = document.getElementById("bci-comparison-tbody");
    if (bciBody) {
      bciBody.innerHTML = window.SonicZK.DATA.BCI_COMPARISON.map(function (row) {
        return (
          '<tr><td><strong>' + row.aspect + '</strong></td>' +
          '<td style="color:var(--text-secondary)">' + row.invasive + '</td>' +
          '<td style="color:var(--accent-emerald);font-weight:600">' + row.sonicZk + '</td></tr>'
        );
      }).join("");
    }

    const citGrid = document.getElementById("citations-grid");
    if (citGrid) {
      citGrid.innerHTML = window.SonicZK.DATA.CITATIONS.map(function (c) {
        return (
          '<article class="citation-card">' +
            '<span class="citation-meta">' + c.venue + '</span>' +
            '<h3 class="citation-title">' + c.title + '</h3>' +
            '<div style="font-size:0.78rem;color:var(--text-muted)">' + c.authors + '</div>' +
            '<p class="citation-body">' + c.summary + '</p>' +
            '<a href="' + c.url + '" target="_blank" rel="noopener noreferrer" style="font-size:0.8rem;font-weight:700;margin-top:0.2rem">View source →</a>' +
          '</article>'
        );
      }).join("");
    }
  }

  function renderAuditView() {
    const total = state.auditLog.length;
    const verifiedCount = state.auditLog.filter(function (a) { return a.status === "VERIFIED"; }).length;
    const elTotal = document.getElementById("audit-total");
    const elVer = document.getElementById("audit-verified");
    const elRej = document.getElementById("audit-rejected");
    if (elTotal) elTotal.textContent = String(total);
    if (elVer) elVer.textContent = String(verifiedCount);
    if (elRej) elRej.textContent = String(total - verifiedCount);

    const tbody = document.getElementById("audit-ledger-tbody");
    const empty = document.getElementById("audit-empty");
    if (!tbody || !empty) return;
    if (total === 0) { tbody.innerHTML = ""; empty.style.display = "block"; return; }
    empty.style.display = "none";
    tbody.innerHTML = state.auditLog.map(function (row) {
      const badgeCls = row.status === "VERIFIED" ? "badge-emerald" : "badge-coral";
      return (
        '<tr>' +
          '<td class="mono">' + row.id + '</td>' +
          '<td class="mono">' + row.timestamp + '</td>' +
          '<td class="mono">' + row.merchantId + '</td>' +
          '<td>' + row.authMethod + '</td>' +
          '<td class="mono">' + formatUSD(row.amount) + '</td>' +
          '<td class="mono">' + row.nullifierShort + '</td>' +
          '<td class="mono">' + row.proofSizeBytes + ' B / ' + row.provingTimeMs + ' ms</td>' +
          '<td><span class="badge ' + badgeCls + '">' + row.status + '</span></td>' +
          '<td class="mono" style="color:var(--accent-emerald);font-weight:700">' + row.exposed + '</td>' +
        '</tr>'
      );
    }).join("");
  }

  function exportAuditJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      protocol: "SONIC-ZK Early Concept Audit Export",
      privacyGuarantee: "Zero biometrics, zero gesture patterns, zero account balances.",
      records: state.auditLog
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sonic-zk-audit-ledger.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function pushGestureStep(token) {
    window.SonicZK.AudioEngine.unlock();
    window.SonicZK.GestureEngine.triggerVisual(token, token === "left" ? "L" : (token === "right" ? "R" : "C"));
    window.SonicZK.AudioEngine.playPinchClick(token === "left" ? -0.7 : (token === "right" ? 0.7 : 0), token === "pinch" ? 640 : 500);
    if (state.authMethod === "gesture") {
      if (state.gestureInput.length >= 3) state.gestureInput = [];
      state.gestureInput.push(token);
      renderAdaptiveAuthPanel();
      appendEventLog("GESTURE", "Gesture received (" + state.gestureInput.length + "/3).", "audio");
    } else {
      if (token === "left" || token === "center" || token === "right") selectSpatialDirection(token);
      else if (token === "pinch") confirmSpatialChoice();
    }
    renderTelemetry();
  }

  function pushClickerStep(kind) {
    window.SonicZK.AudioEngine.unlock();
    window.SonicZK.AudioEngine.playClickerTone(kind);
    window.SonicZK.GestureEngine.pulseHaptics(kind === "L" ? "L" : "R");
    if (state.clickerInput.length >= 3) state.clickerInput = [];
    state.clickerInput.push(kind);
    renderAdaptiveAuthPanel();
    appendEventLog("CLICKER", "Button press received (" + state.clickerInput.length + "/3).", "audio");
  }

  function init() {
    const sel = document.getElementById("scenario-select");
    if (sel) {
      sel.innerHTML = window.SonicZK.DATA.SCENARIOS.map(function (s) {
        const cost = s.id === "atm-withdraw" ? "" : " (" + formatUSD(s.amount) + ")";
        return '<option value="' + s.id + '">' + s.label + cost + '</option>';
      }).join("");
      sel.value = state.scenarioId;
      sel.addEventListener("change", function () {
        state.scenarioId = sel.value;
        resetSimulation();
      });
    }

    document.querySelectorAll(".nav-tab").forEach(function (btn) {
      btn.addEventListener("click", function () { switchTab(btn.getAttribute("data-tab")); });
    });
    document.querySelectorAll("[data-goto-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () { switchTab(btn.getAttribute("data-goto-tab")); });
    });

    document.querySelectorAll("[data-jump-mobile]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const num = Number(btn.getAttribute("data-jump-mobile"));
        const atmMap = { 1: "A", 2: "A", 3: "B", 4: "B", 5: "C" };
        if (state.isProving) return;
        if (num === 3) return startNfcHandshake();
        if (num === 1 || num === 2) resetSimulation();
        if (num >= 4 && !state.lastProof) return notifyUser("Complete verification to see the result.");
        stopSessionTimer();
        if (num === 5) renderReceiptAndDispense();
        setDevices(num, atmMap[num] || state.atmScreen);
      });
    });
    document.querySelectorAll("[data-jump-atm]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const code = btn.getAttribute("data-jump-atm");
        if (state.isProving) return;
        if (code === "C" && !state.lastProof) return notifyUser("No verification result yet.");
        if (code === "A") return resetSimulation();
        if (code === "B") return startNfcHandshake();
        if (code === "C") renderReceiptAndDispense();
        setDevices(state.mobileScreen, code);
      });
    });

    ["btn-mobile-nfc-pad", "btn-atm-nfc-pad"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", startNfcHandshake);
    });
    const btnAutoDemo = document.getElementById("btn-auto-demo");
    if (btnAutoDemo) btnAutoDemo.addEventListener("click", runAutoDemo);

    const btnTestAudio = document.getElementById("btn-m01-test-audio");
    if (btnTestAudio) {
      btnTestAudio.addEventListener("click", function () {
        window.SonicZK.AudioEngine.unlock();
        window.SonicZK.AudioEngine.playSpatialSweep();
        appendEventLog("AUDIO", "Testing left, center and right audio cues.", "audio");
      });
    }
    const btnOpenPrefs = document.getElementById("btn-open-prefs");
    if (btnOpenPrefs) btnOpenPrefs.addEventListener("click", function () { setDevices(2, state.atmScreen); });

    document.querySelectorAll(".m-auth-row").forEach(function (row) {
      row.addEventListener("click", function () {
        state.authMethod = row.getAttribute("data-auth");
        state.gestureInput = [];
        state.clickerInput = [];
        renderPreferencesUI();
        appendEventLog("PREF", "Authentication method · " + getAuthMeta().shortLabel + ".", "audio");
      });
    });
    document.querySelectorAll(".m-dir-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.spatialDirection = btn.getAttribute("data-dir");
        window.SonicZK.AudioEngine.unlock();
        window.SonicZK.AudioEngine.playDirectionCue(state.spatialDirection);
        renderPreferencesUI();
        selectSpatialDirection(state.spatialDirection);
      });
    });
    const btnBle = document.getElementById("btn-ble-toggle");
    if (btnBle) {
      btnBle.addEventListener("click", function () {
        state.bleFallback = !state.bleFallback;
        renderPreferencesUI();
      });
    }
    const btnSavePrefs = document.getElementById("btn-m02-save");
    if (btnSavePrefs) {
      btnSavePrefs.addEventListener("click", function () {
        window.SonicZK.AudioEngine.unlock();
        window.SonicZK.AudioEngine.playPinchClick(0, 620);
        appendEventLog("PREF", "Preferences saved (" + getAuthMeta().shortLabel + ").", "zk");
        setDevices(1, "A");
      });
    }

    const btnM03Auth = document.getElementById("btn-m03-authorize");
    if (btnM03Auth) btnM03Auth.addEventListener("click", authorizePhone);
    const btnM03Cancel = document.getElementById("btn-m03-cancel");
    if (btnM03Cancel) btnM03Cancel.addEventListener("click", cancelTransaction);
    const btnM05Done = document.getElementById("btn-m05-done");
    if (btnM05Done) btnM05Done.addEventListener("click", resetSimulation);

    // Spatial menu confirm / back buttons
    const btnConfirmChoice = document.getElementById("btn-spatial-confirm");
    if (btnConfirmChoice) btnConfirmChoice.addEventListener("click", confirmSpatialChoice);
    const btnSpatialBack = document.getElementById("btn-spatial-back");
    if (btnSpatialBack) {
      btnSpatialBack.addEventListener("click", function () {
        if (getScenario().payment || state.isProving || state.lastProof) return;
        resetMenu();
        renderSpatialMenu();
      });
    }

    document.querySelectorAll("[data-remote]").forEach(btn => {
      btn.addEventListener("click", () => {
        window.SonicZK.AudioEngine.playClickerTone("S");
        selectSpatialDirection(btn.dataset.remote);
      });
    });
    document.getElementById("remote-confirm").addEventListener("click", confirmSpatialChoice);

    // Adaptive Auth Controls (Fingerprint / Gesture / Clicker)
    document.querySelectorAll("[data-sensor-type]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.sensorType = btn.getAttribute("data-sensor-type");
        window.SonicZK.AudioEngine.unlock();
        window.SonicZK.AudioEngine.playFingerprintScan(state.sensorType);
        renderAdaptiveAuthPanel();
        renderZkInspector();
        appendEventLog("SENSOR", "Fingerprint sensor · " + state.sensorType.toUpperCase() + ".", "audio");
      });
    });
    const btnFpOk = document.getElementById("btn-fp-verify");
    if (btnFpOk) {
      btnFpOk.addEventListener("click", function () {
        window.SonicZK.AudioEngine.unlock();
        window.SonicZK.AudioEngine.playFingerprintScan(state.sensorType);
        submitZkTransaction("BIO-FINGERPRINT-LOCAL-OK");
      });
    }
    const btnFpFail = document.getElementById("btn-fp-fail");
    if (btnFpFail) {
      btnFpFail.addEventListener("click", function () {
        window.SonicZK.AudioEngine.unlock();
        submitZkTransaction("BIO-MISMATCH");
      });
    }

    document.querySelectorAll("[data-pattern-step]").forEach(function (btn) {
      btn.addEventListener("click", function () { pushGestureStep(btn.getAttribute("data-pattern-step")); });
    });
    const btnPatAuto = document.getElementById("btn-pattern-auto");
    if (btnPatAuto) {
      btnPatAuto.addEventListener("click", function () {
        state.gestureInput = window.SonicZK.DATA.GESTURE_SECRET_PATTERN.slice();
        renderAdaptiveAuthPanel();
        submitZkTransaction(state.gestureInput.join("-"));
      });
    }
    const btnPatReset = document.getElementById("btn-pattern-reset");
    if (btnPatReset) btnPatReset.addEventListener("click", function () { state.gestureInput = []; renderAdaptiveAuthPanel(); });
    const btnPatSend = document.getElementById("btn-pattern-submit");
    if (btnPatSend) btnPatSend.addEventListener("click", function () { submitZkTransaction(); });

    document.querySelectorAll("[data-clicker-btn]").forEach(function (btn) {
      btn.addEventListener("click", function () { pushClickerStep(btn.getAttribute("data-clicker-btn")); });
    });
    const btnClkAuto = document.getElementById("btn-clicker-auto");
    if (btnClkAuto) {
      btnClkAuto.addEventListener("click", function () {
        state.clickerInput = window.SonicZK.DATA.CLICKER_SECRET_SEQUENCE.slice();
        renderAdaptiveAuthPanel();
        submitZkTransaction(state.clickerInput.join("-"));
      });
    }
    const btnClkReset = document.getElementById("btn-clicker-reset");
    if (btnClkReset) btnClkReset.addEventListener("click", function () { state.clickerInput = []; renderAdaptiveAuthPanel(); });
    const btnClkSend = document.getElementById("btn-clicker-submit");
    if (btnClkSend) btnClkSend.addEventListener("click", function () { submitZkTransaction(); });

    // Topbar toggles & controls
    const btnAudio = document.getElementById("btn-toggle-audio");
    if (btnAudio) {
      btnAudio.addEventListener("click", function () {
        const next = !window.SonicZK.AudioEngine.isEnabled();
        window.SonicZK.AudioEngine.setEnabled(next);
        btnAudio.setAttribute("aria-pressed", String(next));
        btnAudio.textContent = next ? "3D audio on" : "3D audio off";
        if (next) window.SonicZK.AudioEngine.playSpatialSweep();
      });
    }
    const btnContrast = document.getElementById("btn-toggle-contrast");
    if (btnContrast) {
      btnContrast.addEventListener("click", function () {
        state.highContrast = !state.highContrast;
        document.documentElement.setAttribute("data-theme", state.highContrast ? "high-contrast" : "");
        btnContrast.setAttribute("aria-pressed", String(state.highContrast));
        btnContrast.textContent = state.highContrast ? "High contrast on" : "High contrast";
      });
    }
    document.querySelectorAll("[data-perspective]").forEach(function (btn) {
      btn.addEventListener("click", function () { setPerspective(btn.getAttribute("data-perspective")); });
    });
    const btnEyesFree = document.getElementById("btn-eyes-free");
    if (btnEyesFree) {
      btnEyesFree.addEventListener("click", function () {
        state.eyesFree = !state.eyesFree;
        btnEyesFree.setAttribute("aria-pressed", String(state.eyesFree));
        btnEyesFree.textContent = state.eyesFree ? "Audio mode on" : "Audio mode";
        const simPanel = document.getElementById("panel-simulasi");
        if (simPanel) simPanel.classList.toggle("eyes-free-active", state.eyesFree);
        window.SonicZK.RadarView.setState({ eyesFree: state.eyesFree });
      });
    }
    const eegSlider = document.getElementById("eeg-load-slider");
    if (eegSlider) {
      eegSlider.addEventListener("input", function () {
        state.eegLoad = Number(eegSlider.value);
        window.SonicZK.AudioEngine.setEegLoad(state.eegLoad);
        renderTelemetry();
      });
    }
    const btnReset = document.getElementById("btn-sim-reset");
    if (btnReset) btnReset.addEventListener("click", resetSimulation);
    const btnRestoreBal = document.getElementById("btn-restore-balance");
    if (btnRestoreBal) {
      btnRestoreBal.addEventListener("click", function () {
        if (state.isProving) return;
        state.walletBalance = window.SonicZK.DATA.DEFAULT_WALLET.privateBalance;
        window.SonicZK.ZKProver.resetNullifiers();
        appendEventLog("WALLET", "Simulated balance restored to $125.", "zk");
        renderTelemetry();
        renderZkInspector();
      });
    }

    // Demo 3D controls
    document.getElementById("jump-practice").addEventListener("click", () => {
      const id = window.SonicZK.DATA.SCENARIOS.indexOf(getScenario());
      window.SonicZK.Scene3D?.startMission(id > 2 ? 0 : id);
    });
    const btn3dPlay = document.getElementById("btn-3d-play");
    if (btn3dPlay) {
      btn3dPlay.addEventListener("click", function () {
        ensureScene3D();
        const next = !window.SonicZK.Scene3D.isPlaying();
        window.SonicZK.Scene3D.setPlaying(next);
        btn3dPlay.setAttribute("aria-pressed", String(next));
        btn3dPlay.textContent = next ? "Pause animation" : "Play animation";
      });
    }
    const btn3dSpeed = document.getElementById("btn-3d-speed");
    if (btn3dSpeed) {
      btn3dSpeed.addEventListener("click", function () {
        ensureScene3D();
        const slow = btn3dSpeed.getAttribute("aria-pressed") !== "true";
        btn3dSpeed.setAttribute("aria-pressed", String(slow));
        btn3dSpeed.textContent = slow ? "Speed 0.5×" : "Speed 1×";
        if (window.SonicZK.Scene3D.setSpeed) window.SonicZK.Scene3D.setSpeed(slow ? 0.5 : 1.0);
      });
    }
    const btn3dLabels = document.getElementById("btn-3d-labels");
    if (btn3dLabels) {
      btn3dLabels.addEventListener("click", function () {
        ensureScene3D();
        const next = btn3dLabels.getAttribute("aria-pressed") !== "true";
        btn3dLabels.setAttribute("aria-pressed", String(next));
        btn3dLabels.textContent = next ? "Labels on" : "Labels off";
        window.SonicZK.Scene3D.setShowLabels(next);
      });
    }
    const btn3dExport = document.getElementById("btn-3d-export");
    if (btn3dExport) btn3dExport.addEventListener("click", function () { ensureScene3D(); window.SonicZK.Scene3D.exportPng(); });
    const btn3dZoomIn = document.getElementById("btn-3d-zoom-in");
    if (btn3dZoomIn) btn3dZoomIn.addEventListener("click", function () { ensureScene3D(); window.SonicZK.Scene3D.zoomBy(-0.55); });
    const btn3dZoomOut = document.getElementById("btn-3d-zoom-out");
    if (btn3dZoomOut) btn3dZoomOut.addEventListener("click", function () { ensureScene3D(); window.SonicZK.Scene3D.zoomBy(0.55); });

    document.querySelectorAll("[data-3d-cam]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ensureScene3D();
        const preset = btn.getAttribute("data-3d-cam");
        window.SonicZK.Scene3D.setCamera(preset);
        document.querySelectorAll("[data-3d-cam]").forEach(function (b) {
          b.setAttribute("aria-pressed", String(b.getAttribute("data-3d-cam") === preset));
        });
      });
    });

    const btnExport = document.getElementById("btn-export-audit");
    if (btnExport) btnExport.addEventListener("click", exportAuditJson);
    const btnClearAudit = document.getElementById("btn-clear-audit");
    if (btnClearAudit) btnClearAudit.addEventListener("click", function () { state.auditLog = []; renderAuditView(); });

    // Keyboard support inside Simulator
    document.addEventListener("keydown", function (e) {
      if (state.activeTab !== "simulasi") return;
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.key === "Escape" && state.activeChallenge && !state.lastProof) return cancelTransaction();
      if (e.repeat && (e.key === "Enter" || e.key === " ")) return e.preventDefault();
      if (e.key === "ArrowLeft") { e.preventDefault(); selectSpatialDirection("left"); }
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); selectSpatialDirection("center"); }
      else if (e.key === "ArrowRight") { e.preventDefault(); selectSpatialDirection("right"); }
      else if (e.key === " " && (tag !== "BUTTON" || e.target.dataset.spatialDir === state.activeDir)) { e.preventDefault(); confirmSpatialChoice(); }
      else if (e.key === "Enter" && (tag !== "BUTTON" || e.target.dataset.spatialDir === state.activeDir)) { e.preventDefault(); authorizePhone(); }
    });

    // Init Modules
    window.SonicZK.ArchitectureView.init();
    window.SonicZK.RadarView.init("radar-canvas", selectSpatialDirection);
    window.SonicZK.RadarView.initWaveform("session-waveform-canvas");
    window.SonicZK.GestureEngine.init("gesture-canvas", pushGestureStep);
    renderScene3DControls();

    // Scene3D loads asynchronously as an ES module
    if (window.SonicZK.Scene3D && typeof window.SonicZK.Scene3D.init === "function") {
      if (state.activeTab === "demo3d") ensureScene3D();
    } else {
      window.addEventListener("soniczk:scene3d-ready", function () {
        if (state.activeTab === "demo3d") ensureScene3D();
      });
    }

    window.addEventListener("resize", function () {
      window.SonicZK.RadarView.resize();
      window.SonicZK.GestureEngine.resize();
      if (state.scene3dInited && window.SonicZK.Scene3D) window.SonicZK.Scene3D.resize();
    });

    renderTutorialView();
    renderPreferencesUI();
    renderSpatialMenu();
    renderReceiptAndDispense();
    renderResearchView();
    renderZkInspector();
    renderTelemetry();
    renderAuditView();
    setDevices(1, "A");
    appendEventLog("SYS", "Ready. Three-way spatial menu and adaptive authentication are available.", "audio");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
