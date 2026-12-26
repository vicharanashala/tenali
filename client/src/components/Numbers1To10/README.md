# Numbers 1 to 10 Component Package

Comprehensive Numbers 1 to 10 module featuring Hopscotch Mat, Learn & Trace, Space Maze, Carrot Market, and **100% in-browser** ONNX Whisper speech recognition.

---

## Architecture & Files

| File | Purpose |
|---|---|
| `Numbers1To10App.jsx` | Main activity container managing tab navigation, hopscotch gameplay, and universal mic test. |
| `Numbers1To10App.css` | Complete responsive styling, hopscotch mat grid, and celebration animations. |
| `NumberTracingApp.jsx` | Tab 1: Interactive drawing canvas for learning digits 1 to 10 with voice feedback. |
| `SpaceMazeAdventure.jsx` | Tab 3: Space Maze Adventure gamified practice with voice commands. |
| `CarrotMarketApp.jsx` | Tab 4: Symbol-to-quantity grocery game with continuous voice counting (1–10). |
| `CarrotMarketApp.css` | Styling for the Carrot Market shelves, customer order tray, and shopkeeper rabbit scene. |
| `whisper-worker.js` | Dedicated ES-module Web Worker running `@huggingface/transformers` ONNX Runtime WebAssembly inference. |
| `useWhisperVoice.js` | Speech recognition hook with VAD silence gating and per-instance result routing. |
| `PushToTalkButton.jsx` | Push-to-Talk HUD button with dynamic SVG audio wave VU meter and custom prompts. |
| `PushToTalkButton.css` | Styling for push-to-talk button and live audio wave animations. |
| `audioChunkRecorder.js` | Web Audio API 16kHz mono PCM recorder with silence trimming, VAD segmenting, and RMS volume diagnostics. |
| `phoneticResolver.js` | Strict 1–2 word phonetic & multilingual resolver mapping spoken digits to integers `1`–`10`. |
| `numbers1To10Data.js` | Number stroke guides, hints, and counting object configurations. |
| `confettiHelper.js` | Confetti celebration animation utility. |
| `index.js` | Clean barrel export file exporting `Numbers1To10App` as default. |

---

## Privacy & Runtime Speech Architecture
- **100% In-Browser Inference**: All microphone audio is captured via Web Audio API (`AudioChunkRecorder`) and transcribed locally inside a Web Worker (`whisper-worker.js`) compiled with ONNX Runtime WebAssembly (`@huggingface/transformers`). Zero audio is transmitted to external speech servers (`window.SpeechRecognition` is not used).
- **Primary Model**: [`gradient-queen/whisper-tiny-indian-digits-final`](https://huggingface.co/gradient-queen/whisper-tiny-indian-digits-final) (fine-tuned ONNX quantized model for Indian English digits 1–10).
- **Fallback Model**: `onnx-community/whisper-tiny`.
- **Browser Caching**: Downloaded weights are cached locally in the browser `CacheStorage` (`env.useBrowserCache = true`).
