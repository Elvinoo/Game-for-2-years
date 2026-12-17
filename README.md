# Talk with Bunny

English listening and speaking game for young children. Tap **Let’s play** and allow microphone access. The game measures sound levels locally and saves no recordings. Background noise may count as a response. Optional word recognition in microphone settings may send audio to your browser’s speech service. Bunny waits for a sound followed by a pause, or a matching word when recognition is enabled. Tap “I said it!” to confirm manually. Tap the apple to select it and “Bye-bye!” after waving. Opening settings or leaving the page releases the microphone.

Serve the project root over HTTPS or run `python -m http.server 3000 --bind 127.0.0.1` and open localhost:3000. GitHub Pages uses index.html on main. Dovsan.html is a standalone copy.

Edit game.js for prompts and timing, index.html and meadow.svg for artwork, and style.css for animation. Replace voice/*.mp3 directly or regenerate narration with Python, numpy, sherpa-onnx==2.0.4, FFmpeg and the extracted [Supertonic 3 model](https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2).

Edit lines.json for spoken lines, including expression tags. Run `python voice.py /path/to/sherpa-onnx-supertonic-3-tts-int8-2026-05-11` to generate speech, soft chimes and the bite sound. Run `python build.py` with FFmpeg installed to sync motion.js to the recordings and repack Dovsan.html. The short acting cues in game.js are timed for these lines.

The original bilingual script is in lines-az.json. English voice generated with Supertone Supertonic 3 (F2). Original SVG illustrations, a system basket emoji and Nunito font (see LICENSE).
