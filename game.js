const $=s=>document.querySelector(s)
const action=$('#action'), statusText=$('#status'), replay=$('#replay'), choices=$('#choices'), prop=$('#prop')
const steps=[
 ['dilara','Hi!','Can you say hi?',0,'hi'],
 ['hop','Hop!','Can you say hop?',1,'hop'],
 ['red','Red','Can you say red?',2,'red'],
 ['apple','Apple','Say it with me!',2,'apple'],
 ['find','Where’s my apple?','Tap the apple!',2],
 ['show','There it is!','My apple!',2],
 ['eat','Yum, yum!','Say yum!',2,'yum'],
 ['wave','Wave!','Can you wave bye-bye?',3],
 ['bye','Bye-bye!','See you soon!',3]
]
const heading=$('h1'), promptLine=$('section p'), players=$('#players'), mission=$('#mission')
const progress=$('#progress'), clue=$('#clue'), answers=$('#answers'), hint=$('#hint')
let mode='welcome', replayTurn, advance
let step=-1, token=0, muted=false, stream, context, analyser, recognizer, timer
const audio=new Audio()
const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
const bunny=$('.friend')
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let frame
function rest(){
 cancelAnimationFrame(frame)
 delete $('#pictures').dataset.speaker
 bunny.classList.remove('talking','grin','glance')
 bunny.style.removeProperty('--open')
 bunny.style.removeProperty('--width')
 bunny.style.removeProperty('--lift')
}
function pose(name,t){
 const index=Math.floor(t*25)
 const frames=mouthFrames[name]
 const level=i=>parseInt(frames[i]||'0',16)/15
 const jaw=.2*level(index-1)+.55*level(index)+.25*level(index+1)
 const laugh=(name==='hello'||name==='bye')&&t>1.54&&t<2.4
 const bite=name==='eat'&&t>.55&&t<1.02
 bunny.classList.toggle('grin',laugh||bite||(name==='show'&&t>.4&&t<.95))
 bunny.classList.toggle('glance',(name==='red'&&t<2.8)||(name==='find'&&t<1.65))
 const opening = laugh ? .34+.13*Math.cos(t*25) : bite ? .09 : .05+.95*jaw
 bunny.style.setProperty('--open',opening)
 bunny.style.setProperty('--width',.68+.32*jaw)
 bunny.style.setProperty('--lift',(-6*jaw)+'px')
 if(name==='eat')prop.classList.toggle('bitten',t>.72)
}
function perform(name,id){
 if(token!==id||audio.ended)return
 const t=audio.currentTime
 if(name==='sisters'){
  $('#pictures').dataset.speaker=t<2.75?'':t<5.2?'big':t<7.25?'little':''
 }else if(reducedMotion.matches)return
 if(!reducedMotion.matches)pose(name,t)
 frame=requestAnimationFrame(()=>perform(name,id))
}
function stop(){
 token++
 clearTimeout(timer)
 recognizer?.abort()
 recognizer=null
 audio.pause()
 rest()
}
function release(){
 stream?.getTracks().forEach(t=>t.stop())
 stream=analyser=null
 context?.close()
 context=null
}
function button(text,icon='mic'){
 action.hidden=!text
 $('#action span').textContent=text
 $('#action use').setAttribute('href',icon?'#'+icon:'')
 $('#action svg').style.display=icon?'':'none'
}
function say(name,done=()=>{}){
 const id=token
 const finish=()=>{
  if(id!==token)return
  rest()
  done()
 }
 if(muted){timer=setTimeout(finish,1200);return}
 $('.friend').classList.add('talking')
 audio.src='voice/'+name+'.mp3'
 audio.onended=finish
 audio.play().then(()=>perform(name,id)).catch(()=>{if(id===token)timer=setTimeout(finish,1200)})
}
// Only start browser transcription after a grown-up has opted in this visit.
let speechChoiceMade=false
const recognitionSwitch=$('#recognize')
recognitionSwitch.onchange=()=>{speechChoiceMade=true}
function withMic(ready){
 if(mode!=='dilara'||!Speech||speechChoiceMade||recognitionSwitch.checked)return openMic(ready)
 const dialog=$('#speechChoice'),id=token
 dialog.returnValue=''
 dialog.onclose=()=>{
  if(id!==token)return
  if(!dialog.returnValue)return storyMenu()
  speechChoiceMade=true
  recognitionSwitch.checked=dialog.returnValue==='auto'
  openMic(ready)
 }
 dialog.showModal()
}
async function openMic(ready){
 stop()
 release()
 const id=token
 button('')
 statusText.textContent='Allow microphone access'
 try{
  context=new AudioContext()
  await context.resume()
  if(id!==token)return
  const input=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})
  if(id!==token){input.getTracks().forEach(t=>t.stop());return}
  stream=input
  analyser=context.createAnalyser()
  context.createMediaStreamSource(stream).connect(analyser)
 }catch{if(id===token)release()}
 if(id===token)ready()
}
// Match whole phrases. Browser transcripts vary in the spelling of names.
function normalizedSpeech(transcript){
 return transcript.toLowerCase().replace(/[^a-z]+/g,' ').trim()
    .replace(/\b(delara|dylara|dilora|di lara)\b/g,'dilara')
}
function matches(transcript, target){
 return (' '+normalizedSpeech(transcript)+' ').includes(' '+target.toLowerCase()+' ')
}
function listen(word,next,{retry,manual=false,accept,echo,onEcho}={}){
 const id=token
 const started=performance.now()
 bunny.classList.add('listening')
 const checking=stream&&Speech&&recognitionSwitch.checked
 const waiting=manual&&!checking?'Grown-up, tap after the answer':'I’m listening…'
 function allowConfirmation(){
  button(manual?'We said it!':'I said it!','')
  advance=()=>echo?answered(''):next()
 }
 if(checking&&echo){
  advance=null
  button('')
 }else allowConfirmation()
 statusText.textContent=stream?waiting:'Mic off · Tap when done'
 function answered(message){
  if(token!==id)return
  stop()
  button('')
  $('#model').hidden=true
  bunny.classList.remove('listening')
  bunny.classList.add('grin')
  statusText.textContent=message
  if(echo){
   advance=null
   replay.hidden=true
   onEcho?.()
   timer=setTimeout(()=>{
    bunny.classList.remove('grin')
    statusText.textContent='Bunny’s turn'
    say(echo,()=>{timer=setTimeout(next,380)})
   },250)
   return
  }
  timer=setTimeout(()=>bunny.classList.remove('grin'),550)
  const turn=token
  setTimeout(()=>{if(token===turn)next()},Math.max(650,4100-(performance.now()-started)))
 }
 if(!stream)return
 timer=setTimeout(()=>{
  if(!manual&&statusText.textContent===waiting)statusText.textContent='Your turn! Say “'+word+'”'
 },4100)
 if(checking){
  // In word mode, never substitute noise or an interim guess for a match.
  function recognize(){
   if(token!==id)return
   function unavailable(){
    allowConfirmation()
    statusText.textContent='Word recognition unavailable · Tap when done'
   }
   try{
    const r=recognizer=new Speech()
    r.lang='en-US'
    r.onresult=e=>{
     if(token!==id||recognizer!==r)return
     const result=e.results[e.resultIndex||0]
     if(!result.isFinal)return
     const transcript=result[0].transcript
     if(accept?accept(transcript):matches(transcript,word)){
      answered('“'+word+'”')
     }else if(retry)retry(transcript)
     else statusText.textContent='Try “'+word+'”'
    }
    r.onnomatch=()=>{
     if(token===id&&recognizer===r)retry?.('')
    }
    r.onend=()=>{if(token===id)setTimeout(recognize,350)}
    r.onerror=e=>{
     if(token!==id||e.error==='no-speech')return
     r.onend=null
     unavailable()
    }
    r.start()
   }catch{unavailable()}
  }
  recognize()
  return
 }
 // Require a sustained response followed by a pause. Ignore playback echo,
 // isolated clicks and continuous background sound.
 const samples=new Float32Array(1024)
 let onset=0,lastSound=0,heard=false
 function tick(now){
  if(token!==id||!analyser)return
  analyser.getFloatTimeDomainData(samples)
  const level=Math.sqrt(samples.reduce((sum,x)=>sum+x*x,0)/samples.length)
  if(now-started>250 && level>.024){
   if(!onset||now-lastSound>100)onset=now
   lastSound=now
   if(now-onset>=160)heard=true
  }
  if(heard&&now-lastSound>450){
   if(manual){
    clearTimeout(timer)
    statusText.textContent='Grown-up, confirm or try again'
    return
   }
   answered('I hear you!')
   return
  }
  requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
}
function scene(name,title,prompt=''){
 stop()
 button('')
 statusText.textContent=''
 advance=null
 heading.textContent=title
 heading.classList.toggle('long',title.length>7)
 promptLine.hidden=!prompt
 promptLine.textContent=prompt
 document.body.dataset.mode=mode
 $('#home').hidden=mode==='welcome'
 $('#guide').hidden=name!=='stories'
 $('#activities').hidden=name!=='stories'
 $('#topics').hidden=mode!=='dilara'||name==='stories'
 $('#pictures').hidden=$('#model').hidden=true
 $('#pictures').replaceChildren()
 delete document.body.dataset.story
 players.hidden=mode!=='welcome'
 $('footer').hidden=mode!=='dilara'
 progress.hidden=mission.hidden=choices.hidden=hint.hidden=true
 replay.hidden=false
 $('#replay use').setAttribute('href',mode==='welcome'?'#sound':'#repeat')
 replay.setAttribute('aria-label','Listen again')
 hint.textContent='Need a hint?'
 answers.replaceChildren()
 clue.replaceChildren()
 prop.className=''
 prop.replaceChildren()
 bunny.className='friend'
 bunny.dataset.scene=name
}
function welcome(speak=false){
 release()
 mode='welcome'
 step=-1
 scene('welcome','Is it Dilara or Zahra?')
 replayTurn=()=>welcome(true)
 replay.setAttribute('aria-label','Hear the question')
 if(speak)say('welcome')
}
function go(n){
 step=n
 const [name,title,prompt,stage,word]=steps[n]
 scene(name,title,prompt)
 replayTurn=()=>go(n)
 const next=()=>go(n+1)
 document.querySelectorAll('footer i').forEach((el,i)=>el.classList.toggle('on',stage===i))
 bunny.classList.toggle('quiet',!['dilara','bye','wave'].includes(name))
 if(['red','apple','eat'].includes(name)){
  if(name==='eat')prop.className='bite'
  prop.innerHTML='<svg viewBox="0 0 160 160"><use href="#fruit"/></svg>'+(name==='red'?'<b>🧺</b>':'')
 }
 choices.hidden=name!=='find'&&name!=='show'
 choices.firstElementChild.classList.toggle('glow',name==='show')
 statusText.textContent=muted?'Muted':'Listen…'
 if(name==='wave'||name==='bye')release()
 if(name==='bye'){
  button('Play again','repeat')
  advance=()=>goPicnic()
  statusText.textContent='Let’s play again!'
 }
 say(name,()=>{
  if(name==='bye')return
  if(name==='find'){
   statusText.textContent='Tap the apple'
   timer=setTimeout(()=>{
    choices.firstElementChild.classList.add('glow')
    say('hint')
   },5100)
  }else if(name==='show')timer=setTimeout(next,500)
  else if(name==='wave'){
   button('Bye-bye!','')
   advance=next
   statusText.textContent='Wave, then tap!'
  }else{
   bunny.classList.add('quiet')
   const echo=echoClip(word)
   function wait(){
    listen(word,next,{manual:true,accept:text=>fitsTurn(text,word),echo,
     retry:()=>retryAnswer(echo,wait)})
   }
   wait()
  }
 })
}
function goPicnic(){
 scene('start','Hi, Dilara!')
 replay.hidden=true
 withMic(()=>go(0))
}
choices.firstElementChild.onclick=()=>{if(bunny.dataset.scene==='find')go(step+1)}
choices.lastElementChild.onclick=()=>{
 if(bunny.dataset.scene!=='find')return
 stop()
 statusText.textContent='That’s a banana. Find the apple!'
 say('banana',()=>go(step))
}

// Each correct choice unlocks one tile for the final word puzzle.
let puzzles,ending
function startMission(){
 ending=starMissions()
 puzzles=ending.puzzles
 puzzle(0)
}
function space(name,title,text){
 mode='zahra'
 scene(name,title,text)
 bunny.classList.toggle('quiet',name!=='zahra'&&name!=='rescue')
 mission.hidden=false
 replayTurn=()=>{stop();say(name)}
}
function icon(id){
 clue.innerHTML='<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
}
function playZahra(){
 release()
 space('zahra','Star rescue','Zahra, a little star is lost in space. Can you help me bring it home?')
 icon('star')
 button('Start mission','')
 advance=startMission
 say('zahra')
}
function option(label,select){
 const btn=document.createElement('button')
 btn.textContent=label
 btn.onclick=()=>select(btn)
 answers.append(btn)
 return btn
}
function letters(count){
 progress.hidden=false
 progress.textContent='Letters  '
 puzzles.forEach((q,i)=>{
  const tile=document.createElement('b')
  tile.textContent=i<count?q.letter:'·'
  progress.append(tile)
 })
}
function puzzle(n){
 const q=puzzles[n]
 space(q.voice,q.title,q.question)
 letters(n)
 clue.textContent=q.display||''
 statusText.textContent='Clue '+(n+1)+' of '+puzzles.length
 hint.hidden=false
 hint.onclick=()=>{statusText.textContent=q.tip}
 q.options.forEach((label,i)=>{
  const btn=option(label,selected=>{
   stop()
   if(i!==q.correct){
    selected.disabled=true
    statusText.textContent=q.tip
    say('try')
    return
   }
   for(const el of answers.children)el.disabled=true
   selected.classList.add('correct')
   letters(n+1)
   hint.hidden=true
   statusText.textContent=q.why+' You found '+q.letter+'!'
   button(n+1===puzzles.length?'Solve the mystery':'Next clue','')
   advance=()=>n+1===puzzles.length?solve():puzzle(n+1)
   replayTurn=()=>{stop();say('letter')}
   replayTurn()
  })
  if(q.signs){
   btn.dataset.door=label
   const sign=document.createElement('small')
   sign.textContent=q.signs[i]
   btn.append(sign)
  }
 })
 say(q.voice)
}
function solve(){
 const {riddle,solveVoice,callVoice}=ending
 const password=ending.word.toLowerCase()
 space(solveVoice,'The last clue',riddle+' Tap your letters in order.')
 let word=''
 const draw=()=>{clue.textContent=word.padEnd(4,'_').split('').join(' ')}
 draw()
 hint.hidden=false
 hint.textContent='Clear letters'
 hint.onclick=()=>{
  word=''
  draw()
  for(const el of answers.children)el.disabled=false
  statusText.textContent=''
 }
 puzzles.forEach(q=>option(q.letter,selected=>{
  stop()
  word+=q.letter
  selected.disabled=true
  draw()
  if(word.length<4)return
  if(word!==ending.word){
   hint.onclick()
   statusText.textContent='Try again. It starts with '+ending.word[0]+'.'
   say('align')
   return
  }
  hint.hidden=true
  answers.replaceChildren()
  promptLine.textContent='Call the star home with your voice!'
  button('Say the word')
  advance=()=>{
   space(callVoice,ending.word,'Say “'+password+'” to call the star home!')
   replay.hidden=true
   withMic(()=>{
    replay.hidden=false
    replayTurn=()=>{
     stop()
     button('')
     statusText.textContent='Listen…'
     say(callVoice,()=>listen(password,rescue))
    }
    replayTurn()
   })
  }
  replay.hidden=true
 }))
 replayTurn()
}
function rescue(){
 release()
 space('rescue','Star rescued!','Zahra, you brought the star home!')
 icon('star')
 button('Play again','repeat')
 advance=playZahra
 say('rescue')
}
$('#dilara').onclick=()=>storyMenu()
$('#topics').onclick=()=>storyMenu(['reading','readEnd'].includes(document.body.dataset.story))
$('#zahra').onclick=playZahra
$('#home').onclick=()=>welcome(true)
action.onclick=()=>advance?.()
replay.onclick=()=>replayTurn?.()
$('#volume').onclick=e=>{
 muted=!muted
 audio.muted=muted
 e.currentTarget.classList.toggle('off',muted)
 e.currentTarget.setAttribute('aria-label',muted?'Unmute':'Mute')
 if(!muted&&!replay.hidden)replayTurn?.()
}
$('#screen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
if(!document.fullscreenEnabled)$('#screen').hidden=true
function leave(){
 if(mode==='dilara'||bunny.dataset.scene===ending?.callVoice)welcome()
 else stop()
}
window.addEventListener('pagehide',leave)
document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()})
$('#guide').onclick=()=>{stop();$('#family').showModal()}
$('#settings').onclick=()=>{welcome();$('dialog').showModal()}
if(!Speech){
 $('#recognize').disabled=true
 $('#info').textContent='Word recognition isn’t available in this browser.'
}
welcome(true)
