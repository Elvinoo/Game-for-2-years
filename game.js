const $=s=>document.querySelector(s)
const action=$('#action'), statusText=$('#status'), replay=$('#replay'), choices=$('#choices'), prop=$('#prop')
const steps=[
 ['hi','Hi!','Your turn. Say hi!',0,'hi'],
 ['hello','Hello!','Now you say hello!',0,'hello'],
 ['red','Red','Can you say red?',1,'red'],
 ['apple','Apple','Say it with me!',1,'apple'],
 ['find','Where’s my apple?','Tap the apple!',2],
 ['show','There it is!','My apple!',2],
 ['eat','Yum, yum!','Say yum!',3,'yum'],
 ['wave','Wave!','Can you wave bye-bye?',3],
 ['bye','Bye-bye!','See you soon!',3]
]
let step=-1, token=0, muted=false, stream, context, analyser, recognizer, timer
const audio=new Audio()
const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
const bunny=$('.friend')
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let frame
function rest(){
 cancelAnimationFrame(frame)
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
 const laugh=(name==='hello'||name==='bye')&&t>1.26&&t<2.02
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
 if(token!==id||audio.ended||reducedMotion.matches)return
 pose(name,audio.currentTime)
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
 $('span').textContent=text
 $('#action use').setAttribute('href','#'+icon)
 $('#action svg').style.display=icon?'':'none'
}
function say(name,done){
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
async function start(){
 stop()
 release()
 const id=token
 button('')
 statusText.textContent='Allow microphone access'
 try{
  context=new AudioContext()
  await context.resume()
  const input=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})
  if(id!==token){input.getTracks().forEach(t=>t.stop());return}
  stream=input
  analyser=context.createAnalyser()
  context.createMediaStreamSource(stream).connect(analyser)
 }catch{release()}
 if(id===token)go(0)
}
function listen(word){
 const id=token
 const started=performance.now()
 bunny.classList.add('listening')
 const waiting='I’m listening…'
 button('I said it!','')
 statusText.textContent=stream?waiting:'Mic off · Tap when done'
 function answered(message){
  if(token!==id)return
  stop()
  button('')
  bunny.classList.remove('listening')
  bunny.classList.add('grin')
  statusText.textContent=message
  timer=setTimeout(()=>bunny.classList.remove('grin'),550)
  const turn=token
  setTimeout(()=>{if(token===turn)go(step+1)},Math.max(650,4100-(performance.now()-started)))
 }
 if(!stream)return
 timer=setTimeout(()=>{
  if(statusText.textContent===waiting)statusText.textContent='Your turn! Say “'+word+'”'
 },4100)
 if(Speech&&$('#recognize').checked){
  // In word mode, never substitute noise or an interim guess for a match.
  function recognize(){
   if(token!==id)return
   try{
    const r=recognizer=new Speech()
    r.lang='en-US'
    r.onresult=e=>{
     if(token!==id)return
     const result=e.results[0]
     if(!result.isFinal)return
     if(result[0].transcript.toLowerCase().split(/[^a-z]+/).includes(word)){
      answered('“'+word+'”')
     }else statusText.textContent='Try “'+word+'”'
    }
    r.onend=()=>{if(token===id)setTimeout(recognize,350)}
    r.onerror=e=>{
     if(token!==id||e.error==='no-speech')return
     r.onend=null
     statusText.textContent='Word recognition unavailable · Tap when done'
    }
    r.start()
   }catch{statusText.textContent='Tap when done'}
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
   answered('I hear you!')
   return
  }
  requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
}
function go(n){
 stop()
 step=n
 const [name,title,prompt,stage,word]=steps[n]
 $('h1').textContent=title
 $('h1').classList.toggle('long',title.length>7)
 $('section p').textContent=prompt
 document.querySelectorAll('i').forEach((el,i)=>el.classList.toggle('on',stage===i))
 $('.friend').className='friend '+(n>=2&&n<=6?'quiet':'')
 bunny.dataset.scene=name
 prop.className=n===6?'bite':''
 prop.innerHTML=[2,3,6].includes(n)?'<svg viewBox="0 0 160 160"><use href="#fruit"/></svg>'+(n===2?'<b>🧺</b>':''):''
 choices.hidden=n!==4&&n!==5
 choices.firstElementChild.classList.toggle('glow',n===5)
 replay.hidden=false
 button('')
 statusText.textContent=muted?'Muted':'Listen…'
 if(n>=7)release()
 if(n===8){
  button('Play again','repeat')
  statusText.textContent='Let’s play again!'
 }
 say(name,()=>{
  if(n===8)return
  if(n===4){
   statusText.textContent='Tap the apple'
   timer=setTimeout(()=>{
    choices.firstElementChild.classList.add('glow')
    say('hint',()=>statusText.textContent='Tap the apple')
   },5100)
  }else if(n===5)timer=setTimeout(()=>go(6),500)
  else{
   $('.friend').classList.add('quiet')
   if(n===7){button('Bye-bye!','');statusText.textContent='Wave, then tap!'}
   else listen(word)
  }
 })
}
choices.firstElementChild.onclick=()=>{if(step===4)go(5)}
choices.lastElementChild.onclick=()=>{
 if(step!==4)return
 stop()
 statusText.textContent='That’s a banana. Find the apple!'
 say('banana',()=>go(4))
}
action.onclick=()=>step<0||step===8?start():go(step+1)
replay.onclick=()=>go(step)
$('#volume').onclick=e=>{
 muted=!muted
 audio.muted=muted
 e.currentTarget.classList.toggle('off',muted)
 e.currentTarget.setAttribute('aria-label',muted?'Unmute':'Mute')
 if(!muted&&step>=0)go(step)
}
$('#screen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
if(!document.fullscreenEnabled)$('#screen').hidden=true
function pauseGame(){
 if(step<0&&!context)return
 stop()
 release()
 step=-1
 replay.hidden=choices.hidden=true
 button('Let’s play')
 statusText.textContent='Microphone off'
 $('h1').textContent='Hello!'
 $('section p').textContent='I’m Bunny.'
 delete bunny.dataset.scene
 prop.innerHTML=''
 $('.friend').className='friend'
}
window.addEventListener('pagehide',pauseGame)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame()})
$('#settings').onclick=()=>{pauseGame();$('dialog').showModal()}
if(!Speech){
 $('#recognize').disabled=true
 $('#info').textContent='Word recognition isn’t available in this browser.'
}
