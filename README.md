# Talk with Bunny

Choose **Dilara → Talk** for eight short games. The four squares return to the activity menu. Use “Valideyn üçün” there for tips in Azerbaijani.

- **My name** introduces the two sisters, then Bunny models pointing to himself. Have each person point to their own chest and say their name. The final question accepts a name on its own or a short introduction.
- **I want…** lets the child choose to jump or clap, say what she wants, then ask Bunny the same question. Try another choice without hearing the answer first.
- **Daddy & me** pairs a gift with thanks and an accidental spill of blocks with an apology and helping. Choose the matching picture, then play again with a ball.
- **Picnic** practices words, finding an apple, and waving goodbye.
- **A drink** lets the child choose water or milk, practice asking twice, then answer a question and thank Bunny.
- **My turn** uses a rolling ball to practice whose turn it is. Try passing a real ball back and forth.
- **Help me** pairs a stuck box with asking for help and a surprise toy with saying thanks. Try again with a second box.
- **Day & night** pairs waking up and going to sleep with the right greeting, then asks again without giving away the answer.

Choose **Dilara → Read** to blend sounds into words or read two-digit numbers. Choose one of the three word families (cat, hat, mat / man, fan, pan / sun, bun, run) or the number groups covering 10–20. First Bunny sounds out each word, then blends it. For numbers, Bunny reads both digits and then the whole number. Each dot frame holds up to ten dots. Tap a letter or digit to hear it again. Tap all of them from left to right to hear the full word or number. The second round hides the picture or dots until the answer. “Help me” replays the steps.

Choose **Zahra** for Star Rescue. Each mission draws four different puzzle types from a set of twelve. The next mission uses four other types, and every three missions cover the set. The numbers, words, names or clues vary. Tap “Need a hint?” for help. Solve the clues to collect letters, unscramble them and say the password. Four possible passwords rotate in a shuffled order. The app saves recent puzzle choices and clues in local browser storage to avoid immediate repeats across visits. With storage blocked it remembers them only until the page reloads. The home button returns to the player selector. If the browser blocks the opening narration, tap the speaker on the question.

## Install on Android

Open [Talk with Bunny](https://elvinoo.github.io/Game-for-2-years/) in a regular Chrome tab. Tap “Telefona quraşdır” and confirm. If Chrome has not offered its install prompt yet, use the browser menu → Add to Home screen → Install. The web app launches in its own window from the Bunny icon.

Keep the first visit online until the game and voices are cached (about 8 MB). All games, illustrations and narration then work offline, including manual confirmation and local sound detection. Browser word recognition may require internet access. Clearing site data removes the offline copy.

## Turn taking and privacy

The microphone starts after choosing an activity or tapping “Say the word” in Star Rescue. The game releases it when returning to the menu, finishing a story or leaving the page. The game saves no recordings.

On supported browsers the first Dilara activity asks a parent to choose “Dovşan yoxlasın” for automatic checking or “Özüm təsdiqləyim” for manual confirmation. Change this choice with “Recognize words” in the microphone menu on the player screen. Automatic recognition may send audio to the browser’s speech service. It compares final English transcripts with expected answers, including some common variants. Recognition may miss a young child's words. It cannot grade pronunciation.

For every spoken Dilara turn, Bunny repeats the model for the accepted answer in its own voice before moving on. If the words differ, Bunny asks the child to try again, models the answer and waits. “Help me” offers a model in the conversations and reading lessons. In manual mode or when recognition fails, a grown-up confirms the response with “We said it!”. Background sound alone cannot advance Dilara’s games. In Star Rescue, sound followed by silence can advance the spoken password when recognition is off.

## Editing the game

Serve the project root over HTTPS or run `python -m http.server 3000 --bind 127.0.0.1` and open localhost:3000. GitHub Pages uses index.html on main. Dovsan.html is a standalone copy.

Edit stories.js for the conversations and echoes, reading.js for reading practice, puzzles.js for Star Rescue questions and passwords, game.js for microphone handling, timing and the other games, index.html and meadow.svg for artwork, and style.css for animation. Replace voice/*.mp3 directly or regenerate narration with Python, numpy, sherpa-onnx==2.0.4, FFmpeg and the extracted [Supertonic 3 model](https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2).

Edit lines.json for spoken lines, including expression tags. Run `python voice.py /path/to/sherpa-onnx-supertonic-3-tts-int8-2026-05-11` to generate speech, soft chimes and the bite sound. After changing the reading recordings, review the cut points in phonics.py and run `python phonics.py` with numpy and FFmpeg with librubberband to regenerate the individual sounds. Run `python build.py` with FFmpeg installed after changing the site or its assets. It updates motion.js, the standalone Dovsan.html and the versioned offline.js asset list. Commit these outputs together. The service worker installs updates in the background and switches releases after older game windows close. The short acting cues in game.js are timed for these lines.

Run `node tests/missions.cjs` to check puzzle rotation, answers, and passwords. With Python Playwright and Chromium installed, run `python tests/reading.py` for audio, turn-taking and reading tests. Set the CHROMIUM environment variable to use a system browser. The tests supply simulated speech events.

The original bilingual script is in lines-az.json. English voice generated with Supertone Supertonic 3 (F2). The welcome and Dilara clips use slower synthesis, extra space at phrase breaks, a gentle pitch lift and a target of −20.5 LUFS. Regeneration needs FFmpeg with libsoxr. The older child's Star Rescue still uses the original voice settings. Original SVG illustrations, a system basket emoji and Nunito font (see LICENSE).
