/* ==========================================================================
   SONIC-ZK Real WebGL PBR 3D Demonstration (Three.js v0.170.0 + Tripo 3D)
   Uses realistic Tripo-generated & Mixamo-rigged 3D assets with 7 skeletal
   practice animation clips baked in Blender 5.1 (THREE.AnimationMixer):
   - assets/models/user-human.glb       (7 clips: 01_Ready .. 07_Complete)
   - assets/models/bystander-human.glb  (2 clips: Bystander_Idle / Peek)
   - assets/models/atm-kiosk.glb        (Tripo flat-glass ATM + plinth)
   - assets/models/sonic-glasses-v5.glb    (Precision Bone-Conduction Eyewear)
   - assets/models/smartphone.glb       (Companion Smartphone)
   - assets/models/scene-anchors.json   (Measured millimeter world anchors)
   ========================================================================== */

import * as THREE from "three";
import { fitEyewear, fitClicker, fitPhone, phoneScreenCentre, createRig } from "./device-rig.js";
import { initPractice } from "./practice.js";
import { buildLocations } from "./locations.js";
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
  let rig, locations, game, updateClicker;
  let mission = null, phase = "", preset = "iso";
  const walking = new THREE.Vector3();
  const destination = new THREE.Vector3();
  let gait = 0, visualTime = 0, releaseTime = 0;
  let focusTime = .12, lateral = 0;
  const isPos = () => mission === 1 || mission === 2;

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
    whiteCanePos: [-.065, 0, .346],
    whiteCaneRotEuler: [0,0,0],
    cashGrabNormTime: 0.52,
    cashSlideEndNormTime: 0.42
  };

  /* Camera presets centered on the realistic Tripo ATM interaction */
  const CAM_PRESETS = {
    iso:       { pos: new THREE.Vector3(-1.72, 1.78, 3.42), target: new THREE.Vector3(-0.15, 1.07, -0.04) },
    path:      { pos: new THREE.Vector3(-3.58, 2.44, 3.86), target: new THREE.Vector3(-.89,.93,.09) },
    counter:   { pos: new THREE.Vector3(-1.87, 1.58, 2.84), target: new THREE.Vector3(.1,.84,0) },
    detail:    { pos: new THREE.Vector3(.11,1.64,.92), target: new THREE.Vector3(-.13,1.47,.02) },
    side:      { pos: new THREE.Vector3(-0.04, 1.38, 3.68), target: new THREE.Vector3(-0.06, 1.06, 0.0) },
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
      g.fillText("Verify locally", 24, 150);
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
    // Phone_Screen UV has V=0 at finger/top end (flipY=false) and U=1 on left/thumb side (mirror X)
    tex.flipY = false;
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.x = -1;
    tex.offset.x = 1;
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
      if (resetTime) next.reset().play();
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
    const visible = showLabels && mission === null && preset !== "headset" && preset !== "detail";
    overlayLayer.style.display = visible ? "block" : "none";
    if (!visible) return;
    const boxes = [];
    calloutEls.forEach(function (item) {
      const v = item.pos.clone().project(camera);
      if (v.z > 1 || v.z < -1) { item.el.style.opacity = "0"; return; }
      const w = item.el.offsetWidth, h = item.el.offsetHeight;
      const x = THREE.MathUtils.clamp((v.x*.5+.5)*width, w/2+5, width-w/2-5);
      let y = THREE.MathUtils.clamp((.5-v.y*.5)*height, h+6, height-6);
      if (Math.abs(v.x)>1.1 || Math.abs(v.y)>1.2 || (width<630 && boxes.length>=2)) {
        item.el.style.opacity = "0";
        return;
      }
      for (const b of boxes) {
        if (Math.abs(b.x-x)<(b.w+w)/2+4 && Math.abs(b.y-y)<h+5) y=b.y+h+6;
      }
      if(y>height-5) {item.el.style.opacity="0";return;}
      boxes.push({x,y,w});
      item.el.style.opacity = "1";
      item.el.style.transform = "translate(-50%, -100%) translate(" + x.toFixed(1) + "px, " + y.toFixed(1) + "px)";
    });
  }

  function refreshStageCallouts() {
    const up = anchors.userPos;
    const bp = anchors.bystanderPos;
    const ap = anchors.atmPos;

    const defs = [
      { pos: new THREE.Vector3(bp[0] - 0.14, 1.84, bp[2]), title: "BYSTANDER (1 m)", sub: "Audio leakage unmeasured", tone: "light" },
      { pos: new THREE.Vector3(up[0] - 0.50, 1.35, up[2] + 0.25), title: "BONE-CONDUCTION", sub: "Private spatial audio", tone: "plum" }
    ];

    if (stage === 1) {
      defs.push({ pos: new THREE.Vector3(ap[0] + 0.08, 2.16, ap[2]), title: "ATM-SMD-04 · SCREEN A", sub: "Ready for NFC", tone: "light" });
    } else if (stage === 2) {
      defs.push({ pos: new THREE.Vector3(.44, .78, .28), title: "TAP NFC PAD", sub: "ATM screen dark and locked", tone: "dark" });
      defs.push({ pos: new THREE.Vector3(ap[0] + 0.14, 2.16, ap[2]), title: "SCREEN B · PRIVACY", sub: "Input moves to your phone", tone: "dark" });
    } else if (stage === 3 || stage === 4) {
      defs.pop();
    } else if (stage === 5) {
      defs.push({ pos: new THREE.Vector3(ap[0] + 0.18, 2.12, 0.0), title: "SIMULATED PROOF", sub: "Phone to terminal", tone: "emerald" });
    } else if (stage === 6) {
      defs.push({ pos: new THREE.Vector3(ap[0] + 0.14, 2.16, ap[2]), title: "SCREEN C · VERIFIED", sub: "Cash ready at the dispenser", tone: "emerald" });
    } else {
      defs.push({ pos: new THREE.Vector3(ap[0] + 0.14, 2.18, ap[2]), title: "SESSION COMPLETE", sub: "PIN hidden from bystander", tone: "emerald" });
    }
    setCallouts(defs);
  }

  function updateMenuCards() {
    if (!menuCards.length) return;
    const options = window.SonicZK.DATA.optionsFor(isPos() ? "payment" : stage===4 ? "amount" : "service");
    menuCards.forEach(function (mesh, idx) {
      const d = options.find(option => option.dir === ["left","center","right"][idx]);
      mesh.visible = Boolean(d);
      if (!d) return;
      const active = d.dir === activeDir;
      if (mesh.material.map) mesh.material.map.dispose();
      mesh.material.map = makeMenuCardTexture(d.dirLabel, d.shortTitle || d.title, active ? "Selected" : "Spatial audio", active);
      mesh.material.needsUpdate = true;
      mesh.scale.setScalar(active ? 1.12 : 0.96);
    });
  }

  function syncStageVisuals() {
    if (!assetsReady) return;
    const clipName = USER_CLIP_NAMES[stage - 1] || USER_CLIP_NAMES[0];
    rig.transition(isPlaying && phase !== "walk" && !(phase==="tap" || (phase==="tapping" && releaseTime<.36)), stage);
    rig.restore();
    userActor.mixer.stopAllAction();
    userActor.currentAction = userActor.actions[clipName];
    userActor.currentAction.reset().setEffectiveWeight(1).setLoop(THREE.LoopOnce,1).play();
    userActor.currentAction.clampWhenFinished=true;
    userActor.mixer.update(0);
    userActor.currentName = clipName;

    const byClip = (stage === 3 || stage === 4 || stage === 5 || stage === 7)
      ? "Bystander_Peek"
      : "Bystander_Idle";
    crossFadeActor(bystanderActor, byClip, 0.45, false);

    if (mission === null && stage === 4) {
      activeDir = "center";
    } else if (mission === null && stage === 3) {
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
      loadOne("assets/models/sonic-glasses-v5.glb"),
      loadOne("assets/models/smartphone.glb"),
      loadOne("assets/models/white-cane.glb"),
      loadOne("assets/models/sonic-remote-v2.glb")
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
      const lens = fitEyewear(glassesObj);
      scene.add(glassesObj);
      rig = createRig(userActor);

      // Subtle Edge-AI micro-camera FOV cone pointing forward (+X) from right upper frame hinge!
      const coneGeo = new THREE.ConeGeometry(0.083, 1, 28, 1, true);
      coneGeo.translate(0, -.5, 0);
      fovCone = new THREE.Mesh(
        coneGeo,
        new THREE.MeshBasicMaterial({ color: 0x6ad7ee, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })
      );
      fovCone.position.copy(lens);
      glassesObj.add(fovCone);

      // Attach palm-local Companion Smartphone (built in LeftHand rest-origin space!)
      phoneObj = phoneGltf.scene;
      phoneObj.traverse(function (o) {
        if (o.isMesh) {
          o.castShadow = true;
          if (o.name === "Phone_Screen") {
            phoneScreenMesh = o;
            o.material = new THREE.MeshBasicMaterial({ map: phoneTextures.light, toneMapped:false, side:THREE.DoubleSide });
          }
        }
      });
      fitPhone(phoneObj);
      scene.add(phoneObj);

      // Attach tactile Pocket Clicker fob (built in Hips rest-origin space at right pocket!)
      clickerObj = clickerGltf.scene;
      clickerObj.traverse(function (o) {
        if (o.isMesh) o.castShadow = true;
      });
      updateClicker = fitClicker(clickerObj);
      scene.add(clickerObj);

      whiteCaneObj = whiteCaneGltf.scene;
      whiteCaneObj.getObjectByName("Cane_WristLoop").rotation.y = Math.PI;
      // A freestanding open-sided catch by the terminal keeps the parked cane
      // supported while the player frees the right hand.
      const stand=new THREE.Group();
      stand.position.fromArray(anchors.whiteCanePos);
      const rubber=new THREE.MeshStandardMaterial({color:0x34313b,roughness:.7});
      const foot=new THREE.Mesh(new THREE.CylinderGeometry(.058,.072,.016,32),rubber);
      foot.position.set(.038,.008,0);
      stand.add(foot);
      const post=new THREE.Mesh(new THREE.CylinderGeometry(.008,.01,.65,14),rubber);
      post.position.set(.029,.331,0);
      stand.add(post);
      const clip=new THREE.Mesh(new THREE.TorusGeometry(.018,.005,8,24,Math.PI*1.48),rubber);
      clip.rotation.set(Math.PI/2,0,-Math.PI*.74);
      clip.position.set(.007,.654,0);
      stand.add(clip);
      scene.add(stand);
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
      const pad = atmGroup.getObjectByName("ATM_NFC_Pad");
      if (pad) pad.material = new THREE.MeshStandardMaterial({color:0x144344,roughness:.4});

      // Asymmetric bone-conduction acoustic wave rings (follow Head bone temples!)
      for (let i = 0; i < 2; i++) {
        const torusGeo = new THREE.TorusGeometry(0.035 + i * 0.021, 0.002, 10, 32);
        const wl = new THREE.Mesh(torusGeo, new THREE.MeshBasicMaterial({ color: 0x71e7df, transparent: true, opacity: 0.65 }));
        const wr = new THREE.Mesh(torusGeo, new THREE.MeshBasicMaterial({ color: 0x71e7df, transparent: true, opacity: 0.65 }));
        scene.add(wl, wr);
        earWavesLeft.push(wl);
        earWavesRight.push(wr);
      }

      // Floating 3-Way Spatial Menu Cards (raised cleanly above head & ATM cabinet)
      menuCardGroup = new THREE.Group();
      menuCardGroup.position.set(-0.27, 2.005, 0.0);
      const offsets = [
        new THREE.Vector3(-0.42, -0.02, 0.04),
        new THREE.Vector3( 0.00,  0.0, 0.00),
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
        new THREE.IcosahedronGeometry(0.021, 2),
        new THREE.MeshPhysicalMaterial({ color: 0x1F6E53, emissive: 0x1F6E53, emissiveIntensity: 0.9, roughness: 0.12, metalness: 0.1 })
      );
      scene.add(zkOrb);

      // Banknotes sliding from measured ATM cash slot -> grasped by user right hand!
      banknoteGroup = new THREE.Group();
      const billGeo = new THREE.BoxGeometry(.12, .001, .068);
      for (let b = 0; b < 3; b++) {
        const bill = new THREE.Mesh(billGeo, new THREE.MeshStandardMaterial({ color: b % 2 === 0 ? 0x1F6E53 : 0x2E8A68, roughness: 0.52 }));
        bill.position.set(-b * .005, b * .0014, 0);
        bill.rotation.y = b * .04;
        banknoteGroup.add(bill);
      }
      banknoteGroup.position.set(anchors.cashSlotWorld[0], anchors.cashSlotWorld[1], anchors.cashSlotWorld[2]);
      scene.add(banknoteGroup);

      assetsReady = true;
      applyLocation();
      if (loadingEl) loadingEl.style.display = "none";
      syncStageVisuals();
    }).catch(function (err) {
      console.error(err);
      if (loadingEl) {
        loadingEl.textContent = "Could not load the 3D model (" + (err && err.message ? err.message : "unknown") + "). Open the site via http://localhost.";
      }
    });
  }

  /* ----------------------------------------------------------------------
     Render Loop (AnimationMixer + Synchronized Props & Wave Rings)
     ---------------------------------------------------------------------- */
  function animate() {
    rafId = window.requestAnimationFrame(animate);
    const dt = Math.min(.12, clock.getDelta());
    if (!canvas.getClientRects().length || document.hidden) return;
    if (isPlaying) visualTime += dt * playbackSpeed;
    const t = visualTime;

    if (assetsReady) {
      const scaledDt = isPlaying ? dt * playbackSpeed : 0;
      rig.restore();
      bystanderActor.mixer.update(scaledDt);
      let movement = null;
      if (mission === null) {
        userActor.mixer.update(scaledDt);
        stageElapsed += scaledDt;
        if (stageElapsed >= userActor.currentAction.getClip().duration) {
          Scene3D.setStage(stage >= TOTAL_STAGES ? 1 : stage+1);
        }
      } else {
        const delta = destination.clone().sub(walking);
        const step = Math.min(delta.length(), 1.15*dt);
        if (step>0) {
          walking.addScaledVector(delta.normalize(),step);
          gait += step/.42*Math.PI;
          movement = {
            side: Math.abs(delta.z)>.5,
            swing: Math.sin(gait)*.23*(Math.abs(delta.z)>.5 ? -delta.z : delta.x),
            lift: Math.sin(gait)*Math.min(1,step/.012)
          };
        }
        userActor.root.position.copy(walking);
        const remaining=walking.distanceTo(destination);
        if (phase==="walk" || remaining>.001) releaseTime=0;
        else releaseTime+=dt;
        if (phase==="walk" || releaseTime<.36) {
          movement ||= {swing:0,lift:0,side:false};
          movement.cane=walkingCane();
        }
        const clip = userActor.currentAction;
        const duration = clip.getClip().duration;
        stageElapsed += dt;
        const animating = ["tapping","confirm","verifying","taking"].includes(phase);
        if (phase === "tapping" && releaseTime < .36) stageElapsed = 0;
        const rate = phase === "confirm" ? 2.9 : 1.65;
        if (animating) {
          const limit = phase==="confirm" ? .78 : .995;
          clip.time = Math.min(stageElapsed*rate,limit*duration);
          if (clip.time >= limit*duration) game.clipEnd();
        } else if (stage===3 || stage===4) {
          const target = {left:.14, center:.37, right:.608}[activeDir];
          focusTime = THREE.MathUtils.damp(focusTime,target,10,dt);
          clip.time = (stage===3 ? focusTime : .015)*duration;
        } else {
          clip.time = phase==="collect" ? .02 : phase==="auth" ? .01 : stageElapsed % duration;
        }
        userActor.mixer.update(0);
      }
      const curAct = userActor.currentAction;
      const tNorm = curAct.time / curAct.getClip().duration;
      const shift = mission !== null && stage === 4 ? {left:-.09,center:0,right:.09}[activeDir] : 0;
      lateral = shift ? THREE.MathUtils.damp(lateral,shift,11,dt) : 0;
      rig.apply(stage,tNorm,movement,lateral,scaledDt);
      if (progressFill) progressFill.style.width = (tNorm * 100).toFixed(1) + "%";

      // Synchronize floating card selection & ear wave direction inside Stage 03 clip!
      if (mission === null && stage === 3) {
        const wantDir = tNorm < 0.285 ? "left" : (tNorm < 0.49 ? "center" : (tNorm < 0.71 ? "right" : "left"));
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
          _tmpV2.set(.020, .047, -.089).applyQuaternion(headDeltaQ);
          m.position.copy(_tmpV1).add(_tmpV2);
          m.quaternion.copy(headDeltaQ);
          const showW = preset !== "headset" && stage >= 2;
          m.visible = showW;
          if (!showW) return;
          const lScale = activeDir === "left" ? 1.0 : (activeDir === "center" ? 0.72 : 0.25);
          const p = (t * 0.95 + i * 0.5) % 1;
          m.scale.setScalar((0.68 + p * 0.80) * (0.7 + lScale * 0.5));
          m.material.opacity = (1 - p) * 0.78 * lScale;
        });
        earWavesRight.forEach(function (m, i) {
          _tmpV2.set(.020, .047, .097).applyQuaternion(headDeltaQ);
          m.position.copy(_tmpV1).add(_tmpV2);
          m.quaternion.copy(headDeltaQ);
          const showW = preset !== "headset" && stage >= 2;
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

      updateClicker((stage===3 || stage===4) ? activeDir : null);
      if (!movement?.cane) {
        whiteCaneObj.position.fromArray(anchors.whiteCanePos);
        whiteCaneObj.quaternion.identity();
      }
      const waiting = stage === 1 || (stage === 2 && tNorm < .30);
      locations.display(phase==="done" ? 2 : phase==="cancel" ? 3 : waiting ? 0 : 1);
      // Dynamic ATM Screen A/B/C & Phone Screen
      if (atmScreenMesh) {
        const want = waiting ? atmTextures.A : (stage >= 6 ? atmTextures.C : atmTextures.B);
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
        const showMenu = mission === null && preset !== "headset" && preset !== "detail" && preset !== "user" && (stage === 3 || stage === 4);
        menuCardGroup.visible = showMenu;
        if (showMenu) {
          menuCardGroup.lookAt(camera.position.x, menuCardGroup.position.y, camera.position.z);
        }
      }
      fovCone.visible = preset !== "headset" && (stage===3 || stage===4);
      if (fovCone.visible) rig.pointCone(fovCone);

      // NFC Pulse Ring
      if (nfcPulseRing) {
        const p = (t * 0.95) % 1;
        nfcPulseRing.visible = stage<=2;
        nfcPulseRing.scale.setScalar(.42 + p*.7);
        nfcPulseRing.material.opacity = (1 - p) * (stage === 2 ? 0.95 : 0.4);
        nfcPulseRing.material.color.setHex(stage >= 2 ? 0x1F6E53 : 0x4E3342);
      }

      // Zero-Knowledge Proof 192 B Packet Arc (Stage 5)
      if (zkOrb && zkArcLine) {
        const showZk = preset !== "headset" && stage === 5 && tNorm >= .72 && tNorm < .98;
        zkOrb.visible = showZk;
        zkArcLine.visible = showZk;
        if (showZk) {
          zkCurve.v0.copy(phoneObj.localToWorld(phoneScreenCentre.clone()));
          zkCurve.v1.set(.14,1.46,0);
          zkCurve.v2.set(.345,isPos() ? 1.27 : 1.51,0);
          zkArcLine.geometry.setFromPoints(zkCurve.getPoints(36));
          zkArcLine.computeLineDistances();
          zkOrb.position.copy(zkCurve.getPoint((tNorm-.72)/.26));
          zkOrb.rotation.y += scaledDt * 3;
        }
      }

      // The centre of the grip follows the finger pads. Ease the note into
      // the grip instead of snapping from the slot to a static wrist offset.
      banknoteGroup.visible = !isPos() && (stage === 6 || stage === 7) && phase !== "collect";
      if (banknoteGroup.visible) {
        const elapsed = stage===7 ? 1 : tNorm;
        const slide = Math.min(1,elapsed / anchors.cashSlideEndNormTime);
        const grip = THREE.MathUtils.smoothstep(elapsed,anchors.cashGrabNormTime,anchors.cashGrabNormTime+.085);
        const hold = rig.index.getWorldPosition(_tmpV1).lerp(rig.thumb.getWorldPosition(_tmpV2),.5);
        const q = userActor.bones.rightHand.getWorldQuaternion(_tmpQ1).multiply(userActor.restQInv.rightHand);
        banknoteGroup.position.fromArray(anchors.cashSlotWorld).lerp(_tmpV2.fromArray(anchors.cashOutWorld),slide).lerp(hold,grip);
        banknoteGroup.quaternion.identity().slerp(q,grip);
      }
    }

    if (preset==="headset" && assetsReady) {
      // Track the head without undoing the viewer's orbit around the earpieces.
      const focus=glassesObj.localToWorld(new THREE.Vector3(.022,.058,0));
      if (camLerpTarget) {
        camLerpTarget.pos.add(focus.clone().sub(camLerpTarget.target));
        camLerpTarget.target.copy(focus);
      } else {
        camera.position.add(focus.clone().sub(controls.target));
        controls.target.copy(focus);
      }
    }
    if (camLerpTarget) {
      const progress = 1-Math.exp(-10*dt);
      camera.position.lerp(camLerpTarget.pos, progress);
      controls.target.lerp(camLerpTarget.target, progress);
      if (camera.position.distanceTo(camLerpTarget.pos) < 0.03) camLerpTarget = null;
    }
    controls.update();

    renderer.render(scene, camera);
    updateCalloutPositions();
  }

  function cameraPose(name) {
    if (name==="headset" && glassesObj) {
      const target=glassesObj.localToWorld(new THREE.Vector3(.022,.058,0));
      const offset=new THREE.Vector3(.154,.014,.362);
      if (camera.aspect<1) offset.multiplyScalar(1/camera.aspect);
      return {pos:target.clone().add(offset),target};
    }
    if (phase === "walk") {
      if (name === "detail") return {pos:new THREE.Vector3(-1.32,1.36,1.55),target:walking.clone().add(new THREE.Vector3(0,1,0))};
      if (name === "side") return {pos:new THREE.Vector3(-.65,1.56,4.94), target:new THREE.Vector3(-.62,.94,0)};
      if (name === "bystander") return {pos:new THREE.Vector3(-3.63,2.29,-3.81), target:new THREE.Vector3(-.89,.93,0)};
      if (name === "user") return {pos:new THREE.Vector3(-3.45,1.75,.55),target:new THREE.Vector3(-.5,.9,0)};
      return CAM_PRESETS.path;
    }
    if (name === "iso" && isPos()) return CAM_PRESETS.counter;
    if (name !== "detail") return CAM_PRESETS[name] || CAM_PRESETS.iso;
    const pair = {
      1:[[.13,1.65,.445],[-.24,1.59,.02]],
      2:[[-.15,1.28,.51],[.052,.97,0]],
      5:[[-.32,1.55,-.48],[-.02,1.21,-.04]],
      6:[[-.24,1.26,.66],[.06,1,.02]],
      7:[[-.24,1.24,.64],[-.22,1,.12]]
    }[stage];
    return pair ? {pos:new THREE.Vector3(...pair[0]),target:new THREE.Vector3(...pair[1])} : CAM_PRESETS.detail;
  }

  function applyLocation() {
    locations.switchTo(mission);
    if (!assetsReady) return;
    atmGroup.visible = !isPos();
    bystanderActor.root.visible = mission === null;
    distLineObj.visible = mission === null;
    userActor.root.position.fromArray(anchors.userPos);
    if (mission!==null) userActor.root.position.copy(walking);
    whiteCaneObj.position.fromArray(anchors.whiteCanePos);
    whiteCaneObj.rotation.set(...anchors.whiteCaneRotEuler);
  }

  function walkingCane() {
    // +X forward, +Z right. The roller stays at ground level. As the left
    // foot advances, the tip sweeps right, then returns with the other foot.
    const park=new THREE.Vector3().fromArray(anchors.whiteCanePos);
    const remaining=anchors.userPos[0]-walking.x;
    const dock=1-THREE.MathUtils.smoothstep(remaining,0,.70);
    const grip=walking.clone().add(new THREE.Vector3(.21,0,.012));
    grip.z=THREE.MathUtils.lerp(grip.z,park.z,dock);
    grip.x+=dock*(park.x-anchors.userPos[0]-.21);
    const dx=Math.min(.49,Math.max(0,park.x-grip.x)*.88);
    const dz=Math.sin(gait)*.255*(1-dock);
    grip.y=Math.sqrt(1.08**2-dx**2-dz**2);
    whiteCaneObj.position.set(grip.x+dx,0,grip.z+dz);
    const axis=grip.clone().sub(whiteCaneObj.position).normalize();
    whiteCaneObj.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis);
    return {grip,axis,dock,weight:1-THREE.MathUtils.smoothstep(releaseTime,0,.36)};
  }

  const practiceView = {
    start(i, distance, lane) {
      phase = "walk";
      mission = i;
      this.walk(distance,lane);
      gait = 0;
      walking.copy(destination);
      applyLocation();
      playbackSpeed = 1;
      isPlaying = true;
      resize();
      document.querySelector('[data-3d-cam="iso"]').click();
    },
    walk(distance,lane) {
      destination.fromArray(anchors.userPos).add(new THREE.Vector3(-.42*distance,0,.42*lane));
    },
    focus(dir) {
      activeDir = dir;
    },
    pose(n,next,dir) {
      phase = next;
      resize();
      activeDir = dir;
      Scene3D.setStage(n);
      if (phase==="tap" || phase==="cancel") {
        if (phase==="cancel") this.walk(0,0);
        document.querySelector('[data-3d-cam="iso"]').click();
      }
    },
    demo() {
      mission = null;
      phase = "";
      applyLocation();
      resize();
      document.querySelector('[data-3d-cam="iso"]').click();
      playbackSpeed = elSpeed();
      Scene3D.setStage(1);
      isPlaying = document.getElementById("btn-3d-play").getAttribute("aria-pressed")==="true";
    }
  };

  function elSpeed() {
    return document.getElementById("btn-3d-speed").getAttribute("aria-pressed")==="true" ? .5 : 1;
  }

  function resize() {
    if (!canvas || !renderer || !camera) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    width = rect.width; height = rect.height;
    camera.aspect = width / height;
    camera.fov = Math.max(36, 2*Math.atan((phase==="walk" ? .45 : .35) / camera.aspect) * 180/Math.PI);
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
      controls.minDistance = .38;
      controls.maxDistance = 8.5;
      controls.addEventListener("start", function () { camLerpTarget = null; });

      scene.add(new THREE.HemisphereLight(0xFFFDFB, 0xD2C7BC, 0.95));

      const key = new THREE.DirectionalLight(0xFFF8F0, 1.85);
      key.position.set(2.4, 4.6, 3.2);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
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

      locations = buildLocations(scene);
      locations.switchTo(null);
      game = initPractice(practiceView);
      new ResizeObserver(resize).observe(canvas);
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
      if (preset === "detail") Scene3D.setCamera("detail");
      if (onStageChangeCb) onStageChangeCb(stage);
    },

    getStage: function () { return stage; },

    setSpatialFocus: function (dir) {
      if (dir === "left" || dir === "center" || dir === "right") {
        activeDir = dir;
        updateMenuCards();
      }
    },

    startMission: function (index) { game.start(index); },

    setCamera: function (name) {
      preset = name;
      controls.maxPolarAngle = Math.PI * (name==="headset" ? .68 : .49);
      const p = cameraPose(name);
      if (phase === "walk" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        camLerpTarget = null;
        camera.position.copy(p.pos);
        controls.target.copy(p.target);
        controls.update();
      } else camLerpTarget = { pos: p.pos.clone(), target: p.target.clone() };
    },

    zoomBy: function (delta) {
      const dir = new THREE.Vector3().subVectors(camera.position, controls.target).normalize();
      const nextDist = Math.max(.38, Math.min(8.5, camera.position.distanceTo(controls.target) + delta));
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
      const caption = mission === null ? "ATM demo · Stage " + stage + " / " + TOTAL_STAGES
        : document.getElementById("mission-title").textContent + " · " + document.getElementById("mission-step").textContent;
      g.fillText("SONIC-ZK · " + caption, 22, out.height - barH * 0.36, out.width - 44);

      const link = document.createElement("a");
      link.download = "sonic-zk-demo-3d-stage-0" + stage + ".png";
      link.href = out.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
  };

  window.SonicZK.Scene3D = Scene3D;
  window.dispatchEvent(new CustomEvent("soniczk:scene3d-ready"));
})();
