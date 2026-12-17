"""Build a standalone HTML game with embedded fonts, scenery and speech."""
import base64
from pathlib import Path
def data(path,mime):
    return "data:"+mime+";base64,"+base64.b64encode(Path(path).read_bytes()).decode()
css=Path('style.css').read_text().replace('meadow.svg',data('meadow.svg','image/svg+xml'))
for font in Path('files').glob('*.woff2'):
    css=css.replace(str(font),data(font,'font/woff2'))
voice={f.stem:data(f,'audio/mpeg') for f in Path('voice').glob('*.mp3')}
js=Path('game.js').read_text().replace("'voice/'+name+'.mp3'",str(voice)+'[name]')
page=Path('index.html').read_text().replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>').replace('<script src="game.js"></script>','<script>'+js+'</script>')
Path('Dovsan.html').write_text(page)
