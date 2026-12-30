/* ==========================================================================
   SONIC-ZK Client-Side Zero-Knowledge Proof Simulator (Groth16-style)
   Supports Adaptive 3-Tier Local Auth (Fingerprint / Gesture / Clicker)
   Uses Web Crypto SHA-256 with pure-JS deterministic fallback for file://
   ========================================================================== */

window.SonicZK = window.SonicZK || {};

(function () {
  "use strict";

  const spentNullifiers = new Set();

  function fallbackHashHex(input) {
    const seeds = [
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ];
    const h = seeds.slice();
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      for (let j = 0; j < 8; j++) {
        h[j] = Math.imul(h[j] ^ ((ch + i * 31 + j * 17) >>> 0), 0x01000193) >>> 0;
        h[j] = ((h[j] << 7) | (h[j] >>> 25)) >>> 0;
      }
    }
    return h.map(function (v) { return v.toString(16).padStart(8, "0"); }).join("");
  }

  async function sha256Hex(message) {
    try {
      if (window.crypto && window.crypto.subtle && typeof TextEncoder !== "undefined") {
        const bytes = new TextEncoder().encode(message);
        const digest = await window.crypto.subtle.digest("SHA-256", bytes);
        return Array.from(new Uint8Array(digest))
          .map(function (b) { return b.toString(16).padStart(2, "0"); })
          .join("");
      }
    } catch (_) {}
    return fallbackHashHex(message);
  }

  function makeNonceHex(len) {
    const chars = "0123456789abcdef";
    let out = "";
    for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * 16)];
    return "0x" + out;
  }

  const ZKProver = {
    createChallenge: function (merchantId, amount) {
      return {
        merchant_id: merchantId,
        amount_idr: amount,
        challenge_nonce: makeNonceHex(16),
        timestamp: new Date().toISOString(),
        protocol: "SONIC-ZK/Groth16-Sim-v2"
      };
    },

    resetNullifiers: function () {
      spentNullifiers.clear();
    },

    generateProof: async function (params) {
      const start = performance.now();

      const authMethod = String(params.authMethod || "fingerprint");
      const sensorType = String(params.sensorType || "capacitive");
      const authToken = String(params.authToken || "");
      const expectedToken = String(params.expectedToken || "BIO-FINGERPRINT-LOCAL-OK");
      const salt = String(params.salt || "sonic-zk-vault-salt-v1");
      const balance = Number(params.balance) || 0;
      const amount = Number(params.amount) || 0;
      const merchantId = String(params.merchantId || "ATM-SMD-04");
      const nonce = String(params.nonce || makeNonceHex(12));
      const gestureConfidence = Number(params.gestureConfidence) || 97.4;
      const eegFocus = Number(params.eegFocus) || 68;

      const registeredAuthHash = await sha256Hex("AUTH|" + authMethod + "|" + expectedToken + "|" + salt);
      const witnessAuthHash = await sha256Hex("AUTH|" + authMethod + "|" + authToken + "|" + salt);
      const balanceCommitment = await sha256Hex("BAL|" + balance + "|" + salt);
      const nullifierHash = "0x" + (await sha256Hex("NULL|" + merchantId + "|" + nonce + "|" + salt)).slice(0, 32);

      const authValid = witnessAuthHash === registeredAuthHash;
      const solventValid = (balance - amount) >= 0;
      const nullifierFresh = !spentNullifiers.has(nullifierHash);
      const verified = authValid && solventValid && nullifierFresh;

      const piA = "0x" + (await sha256Hex("PI_A|" + witnessAuthHash + "|" + nonce)).slice(0, 40);
      const piB = "0x" + (await sha256Hex("PI_B|" + balanceCommitment + "|" + amount)).slice(0, 40);
      const piC = "0x" + (await sha256Hex("PI_C|" + piA + "|" + piB + "|" + nullifierHash)).slice(0, 40);

      await new Promise(function (resolve) { setTimeout(resolve, 240); });
      const provingTimeMs = Math.max(48, Math.round(performance.now() - start));

      if (verified) spentNullifiers.add(nullifierHash);

      const authLabelMap = {
        fingerprint: "Phone fingerprint (" + sensorType + ")",
        gesture: "Secret three-gesture pattern",
        clicker: "Pocket clicker sequence"
      };

      const constraints = [
        {
          id: "Auth_Local_Constraint",
          label: "Auth_Local_Constraint",
          expression: "SHA256(localAuthToken || salt) == authCommitment",
          passed: authValid,
          detail: authValid
            ? (authLabelMap[authMethod] || authMethod) + " matched in the Secure Enclave (0 bits sent)."
            : "Local verification failed (" + (authLabelMap[authMethod] || authMethod) + " did not match)."
        },
        {
          id: "Solvency_Range_Constraint",
          label: "Solvency_Range_Constraint",
          expression: "privateBalance - txAmount >= 0 (range proof 64-bit)",
          passed: solventValid,
          detail: solventValid
            ? "Sufficient funds confirmed without revealing the balance."
            : "Insufficient funds. Your balance stays private."
        },
        {
          id: "Nullifier_Freshness_Constraint",
          label: "Nullifier_Freshness_Constraint",
          expression: "nullifierHash ∉ SpentNullifierSet",
          passed: nullifierFresh,
          detail: nullifierFresh
            ? "Fresh, unique identifier for replay and double-spend protection."
            : "This nullifier has already been used."
        }
      ];

      const privateWitness = {
        auth_method: authMethod,
        sensor_hardware: authMethod === "fingerprint" ? sensorType : "non-biometric fallback",
        auth_secret: "LOCKED IN SECURE ENCLAVE (0 bits transmitted)",
        wallet_balance_idr: balance,
        vault_salt: salt,
        gesture_confidence: gestureConfidence.toFixed(1) + "%",
        eeg_focus_index: eegFocus + "%"
      };

      const publicPayload = {
        protocol: "Groth16-Sim / BN254",
        merchant_id: merchantId,
        amount_idr: amount,
        challenge_nonce: nonce,
        nullifier_hash: nullifierHash,
        biometric_exposed: "NONE (0 bits)",
        pin_or_pattern_exposed: "NONE (0 bits)",
        balance_exposed: "NONE (0 bits)",
        identity_exposed: "NONE (0 bits)",
        proof_size_bytes: 192,
        proof: {
          pi_a: piA.slice(0, 18) + "...",
          pi_b: piB.slice(0, 18) + "...",
          pi_c: piC.slice(0, 18) + "..."
        },
        verified: verified
      };

      return {
        verified: verified,
        provingTimeMs: provingTimeMs,
        proofSizeBytes: 192,
        nullifierHash: nullifierHash,
        proofTuple: { pi_a: piA, pi_b: piB, pi_c: piC },
        constraints: constraints,
        privateWitness: privateWitness,
        publicPayload: publicPayload,
        timestamp: new Date().toISOString()
      };
    }
  };

  window.SonicZK.ZKProver = ZKProver;
})();
