"""Package the game and derive lip animation from actual audio, 25 frames/s."""
import array
import base64
import json
import math
import statistics
import subprocess
from pathlib import Path


def data(path, mime):
    return "data:" + mime + ";base64," + base64.b64encode(Path(path).read_bytes()).decode()


def mouth_frames(path):
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(path),
                                   '-af', 'lowpass=f=1600', '-ac', '1', '-ar', '8000',
                                   '-f', 's16le', '-'])
    samples = array.array('h', raw)
    energy = [math.sqrt(statistics.mean(v*v for v in samples[i:i+320]))
              for i in range(0, len(samples), 320)]
    peak = statistics.quantiles(energy, n=10)[-1]
    # Ignore the opening chimes and bite in the jaw movement.
    lead = {'hi': .46, 'eat': .94, 'show': .29}.get(path.stem, 0)
    end = len(energy) - (24 if path.stem == 'bye' else 0)
    return ''.join(format(min(15, round(15*max(0, e/peak-.03)**.55)), 'x')
                   if lead*25 <= i < end else '0' for i, e in enumerate(energy))


css = Path('style.css').read_text().replace('meadow.svg', data('meadow.svg','image/svg+xml'))
for font in Path('files').glob('*.woff2'):
    css = css.replace(str(font), data(font,'font/woff2'))
files = sorted(Path('voice').glob('*.mp3'))
motion = 'const mouthFrames = ' + json.dumps({f.stem: mouth_frames(f) for f in files}, indent=2) + '\n'
Path('motion.js').write_text(motion)
voice = {f.stem: data(f,'audio/mpeg') for f in files}
js = Path('game.js').read_text().replace("'voice/'+name+'.mp3'", json.dumps(voice)+'[name]')
page = Path('index.html').read_text().replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
page = page.replace('<script src="motion.js"></script>', '<script>'+motion+'</script>')
page = page.replace('<script src="game.js"></script>', '<script>'+js+'</script>')
page = page.replace('<script src="stories.js"></script>', '<script>'+Path('stories.js').read_text()+'</script>')
Path('Dovsan.html').write_text(page)
