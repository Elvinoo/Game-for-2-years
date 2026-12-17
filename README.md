# Talk with Bunny

English listening and speaking game for young children. Tap **Let’s play** and allow microphone access. The game measures sound levels locally and saves no recordings. Background noise may count as a response. Optional word recognition in microphone settings may send audio to your browser’s speech service. Bunny waits for a sound followed by a pause, or a matching word when recognition is enabled. Tap “I said it!” to confirm manually. Tap the apple to select it and “Bye-bye!” after waving. Opening settings or leaving the page releases the microphone.

Serve the project root over HTTPS or run `python -m http.server 3000 --bind 127.0.0.1` and open localhost:3000. GitHub Pages uses index.html on main. Dovsan.html is a standalone copy.

Edit game.js for prompts and timing, index.html and meadow.svg for artwork, and style.css for animation. Replace voice/*.mp3 directly or regenerate narration from lines.json using Python with numpy and onnxruntime, FFmpeg and the extracted [Kokoro v1.0 model](https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_0.tar.bz2). Run `python voice.py /path/to/kokoro-multi-lang-v1_0`. Add missing English pronunciations to the lexicon overrides in voice.py if needed. Run `python build.py` to update the standalone file.

The original bilingual script is in lines-az.json. Speech uses Kokoro-82M (af_heart) with custom cartoon pitch contours in voice.py. Original SVG illustrations, a system basket emoji and Nunito font (see LICENSE).
