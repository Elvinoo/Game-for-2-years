"""Exercise real audio and simulated final/interim speech events in Chromium."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright


def check(browser, url):
    page = browser.new_page(viewport={'width': 360, 'height': 640}, service_workers='block')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(9000)
    # Use a silent input. Recognition services are never contacted in this test.
    page.add_init_script("""
    window.SpeechRecognition = class { start(){} abort(){} }
    navigator.mediaDevices.getUserMedia = async () =>
      new AudioContext().createMediaStreamDestination().stream
    """)
    ev, click, wait = page.evaluate, page.click, page.wait_for_function

    def load(file):
        page.goto(url + file)
        ev("""audio.defaultPlaybackRate=8
              window.played=[]
              audio.addEventListener('play',()=>{
                const src=audio.getAttribute('src')
                played.push(src.startsWith('data:')?'embedded':src.slice(6,-4))
              })""")

    def speak(text, final=True):
        wait('!!recognizer')
        ev("""([text,isFinal])=>recognizer.onresult({
           results:[{isFinal,0:{transcript:text}}]
        })""", [text, final])

    load('index.html')
    click('#dilara')
    click('#readTab')
    click('.tile.cat')
    click('#speechChoice button[value=auto]')
    wait('!!recognizer')
    assert ev("played.slice(-5).join()") == 'phonC,phonA,phonT,readCat,readAlone', ev('played')
    assert ev('action.hidden')
    speak('cat', False)
    assert ev('!!recognizer')
    speak('hat')
    wait('!!recognizer')
    assert ev('played.slice(-6).join()') == 'retryWord,phonC,phonA,phonT,readCat,readAlone'
    click('.print button:nth-child(2)')
    wait('!!recognizer')
    assert ev('played.at(-1)') == 'phonA'
    for i in range(1, 4):
        click(f'.print button:nth-child({i})')
        wait('!!recognizer')
    assert ev('played.slice(-5).join()') == 'phonC,phonA,phonT,readCat,readAlone'
    for index, word in enumerate(['cat', 'hat', 'mat'] * 2):
        wait('!!recognizer')
        assert ev("document.querySelector('.readArt').classList.contains('concealed')") == (index >= 3)
        assert ev("document.querySelector('.print').textContent") == word
        ev('played.length=0')
        speak(word)
        wait('played.length>0')
        assert ev('played[0]') == 'read' + word.title()
    wait("bunny.dataset.scene==='readEnd'")
    assert ev('!stream')
    click('#action')
    click('.tile.countBook')
    wait('!!recognizer')
    assert ev('played.slice(-4).join()') == 'num1,num0,num10,digitTurn'
    ev('recognizer.onnomatch()')
    wait('!!recognizer')
    assert ev('played.slice(-5).join()') == 'retryWord,num1,num0,num10,digitTurn'
    speak('one zero')
    wait('!!recognizer')
    assert ev('played.slice(-5).join()') == 'retryWord,num1,num0,num10,digitTurn'
    speak('10')
    speak('eleven')
    wait('!!recognizer')
    assert ev("document.querySelectorAll('.tenFrame b').length") == 12
    assert ev("played.slice(-4).join()") == 'num1,num2,num12,digitTurn'
    speak('twelve')
    click('#topics')
    click('#talkTab')
    click('.tile.jumper')
    click('.tile.jumper')
    speak('Do you want to jump?')
    wait('!!recognizer')
    assert ev("played.slice(-3).join()") == 'wantHint,retryWord,echoJump'
    ev('played.length=0')
    speak('I want to jump.')
    wait("played.includes('jumpNow')")
    assert ev('played.join()') == 'echoJump,jumpNow'
    click('#topics')
    click('.tile.fruit')
    speak('apple')
    wait('!!recognizer')
    assert ev('played.slice(-2).join()') == 'retryWord,echoHi'
    speak('hi')
    wait('!!recognizer')
    assert ev('played.slice(-2).join()') == 'echoHi,hop'
    ev("recognizer.onerror({error:'network'})")
    click('#action')
    wait("bunny.dataset.scene==='red'")
    click('#home')
    assert ev('!stream')
    load('Dovsan.html')
    click('#dilara')
    click('.tile.water')
    click('#speechChoice button[value=manual]')
    click('.tile.milk')
    page.wait_for_selector('#action')
    page.wait_for_timeout(4500)
    assert ev("!recognizer && bunny.dataset.scene==='milkAsk'")
    click('#action')
    wait("bunny.dataset.scene==='milkAgain'")
    assert ev("played.includes('embedded')")
    assert not errors,errors
    print('PASS: blending, second round, numbers, retry, echo, fallback and standalone')


if __name__ == '__main__':
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM'),
                                    args=['--autoplay-policy=no-user-gesture-required'])
        handler = partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).resolve().parents[1]))
        with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
            Thread(target=server.serve_forever, daemon=True).start()
            check(browser, f'http://127.0.0.1:{server.server_port}/')
            server.shutdown()
        browser.close()
