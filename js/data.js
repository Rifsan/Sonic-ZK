/* ==========================================================================
   SONIC-ZK Static Data Registry (Early Concept)
   3-Way Asymmetric Spatial Menu + 3-Tier Adaptive Auth + Biometric Sensors
   ========================================================================== */

window.SonicZK = window.SonicZK || {};

window.SonicZK.DATA = {
  DEFAULT_WALLET: {
    privateBalance: 1250000,
    didCommitment: "did:zk:0x94a7...e31f",
    salt: "sonic-zk-vault-salt-v1"
  },

  /* 3-Tier Adaptive Verification (replaces heavy 12-key air PIN grid) */
  AUTH_METHODS: [
    {
      id: "fingerprint",
      label: "Phone Fingerprint",
      shortLabel: "Phone fingerprint",
      cta: "Verify with phone fingerprint",
      desc: "Uses the phone’s built-in biometric sensor. The camera stays off and the data stays in the Secure Enclave.",
      secretToken: "BIO-FINGERPRINT-LOCAL-OK"
    },
    {
      id: "gesture",
      label: "Secret Gesture Pattern",
      shortLabel: "Secret gesture pattern",
      cta: "Submit secret gesture pattern",
      desc: "If your phone has no fingerprint sensor, use three gestures (Left → Pinch → Right).",
      secretToken: "left-pinch-right"
    },
    {
      id: "clicker",
      label: "Pocket Clicker Sequence",
      shortLabel: "Secret clicker sequence",
      cta: "Submit pocket clicker sequence",
      desc: "In low light or without a camera, use the pocket clicker (Short → Short → Hold).",
      secretToken: "S-S-L"
    }
  ],

  GESTURE_SECRET_PATTERN: ["left", "pinch", "right"],
  CLICKER_SECRET_SEQUENCE: ["S", "S", "L"],

  FINGERPRINT_SENSORS: [
    {
      id: "capacitive",
      name: "Capacitive (static charge)",
      short: "Capacitive",
      detail: "Measures differences in electrical charge between the ridges and valleys of a fingerprint."
    },
    {
      id: "ultrasonic",
      name: "Ultrasonic (sound waves)",
      short: "Ultrasonic",
      detail: "Uses high-frequency sound waves to map the finger in 3D, even when wet."
    }
  ],

  SENSOR_COMPARISON: [
    {
      sensor: "Capacitive (static charge)",
      principle: "Differences in electrical charge between fingerprint ridges and valleys",
      wetFinger: "Sensitive to moisture or heavy perspiration",
      spoofing: "Moderate (higher than 2D optical scanning)",
      fit: "Common in midrange phones and modern electronic ID readers"
    },
    {
      sensor: "Ultrasonic (sound waves)",
      principle: "Reflected ultrasound builds a 3D map",
      wetFinger: "Can work with wet or sweaty fingers",
      spoofing: "High (measures pore depth in 3D)",
      fit: "Suggested for high-end devices and primary verification"
    },
    {
      sensor: "Optical (2D image)",
      principle: "Uses light to capture the surface of a fingerprint",
      wetFinger: "Moisture or glare can reduce accuracy",
      spoofing: "Low for 2D images without a liveness check",
      fit: "Lower priority for open public terminals"
    }
  ],

  SPATIAL_DIRECTIONS: {
    left:   { label: "Left",   pan: -0.88, freq: 420, spoken: "Spatial audio set to left." },
    center: { label: "Center", pan:  0.00, freq: 560, spoken: "Spatial audio set to center." },
    right:  { label: "Right",  pan:  0.88, freq: 700, spoken: "Spatial audio set to right." }
  },

  /* 3-Way Main Spatial Menu with Asymmetric Audio & Haptic Profiles */
  SPATIAL_MENU: [
    {
      id: "withdraw",
      dir: "left",
      dirLabel: "LEFT",
      title: "Withdraw cash",
      shortTitle: "Withdraw cash",
      desc: "Choose a withdrawal amount using left, center or right.",
      pan: -0.88,
      pitch: 430,
      audio: [100, 28, 15],   // [Left %, Center %, Right %]
      haptic: [100, 22, 15],  // [Left %, Center %, Right %]
      spoken: "Left. Withdraw cash. Vibration is strongest on the left."
    },
    {
      id: "balance",
      dir: "center",
      dirLabel: "CENTER",
      title: "Private balance check",
      shortTitle: "Check balance",
      desc: "Hear your balance through bone conduction while the ATM screen stays dark.",
      pan: 0.0,
      pitch: 560,
      audio: [30, 100, 30],
      haptic: [25, 100, 25],
      spoken: "Center. Check your balance privately. Vibration is strongest in the center."
    },
    {
      id: "transfer",
      dir: "right",
      dirLabel: "RIGHT",
      title: "Pay / transfer",
      shortTitle: "Pay / transfer",
      desc: "Authorize a merchant payment without revealing your PIN or identity.",
      pan: 0.88,
      pitch: 700,
      audio: [15, 28, 100],
      haptic: [15, 22, 100],
      spoken: "Right. Pay or transfer money. Vibration is strongest on the right."
    }
  ],

  /* Reused 3-Way Spatial Mapping for Amount Selection */
  AMOUNT_OPTIONS: [
    {
      id: "amt-100",
      dir: "left",
      dirLabel: "LEFT",
      title: "Rp 100,000",
      amount: 100000,
      pan: -0.88,
      pitch: 430,
      audio: [100, 28, 15],
      haptic: [100, 22, 15],
      spoken: "Left. One hundred thousand rupiah."
    },
    {
      id: "amt-300", dir: "center", dirLabel: "CENTER", title: "Rp 300,000", amount: 300000,
      pan: 0, pitch: 560, audio: [30, 100, 30], haptic: [25, 100, 25],
      spoken: "Center. Three hundred thousand rupiah."
    },
    {
      id: "amt-500", dir: "right", dirLabel: "RIGHT", title: "Rp 500,000", amount: 500000,
      pan: 0.88, pitch: 700, audio: [15, 28, 100], haptic: [15, 22, 100],
      spoken: "Right. Five hundred thousand rupiah."
    }
  ],

  PAYMENT_OPTIONS: [
    {
      id: "cancel", dir: "left", dirLabel: "LEFT", title: "Cancel", desc: "End the session without paying.",
      pan: -0.88, pitch: 430, audio: [100, 0, 15], haptic: [100, 0, 15],
      spoken: "Left. Cancel. Confirm to end the session."
    },
    {
      id: "pay", dir: "right", dirLabel: "RIGHT", title: "Pay", desc: "Verify on your phone.",
      pan: 0.88, pitch: 700, audio: [15, 0, 100], haptic: [15, 0, 100],
      spoken: "Right. Pay. Continue to local verification."
    }
  ],

  optionsFor(phase) {
    if (phase === "payment") return this.PAYMENT_OPTIONS;
    return phase === "amount" ? this.AMOUNT_OPTIONS : this.SPATIAL_MENU;
  },

  SCENARIOS: [
    {
      id: "atm-withdraw",
      label: "ATM-SMD-04 — Screen-free cash withdrawal",
      merchantId: "ATM-SMD-04",
      terminalType: "Contactless ATM (screens A, B and C)",
      amount: 500000,
      receiptTitle: "Cash Withdrawal Authorized",
      receiptSub: "Collect your cash from the ATM slot.",
      dispenseHeadline: "Verified. Take your cash below.",
      collectLabel: "COLLECT CASH",
      slotLabel: "CASH SLOT",
      description: "Figma walkthrough. Tap the NFC pad, choose from three directions, verify on your device and collect your cash."
    },
    {
      id: "cafe-public", payment: true, place: "Kopi Senja",
      label: "Public café — Coffee payment",
      merchantId: "POS-KOPI-SENJA-042",
      terminalType: "Touchscreen checkout",
      amount: 45000,
      receiptTitle: "Payment Authorized",
      receiptSub: "Receipt delivered privately via eyewear.",
      dispenseHeadline: "Verified. Payment complete.",
      collectLabel: "TRANSACTION COMPLETE",
      slotLabel: "POS RECEIPT",
      description: "Check the coffee bill. Choose left to cancel or right to pay."
    },
    {
      id: "minimarket", payment: true, place: "Segar Mart",
      label: "Grocery store — Everyday essentials",
      merchantId: "POS-SEGAR-MART-209",
      terminalType: "Self-Checkout Flat-Glass",
      amount: 128500,
      receiptTitle: "Checkout Authorized",
      receiptSub: "Collect your items from the bagging area.",
      dispenseHeadline: "Verified. Take your receipt.",
      collectLabel: "CHECKOUT COMPLETE",
      slotLabel: "SELF-CHECKOUT",
      description: "Check the grocery bill. Choose left to cancel or right to pay."
    },
    {
      id: "insufficient-balance",
      label: "Insufficient funds — ZK balance check",
      merchantId: "ATM-ELEKTRONIK-007",
      terminalType: "High-value ATM",
      amount: 2500000,
      receiptTitle: "Authorization Declined Privately",
      receiptSub: "Balance proof failed without exposing your actual balance.",
      dispenseHeadline: "Declined. Please retry.",
      collectLabel: "NO CASH DISPENSED",
      slotLabel: "SESSION LOCKED",
      description: "The Rp 1,250,000 balance falls short of Rp 2,500,000. The terminal receives a rejection while the balance stays private."
    }
  ],

  SCENE3D_STAGES: [
    {
      stage: 1,
      code: "01",
      title: "Ready for NFC",
      caption: "The user wears bone conduction glasses at ATM-SMD-04 (screen A). A bystander stands 1 meter away."
    },
    {
      stage: 2,
      code: "02",
      title: "NFC and privacy",
      caption: "The left hand lowers the phone to the NFC pad on the ATM. The terminal switches to the dark privacy screen (B)."
    },
    {
      stage: 3,
      code: "03",
      title: "Three-way menu",
      caption: "The right hand moves between three zones. Left selects cash withdrawal, center checks the balance and right selects payment. A small pinch confirms the choice as the glasses play audio cues."
    },
    {
      stage: 4,
      code: "04",
      title: "Choose amount",
      caption: "The user pinches twice at chest level to select Rp 300,000 in the center. Left selects Rp 100,000 and right selects Rp 500,000."
    },
    {
      stage: 5,
      code: "05",
      title: "Local verification",
      caption: "The right thumb touches the phone sensor. The green line represents a simulated proof tied to the amount, terminal and session challenge."
    },
    {
      stage: 6,
      code: "06",
      title: "Collect cash",
      caption: "The ATM shows a verified result on screen C. The right hand takes the notes from the dispenser and draws them close to the body."
    },
    {
      stage: 7,
      code: "07",
      title: "Bystander check",
      caption: "The user holds the cash and phone. The bystander sees only the terminal status. Audio leakage still needs testing."
    }
  ],

  TUTORIAL_STEPS: [
    {
      num: "01",
      title: "Choose a verification method on screen 02",
      goal: "Match verification to the sensors on your device and avoid using the camera for PIN entry.",
      action: "On phone screen 02, choose Phone Fingerprint, Secret Gesture Pattern for phones without a fingerprint sensor, or Pocket Clicker Sequence for low light.",
      proof: "The design offers several accessible ways to verify without installing a fingerprint reader at a public ATM.",
      ctaLabel: "Try screen 02",
      actionKey: "open-prefs"
    },
    {
      num: "02",
      title: "Tap, listen and choose a direction",
      goal: "Listen to the details on your device. The ATM has three directions. At the café and grocery store, choose Cancel on the left or Pay on the right.",
      action: "Select a scenario and tap the NFC pad. Use the direction buttons or arrow keys and press Space to confirm. At checkout, check the merchant and total before verification.",
      proof: "This replaces a 12-key layout that can lead to input errors and increase camera processing load.",
      ctaLabel: "Try the NFC pad",
      actionKey: "start-nfc"
    },
    {
      num: "03",
      title: "Check bystander privacy at 1 meter",
      goal: "Compare the spoken guidance with the public terminal display. A nearby person may hear the audio in real life.",
      action: "Select the bystander view (1 m). The simulation mutes guidance and flattens the audio graph. Actual device leakage remains unmeasured.",
      proof: "This explores the accessibility and privacy trade-off in audio shoulder surfing discussed by Akanda et al. (2025).",
      ctaLabel: "Try bystander mode",
      actionKey: "bystander-mode"
    },
    {
      num: "04",
      title: "Verify locally and send a simulated zk-SNARK proof",
      goal: "Approve a transaction while keeping the fingerprint, gesture pattern and balance off the ATM.",
      action: "Run the auto demo. Tap NFC → Left (withdraw cash) → Center (Rp 300,000) → Phone Fingerprint → screen 04 → screen 05 and ATM screen C.",
      proof: "The 192-byte size is illustrative. This simulation does not generate a bank proof.",
      ctaLabel: "Run auto demo",
      actionKey: "auto-demo"
    },
    {
      num: "05",
      title: "Test insufficient funds and export the audit log",
      goal: "Check that the user’s balance stays private when a transaction is declined.",
      action: "Select Insufficient funds (Rp 2,500,000), run authorization and export the anonymous JSON log from the ZK audit tab.",
      proof: "The funds check shows FAIL. The terminal receives zero bits of the actual balance.",
      ctaLabel: "Test insufficient funds",
      actionKey: "insufficient-test"
    }
  ],

  ARCHITECTURE_LAYERS: [
    {
      id: "wearable",
      num: "LAYER 01",
      title: "Bone conduction glasses and directional haptics",
      badge: "Multimodal Spatial",
      color: "#4E3342",
      summary: "Open-ear bone conduction glasses combine three vibration zones (left, center and right), an optional wide-angle camera for short gestures and a discreet pocket clicker.",
      specs: [
        { k: "Audio Output", v: "Bone conduction, leakage unmeasured" },
        { k: "Primary navigation", v: "Three ATM options, two at checkout" },
        { k: "Directional haptics", v: "100% on the selected side, 15% on the opposite side" },
        { k: "Tactile fallback", v: "Three tactile buttons linked to the phone via Bluetooth" },
        { k: "Optional BCI", v: "Noninvasive EEG headband for overload detection" }
      ]
    },
    {
      id: "edge-ai",
      num: "LAYER 02",
      title: "Three adaptive authentication methods on the phone",
      badge: "Tiered Local Auth",
      color: "#6B4C5E",
      summary: "The design prioritizes a built-in capacitive or ultrasonic fingerprint sensor to keep the camera off. If the phone lacks a sensor, it switches to three simple gestures or the pocket clicker.",
      specs: [
        { k: "Tier 1 (primary)", v: "Phone fingerprint (capacitive or ultrasonic)" },
        { k: "Tier 2 (fallback)", v: "Gesture pattern (Left → Pinch → Right)" },
        { k: "Tier 3 (low light)", v: "Pocket clicker (Short → Short → Hold)" },
        { k: "Camera load", v: "0% (fingerprint) / <30 ms (three gestures)" },
        { k: "Data privacy", v: "Proposed on-device storage" }
      ]
    },
    {
      id: "zk-wallet",
      num: "LAYER 03",
      title: "zk-SNARK wallet",
      badge: "Zero-Knowledge",
      color: "#1F6E53",
      summary: "Local authorization unlocks the private witness to generate a simulated 192-byte zk-SNARK proof. The phone checks the match and prepares the proof without sending biometrics or a PIN.",
      specs: [
        { k: "Proof protocol", v: "zk-SNARK (Groth16-style simulation)" },
        { k: "Private Witness", v: "Local authentication token, balance and salt" },
        { k: "Proof size", v: "192 bytes (fixed size)" },
        { k: "Nullifier", v: "Unique hash for simulated single use (e.g., 7B4C…92E1)" },
        { k: "Identity exposure", v: "Biometrics and balance omitted" }
      ]
    },
    {
      id: "pos-verifier",
      num: "LAYER 04",
      title: "Screen-free ATM and POS interaction (A / B / C)",
      badge: "Public Verifier",
      color: "#A83E2B",
      summary: "The proposed terminal uses an NFC or Bluetooth connection instead of a public fingerprint reader. Screen B enables privacy mode. Screen C shows the result and prompts cash collection.",
      specs: [
        { k: "Screen A · Idle", v: "NFC pad 01 ready to detect a phone" },
        { k: "Screen B · Privacy", v: "Inputs and amounts hidden on the public display" },
        { k: "Screen C · Dispense", v: "Nullifier log and cash collection" },
        { k: "ATM modifications", v: "Minimal, with no public biometric reader" },
        { k: "Anti Skimming", v: "Fingerprints stay off shared devices" }
      ]
    }
  ],

  RESEARCH_GAP: [
    {
      system: "Slide Rule (Kane et al., ACM ASSETS 2008)",
      approach: "Audio and touch gestures on a phone",
      tactileFree: "Yes, on a personal phone",
      noAudioLeak: "No. Audio may leak without bone conduction.",
      zeroKnowledge: "No cryptographic proof of input",
      publicPos: "Not designed for public ATMs or checkouts"
    },
    {
      system: "BrailleTouch (2012)",
      approach: "Multitouch braille keypad on a touchscreen",
      tactileFree: "Limited. Requires screen position calibration.",
      noAudioLeak: "No. Uses conventional audio feedback.",
      zeroKnowledge: "No ZK proof of sufficient funds",
      publicPos: "Does not address public touchscreen terminals"
    },
    {
      system: "Public fingerprint reader (electronic ID style at an ATM)",
      approach: "Additional biometric sensor on the terminal",
      tactileFree: "Yes. No numeric keypad required.",
      noAudioLeak: "Partial. Audio guidance is still needed.",
      zeroKnowledge: "No. Users scan their fingerprint on a shared device.",
      publicPos: "High modification cost and risk of spoofing or skimming"
    },
    {
      system: "SONIC-ZK (early concept)",
      approach: "Three-way spatial menu, adaptive authentication and a simulated zk-SNARK",
      tactileFree: "Yes. Directional audio and vibration on the left, center and right.",
      noAudioLeak: "Untested. Audio leakage remains possible.",
      zeroKnowledge: "Proposed authorization proof, still unvalidated",
      publicPos: "Yes. No extra biometric reader at the ATM."
    }
  ],

  BCI_COMPARISON: [
    {
      aspect: "Surgical risk",
      invasive: "High. Open brain surgery with a 4–5% infection risk.",
      sonicZk: "No surgery. All devices are noninvasive wearables."
    },
    {
      aspect: "Spatial information channel",
      invasive: "Direct electrical stimulation of the visual cortex",
      sonicZk: "Binaural audio and directional vibration on the left, center and right"
    },
    {
      aspect: "Cognitive load management",
      invasive: "Difficult to adjust without recalibrating the implant",
      sonicZk: "A noninvasive EEG headband pauses narration above 75% load"
    },
    {
      aspect: "Maintenance and upgrades",
      invasive: "Replacing obsolete sensors requires another operation",
      sonicZk: "Update the phone app or replace the wearable"
    }
  ],

  CITATIONS: [
    {
      id: "akanda-2025",
      title: "SoK: Inaccessible & Insecure: An Exposition of Authentication Challenges Faced by Blind and Visually Impaired Users",
      authors: "Akanda, M. M. R. R., Lacy, A., & Saxena, N. (2025)",
      venue: "USENIX Security Symposium 2025",
      url: "https://www.usenix.org/conference/usenixsecurity25/presentation/akanda",
      summary: "Examines the trade-off between accessibility and privacy for blind people authenticating in public spaces and on modern interfaces."
    },
    {
      id: "who-vision",
      title: "World Report on Vision",
      authors: "World Health Organization (WHO)",
      venue: "WHO Global Publication",
      url: "https://www.who.int/publications/i/item/world-report-on-vision",
      summary: "Reports that at least 2.2 billion people worldwide have a near or distance vision impairment."
    },
    {
      id: "world-bank",
      title: "Disability Inclusion Overview",
      authors: "World Bank Group",
      venue: "Global Development Brief",
      url: "https://www.worldbank.org/en/topic/social-development/brief/disability-inclusion",
      summary: "Highlights the importance of financial inclusion and accessible public services for people with disabilities."
    },
    {
      id: "android-local-ai",
      title: "Use a local model — Android Studio / On-Device AI",
      authors: "Android Developers Documentation",
      venue: "developer.android.com",
      url: "https://developer.android.com/studio/gemini/use-a-local-model",
      summary: "Guidance on using on-device AI models for fast, private inference without an internet connection."
    }
  ]
};
