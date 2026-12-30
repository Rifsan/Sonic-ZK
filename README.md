# SONIC-ZK

A web prototype for exploring independent financial transactions for blind and visually impaired users. The workflow follows the SONIC concept across five steps: tap, listen, select, verify, and authorize.

## Live Demo (GitHub Pages)

**[Click here to open the SONIC-ZK design & simulation](https://rifsan.github.io/Sonic-ZK/)** — deployed automatically from the `main` branch with no installation or local server required.

## Running locally

Run from the project directory using Python 3, then open the [local app](http://127.0.0.1:8765/) in a browser with WebGL 2 support.

```shell
python -m http.server 8765 --bind 127.0.0.1
```

Press `Ctrl+C` to stop the server. Three.js and all 3D models are stored locally. ES modules and `.glb` files require HTTP when opening the source version.

## Transaction simulation

Choose a scenario before tapping the **NFC PAD**. Follow guidance via speech, text, or screen reader. Use headphones to distinguish spatial audio directions. Indonesian voice availability depends on the browser and operating system.

| Scenario | Left | Center | Right |
| --- | --- | --- | --- |
| ATM services | Cash withdrawal | Private balance check | Pay or transfer |
| ATM amounts | Rp 100.000 | Rp 300.000 | Rp 500.000 |
| Kopi Senja | Cancel | — | Pay Rp 45.000 |
| Segar Mart | Cancel | — | Pay Rp 128.500 |

- At cashier terminals (POS), the bill amount comes from the terminal. Choose **Pay** to open verification. The **Cancel** button on the phone ends the session without debiting. On the radar and pocket clicker, select a direction and then confirm.
- At the ATM, checking balance only reads the amount aloud on the personal device. Cash withdrawal and transfer produce distinct receipts.
- Screen 02 provides simulated fingerprint verification, secret gesture patterns, and pocket clicker sequences. The three-way buttons beneath the radar mimic tactile Bluetooth navigation.
- The insufficient-balance scenario uses a Rp 2.500.000 test charge. The initial Rp 1.250.000 balance can be restored separately from resetting the session.
- The **Arsitektur** tab includes three diagrams from SONIC covering gestures, authorization, and the pocket clicker.

## 3D Practice Missions

Select **Main 3D** from the simulation or open **Simulasi 3D** and pick **ATM**, **Kafe**, or **Minimarket**. Follow the prompts to reach the tactile paving path, move forward four steps, and approach the terminal. Select Rp 300.000 in the ATM mission, then collect the cash. At both cashier counters, confirm the store name and total before paying. Use on-screen buttons or the keyboard.

| Control | Function |
| --- | --- |
| Arrow keys or WASD | Move, select left/right, or select center with up/down |
| Space | Perform the primary action, pinch, or confirm |
| R | Replay the current goal and audio instructions |
| Esc | Cancel the session before approval |
| Peragaan ATM | Plays seven automatic stages with pause, speed toggle, **Detail alat**, and **Headset** cameras |

Missions keep their own progress while the page is open. Balance and ZK Audit state in the Simulation tab remain separate. Mission verification uses the fingerprint scene; other verification methods are available in the transaction simulation tab.

## 3D Device & Motion Inspection

Select **Headset** and drag the view to inspect the nose bridge, pre-ear transducer pads, and temple curve from both sides. The camera tracks the head bone, while **Detail alat** follows the active transaction stage.

- Eyewear uses `sonic-glasses-v5.glb` and the pocket remote uses `sonic-remote-v2.glb`, both processed from copies of the project's Blender files. Contact points are tuned specifically for `user-human.glb`; re-check alignment if the character mesh is replaced.
- The shell and matte-black panel draw inspiration from [Phonak Virto R Infinio](https://veterans.phonak.com/en-us/hearing-devices/hearing-aids/virto-infinio), shaped to follow the SONIC illustration. Audio pods sit in front of the ear following [Shokz](https://ca.shokz.com/blogs/news/how-to-wear-your-trekz-titanium) placement principles, and temples curve behind the ear per [ZEISS](https://www.zeiss.com/vision-care/us/eye-health-and-care/health-prevention/a-checklist-for-buying-new-eyeglasses.html) guidance.
- While walking forward, the right hand holds the white cane in front of the body and sweeps its tip opposite the stepping foot, referencing [WeWALK](https://support.wewalk.io/en/article/white-cane-usage-for-begginers/) and the [Wisconsin Council of the Blind & Visually Impaired](https://wcblind.org/wp-content/uploads/2024/01/White-Cane-User-Guide.pdf#page=4). The side holder on the terminal is a simulation prop.
- To inspect motion accuracy, select stages **02**, **04**, **05**, and **06** to check the phone back over the NFC pad, air gestures, thumb-on-screen contact, and cash collection. Bone lengths are preserved during IK adjustments; all measurements are visual and calibrated for this avatar.

## Implementation & Limitations

- `js/device-rig.js` adjusts eyewear, sleeve cuff, hand pose, phone placement, and the three-button remote with a raised center tactile marker at runtime. Joint corrections use two-bone IK while preserving original `.glb` files.
- `js/scene3d.js` plays the seven skeletal clips, locks accessories and cameras to bone motion, and renders environments from `js/locations.js`. Mission sequencing and player input live in `js/practice.js`.
- User input is handled via keyboard, touch, or pointer. Camera views, vibration graphs, biometrics, NFC, Bluetooth, EEG load, and local processing are simulated. The app never accesses real fingerprints or camera feeds.
- Browser-side authorization checks use mock data. The `192 B` proof size is illustrative. Production Zero-Knowledge proofs, banking integration, security audits, and usability testing with blind participants are not yet implemented.
- Bystander mode mutes spoken guidance. Actual bone-conduction audio leakage still requires physical measurement. Menu directions during practice missions remain fixed for easier learning.

## Key References

- Akanda, M. M. R. R., Lacy, A., & Saxena, N. (2025). *SoK: Inaccessible & Insecure: An Exposition of Authentication Challenges Faced by Blind and Visually Impaired Users*. USENIX Security Symposium 2025.
- World Health Organization (WHO). *World Report on Vision*.
- World Bank Group. *Disability Inclusion Overview*.
- Android Developers. *Use a local model (Android Studio / On-Device AI)*.
