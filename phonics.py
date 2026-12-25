"""Extract sounds from the final, pitch-adjusted English reading clips.

Offsets in seconds are specific to the recorded takes. Adjust them if the
voice changes. Use a short fade at the cuts and leave space between sounds.
"""
import subprocess

import numpy as np

RATE = 44100
# source word, start, end, tempo, target RMS
SOUNDS = {
    'c': ('Cat', .130, .278, 1, .062),
    'a': ('Hat', .284, .441, .56, .095),
    't': ('Cat', .525, .632, 1, .06),
    'h': ('Hat', .134, .276, .72, .064),
    'm': ('Mat', .135, .198, .25, .115),
    'n': ('Man', .519, .626, .39, .115),
    'p': ('Pan', .131, .234, 1, .068),
    'f': ('num4', .133, .233, .45, .04),
    's': ('Sun', .133, .288, .64, .038),
    'u': ('Sun', .305, .492, .72, .09),
    'b': ('Bun', .120, .192, 1, .1),
    'r': ('Run', .129, .223, .4, .105),
}


def extract(letter, word, start, end, tempo, level):
    raw = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-i', 'voice/' + (word if word.startswith('num') else 'read' + word) + '.mp3',
        '-ar', str(RATE), '-ac', '1', '-f', 'f32le', '-'])
    sound = np.frombuffer(raw, dtype='float32')[round(start*RATE):round(end*RATE)].copy()
    fade = np.linspace(0, 1, round(.006 * RATE))
    sound[:len(fade)] *= fade
    sound[-len(fade):] *= fade[::-1]
    sound *= level / np.sqrt(np.mean(sound**2))
    raw_input = ['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-i', '-']
    if tempo != 1:
        padded = np.pad(sound, round(.06 * RATE))
        raw = subprocess.check_output(raw_input + [
            '-af', f'rubberband=tempo={tempo}:window=short', '-f', 'f32le', '-'],
            input=padded.tobytes())
        sound = np.frombuffer(raw, dtype='float32')
        active = np.flatnonzero(np.abs(sound) > .003)
        sound = sound[active[0]:active[-1]+1]
    clip = np.zeros(round(.62 * RATE), dtype='float32')
    offset = round(.10 * RATE)
    clip[offset:offset+len(sound)] = sound * min(1, .55 / np.max(np.abs(sound)))
    subprocess.run(raw_input + ['-b:a', '128k', f'voice/phon{letter.upper()}.mp3'],
                   input=clip.tobytes(), check=True)


if __name__ == '__main__':
    for letter, spec in SOUNDS.items():
        extract(letter, *spec)
