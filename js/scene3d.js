/* ==========================================================================
   SONIC-ZK Real WebGL PBR 3D Demonstration (Three.js v0.170.0 + Local GLB)
   Uses the user's own rigged 3D characters exported from Blender 5.1:
   - assets/models/user-human.glb       (Sensei / Pak Guru — Main User)
   - assets/models/bystander-human.glb  (Bu Guru — Bystander at 1.0 m)
   - assets/models/atm-kiosk.glb        (Beveled ATM-SMD-04)
   - assets/models/smart-glasses.glb    (Bone-Conduction Eyewear)
   - assets/models/smartphone.glb       (Companion Smartphone)
   ========================================================================== */

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

window.SonicZK = window.SonicZK || {};

(function () {
  "use strict";

  let canvas = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let controls = null;
  let pmrem = null;
  let clock = new THREE.Clock();
  let overlayLayer = null;

  let width = 920;
  let height = 490;
  let stage = 1;
  let activeDir = "left";
  let isPlaying = true;
  let showLabels = true;
  let stageElapsed = 0;
  let onStageChangeCb = null;
  let rafId = null;
  let assetsReady = false;

  /* Camera presets (user at x=-0.88 facing +X, ATM at x=+0.88 facing -X) */
  const CAM_PRESETS = {
    iso:       { pos: new THREE.Vector3(-0.32, 2.02, 4.18), target: new THREE.Vector3(-0.08, 1.05, 0.0) },
    side:      { pos: new THREE.Vector3(0.05, 1.48, 3.85),  target: new THREE.Vector3(0.02, 1.05, 0.0) },
    user:      { pos: new THREE.Vector3(-2.15, 1.72, 1.42), target: new THREE.Vector3(0.55, 1.24, 0.0) },
    bystander: { pos: new THREE.Vector3(-2.95, 1.88, -1.75),target: new THREE.Vector3(0.18, 1.10, 0.0) }
  };

  let camLerpTarget = null;

  /* Scene actor refs */
  let userActor = null;
  let bystanderActor = null;
  let atmGroup = null;
  let atmScreenMesh = null;
  let phoneScreenMesh = null;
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

  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ----------------------------------------------------------------------
     CanvasTextures (Figma Screen A/B/C & Mobile Companion)
     ---------------------------------------------------------------------- */
  function makeAtmTexture(mode) {
    const c = document.createElement("canvas");
    c.width = 640; c.height = 512;
    const g = c.getContext("2d");

    if (mode === "A") {
      g.fillStyle = "#F7F3EE"; g.fillRect(0, 0, 640, 512);
      g.fillStyle = "#4E3342"; g.fillRect(0, 0, 640, 68);
      g.fillStyle = "#F7F3EE"; g.font = "700 20px ui-monospace, Consolas, monospace";
      g.fillText("ATM-SMD-04 · SONIC-ZK ENABLED", 32, 42);
      g.fillStyle = "#84777C"; g.font = "700 16px ui-monospace, Consolas, monospace";
      g.fillText("SCREEN A / READY", 40, 140);
      g.fillStyle = "#1F181B"; g.font = "800 54px Inter, sans-serif";
      g.fillText("Tap Smartphone", 40, 210);
      g.fillText("to Begin", 40, 272);
      g.fillStyle = "#685D62"; g.font = "500 21px Inter, sans-serif";
      g.fillText("Continue privately on your eyewear.", 40, 326);
      g.fillStyle = "#EAE2D8"; g.fillRect(430, 130, 172, 230);
      g.strokeStyle = "#4E3342"; g.lineWidth = 4; g.strokeRect(466, 176, 100, 122);
      g.fillStyle = "#4E3342"; g.font = "700 14px ui-monospace, Consolas, monospace";
      g.fillText("NFC PAD 01", 470, 336);
    } else if (mode === "B") {
      g.fillStyle = "#121112"; g.fillRect(0, 0, 640, 512);
      g.strokeStyle = "#342E31"; g.lineWidth = 2;
      g.beginPath(); g.moveTo(32, 72); g.lineTo(608, 72); g.stroke();
      g.fillStyle = "#9F969A"; g.font = "700 18px ui-monospace, Consolas, monospace";
      g.fillText("ATM-SMD-04 · PRIVACY MODE", 32, 46);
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
      g.beginPath(); g.moveTo(32, 72); g.lineTo(608, 72); g.stroke();
      g.fillStyle = "#4E3342"; g.font = "700 18px ui-monospace, Consolas, monospace";
      g.fillText("ATM-SMD-04 · CASH DISPENSE", 32, 46);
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
    return tex;
  }

  function makePhoneTexture(dark) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = dark ? "#121112" : "#F7F3EE";
    g.fillRect(0, 0, 256, 512);
    g.fillStyle = dark ? "#F3EEF0" : "#4E3342";
    g.font = "700 22px ui-monospace, Consolas, monospace";
    g.fillText("SONIC-ZK", 24, 58);
    if (dark) {
      g.fillStyle = "#967486";
      for (let i = 0; i < 19; i++) {
        const h = 18 + Math.sin(i * 0.7) * 28 + 30;
        g.fillRect(26 + i * 11, 256 - h / 2, 6, h);
      }
      g.fillStyle = "#A83E2B"; g.fillRect(20, 420, 216, 58);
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
     Rig-Agnostic Auto-Rig Pro / Mixamo Bone Normalization & Quaternion Aim
     ---------------------------------------------------------------------- */
  function findBoneByCandidates(root, candidates) {
    let found = null;
    root.traverse(function (obj) {
      if (found || !obj.isBone) return;
      const n = obj.name.toLowerCase();
      for (let i = 0; i < candidates.length; i++) {
        if (n === candidates[i] || n.endsWith(":" + candidates[i])) {
          found = obj;
          return;
        }
      }
    });
    return found;
  }

  function normalizeCharacter(gltfScene, targetHeight, pos, rotY) {
    const wrapper = new THREE.Group();
    wrapper.add(gltfScene);

    // Ensure proper shadows & double-sided cloth/hair/hijab shells
    gltfScene.traverse(function (o) {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(function (m) {
          if (!m) return;
          m.side = THREE.DoubleSide;
          if (m.opacity < 0.05) {
            m.transparent = true;
            m.depthWrite = false;
          }
        });
      }
    });

    wrapper.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(gltfScene);
    const size = new THREE.Vector3();
    box.getSize(size);
    const scale = size.y > 0.001 ? targetHeight / size.y : 1.0;

    gltfScene.scale.setScalar(scale);
    wrapper.updateMatrixWorld(true);

    const box2 = new THREE.Box3().setFromObject(gltfScene);
    gltfScene.position.y -= box2.min.y;
    wrapper.position.copy(pos);
    wrapper.rotation.y = rotY;
    wrapper.updateMatrixWorld(true);

    const bones = {
      spine:     findBoneByCandidates(gltfScene, ["spine_02.x", "spine_02x", "spine_01.x", "spine1", "spine"]),
      head:      findBoneByCandidates(gltfScene, ["head.x", "headx", "head"]),
      armL:      findBoneByCandidates(gltfScene, ["c_arm_twist_offset.l", "c_arm_twist_offsetl", "arm_stretch.l", "leftarm"]),
      forearmL:  findBoneByCandidates(gltfScene, ["forearm_stretch.l", "forearm_stretchl", "forearm.l", "leftforearm"]),
      handL:     findBoneByCandidates(gltfScene, ["hand.l", "handl", "lefthand"]),
      armR:      findBoneByCandidates(gltfScene, ["c_arm_twist_offset.r", "c_arm_twist_offsetr", "arm_stretch.r", "rightarm"]),
      forearmR:  findBoneByCandidates(gltfScene, ["forearm_stretch.r", "forearm_stretchr", "forearm.r", "rightforearm"]),
      handR:     findBoneByCandidates(gltfScene, ["hand.r", "handr", "righthand"])
    };

    // Snapshot rest quaternions & world limb directions once
    const rest = {};
    const tmpA = new THREE.Vector3();
    const tmpB = new THREE.Vector3();
    Object.keys(bones).forEach(function (k) {
      if (bones[k]) {
        rest[k] = bones[k].quaternion.clone();
      }
    });

    const limbDirs = {};
    function recordDir(key, startBone, endBone) {
      if (!startBone || !endBone) return;
      startBone.getWorldPosition(tmpA);
      endBone.getWorldPosition(tmpB);
      limbDirs[key] = tmpB.sub(tmpA).normalize();
    }
    recordDir("armL", bones.armL, bones.forearmL);
    recordDir("forearmL", bones.forearmL, bones.handL);
    recordDir("armR", bones.armR, bones.forearmR);
    recordDir("forearmR", bones.forearmR, bones.handR);

    scene.add(wrapper);
    return { wrapper: wrapper, gltfScene: gltfScene, scale: scale, bones: bones, rest: rest, limbDirs: limbDirs };
  }

  /* Aim a bone so its segment points along targetWorldDir cleanly in any rig */
  const _parentWorldQ = new THREE.Quaternion();
  const _boneRestWorldQ = new THREE.Quaternion();
  const _deltaWorldQ = new THREE.Quaternion();
  const _desiredWorldQ = new THREE.Quaternion();
  const _curWorldA = new THREE.Vector3();
  const _curWorldB = new THREE.Vector3();
  const _curWorldDir = new THREE.Vector3();

  function aimLimbWorld(actor, boneKey, childKey, targetWorldDir, weight) {
    const bone = actor.bones[boneKey];
    const child = actor.bones[childKey];
    if (!bone || !child || !actor.rest[boneKey]) return;

    // Reset to rest before measuring cleanly so frames never accumulate drift
    bone.quaternion.copy(actor.rest[boneKey]);
    if (!bone.parent) return;
    bone.parent.updateWorldMatrix(true, false);
    bone.updateWorldMatrix(true, true);

    bone.getWorldPosition(_curWorldA);
    child.getWorldPosition(_curWorldB);
    _curWorldDir.subVectors(_curWorldB, _curWorldA).normalize();
    if (_curWorldDir.lengthSq() < 0.001) return;

    const normTarget = targetWorldDir.clone().normalize();
    _deltaWorldQ.setFromUnitVectors(_curWorldDir, normTarget);

    bone.parent.getWorldQuaternion(_parentWorldQ);
    bone.getWorldQuaternion(_boneRestWorldQ);

    _desiredWorldQ.multiplyQuaternions(_deltaWorldQ, _boneRestWorldQ);
    const localTargetQ = _parentWorldQ.clone().invert().multiply(_desiredWorldQ);
    bone.quaternion.copy(actor.rest[boneKey]).slerp(localTargetQ, weight);
    bone.updateWorldMatrix(true, true);
  }

  function applyActorPose(actor, opts) {
    if (!actor || !actor.bones) return;
    // Reset spine & head softly
    if (actor.bones.spine && actor.rest.spine) {
      actor.bones.spine.quaternion.copy(actor.rest.spine);
      actor.bones.spine.rotateX((opts.breath || 0) * 0.015);
    }
    if (actor.bones.head && actor.rest.head) {
      actor.bones.head.quaternion.copy(actor.rest.head);
      actor.bones.head.rotateY(opts.headYaw || 0);
    }

    // Both characters stand facing +X toward ATM
    // Relaxed natural arms pointing downward beside hips with slight forward bend
    const downL = new THREE.Vector3(0.06, -0.98, -0.18);
    const downForeL = new THREE.Vector3(0.24, -0.95, -0.12);
    const downR = new THREE.Vector3(0.06, -0.98, 0.18);
    const downForeR = new THREE.Vector3(0.24, -0.95, 0.12);

    // Reaching left arm forward/down to tap smartphone on ATM NFC shelf
    const reachArmL = new THREE.Vector3(0.72, -0.66, -0.10);
    const reachForeL = new THREE.Vector3(0.94, -0.28, 0.08);

    // Gesturing right arm gently toward 3 floating spatial menu cards
    const swingZ = opts.gSwing || 0;
    const gestArmR = new THREE.Vector3(0.68, -0.52, 0.24 + swingZ * 0.18);
    const gestForeR = new THREE.Vector3(0.86, 0.28, 0.08 + swingZ * 0.26);

    const tL = new THREE.Vector3().lerpVectors(downL, reachArmL, opts.reach || 0);
    const tFL = new THREE.Vector3().lerpVectors(downForeL, reachForeL, opts.reach || 0);
    const tR = new THREE.Vector3().lerpVectors(downR, gestArmR, opts.gesture || 0);
    const tFR = new THREE.Vector3().lerpVectors(downForeR, gestForeR, opts.gesture || 0);

    aimLimbWorld(actor, "armL", "forearmL", tL, 1.0);
    aimLimbWorld(actor, "forearmL", "handL", tFL, 1.0);
    aimLimbWorld(actor, "armR", "forearmR", tR, 1.0);
    aimLimbWorld(actor, "forearmR", "handR", tFR, 1.0);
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
    const defs = [
      { pos: new THREE.Vector3(-1.82, 1.82, -0.58), title: "ORANG SEBELAH (1,0 m)", sub: "0 dB kebocoran audio", tone: "light" },
      { pos: new THREE.Vector3(-0.88, 1.98, 0.0),   title: "BONE-CONDUCTION", sub: "Audio spasial privat", tone: "plum" }
    ];
    if (stage === 1) {
      defs.push({ pos: new THREE.Vector3(0.88, 2.08, 0.0), title: "ATM-SMD-04 · SCREEN A", sub: "Siap deteksi NFC", tone: "light" });
    } else if (stage === 2) {
      defs.push({ pos: new THREE.Vector3(0.88, 2.08, 0.0), title: "SCREEN B · PRIVACY", sub: "Layar publik gelap", tone: "dark" });
    } else if (stage === 3) {
      defs.push({ pos: new THREE.Vector3(0.05, 2.08, 0.0), title: "MENU SPASIAL 3 ARAH", sub: "Kiri / Tengah / Kanan", tone: "plum" });
      defs.push({ pos: new THREE.Vector3(0.88, 2.08, 0.0), title: "SCREEN B · PRIVACY", sub: "Input di perangkat user", tone: "dark" });
    } else if (stage === 4) {
      defs.push({ pos: new THREE.Vector3(0.15, 1.92, 0.0), title: "BUKTI zk-SNARK (192 B)", sub: "0 bit biometrik dikirim", tone: "emerald" });
    } else {
      defs.push({ pos: new THREE.Vector3(0.88, 2.08, 0.0), title: "SCREEN C · VERIFIED", sub: "Uang keluar di slot", tone: "emerald" });
    }
    setCallouts(defs);
  }

  function updateMenuCards() {
    if (!menuCards.length) return;
    const defs = [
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

  /* ----------------------------------------------------------------------
     Load Real Local Rigged Characters & Blender Industrial Props
     ---------------------------------------------------------------------- */
  function loadAllAssets() {
    const loader = new GLTFLoader();
    const loadingEl = document.getElementById("scene3d-loading");

    const loadOne = function (url) {
      return new Promise(function (resolve, reject) {
        loader.load(url, resolve, undefined, reject);
      });
    };

    Promise.all([
      loadOne("assets/models/user-human.glb"),
      loadOne("assets/models/bystander-human.glb"),
      loadOne("assets/models/atm-kiosk.glb"),
      loadOne("assets/models/smart-glasses.glb"),
      loadOne("assets/models/smartphone.glb")
    ]).then(function (results) {
      const userGltf = results[0];
      const bystanderGltf = results[1];
      const atmGltf = results[2];
      const glassesGltf = results[3];
      const phoneGltf = results[4];

      // Auto-Rig Pro Blender front is -Y -> glTF +Z -> rotate +PI/2 around Y to face +X (toward ATM)
      userActor = normalizeCharacter(userGltf.scene, 1.72, new THREE.Vector3(-0.88, 0, 0), Math.PI * 0.5);
      bystanderActor = normalizeCharacter(bystanderGltf.scene, 1.62, new THREE.Vector3(-1.82, 0, -0.58), Math.PI * 0.42);

      // Attach Blender Bone-Conduction Smart Glasses to Sensei's head bone (scaled to real meters)
      if (userActor.bones.head) {
        const glasses = glassesGltf.scene;
        const inv = 1.0 / (userActor.scale || 1);
        glasses.scale.setScalar(inv * 1.12);
        glasses.position.set(0, 0.095 * inv, 0.045 * inv);
        glasses.traverse(function (o) {
          if (o.isMesh && o.name.includes("Lens_")) {
            o.material = new THREE.MeshPhysicalMaterial({
              color: 0x242830, roughness: 0.08, metalness: 0.1,
              transparent: true, opacity: 0.42
            });
          }
        });
        userActor.bones.head.add(glasses);

        const coneGeo = new THREE.ConeGeometry(0.24, 0.72, 28, 1, true);
        coneGeo.translate(0, -0.36, 0);
        coneGeo.rotateX(-Math.PI * 0.42);
        fovCone = new THREE.Mesh(
          coneGeo,
          new THREE.MeshBasicMaterial({ color: 0x967486, transparent: true, opacity: 0.055, side: THREE.DoubleSide, depthWrite: false })
        );
        fovCone.scale.setScalar(inv);
        fovCone.position.set(0.055 * inv, 0.10 * inv, 0.09 * inv);
        userActor.bones.head.add(fovCone);
      }

      // Attach Blender Smartphone to Sensei's left hand bone (scaled to real meters)
      if (userActor.bones.handL) {
        const phone = phoneGltf.scene;
        const inv = 1.0 / (userActor.scale || 1);
        phone.scale.setScalar(inv * 1.12);
        phone.position.set(0.04 * inv, 0.02 * inv, 0.03 * inv);
        phone.rotation.set(Math.PI * 0.45, 0, Math.PI * 0.1);
        phone.traverse(function (o) {
          if (o.isMesh) {
            o.castShadow = true;
            if (o.name === "Phone_Screen") {
              phoneScreenMesh = o;
              o.material = new THREE.MeshStandardMaterial({ map: phoneTextures.light, roughness: 0.12 });
            }
          }
        });
        userActor.bones.handL.add(phone);
      }

      // Smooth tapered White Cane (complementary primary mobility aid)
      const caneGroup = new THREE.Group();
      const caneShaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.009, 1.02, 16),
        new THREE.MeshStandardMaterial({ color: 0xF7F3EE, roughness: 0.3 })
      );
      caneShaft.castShadow = true;
      caneGroup.add(caneShaft);
      const caneTip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.009, 0.011, 0.18, 16),
        new THREE.MeshStandardMaterial({ color: 0xA83E2B, roughness: 0.35 })
      );
      caneTip.position.y = -0.58;
      caneGroup.add(caneTip);
      caneGroup.position.set(-0.74, 0.65, 0.26);
      caneGroup.rotation.set(0.10, 0, -0.16);
      scene.add(caneGroup);

      // ATM-SMD-04 Kiosk (Blender beveled industrial design)
      atmGroup = atmGltf.scene;
      atmGroup.position.set(0.88, 0, 0);
      atmGroup.rotation.y = -Math.PI * 0.5;
      atmGroup.traverse(function (o) {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          if (o.name === "ATM_Screen") {
            atmScreenMesh = o;
            o.material = new THREE.MeshStandardMaterial({ map: atmTextures.A, roughness: 0.14, metalness: 0.05 });
          }
        }
      });
      scene.add(atmGroup);

      // Asymmetric bone-conduction acoustic wave rings around Sensei's temples
      for (let i = 0; i < 2; i++) {
        const torusGeo = new THREE.TorusGeometry(0.085 + i * 0.065, 0.0045, 12, 32);
        const wl = new THREE.Mesh(torusGeo, new THREE.MeshBasicMaterial({ color: 0x967486, transparent: true, opacity: 0.65 }));
        const wr = new THREE.Mesh(torusGeo, new THREE.MeshBasicMaterial({ color: 0x967486, transparent: true, opacity: 0.65 }));
        wl.position.set(-0.88, 1.54, -0.17);
        wr.position.set(-0.88, 1.54, 0.17);
        scene.add(wl, wr);
        earWavesLeft.push(wl);
        earWavesRight.push(wr);
      }

      // Floating 3-Way Spatial Menu Cards (raised & spaced cleanly above cone)
      menuCardGroup = new THREE.Group();
      menuCardGroup.position.set(0.05, 1.72, 0.0);
      const offsets = [
        new THREE.Vector3(-0.44, -0.02, 0.04),
        new THREE.Vector3( 0.00,  0.14, 0.00),
        new THREE.Vector3( 0.44, -0.02, 0.04)
      ];
      offsets.forEach(function (pos) {
        const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.98, side: THREE.DoubleSide });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.20), mat);
        mesh.position.copy(pos);
        menuCardGroup.add(mesh);
        menuCards.push(mesh);
      });
      updateMenuCards();
      scene.add(menuCardGroup);

      // Glowing NFC Pulse Ring on ATM Shelf
      nfcPulseRing = new THREE.Mesh(
        new THREE.RingGeometry(0.075, 0.095, 36),
        new THREE.MeshBasicMaterial({ color: 0x1F6E53, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
      );
      nfcPulseRing.rotation.x = -Math.PI * 0.5;
      nfcPulseRing.position.set(0.51, 0.965, 0.08);
      scene.add(nfcPulseRing);

      // Zero-Knowledge 192 B Proof Packet Arc (Stage 4)
      zkCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0.42, 1.04, 0.05),
        new THREE.Vector3(0.28, 1.78, 0.0),
        new THREE.Vector3(0.70, 1.46, 0.0)
      );
      zkArcLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(zkCurve.getPoints(32)),
        new THREE.LineDashedMaterial({ color: 0x1F6E53, dashSize: 0.05, gapSize: 0.04, transparent: true, opacity: 0.75 })
      );
      zkArcLine.computeLineDistances();
      scene.add(zkArcLine);

      zkOrb = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.052, 2),
        new THREE.MeshPhysicalMaterial({ color: 0x1F6E53, emissive: 0x1F6E53, emissiveIntensity: 0.9, roughness: 0.12, metalness: 0.1 })
      );
      scene.add(zkOrb);

      // Smooth banknotes sliding out of ATM slot (Stage 5)
      banknoteGroup = new THREE.Group();
      const billGeo = new THREE.BoxGeometry(0.16, 0.004, 0.08);
      for (let b = 0; b < 3; b++) {
        const bill = new THREE.Mesh(billGeo, new THREE.MeshStandardMaterial({ color: b % 2 === 0 ? 0x1F6E53 : 0x2F8B6A, roughness: 0.55 }));
        bill.position.set(-b * 0.014, b * 0.006, 0);
        bill.rotation.z = b * 0.04;
        banknoteGroup.add(bill);
      }
      banknoteGroup.position.set(0.60, 0.715, 0);
      scene.add(banknoteGroup);

      assetsReady = true;
      if (loadingEl) loadingEl.style.display = "none";
      refreshStageCallouts();
    }).catch(function (err) {
      if (loadingEl) {
        loadingEl.textContent = "Gagal memuat model 3D (" + (err && err.message ? err.message : "unknown") + "). Buka lewat http://localhost.";
      }
    });
  }

  /* ----------------------------------------------------------------------
     Render Loop
     ---------------------------------------------------------------------- */
  const stateAnim = { reach: 0, gesture: 0, cash: 0 };

  function animate() {
    rafId = window.requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;

    if (isPlaying) {
      stageElapsed += dt;
      if (stageElapsed >= 3.8) {
        stageElapsed = 0;
        stage = stage >= 5 ? 1 : stage + 1;
        if (stage === 3) {
          const cycle = ["left", "center", "right"];
          activeDir = cycle[(cycle.indexOf(activeDir) + 1) % 3];
          updateMenuCards();
        }
        refreshStageCallouts();
        if (onStageChangeCb) onStageChangeCb(stage);
      }
    }

    if (camLerpTarget) {
      camera.position.lerp(camLerpTarget.pos, 0.08);
      controls.target.lerp(camLerpTarget.target, 0.08);
      if (camera.position.distanceTo(camLerpTarget.pos) < 0.03) camLerpTarget = null;
    }
    controls.update();

    if (assetsReady) {
      const targetReach = (stage === 2 || stage === 3 || stage === 4) ? 1.0 : 0.0;
      const targetGesture = stage === 3 ? 1.0 : (stage === 4 ? 0.35 : 0.0);
      const targetCash = stage === 5 ? 1.0 : 0.0;
      stateAnim.reach = lerp(stateAnim.reach, targetReach, 0.07);
      stateAnim.gesture = lerp(stateAnim.gesture, targetGesture, 0.08);
      stateAnim.cash = lerp(stateAnim.cash, targetCash, 0.06);

      const gSwing = stage === 3 ? (activeDir === "left" ? -0.8 : (activeDir === "right" ? 0.8 : 0)) : 0;
      applyActorPose(userActor, {
        breath: Math.sin(t * 2.1),
        reach: stateAnim.reach,
        gesture: stateAnim.gesture,
        gSwing: gSwing,
        headYaw: gSwing * 0.14
      });
      applyActorPose(bystanderActor, {
        breath: Math.sin(t * 1.8 + 1.2),
        reach: 0,
        gesture: 0,
        headYaw: 0.16
      });

      if (atmScreenMesh) {
        const want = stage === 1 ? atmTextures.A : (stage === 5 ? atmTextures.C : atmTextures.B);
        if (atmScreenMesh.material.map !== want) {
          atmScreenMesh.material.map = want;
          atmScreenMesh.material.needsUpdate = true;
        }
      }
      if (phoneScreenMesh) {
        const wantP = stage === 3 ? phoneTextures.dark : phoneTextures.light;
        if (phoneScreenMesh.material.map !== wantP) {
          phoneScreenMesh.material.map = wantP;
          phoneScreenMesh.material.needsUpdate = true;
        }
      }

      const activeAudio = stage >= 2;
      const lScale = activeDir === "left" ? 1.0 : (activeDir === "center" ? 0.72 : 0.25);
      const rScale = activeDir === "right" ? 1.0 : (activeDir === "center" ? 0.72 : 0.25);
      earWavesLeft.forEach(function (m, i) {
        m.visible = activeAudio;
        if (!activeAudio) return;
        const p = (t * 0.9 + i * 0.5) % 1;
        m.scale.setScalar((0.75 + p * 0.85) * (0.7 + lScale * 0.5));
        m.material.opacity = (1 - p) * 0.78 * lScale;
      });
      earWavesRight.forEach(function (m, i) {
        m.visible = activeAudio;
        if (!activeAudio) return;
        const p = (t * 0.9 + i * 0.5) % 1;
        m.scale.setScalar((0.75 + p * 0.85) * (0.7 + rScale * 0.5));
        m.material.opacity = (1 - p) * 0.78 * rScale;
      });

      if (menuCardGroup) {
        menuCardGroup.visible = stage === 3;
        if (stage === 3) {
          menuCardGroup.lookAt(camera.position.x, menuCardGroup.position.y, camera.position.z);
        }
      }
      if (fovCone) fovCone.visible = stage === 3;

      if (nfcPulseRing) {
        const p = (t * 0.9) % 1;
        nfcPulseRing.scale.setScalar(0.9 + p * 1.45);
        nfcPulseRing.material.opacity = (1 - p) * (stage === 2 ? 0.9 : 0.45);
        nfcPulseRing.material.color.setHex(stage >= 2 ? 0x1F6E53 : 0x4E3342);
      }

      if (zkOrb && zkArcLine) {
        const showZk = stage === 4;
        zkOrb.visible = showZk; zkArcLine.visible = showZk;
        if (showZk) {
          zkOrb.position.copy(zkCurve.getPoint((t * 0.55) % 1));
          zkOrb.rotation.y += dt * 3;
        }
      }

      if (banknoteGroup) {
        banknoteGroup.visible = stateAnim.cash > 0.05;
        banknoteGroup.position.x = 0.62 - stateAnim.cash * 0.24;
      }
    }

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
      renderer.toneMappingExposure = 1.04;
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
      controls.minDistance = 2.0;
      controls.maxDistance = 8.5;
      controls.addEventListener("start", function () { camLerpTarget = null; });

      scene.add(new THREE.HemisphereLight(0xFFFDFB, 0xD2C7BC, 0.92));

      const key = new THREE.DirectionalLight(0xFFF8F0, 1.85);
      key.position.set(2.8, 4.8, 3.2);
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      const s = 3.6;
      key.shadow.camera.left = -s; key.shadow.camera.right = s;
      key.shadow.camera.top = s; key.shadow.camera.bottom = -s;
      key.shadow.bias = -0.0005;
      scene.add(key);

      const rim = new THREE.DirectionalLight(0xC9A8BA, 0.65);
      rim.position.set(-3.2, 2.8, -2.5);
      scene.add(rim);

      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(3.4, 3.5, 0.06, 64),
        new THREE.MeshStandardMaterial({ color: 0xF7F3EE, roughness: 0.78, metalness: 0.02 })
      );
      plinth.position.y = -0.03;
      plinth.receiveShadow = true;
      scene.add(plinth);

      const distLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-0.88, 0.008, 0),
          new THREE.Vector3(-1.82, 0.008, -0.58)
        ]),
        new THREE.LineDashedMaterial({ color: 0xA83E2B, dashSize: 0.08, gapSize: 0.06 })
      );
      distLine.computeLineDistances();
      scene.add(distLine);

      atmTextures = { A: makeAtmTexture("A"), B: makeAtmTexture("B"), C: makeAtmTexture("C") };
      phoneTextures = { light: makePhoneTexture(false), dark: makePhoneTexture(true) };

      createCalloutLayer();
      resize();
      loadAllAssets();

      if (rafId) window.cancelAnimationFrame(rafId);
      clock = new THREE.Clock();
      rafId = window.requestAnimationFrame(animate);
    },

    resize: resize,

    setStage: function (n) {
      stage = Math.max(1, Math.min(5, Number(n) || 1));
      stageElapsed = 0;
      refreshStageCallouts();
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
      const nextDist = Math.max(2.0, Math.min(8.5, camera.position.distanceTo(controls.target) + delta));
      camLerpTarget = { pos: controls.target.clone().addScaledVector(dir, nextDist), target: controls.target.clone() };
    },

    setPlaying: function (val) { isPlaying = Boolean(val); },
    isPlaying: function () { return isPlaying; },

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
      g.fillText("SONIC-ZK (EARLY CONCEPT) · TAHAP 0" + stage + " / 05 · WEBGL 3D ASSET DEMO", 22, out.height - barH * 0.36);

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
