/* ==========================================================================
   SONIC-ZK Real WebGL PBR 3D Demonstration (Three.js v0.170.0 + Tripo 3D)
   Uses realistic Tripo-generated & Mixamo-rigged 3D assets with 7 skeletal
   practice animation clips baked in Blender 5.1 (THREE.AnimationMixer):
   - assets/models/user-human.glb       (7 clips: 01_Ready .. 07_Complete)
   - assets/models/bystander-human.glb  (2 clips: Bystander_Idle / Peek)
   - assets/models/atm-kiosk.glb        (Tripo flat-glass ATM + plinth)
   - assets/models/smart-glasses.glb    (Precision Bone-Conduction Eyewear)
   - assets/models/smartphone.glb       (Companion Smartphone)
   - assets/models/scene-anchors.json   (Measured millimeter world anchors)
   ========================================================================== */

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

window.SonicZK = window.SonicZK || {};

(function () {
  "use strict";

  const TOTAL_STAGES = 7;
  const USER_CLIP_NAMES = [
    "01_Ready",
    "02_NFC_Tap",
    "03_Spatial_Menu",
    "04_Nominal_Select",
    "05_Local_Auth_ZKP",
    "06_Cash_Dispense",
    "07_Complete"
  ];

  let canvas = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let controls = null;
  let pmrem = null;
  let clock = new THREE.Clock();
  let overlayLayer = null;
  let progressFill = null;

  let width = 920;
  let height = 470;
  let stage = 1;
  let activeDir = "left";
  let isPlaying = true;
  let playbackSpeed = 1.0;
  let showLabels = true;
  let stageElapsed = 0;
  let onStageChangeCb = null;
  let rafId = null;
  let assetsReady = false;

  let anchors = {
    userPos: [-0.30, 0.0, 0.0],
    userRotY: 0.0,
    bystanderPos: [-1.18, 0.0, -0.62],
    bystanderRotY: -0.30,
    atmPos: [0.44, 0.0, 0.0],
    atmRotY: Math.PI,
    nfcPadWorld: [0.136, 0.900, 0.0],
    cashSlotWorld: [0.261, 0.937, 0.0],
    cashOutWorld: [0.096, 0.932, 0.0],
    atmScreenCenterWorld: [0.431, 1.510, 0.0],
    whiteCanePos: [0.36, 0.0, 0.44],
    whiteCaneRotEuler: [-0.0908, 0.0, -0.0611],
    cashGrabNormTime: 0.52,
    cashSlideEndNormTime: 0.42
  };

  /* Camera presets centered on the realistic Tripo ATM interaction */
  const CAM_PRESETS = {
    iso:       { pos: new THREE.Vector3(-0.62, 1.92, 3.68), target: new THREE.Vector3(-0.14, 1.08, -0.06) },
    side:      { pos: new THREE.Vector3(-0.04, 1.38, 3.30), target: new THREE.Vector3(-0.06, 1.12, 0.0) },
    user:      { pos: new THREE.Vector3(-1.32, 1.66, 0.96), target: new THREE.Vector3(0.42, 1.28, 0.0) },
    bystander: { pos: new THREE.Vector3(-2.12, 1.72, -1.62), target: new THREE.Vector3(0.08, 1.12, 0.0) }
  };

  let camLerpTarget = null;

  /* Actors, Mixers & Props */
  let userActor = null;
  let bystanderActor = null;
  let atmGroup = null;
  let atmScreenMesh = null;
  let phoneScreenMesh = null;
  let glassesObj = null;
  let phoneObj = null;
  let whiteCaneObj = null;
  let clickerObj = null;
  let distLineObj = null;
  let nfcPulseRing = null;
  let earWavesLeft = [];
  let earWavesRight = [];
  let menuCardGroup = null;
  let menuCards = [];
  let fovCone = null;
  let zkOrb = null;
  let zkArcLine = null;
  let zkCurve = null;
  let banknoteGroup = null;
  let calloutEls = [];

  let atmTextures = {};
  let phoneTextures = {};

  const _tmpV1 = new THREE.Vector3();
  const _tmpV2 = new THREE.Vector3();
  const _tmpQ1 = new THREE.Quaternion();
  const _tmpQ2 = new THREE.Quaternion();

  /* ----------------------------------------------------------------------
     CanvasTextures (Figma Screen A/B/C & Mobile Companion)
     ---------------------------------------------------------------------- */
  function makeAtmTexture(mode) {
    const c = document.createElement("canvas");
    c.width = 640; c.height = 512;
    const g = c.getContext("2d");

    if (mode === "A") {
      g.fillStyle = "#F7F3EE"; g.fillRect(0, 0, 640, 512);
      g.fillStyle = "#4E3342"; g.fillRect(0, 0, 640, 72);
      g.fillStyle = "#F7F3EE"; g.font = "700 20px ui-monospace, Consolas, monospace";
      g.fillText("ATM-SMD-04 · SONIC-ZK ENABLED", 32, 44);
      g.fillStyle = "#84777C"; g.font = "700 16px ui-monospace, Consolas, monospace";
      g.fillText("SCREEN A / READY", 40, 144);
      g.fillStyle = "#1F181B"; g.font = "800 54px Inter, sans-serif";
      g.fillText("Tap Smartphone", 40, 214);
      g.fillText("to Begin", 40, 276);
      g.fillStyle = "#685D62"; g.font = "500 21px Inter, sans-serif";
      g.fillText("Continue privately on your eyewear.", 40, 332);
      g.fillStyle = "#EAE2D8"; g.fillRect(430, 134, 172, 230);
      g.strokeStyle = "#4E3342"; g.lineWidth = 4; g.strokeRect(466, 180, 100, 122);
      g.fillStyle = "#4E3342"; g.font = "700 14px ui-monospace, Consolas, monospace";
      g.fillText("NFC PAD 01", 470, 340);
    } else if (mode === "B") {
      g.fillStyle = "#121112"; g.fillRect(0, 0, 640, 512);
      g.strokeStyle = "#342E31"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(32, 74); g.lineTo(608, 74); g.stroke();
      g.fillStyle = "#9F969A"; g.font = "700 18px ui-monospace, Consolas, monospace";
      g.fillText("ATM-SMD-04 · PRIVACY MODE", 32, 48);
      g.strokeStyle = "#967486"; g.lineWidth = 4;
      g.strokeRect(56, 152, 160, 180);
      g.strokeRect(102, 224, 68, 56);
      g.beginPath(); g.arc(136, 224, 20, Math.PI, 0); g.stroke();
      g.fillStyle = "#9F969A"; g.font = "700 15px ui-monospace, Consolas, monospace";
      g.fillText("SCREEN B / PRIVACY", 254, 182);
      g.fillStyle = "#F3EEF0"; g.font = "800 46px Inter, sans-serif";
      g.fillText("Continue on", 254, 240);
      g.fillText("your device.", 254, 294);
      g.fillStyle = "#9F969A"; g.font = "500 18px Inter, sans-serif";
      g.fillText("Terminal input disabled.", 254, 344);
    } else {
      g.fillStyle = "#F1E8ED"; g.fillRect(0, 0, 640, 512);
      g.strokeStyle = "#CAB8C2"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(32, 74); g.lineTo(608, 74); g.stroke();
      g.fillStyle = "#4E3342"; g.font = "700 18px ui-monospace, Consolas, monospace";
      g.fillText("ATM-SMD-04 · CASH DISPENSE", 32, 48);
      g.fillStyle = "#1F6E53"; g.font = "700 18px ui-monospace, Consolas, monospace";
      g.fillText("✓ SCREEN C / ZKP VERIFIED", 40, 162);
      g.fillStyle = "#4E3342"; g.font = "800 50px Inter, sans-serif";
      g.fillText("Verified. Take your", 40, 232);
      g.fillText("cash below.", 40, 292);
      g.fillStyle = "#3B2330"; g.fillRect(40, 356, 560, 44);
      g.fillStyle = "#121112"; g.fillRect(62, 376, 516, 6);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = false;
    return tex;
  }

  function makePhoneTexture(mode) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 512;
    const g = c.getContext("2d");
    const dark = mode === "dark";
    g.fillStyle = dark ? "#121112" : "#F7F3EE";
    g.fillRect(0, 0, 256, 512);
    g.fillStyle = dark ? "#F3EEF0" : "#4E3342";
    g.font = "700 22px ui-monospace, Consolas, monospace";
    g.fillText("SONIC-ZK", 24, 58);

    if (dark) {
      g.fillStyle = "#967486";
      for (let i = 0; i < 19; i++) {
        const h = 18 + Math.sin(i * 0.7) * 28 + 30;
        g.fillRect(26 + i * 11, 240 - h / 2, 6, h);
      }
      g.fillStyle = "#A83E2B"; g.fillRect(20, 420, 216, 58);
    } else if (mode === "auth") {
      g.fillStyle = "#4E3342";
      g.font = "800 24px Inter, sans-serif";
      g.fillText("Verify Local", 24, 150);
      g.strokeStyle = "#1F6E53"; g.lineWidth = 6;
      g.beginPath(); g.arc(128, 280, 52, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(128, 280, 32, 0.2, Math.PI * 1.8); g.stroke();
      g.fillStyle = "#1F6E53"; g.fillRect(20, 420, 216, 58);
    } else {
      g.fillStyle = "#EAE2D8"; g.fillRect(24, 150, 208, 170);
      g.fillStyle = "#4E3342"; g.fillRect(20, 420, 216, 58);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeMenuCardTexture(dirLabel, title, sub, active) {
    const c = document.createElement("canvas");
    c.width = 420; c.height = 220;
    const g = c.getContext("2d");
    g.fillStyle = active ? "#4E3342" : "#F7F3EE";
    g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = active ? "#E4C7D6" : "#4E3342";
    g.lineWidth = active ? 10 : 5;
    g.strokeRect(5, 5, c.width - 10, c.height - 10);
    g.fillStyle = active ? "#E4C7D6" : "#685D62";
    g.font = "700 26px ui-monospace, Consolas, monospace";
    g.fillText(dirLabel, 26, 56);
    g.fillStyle = active ? "#FFFFFF" : "#1F181B";
    g.font = "800 44px Inter, sans-serif";
    g.fillText(title, 26, 126);
    g.fillStyle = active ? "#EFEAE4" : "#685D62";
    g.font = "600 22px ui-monospace, Consolas, monospace";
    g.fillText(sub, 26, 174);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /* ----------------------------------------------------------------------
     Bone Lookup & Rigged Actor Builder (THREE.AnimationMixer)
     ---------------------------------------------------------------------- */
  function findBone(root, suffix) {
    const target = suffix.toLowerCase();
    let found = null;
    root.traverse(function (o) {
      if (found || !o.isBone) return;
      const n = o.name.toLowerCase();
      if (n === target || n.endsWith(":" + target) || n === "mixamorig" + target) {
        found = o;
      }
    });
    return found;
  }

  function setupActor(gltf, posArr, rotY) {
    const root = gltf.scene;
    root.position.set(posArr[0], posArr[1], posArr[2]);
    root.rotation.y = rotY;
    root.traverse(function (o) {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(function (m) {
          if (!m) return;
          if (m.roughness !== undefined) m.roughness = Math.max(0.35, m.roughness);
        });
      }
    });
    scene.add(root);
    root.updateMatrixWorld(true);

    const bones = {
      hips: findBone(root, "hips"),
      head: findBone(root, "head"),
      leftHand: findBone(root, "lefthand"),
      rightHand: findBone(root, "righthand"),
      rightIndex: findBone(root, "righthandindex1")
    };
    const restQInv = {};
    ["hips", "head", "leftHand", "rightHand"].forEach(function (k) {
      const q = new THREE.Quaternion();
      if (bones[k]) bones[k].getWorldQuaternion(q).invert();
      restQInv[k] = q;
    });

    const mixer = new THREE.AnimationMixer(root);
    const actions = {};
    (gltf.animations || []).forEach(function (clip) {
      const act = mixer.clipAction(clip);
      act.enabled = true;
      act.setLoop(THREE.LoopRepeat, Infinity);
      actions[clip.name] = act;
    });

    return {
      root: root,
      mixer: mixer,
      actions: actions,
      currentAction: null,
      currentName: null,
      bones: bones,
      restQInv: restQInv
    };
  }

  function crossFadeActor(actor, clipName, fadeSec, resetTime) {
    if (!actor || !actor.actions || !actor.actions[clipName]) return;
    const next = actor.actions[clipName];
    if (actor.currentAction === next) {
      if (resetTime) next.time = 0;
      return;
    }
    next.reset();
    next.setEffectiveTimeScale(1.0);
    next.setEffectiveWeight(1.0);
    next.play();
    if (actor.currentAction) {
      actor.currentAction.crossFadeTo(next, fadeSec, false);
    }
    actor.currentAction = next;
    actor.currentName = clipName;
  }

  /* ----------------------------------------------------------------------
     HTML Callout Overlay Layer
     ---------------------------------------------------------------------- */
  function createCalloutLayer() {
    const wrap = canvas.parentElement;
    if (!wrap) return;
    let layer = wrap.querySelector(".scene3d-overlay");
    if (!layer) {
      layer = document.createElement("div");
      layer.className = "scene3d-overlay";
      wrap.appendChild(layer);
    }
    overlayLayer = layer;
    progressFill = document.getElementById("scene3d-progress-fill");
  }

  function setCallouts(defs) {
    if (!overlayLayer) return;
    overlayLayer.innerHTML = "";
    calloutEls = defs.map(function (d) {
      const el = document.createElement("div");
      el.className = "scene3d-tag tone-" + (d.tone || "light");
      el.innerHTML = "<strong>" + d.title + "</strong><span>" + d.sub + "</span>";
      overlayLayer.appendChild(el);
      return { el: el, pos: d.pos };
    });
  }

  function updateCalloutPositions() {
    if (!overlayLayer || !camera) return;
    overlayLayer.style.display = showLabels ? "block" : "none";
    if (!showLabels) return;
    calloutEls.forEach(function (item) {
      const v = item.pos.clone().project(camera);
      if (v.z > 1 || v.z < -1) { item.el.style.opacity = "0"; return; }
      const x = Math.max(82, Math.min(width - 82, (v.x * 0.5 + 0.5) * width));
      const y = Math.max(30, Math.min(height - 34, (-v.y * 0.5 + 0.5) * height));
      item.el.style.opacity = "1";
      item.el.style.transform = "translate(-50%, -100%) translate(" + x.toFixed(1) + "px, " + y.toFixed(1) + "px)";
    });
  }

  function refreshStageCallouts() {
    const up = anchors.userPos;
    const bp = anchors.bystanderPos;
    const ap = anchors.atmPos;
    const nfc = anchors.nfcPadWorld;

    const defs = [
      { pos: new THREE.Vector3(bp[0] - 0.14, 1.84, bp[2]), title: "ORANG SEBELAH (1,0 m)", sub: "0 dB kebocoran audio", tone: "light" },
      { pos: new THREE.Vector3(up[0] - 0.26, 1.54, up[2] + 0.18), title: "BONE-CONDUCTION", sub: "Audio spasial privat", tone: "plum" }
    ];

    if (stage === 1) {
      defs.push({ pos: new THREE.Vector3(ap[0] + 0.08, 2.16, ap[2]), title: "ATM-SMD-04 · SCREEN A", sub: "Siap deteksi NFC", tone: "light" });
    } else if (stage === 2) {
      defs.push({ pos: new THREE.Vector3(nfc[0] + 0.06, 1.18, nfc[2]), title: "TAP NFC PAD", sub: "Layar ATM terkunci gelap", tone: "dark" });
      defs.push({ pos: new THREE.Vector3(ap[0] + 0.14, 2.16, ap[2]), title: "SCREEN B · PRIVACY", sub: "Input pindah ke perangkat", tone: "dark" });
    } else if (stage === 3) {
      defs.push({ pos: new THREE.Vector3(-0.22, 2.34, 0.0), title: "MENU SPASIAL 3 ARAH", sub: "Kiri / Tengah / Kanan", tone: "plum" });
      defs.push({ pos: new THREE.Vector3(ap[0] + 0.22, 2.18, ap[2]), title: "SCREEN B · PRIVACY", sub: "Layar publik gelap", tone: "dark" });
    } else if (stage === 4) {
      defs.push({ pos: new THREE.Vector3(-0.22, 2.34, 0.0), title: "PILIH NOMINAL PRIVAT", sub: "Double micro-pinch · Rp 500 rb", tone: "plum" });
    } else if (stage === 5) {
      defs.push({ pos: new THREE.Vector3(ap[0] + 0.18, 2.12, 0.0), title: "BUKTI zk-SNARK (192 B)", sub: "Sidik jari lokal · 0 bit dikirim", tone: "emerald" });
    } else if (stage === 6) {
      defs.push({ pos: new THREE.Vector3(ap[0] + 0.14, 2.16, ap[2]), title: "SCREEN C · VERIFIED", sub: "Uang keluar di slot dispenser", tone: "emerald" });
    } else {
      defs.push({ pos: new THREE.Vector3(ap[0] + 0.14, 2.18, ap[2]), title: "0 dB BOCOR · SELESAI", sub: "Bystander tidak melihat PIN", tone: "emerald" });
    }
    setCallouts(defs);
  }

  function updateMenuCards() {
    if (!menuCards.length) return;
    const isNominal = stage === 4;
    const defs = isNominal
      ? [
          { dir: "left",   dirLabel: "KIRI · 100% L",   title: "Rp 100.000", sub: "Micro-pinch kiri" },
          { dir: "center", dirLabel: "TENGAH · 100% C", title: "Rp 500.000", sub: "Konfirmasi utama" },
          { dir: "right",  dirLabel: "KANAN · 100% R",  title: "Rp 1.000.000", sub: "Micro-pinch kanan" }
        ]
      : [
          { dir: "left",   dirLabel: "KIRI · 100% L",   title: "Tarik Tunai", sub: "Getaran Kiri Dominan" },
          { dir: "center", dirLabel: "TENGAH · 100% C", title: "Cek Saldo",   sub: "Audio Seimbang Privat" },
          { dir: "right",  dirLabel: "KANAN · 100% R",  title: "Bayar / QR",  sub: "Getaran Kanan Dominan" }
        ];
    menuCards.forEach(function (mesh, idx) {
      const d = defs[idx];
      const active = d.dir === activeDir;
      if (mesh.material.map) mesh.material.map.dispose();
      mesh.material.map = makeMenuCardTexture(d.dirLabel, d.title, d.sub, active);
      mesh.material.needsUpdate = true;
      mesh.scale.setScalar(active ? 1.12 : 0.96);
    });
  }

  function syncStageVisuals() {
    if (!assetsReady) return;
    const clipName = USER_CLIP_NAMES[stage - 1] || USER_CLIP_NAMES[0];
    crossFadeActor(userActor, clipName, 0.35, true);

    const byClip = (stage === 3 || stage === 4 || stage === 5 || stage === 7)
      ? "Bystander_Peek"
      : "Bystander_Idle";
    crossFadeActor(bystanderActor, byClip, 0.45, false);

    if (stage === 4) {
      activeDir = "center";
    } else if (stage === 3) {
      activeDir = "left";
    }
    updateMenuCards();
    refreshStageCallouts();
  }

  /* ----------------------------------------------------------------------
     Load Tripo GLBs, Precision Props & scene-anchors.json
     ---------------------------------------------------------------------- */
  function loadAllAssets() {
    const loader = new GLTFLoader();
    const loadingEl = document.getElementById("scene3d-loading");

    const loadOne = function (url) {
      return new Promise(function (resolve, reject) {
        loader.load(url, resolve, undefined, reject);
      });
    };

    const loadAnchors = fetch("assets/models/scene-anchors.json")
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });

    Promise.all([
      loadAnchors,
      loadOne("assets/models/user-human.glb"),
      loadOne("assets/models/bystander-human.glb"),
      loadOne("assets/models/atm-kiosk.glb"),
      loadOne("assets/models/smart-glasses.glb"),
      loadOne("assets/models/smartphone.glb"),
      loadOne("assets/models/white-cane.glb"),
      loadOne("assets/models/pocket-clicker.glb")
    ]).then(function (results) {
      if (results[0]) anchors = Object.assign(anchors, results[0]);
      const userGltf = results[1];
      const bystanderGltf = results[2];
      const atmGltf = results[3];
      const glassesGltf = results[4];
      const phoneGltf = results[5];
      const whiteCaneGltf = results[6];
      const clickerGltf = results[7];

      userActor = setupActor(userGltf, anchors.userPos, anchors.userRotY || 0);
      bystanderActor = setupActor(bystanderGltf, anchors.bystanderPos, anchors.bystanderRotY || -0.3);

      // Keep floor distance line synced with exact anchors
      if (distLineObj) {
        distLineObj.geometry.setFromPoints([
          new THREE.Vector3(anchors.userPos[0], 0.008, anchors.userPos[2]),
          new THREE.Vector3(anchors.bystanderPos[0], 0.008, anchors.bystanderPos[2])
        ]);
        distLineObj.computeLineDistances();
      }

      // Attach bespoke face-fitted Bone-Conduction Smart Glasses (built in Head rest-origin space!)
      glassesObj = glassesGltf.scene;
      glassesObj.traverse(function (o) {
        if (o.isMesh && o.name.includes("Lens_")) {
          o.material = new THREE.MeshPhysicalMaterial({
            color: 0x1E222A, roughness: 0.06, metalness: 0.08,
            transparent: true, opacity: 0.34
          });
        }
      });
      scene.add(glassesObj);

      // Subtle Edge-AI micro-camera FOV cone pointing forward (+X) from right upper frame hinge!
      const coneGeo = new THREE.ConeGeometry(0.18, 0.56, 28, 1, true);
      coneGeo.translate(0, -0.28, 0);
      coneGeo.rotateZ(Math.PI * 0.36);
      fovCone = new THREE.Mesh(
        coneGeo,
        new THREE.MeshBasicMaterial({ color: 0x967486, transparent: true, opacity: 0.065, side: THREE.DoubleSide, depthWrite: false })
      );
      fovCone.position.set(0.112, 0.078, 0.065);
      glassesObj.add(fovCone);

      // Attach palm-local Companion Smartphone (built in LeftHand rest-origin space!)
      phoneObj = phoneGltf.scene;
      phoneObj.traverse(function (o) {
        if (o.isMesh) {
          o.castShadow = true;
          if (o.name === "Phone_Screen") {
            phoneScreenMesh = o;
            o.material = new THREE.MeshStandardMaterial({ map: phoneTextures.light, roughness: 0.12 });
          }
        }
      });
      scene.add(phoneObj);

      // Attach tactile Pocket Clicker fob (built in Hips rest-origin space at right pocket!)
      clickerObj = clickerGltf.scene;
      clickerObj.traverse(function (o) {
        if (o.isMesh) o.castShadow = true;
      });
      scene.add(clickerObj);

      // Realistic 4-section Folding White Cane leaning cleanly beside ATM right side panel
      whiteCaneObj = whiteCaneGltf.scene;
      const wp = anchors.whiteCanePos || [0.36, 0.0, 0.44];
      const wr = anchors.whiteCaneRotEuler || [-0.0908, 0.0, -0.0611];
      whiteCaneObj.position.set(wp[0], wp[1], wp[2]);
      whiteCaneObj.rotation.set(wr[0], wr[1], wr[2]);
      whiteCaneObj.traverse(function (o) {
        if (o.isMesh) o.castShadow = true;
      });
      scene.add(whiteCaneObj);

      // ATM-SMD-04 Kiosk (Tripo realistic brushed-silver + plinth + crisp ATM_Screen plane)
      atmGroup = atmGltf.scene;
      atmGroup.position.set(anchors.atmPos[0], anchors.atmPos[1], anchors.atmPos[2]);
      atmGroup.rotation.y = anchors.atmRotY !== undefined ? anchors.atmRotY : Math.PI;
      atmGroup.traverse(function (o) {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          if (o.name === "ATM_Screen") {
            atmScreenMesh = o;
            o.material = new THREE.MeshStandardMaterial({
              map: atmTextures.A,
              roughness: 0.16,
              metalness: 0.04,
              side: THREE.DoubleSide
            });
          }
        }
      });
      scene.add(atmGroup);

      // Asymmetric bone-conduction acoustic wave rings (follow Head bone temples!)
      for (let i = 0; i < 2; i++) {
        const torusGeo = new THREE.TorusGeometry(0.082 + i * 0.055, 0.0042, 10, 32);
        const wl = new THREE.Mesh(torusGeo, new THREE.MeshBasicMaterial({ color: 0x967486, transparent: true, opacity: 0.65 }));
        const wr = new THREE.Mesh(torusGeo, new THREE.MeshBasicMaterial({ color: 0x967486, transparent: true, opacity: 0.65 }));
        scene.add(wl, wr);
        earWavesLeft.push(wl);
        earWavesRight.push(wr);
      }

      // Floating 3-Way Spatial Menu Cards (raised cleanly above head & ATM cabinet)
      menuCardGroup = new THREE.Group();
      menuCardGroup.position.set(-0.22, 1.98, 0.0);
      const offsets = [
        new THREE.Vector3(-0.42, -0.02, 0.04),
        new THREE.Vector3( 0.00,  0.14, 0.00),
        new THREE.Vector3( 0.42, -0.02, 0.04)
      ];
      offsets.forEach(function (pos) {
        const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.98, side: THREE.DoubleSide });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.19), mat);
        mesh.position.copy(pos);
        menuCardGroup.add(mesh);
        menuCards.push(mesh);
      });
      updateMenuCards();
      scene.add(menuCardGroup);

      // Glowing NFC Pulse Ring right on the measured ATM NFC pad
      nfcPulseRing = new THREE.Mesh(
        new THREE.RingGeometry(0.068, 0.088, 36),
        new THREE.MeshBasicMaterial({ color: 0x1F6E53, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
      );
      nfcPulseRing.rotation.x = -Math.PI * 0.5;
      nfcPulseRing.position.set(anchors.nfcPadWorld[0], anchors.nfcPadWorld[1] + 0.012, anchors.nfcPadWorld[2]);
      scene.add(nfcPulseRing);

      // Zero-Knowledge 192 B Proof Packet Arc (Stage 5)
      zkCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(anchors.userPos[0] + 0.28, 1.18, 0.06),
        new THREE.Vector3(0.10, 1.82, 0.0),
        new THREE.Vector3(anchors.atmScreenCenterWorld[0] - 0.04, anchors.atmScreenCenterWorld[1], 0.0)
      );
      zkArcLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(zkCurve.getPoints(36)),
        new THREE.LineDashedMaterial({ color: 0x1F6E53, dashSize: 0.05, gapSize: 0.04, transparent: true, opacity: 0.78 })
      );
      zkArcLine.computeLineDistances();
      scene.add(zkArcLine);

      zkOrb = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.046, 2),
        new THREE.MeshPhysicalMaterial({ color: 0x1F6E53, emissive: 0x1F6E53, emissiveIntensity: 0.9, roughness: 0.12, metalness: 0.1 })
      );
      scene.add(zkOrb);

      // Banknotes sliding from measured ATM cash slot -> grasped by user right hand!
      banknoteGroup = new THREE.Group();
      const billGeo = new THREE.BoxGeometry(0.145, 0.004, 0.072);
      for (let b = 0; b < 3; b++) {
        const bill = new THREE.Mesh(billGeo, new THREE.MeshStandardMaterial({ color: b % 2 === 0 ? 0x1F6E53 : 0x2E8A68, roughness: 0.52 }));
        bill.position.set(-b * 0.012, b * 0.005, 0);
        bill.rotation.z = b * 0.04;
        banknoteGroup.add(bill);
      }
      banknoteGroup.position.set(anchors.cashSlotWorld[0], anchors.cashSlotWorld[1], anchors.cashSlotWorld[2]);
      scene.add(banknoteGroup);

      assetsReady = true;
      if (loadingEl) loadingEl.style.display = "none";
      syncStageVisuals();
    }).catch(function (err) {
      if (loadingEl) {
        loadingEl.textContent = "Gagal memuat model 3D (" + (err && err.message ? err.message : "unknown") + "). Buka lewat http://localhost.";
      }
    });
  }

  /* ----------------------------------------------------------------------
     Render Loop (AnimationMixer + Synchronized Props & Wave Rings)
     ---------------------------------------------------------------------- */
  function animate() {
    rafId = window.requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;

    if (assetsReady) {
      const scaledDt = isPlaying ? dt * playbackSpeed : 0.0;
      userActor.mixer.update(scaledDt);
      bystanderActor.mixer.update(scaledDt);

      // Current active clip normalized progress (0..1)
      const curAct = userActor.currentAction;
      const dur = (curAct && curAct.getClip()) ? Math.max(0.1, curAct.getClip().duration) : 3.5;
      if (isPlaying) {
        stageElapsed += scaledDt;
        if (stageElapsed >= dur) {
          stageElapsed = 0;
          stage = stage >= TOTAL_STAGES ? 1 : stage + 1;
          syncStageVisuals();
          if (onStageChangeCb) onStageChangeCb(stage);
        }
      }
      const tNorm = Math.max(0, Math.min(1, curAct ? (curAct.time % dur) / dur : stageElapsed / dur));
      if (progressFill) progressFill.style.width = (tNorm * 100).toFixed(1) + "%";

      // Synchronize floating card selection & ear wave direction inside Stage 03 clip!
      if (stage === 3) {
        const wantDir = tNorm < 0.25 ? "left" : (tNorm < 0.50 ? "center" : (tNorm < 0.75 ? "right" : "left"));
        if (wantDir !== activeDir) {
          activeDir = wantDir;
          updateMenuCards();
        }
      }

      // Rigid bone-delta lock: face-fitted Smart Glasses (Head rest-origin space!)
      if (glassesObj && userActor.bones.head) {
        userActor.bones.head.getWorldPosition(_tmpV1);
        userActor.bones.head.getWorldQuaternion(_tmpQ1);
        const headDeltaQ = _tmpQ2.copy(_tmpQ1).multiply(userActor.restQInv.head);
        glassesObj.position.copy(_tmpV1);
        glassesObj.quaternion.copy(headDeltaQ);

        // Acoustic waves locked cleanly to the exact sculpted BonePod transducers!
        earWavesLeft.forEach(function (m, i) {
          _tmpV2.set(0.038, 0.053, -0.105).applyQuaternion(headDeltaQ);
          m.position.copy(_tmpV1).add(_tmpV2);
          const showW = stage >= 2;
          m.visible = showW;
          if (!showW) return;
          const lScale = activeDir === "left" ? 1.0 : (activeDir === "center" ? 0.72 : 0.25);
          const p = (t * 0.95 + i * 0.5) % 1;
          m.scale.setScalar((0.68 + p * 0.80) * (0.7 + lScale * 0.5));
          m.material.opacity = (1 - p) * 0.78 * lScale;
        });
        earWavesRight.forEach(function (m, i) {
          _tmpV2.set(0.038, 0.053, 0.105).applyQuaternion(headDeltaQ);
          m.position.copy(_tmpV1).add(_tmpV2);
          const showW = stage >= 2;
          m.visible = showW;
          if (!showW) return;
          const rScale = activeDir === "right" ? 1.0 : (activeDir === "center" ? 0.72 : 0.25);
          const p = (t * 0.95 + i * 0.5) % 1;
          m.scale.setScalar((0.68 + p * 0.80) * (0.7 + rScale * 0.5));
          m.material.opacity = (1 - p) * 0.78 * rScale;
        });
      }

      // Rigid bone-delta lock: palm-local Smartphone (LeftHand rest-origin space!)
      if (phoneObj && userActor.bones.leftHand) {
        userActor.bones.leftHand.getWorldPosition(_tmpV1);
        userActor.bones.leftHand.getWorldQuaternion(_tmpQ1);
        const lHandDeltaQ = _tmpQ2.copy(_tmpQ1).multiply(userActor.restQInv.leftHand);
        phoneObj.position.copy(_tmpV1);
        phoneObj.quaternion.copy(lHandDeltaQ);
      }

      // Rigid bone-delta lock: tactile Pocket Clicker (Hips rest-origin space!)
      if (clickerObj && userActor.bones.hips) {
        userActor.bones.hips.getWorldPosition(_tmpV1);
        userActor.bones.hips.getWorldQuaternion(_tmpQ1);
        const hipsDeltaQ = _tmpQ2.copy(_tmpQ1).multiply(userActor.restQInv.hips);
        clickerObj.position.copy(_tmpV1);
        clickerObj.quaternion.copy(hipsDeltaQ);
      }

      // Dynamic ATM Screen A/B/C & Phone Screen
      if (atmScreenMesh) {
        const want = stage === 1 ? atmTextures.A : (stage >= 6 ? atmTextures.C : atmTextures.B);
        if (atmScreenMesh.material.map !== want) {
          atmScreenMesh.material.map = want;
          atmScreenMesh.material.needsUpdate = true;
        }
      }
      if (phoneScreenMesh) {
        const wantP = (stage === 3 || stage === 4) ? phoneTextures.dark : (stage === 5 ? phoneTextures.auth : phoneTextures.light);
        if (phoneScreenMesh.material.map !== wantP) {
          phoneScreenMesh.material.map = wantP;
          phoneScreenMesh.material.needsUpdate = true;
        }
      }

      // Floating 3-way spatial menu cards & Edge-AI camera cone
      if (menuCardGroup) {
        const showMenu = (stage === 3 || stage === 4);
        menuCardGroup.visible = showMenu;
        if (showMenu) {
          menuCardGroup.lookAt(camera.position.x, menuCardGroup.position.y, camera.position.z);
        }
      }
      if (fovCone) fovCone.visible = (stage === 3 || stage === 4);

      // NFC Pulse Ring
      if (nfcPulseRing) {
        const p = (t * 0.95) % 1;
        nfcPulseRing.scale.setScalar(0.85 + p * 1.45);
        nfcPulseRing.material.opacity = (1 - p) * (stage === 2 ? 0.95 : 0.4);
        nfcPulseRing.material.color.setHex(stage >= 2 ? 0x1F6E53 : 0x4E3342);
      }

      // Zero-Knowledge Proof 192 B Packet Arc (Stage 5)
      if (zkOrb && zkArcLine) {
        const showZk = stage === 5;
        zkOrb.visible = showZk;
        zkArcLine.visible = showZk;
        if (showZk) {
          zkOrb.position.copy(zkCurve.getPoint((t * 0.65) % 1));
          zkOrb.rotation.y += dt * 3;
        }
      }

      // Banknotes synchronized with Stage 6 clip & held in Stage 7!
      if (banknoteGroup) {
        if (stage === 6) {
          banknoteGroup.visible = true;
          const grabT = anchors.cashGrabNormTime || 0.52;
          const slideT = anchors.cashSlideEndNormTime || 0.42;
          if (tNorm < grabT) {
            const p = Math.min(1, tNorm / slideT);
            banknoteGroup.position.set(
              anchors.cashSlotWorld[0] + (anchors.cashOutWorld[0] - anchors.cashSlotWorld[0]) * p,
              anchors.cashSlotWorld[1] + (anchors.cashOutWorld[1] - anchors.cashSlotWorld[1]) * p,
              anchors.cashSlotWorld[2]
            );
            banknoteGroup.rotation.set(0, 0, 0);
          } else if (userActor.bones.rightHand) {
            userActor.bones.rightHand.getWorldPosition(_tmpV1);
            userActor.bones.rightHand.getWorldQuaternion(_tmpQ1);
            const rHandDeltaQ = _tmpQ2.copy(_tmpQ1).multiply(userActor.restQInv.rightHand);
            _tmpV2.set(0.01, -0.015, 0.068).applyQuaternion(rHandDeltaQ);
            banknoteGroup.position.copy(_tmpV1).add(_tmpV2);
            banknoteGroup.quaternion.copy(rHandDeltaQ);
          }
        } else if (stage === 7 && userActor.bones.rightHand) {
          banknoteGroup.visible = true;
          userActor.bones.rightHand.getWorldPosition(_tmpV1);
          userActor.bones.rightHand.getWorldQuaternion(_tmpQ1);
          const rHandDeltaQ = _tmpQ2.copy(_tmpQ1).multiply(userActor.restQInv.rightHand);
          _tmpV2.set(0.01, -0.015, 0.068).applyQuaternion(rHandDeltaQ);
          banknoteGroup.position.copy(_tmpV1).add(_tmpV2);
          banknoteGroup.quaternion.copy(rHandDeltaQ);
        } else {
          banknoteGroup.visible = false;
        }
      }
    }

    if (camLerpTarget) {
      camera.position.lerp(camLerpTarget.pos, 0.08);
      controls.target.lerp(camLerpTarget.target, 0.08);
      if (camera.position.distanceTo(camLerpTarget.pos) < 0.03) camLerpTarget = null;
    }
    controls.update();

    renderer.render(scene, camera);
    updateCalloutPositions();
  }

  function resize() {
    if (!canvas || !renderer || !camera) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    width = rect.width; height = rect.height;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  const Scene3D = {
    init: function (canvasId, onStageChange) {
      canvas = document.getElementById(canvasId);
      onStageChangeCb = onStageChange;
      if (!canvas) return;

      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      scene = new THREE.Scene();
      scene.background = new THREE.Color(0xEFEAE4);
      scene.fog = new THREE.Fog(0xEFEAE4, 8.5, 16);

      pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

      camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 40);
      camera.position.copy(CAM_PRESETS.iso.pos);

      controls = new OrbitControls(camera, canvas);
      controls.target.copy(CAM_PRESETS.iso.target);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.maxPolarAngle = Math.PI * 0.49;
      controls.minDistance = 1.6;
      controls.maxDistance = 8.5;
      controls.addEventListener("start", function () { camLerpTarget = null; });

      scene.add(new THREE.HemisphereLight(0xFFFDFB, 0xD2C7BC, 0.95));

      const key = new THREE.DirectionalLight(0xFFF8F0, 1.85);
      key.position.set(2.4, 4.6, 3.2);
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      const s = 3.2;
      key.shadow.camera.left = -s; key.shadow.camera.right = s;
      key.shadow.camera.top = s; key.shadow.camera.bottom = -s;
      key.shadow.bias = -0.0005;
      scene.add(key);

      const rim = new THREE.DirectionalLight(0xC9A8BA, 0.68);
      rim.position.set(-3.0, 2.8, -2.5);
      scene.add(rim);

      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(3.2, 3.3, 0.06, 64),
        new THREE.MeshStandardMaterial({ color: 0xF7F3EE, roughness: 0.78, metalness: 0.02 })
      );
      plinth.position.y = -0.03;
      plinth.receiveShadow = true;
      scene.add(plinth);

      distLineObj = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-0.30, 0.008, 0),
          new THREE.Vector3(-1.18, 0.008, -0.62)
        ]),
        new THREE.LineDashedMaterial({ color: 0xA83E2B, dashSize: 0.08, gapSize: 0.06 })
      );
      distLineObj.computeLineDistances();
      scene.add(distLineObj);

      atmTextures = { A: makeAtmTexture("A"), B: makeAtmTexture("B"), C: makeAtmTexture("C") };
      phoneTextures = { light: makePhoneTexture("light"), dark: makePhoneTexture("dark"), auth: makePhoneTexture("auth") };

      createCalloutLayer();
      resize();
      loadAllAssets();

      if (rafId) window.cancelAnimationFrame(rafId);
      clock = new THREE.Clock();
      rafId = window.requestAnimationFrame(animate);
    },

    resize: resize,

    setStage: function (n) {
      stage = Math.max(1, Math.min(TOTAL_STAGES, Number(n) || 1));
      stageElapsed = 0;
      syncStageVisuals();
      if (onStageChangeCb) onStageChangeCb(stage);
    },

    getStage: function () { return stage; },

    setSpatialFocus: function (dir) {
      if (dir === "left" || dir === "center" || dir === "right") {
        activeDir = dir;
        updateMenuCards();
      }
    },

    setCamera: function (preset) {
      const p = CAM_PRESETS[preset] || CAM_PRESETS.iso;
      camLerpTarget = { pos: p.pos.clone(), target: p.target.clone() };
    },

    zoomBy: function (delta) {
      const dir = new THREE.Vector3().subVectors(camera.position, controls.target).normalize();
      const nextDist = Math.max(1.6, Math.min(8.5, camera.position.distanceTo(controls.target) + delta));
      camLerpTarget = { pos: controls.target.clone().addScaledVector(dir, nextDist), target: controls.target.clone() };
    },

    setPlaying: function (val) { isPlaying = Boolean(val); },
    isPlaying: function () { return isPlaying; },

    setSpeed: function (rate) {
      playbackSpeed = Math.max(0.25, Math.min(2.0, Number(rate) || 1.0));
    },

    setShowLabels: function (val) {
      showLabels = Boolean(val);
      updateCalloutPositions();
    },

    exportPng: function () {
      if (!canvas) return;
      renderer.render(scene, camera);
      const out = document.createElement("canvas");
      out.width = canvas.width; out.height = canvas.height;
      const g = out.getContext("2d");
      g.drawImage(canvas, 0, 0);
      const barH = Math.round(out.height * 0.085);
      g.fillStyle = "rgba(18, 17, 18, 0.84)";
      g.fillRect(0, out.height - barH, out.width, barH);
      g.fillStyle = "#F7F3EE";
      g.font = "700 " + Math.round(barH * 0.38) + "px ui-monospace, Consolas, monospace";
      g.fillText("SONIC-ZK (EARLY CONCEPT) · TAHAP 0" + stage + " / 0" + TOTAL_STAGES + " · TRIPO 3D PRACTICE DEMO", 22, out.height - barH * 0.36);

      const link = document.createElement("a");
      link.download = "sonic-zk-demo-3d-tahap-0" + stage + ".png";
      link.href = out.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
  };

  window.SonicZK.Scene3D = Scene3D;
  window.dispatchEvent(new CustomEvent("soniczk:scene3d-ready"));
})();
