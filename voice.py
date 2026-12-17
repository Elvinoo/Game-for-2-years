"""Generate speech from lines.json using the Sherpa Kokoro multi-lang v1.0 release."""
import sys, subprocess, json, re
from pathlib import Path
import numpy as np
import onnxruntime as ort

root = Path(sys.argv[1])
opts = ort.SessionOptions()
opts.intra_op_num_threads = 3
session = ort.InferenceSession(str(root/'model.onnx'), opts)
speakers = session.get_modelmeta().custom_metadata_map['speaker_names'].split(',')
styles = np.fromfile(root/'voices.bin', dtype='float32').reshape(-1,510,256)[speakers.index('af_heart')]
tokens = {line.rsplit(' ',1)[0]:int(line.rsplit(' ',1)[1]) for line in (root/'tokens.txt').read_text().splitlines()}
lexicon = {}
for line in (root/'lexicon-us-en.txt').read_text().splitlines():
    word,*phones = line.split()
    lexicon[word] = ''.join(phones)
lexicon.update({'a':'ə','to':'tə','can':'kæn','the':'ði','where':'wˈɛɹ'})

# Pitch contours in semitones. Slower source speech keeps the words clear
# when the higher voice is resampled. Use a small lift at question endings.
def bunny(samples, text):
    curve = [2.5, 3.7, 3.0, 2.4]
    if text.endswith('?'):
        curve = [2.7, 3.4, 2.5, 3.0, 4.7]
    elif text.startswith(('Hi!', 'Hello', 'Bye bye')):
        curve = [3.3, 4.8, 3.1, 3.9, 2.6]
    elif text.startswith('Yum'):
        curve = [2.6, 4.5, 3.0, 2.2, 3.5, 2.4]
    positions = np.arange(len(samples))
    pitch = np.interp(positions, np.linspace(0, len(samples), len(curve)), curve)
    time = np.cumsum(2**(-pitch/12))
    return np.interp(np.arange(time[-1]), time, samples)

def render(text):
    parts = re.findall("[a-z']+|.", text.lower())
    phones = ''.join(lexicon[x] if x[0].isalpha() else x for x in parts)
    ids = [0]+[tokens[x] for x in phones]+[0]
    samples = session.run(None,dict(tokens=np.array([ids],dtype='int64'),
        style=styles[[len(phones)-1]],speed=np.array([.74],dtype='float32')))[0].flatten()
    active = np.flatnonzero(abs(samples)>.003)
    return bunny(samples[max(0,active[0]-1800):active[-1]+3000], text)

Path('voice').mkdir(exist_ok=True)
for name, phrases in json.load(open('lines.json')).items():
    chunks = [np.zeros(1200)]
    for phrase in phrases:
        chunks.extend([render(phrase), np.zeros(9500)])
    sound = np.concatenate(chunks)[:-7100]
    print(name, round(len(sound)/24000,2),flush=True)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','24000','-i','-','-af',
        'lowpass=f=9500,loudnorm=I=-18:TP=-3:LRA=7','-ar','24000','-b:a','96k',f'voice/{name}.mp3'],
        input=sound.astype('float32').tobytes(),check=True)
