// First blend a family of words, then read the same print without a picture cue.
const readingSets=[
 ['cat','hat','mat'],['man','fan','pan'],['sun','bun','run'],
 [10,11,12],[13,14,15,16],[17,18,19,20]
]
const teens='ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ')
const artFor={man:'dad',sun:'sun'}
function readingMenu(){
 pictures.className='topics books'
 for(const set of readingSets){
  const first=set[0],digits=typeof first==='number'
  const title=digits?first+' – '+set.at(-1):set.join(' · ')
  const tile=card(title,digits?'countBook':artFor[first]||first,()=>startStory(title,()=>readingRound(set)))
  if(digits)tile.querySelector('span').textContent=first
 }
 replayTurn=()=>{stop();say('readMenu')}
 replayTurn()
}
function readMatch(text,value){
 const clean=text.trim().toLowerCase().replace(/[.!?,]+$/,'')
 if(typeof value==='number')return clean===String(value)||clean===teens[value-10]
 return clean===value||(value==='mat'&&clean==='matt')||(value==='sun'&&clean==='son')
}
function counters(n){
 let html=''
 while(n>0){
  const count=Math.min(10,n)
  html+='<span class="tenFrame">'+'<b></b>'.repeat(count)+'</span>'
  n-=count
 }
 return html
}
function readingRound(set,index=0){
 const practice=index>=set.length
 if(index===2*set.length){
  release()
  story('readEnd','We did it!','','star')
  replayTurn()
  button('Read more','')
  advance=()=>storyMenu(true)
  return
 }
 const value=set[index%set.length],digits=typeof value==='number'
 const print=String(value)
 const echo=digits?'num'+print:'read'+print[0].toUpperCase()+print.slice(1)
 const ask=digits?'digitTurn':'readAlone'
 const intro=digits?'joinDigits':'soundOut'
 story('reading',practice?'Your turn!':digits?'Two digits':'Sound it out')
 pictures.className='reading'
 const art=document.createElement('div')
 art.className='readArt'
 art.innerHTML=digits?counters(value):drawing(artFor[value]||value)
 const line=document.createElement('div')
 line.className='print'
 const meter=document.createElement('div')
 meter.className='readProgress'
 meter.textContent=(index%set.length+1)+' / '+set.length
 pictures.append(art,line,meter)
 let cursor=0
 const parts=[...print].map((ch,i)=>{
  const el=document.createElement('button')
  el.textContent=ch
  el.onclick=()=>{
   reset()
   cursor=i===cursor?i+1:i===0?1:0
   sound(i,()=>{
    if(cursor===parts.length)blend(parts.length)
    else wait()
   })
  }
  line.append(el)
  return el
 })
 function reset(){
  stop()
  advance=null
  button('')
  modelButton.hidden=true
  bunny.classList.remove('listening')
  statusText.textContent='Listen…'
  parts.forEach(el=>{el.disabled=true;el.classList.remove('lit')})
 }
 function sound(i,done){
  line.classList.remove('joined')
  const ch=print[i]
  parts[i].classList.add('lit')
  say(digits?'num'+ch:'phon'+ch.toUpperCase(),()=>{
   parts[i].classList.remove('lit')
   done()
  })
 }
 function blend(i=0){
  cursor=0
  if(i<parts.length)return sound(i,()=>blend(i+1))
  line.classList.add('joined')
  say(echo,()=>say(ask,wait))
 }
 function wait(){
  modelButton.hidden=false
  parts.forEach(el=>el.disabled=false)
  listen(print,()=>readingRound(set,index+1),{
   manual:true,echo,accept:text=>readMatch(text,value),
   onEcho:()=>{
    parts.forEach(el=>el.disabled=true)
    art.classList.remove('concealed')
    line.classList.add('joined')
   },
   retry:()=>{
    reset()
    statusText.textContent='Let’s try again!'
    say('retryWord',()=>blend())
   }
  })
 }
 modelButton.onclick=()=>{reset();blend()}
 replayTurn=()=>{
  cursor=0
  reset()
  art.classList.toggle('concealed',practice)
  line.classList.toggle('joined',practice)
  if(practice)say(ask,wait)
  else if(index===0)say(intro,()=>blend())
  else blend()
 }
 replayTurn()
}
