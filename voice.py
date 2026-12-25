"""Render the game's original English dialogue and foley using Supertonic 3."""
from pathlib import Path
import argparse
import json
import subprocess

import numpy as np
import sherpa_onnx as sherpa

RATE = 44100
STAR_RESCUE = {'zahra', 'signal', 'cipher', 'clock', 'door', 'solve', 'moon',
               'rescue', 'try', 'letter', 'align', 'timing', 'order', 'logic',
               'count', 'solveMars', 'mars', 'solveStar', 'callStar', 'solveRing', 'ring'}


def narrator(root):
    files = ['duration_predictor.int8.onnx', 'text_encoder.int8.onnx',
             'vector_estimator.int8.onnx', 'vocoder.int8.onnx', 'tts.json',
             'unicode_indexer.bin', 'voice.bin']
    model = sherpa.OfflineTtsSupertonicModelConfig(*(str(root / f) for f in files))
    config = sherpa.OfflineTtsModelConfig(supertonic=model, num_threads=3)
    return sherpa.OfflineTts(sherpa.OfflineTtsConfig(model=config))


def speak(tts, name, text):
    config = sherpa.GenerationConfig()
    config.sid = 1  # F2
    # Give the model time to articulate the words before lifting Bunny's tone.
    takes = {
        'num19': (26, .69), 'readMenu': (26, .74),
        'welcome': (26, .63), 'sentence': (26, .63),
        'self': (26, .70), 'sister': (19, .65), 'dilara': (26, .71),
        'chooseMove': (26, .72), 'wantJump': (26, .70), 'wantClap': (19, .65),
        'askJump': (26, .69), 'askClap': (26, .69), 'yesClap': (19, .69),
        'helpDaddy': (26, .73), 'whichThanks': (26, .71), 'giftTest': (26, .71),
        'hi': (23, .73), 'eat': (23, .73), 'hello': (16, .73), 'red': (26, .76),
    }
    # A phrasing cue keeps "want to" clear in the toddler's examples.
    if name in {'askJump', 'askClap', 'yesClap'}:
        text = text.replace('want to', 'want, to')
    if name == 'num19':
        text = text.replace('Nineteen', 'Nine-teen')
    seed, speed = takes.get(name, (42, .89 if name in STAR_RESCUE else .70))
    config.num_steps = 9 if name in STAR_RESCUE else 10
    config.speed = speed
    config.extra = {'lang': 'en', 'seed': str(seed)}
    audio = tts.generate(text, config)
    assert audio.sample_rate == RATE
    return np.array(audio.samples)


def chimes(notes):
    # A short, soft wooden mallet motif with a rounded attack.
    result = np.zeros(int(RATE * (.55 + .14 * len(notes))))
    t = np.arange(int(.55 * RATE)) / RATE
    for i, hz in enumerate(notes):
        phase = 2 * np.pi * hz * t
        tone = np.sin(phase) + .18 * np.sin(2*phase) + .075 * np.sin(4.04*phase)
        start = int(i * .14 * RATE)
        result[start:start+len(t)] += tone * (1-np.exp(-t*155)) * np.exp(-t*10)
    return result


def crunch():
    # Separate little crackles for a bite, with a quick tail.
    rng = np.random.default_rng(17)
    result = np.zeros(round(.35 * RATE))
    for offset in (0, .018, .051, .107, .149, .195):
        t = np.arange(int(.125 * RATE)) / RATE
        grain = np.convolve(rng.normal(size=len(t)), np.ones(9)/3, mode='same')
        start = int(offset * RATE)
        result[start:start+len(t)] += grain * np.exp(-t*44-offset*6) * (1-np.exp(-t*800))
    return result


def gentle_voice(speech):
    # Lift by just over a semitone. Only the speech changes, not the foley.
    speech = np.frombuffer(subprocess.check_output(
        ['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(round(RATE * 1.07)),
         '-i', '-', '-af', 'aresample=44100:resampler=soxr,treble=g=-2.5:f=5500',
         '-f', 'f32le', '-'], input=speech.astype('float32').tobytes()), dtype='float32')
    # Extend existing phrase breaks without cutting words or stretching consonants.
    frame = RATE // 100
    frames = speech[:len(speech)//frame*frame].reshape(-1, frame)
    quiet = np.max(np.abs(frames), axis=1) < .016 * np.max(np.abs(speech))
    boundaries = np.flatnonzero(np.diff(quiet, prepend=False, append=False))
    pieces = []
    start = 0
    for a, b in boundaries.reshape(-1, 2):
        if a == 0 or b == len(quiet) or not 22 <= b-a < 55:
            continue
        split = (a+b)//2 * frame
        pieces.extend([speech[start:split], np.zeros(min(16, 55-(b-a))*frame)])
        start = split
    return np.concatenate([*pieces, speech[start:]])


def mix(name, speech):
    active = np.flatnonzero(np.abs(speech) > .014 * np.max(np.abs(speech)))
    speech = speech[max(0,active[0]-4800):active[-1]+5700]
    if name not in STAR_RESCUE:
        speech = gentle_voice(speech)
    loud = np.percentile(np.abs(speech), 99)
    speech = speech * (.32 / loud)
    at, sound = {
        'hi': (0, chimes([523, 659, 784])),
        'show': (0, chimes([784, 1047])),
        'eat': (.63, crunch()),
        'bye': (len(speech)/RATE + .06, chimes([784, 659, 523])),
    }.get(name, (0, np.zeros(0)))
    lead = round(RATE * {'hi': .46, 'show': .29, 'eat': .94}.get(name, .04))
    start = round(at * RATE)
    size = max(lead+len(speech), start+len(sound)) + round(.09*RATE)
    track = np.zeros(size)
    track[lead:lead+len(speech)] = speech
    track[start:start+len(sound)] += .085 * sound
    return track


def save(name, speech):
    track = mix(name, speech)
    loudness = -18 if name in STAR_RESCUE else -20.5
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE),
                    '-i', '-', '-af', f'highpass=f=75,loudnorm=I={loudness}:TP=-3:LRA=8',
                    '-ar', str(RATE), '-b:a', '128k', f'voice/{name}.mp3'],
                   input=track.astype('float32').tobytes(), check=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('model', type=Path)
    args = parser.parse_args()
    tts = narrator(args.model)
    Path('voice').mkdir(exist_ok=True)
    for key, prompt in json.loads(Path('lines.json').read_text()).items():
        save(key, speak(tts, key, prompt))
