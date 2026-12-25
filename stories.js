// Small, independent scenes. A tap or spoken turn unlocks the next action.
const pictures=$('#pictures')
const modelButton=$('#model')
function drawing(id){
 return '<svg aria-hidden="true" viewBox="0 0 160 160"><use href="#'+id+'"/></svg>'
}
function picture(id){
 if(['bear','ball','fallen','built','roll'].includes(id)){
  const blocks='<g class="blocks"><rect x="95" y="90" width="35" height="35" rx="6" fill="#3494ed"/><rect x="95" y="55" width="35" height="35" rx="6" fill="#ffc738"/><rect x="95" y="20" width="35" height="35" rx="6" fill="#f37875"/></g>'
  const toy=id==='bear'||id==='ball'
  return '<svg aria-hidden="true" class="illustration '+id+'" viewBox="0 0 320 150">'+
   '<ellipse cx="160" cy="129" rx="149" ry="9" fill="#38225112"/>'+
   '<use href="#dad" x="184" width="133" height="133"/>'+
   '<use href="#little" x="1" y="28" width="103" height="103"/>'+
   (toy?'<use class="gift" href="#'+id+'" x="114" y="51" width="79" height="79"/>':
     blocks+(id==='roll'?'<use class="rolling" href="#ball" x="79" y="89" width="42" height="42"/>':''))+'</svg>'
 }
 return drawing(id)
}
function card(label,id,select){
 const el=document.createElement('button')
 el.type='button'
 el.className='tile '+id
 el.innerHTML='<span>'+picture(id)+'</span>'
 el.append(label)
 el.onclick=select
 pictures.append(el)
 return el
}
function story(voice,title,caption='',art=''){
 scene(voice,title,caption)
 document.body.dataset.story=voice
 $('footer').hidden=true
 pictures.hidden=false
 pictures.className=art?'single':''
 if(art)pictures.innerHTML=picture(art)
 bunny.classList.toggle('quiet',voice!=='stories')
 replayTurn=()=>{stop();say(voice)}
}
function storyMenu(read=false){
 release()
 mode='dilara'
 story('stories',read?'Let’s read!':'Hi, Dilara!')
 $('#talkTab').setAttribute('aria-pressed',!read)
 $('#readTab').setAttribute('aria-pressed',read)
 if(read)return readingMenu()
 $('#topics').hidden=true
 pictures.className='topics'
 card('My name','little',()=>startStory('My name',names))
 card('I want…','jumper',()=>startStory('I want…',()=>moves(false)))
 card('Daddy & me','bear',()=>startStory('Daddy & me',daddy))
 card('Picnic','fruit',goPicnic)
 card('A drink','water',()=>startStory('A drink',drink))
 card('My turn','playBall',()=>startStory('My turn',ballGame))
 card('Help me','box',()=>startStory('Help me',()=>openBox(false)))
 card('Day & night','sun',()=>startStory('Day & night',dayAndNight))
 replayTurn()
}
$('#talkTab').onclick=()=>storyMenu()
$('#readTab').onclick=()=>storyMenu(true)
function startStory(title,begin){
 story('start',title)
 replay.hidden=true
 withMic(begin)
}
function finish(){
 release()
 button('Play more','')
 advance=storyMenu
}
function choose(voice,title,options){
 story(voice,title)
 for(const [label,art,pick] of options){
  card(label,art,()=>{
   if(typeof pick==='function')return pick()
   stop()
   statusText.textContent=pick[1]
   say(pick[0])
  })
 }
 replayTurn()
}
// Repeat the practiced phrase in Bunny's own voice. Never play a child's recording.
const echoes={
 'hi':'Hi','hop':'Hop','red':'Red','apple':'Apple','yum':'Yum',
 'dilara':'Name','my name is dilara':'Intro',
 'i want to jump':'Jump','i want to clap':'Clap',
 'do you want to jump':'AskJump','do you want to clap':'AskClap',
 'thank you':'Daddy','sorry':'Sorry','water please':'Water','milk please':'Milk',
 'thank you bunny':'Thanks','my turn please':'My','your turn bunny':'Your',
 'help me please':'Help','good morning bunny':'Day','good night bunny':'Night'
}
function echoClip(word){
 return 'echo'+echoes[normalizedSpeech(word)]
}
function retryAnswer(clip,again,cue){
 stop()
 advance=null
 button('')
 modelButton.hidden=true
 bunny.classList.remove('listening')
 statusText.textContent=cue?.[1]||'Let’s try again!'
 const repeat=()=>say('retryWord',()=>say(clip,again))
 if(cue)say(cue[0],repeat)
 else repeat()
}
// Keep the speaker and the intent together, even in the independent rounds.
function fitsTurn(transcript,word){
 const words=normalizedSpeech(transcript)
 if(word==='Dilara')return /^(my name is |i am |i m |it s )?dilara$/.test(words)
 if(word==='thank you')return /^(thank you|thanks)( daddy| dad)?$/.test(words)
 if(word==='sorry')return /^(i m |i am )?sorry( daddy| dad)?$/.test(words)
 if(word==='Water, please'||word==='Milk, please'){
  const drink=word.split(',')[0].toLowerCase()
  return words.replace(/^(i want |can i have )(some )?/,'').replace(/ please$/,'')===drink
 }
 if(word==='Thank you, Bunny')return /^(thank you|thanks)( bunny)?$/.test(words)
 if(word==='hi'&&words==='high')return true
 if(word==='red'&&words==='read')return true
 const target=normalizedSpeech(word)
 return words===target||words===target.replace(/ (please|bunny)$/,'')
}
function cueFor(transcript,word){
 const words=normalizedSpeech(transcript)
 if(word.endsWith('Dilara')){
  if(/\b(zahra|zara)\b/.test(words))return ['otherName','Your sister is Zahra.']
  if(/\bbaby\b/.test(words))return ['babyName','Your name is Dilara.']
 }
 if(word.startsWith('I want')&&words.includes('you want'))return ['wantHint','Tell Bunny what you want.']
 if(word.startsWith('Do you')&&words.includes('i want'))return ['askHint','Ask Bunny.']
}
function spoken({voice,title,caption,art,word,model,example},next){
 story(voice,title,caption,art)
 // A spoken example is always available, including after a failed attempt.
 function prompt(clip,help=false){
  stop()
  button('')
  modelButton.hidden=true
  bunny.classList.remove('listening')
  heading.textContent=help?example:title
  heading.classList.toggle('long',heading.textContent.length>7)
  statusText.textContent=muted?'':'Listen…'
  say(clip,wait)
 }
 const echo=echoClip(word)
 function wait(){
  modelButton.hidden=false
  listen(word,next,{
   manual:true,accept:text=>fitsTurn(text,word)||
    (voice==='ballBack'&&normalizedSpeech(text)==='bunny'),echo,
   onEcho:()=>{heading.textContent=example},
   retry:transcript=>{
    heading.textContent=example
    retryAnswer(echo,wait,cueFor(transcript,word))
   }
  })
 }
 modelButton.onclick=()=>prompt(model,true)
 replayTurn=()=>prompt(voice)
 replayTurn()
}
function names(){
 choose('sisters','Tap Dilara',[
  ['Zahra','big',['thatsSister','That’s your sister. Find Dilara.']],
  ['Dilara','little',findSister]
 ])
}
function findSister(){
 choose('sister','Tap Zahra',[
  ['Zahra','big',pointToSelf],
  ['Dilara','little',['thatsYou','That’s you! Find your sister.']]
 ])
}
function pointToSelf(){
 story('self','My name is Bunny.','Point to yourself, Dilara!')
 button('That’s me!','')
 advance=()=>nameTurn(0)
 replayTurn()
}
const nameTurns=[
 ['girl','Dilara','That’s your name!','Dilara','girl','Dilara'],
 ['sentence','My name is Dilara.','Your turn!','my name is Dilara','speakSelf','My name is Dilara.'],
 ['ownName','What’s your name?','Hand on your chest','Dilara','yourName','My name is Dilara.']
]
function nameTurn(i){
 const [voice,title,caption,word,model,example]=nameTurns[i]
 spoken({voice,title,caption,art:'little',word,model,example},()=>{
  if(i+1<nameTurns.length)return nameTurn(i+1)
  story('helloDilara','Hi, Dilara!','Wave hello!','little')
  replayTurn()
  finish()
 })
}

function moves(free){
 choose(free?'wantAgain':'chooseMove','What do you want to do?',[
  ['Jump','jumper',()=>moveTurn('Jump',free)],
  ['Clap','clapper',()=>moveTurn('Clap',free)]
 ])
}
function moveTurn(move,free){
 const verb=move.toLowerCase(),art=verb==='jump'?'jumper':'clapper'
 const want='I want to '+verb
 spoken({voice:free?'speakMove':'want'+move,title:free?'What do you want to do?':want+'!',
  caption:'Your turn',art,word:want,model:'want'+move,example:want+'!'},()=>{
   story(verb+'Now','Let’s '+verb+'!','Together!','')
   say(verb+'Now')
   if(free)return finish()
   button('Ask Bunny','')
   advance=()=>askBunny(move)
  })
}
function askBunny(move){
 const question='Do you want to '+move.toLowerCase()
 spoken({voice:'ask'+move,title:question+'?',caption:'Ask Bunny',art:'',word:question,model:'ask'+move,example:question+'?'},()=>{
  story('yes'+move,'Yes, I do!','I want to '+move.toLowerCase()+'!')
  say('yes'+move)
  button('My turn','')
  advance=()=>moves(true)
 })
}

// Contrast receiving a gift with making a mess, then change the prop
// and let the child supply the words without hearing the answer first.
function daddy(){
 daddyTurn('give','bear','Thank you, Daddy!','Daddy gives you a teddy.',false,()=>{
  daddyTurn('oops','fallen','Sorry, Daddy.','You knocked down the tower.',true,()=>rebuild(false))
 })
}
function daddyTurn(voice,art,title,caption,sorry,next){
 const word=sorry?'sorry':'thank you'
 spoken({voice,title,caption,art,word,model:sorry?'sorryModel':'thankModel',
  example:sorry?'Sorry, Daddy.':'Thank you, Daddy!'},next)
}
function rebuild(last){
 story(last?'fixTest':'helpDaddy','Let’s help Daddy!','Tap the blocks.')
 pictures.className='repair'
 card('Build it up','fallen',()=>{
  story('fixed','We did it!','Thank you for helping!','built')
  replayTurn()
  if(last)return finish()
  button('Play together','')
  advance=()=>whichWords(true)
 })
 replayTurn()
}
function whichWords(sorry){
 const gift=['A gift','bear',sorry?['giftHint','Find the fallen blocks.']:newGift]
 const tower=['Fallen blocks','fallen',sorry?()=>whichWords(false):['blocksHint','Find the gift.']]
 choose(sorry?'whichSorry':'whichThanks',sorry?'Sorry, Daddy.':'Thank you, Daddy!',[gift,tower])
}
function newGift(){
 daddyTurn('giftTest','ball','What do you say?','Daddy gives you a ball.',false,()=>{
  daddyTurn('sorryTest','roll','What do you say?','Your ball knocked down the tower.',true,()=>rebuild(true))
 })
}

// Each line is a separate turn. The last prompt can hide the model until
// the child asks for help, while keeping the same picture in view.
function conversation(lines,done){
 function turn(i){
  if(i===lines.length)return done()
  const [voice,art,word,model=voice,question,caption]=lines[i]
  spoken({voice,art,word,model,example:word,title:question||word,
   caption:caption||(question?'Your turn!':'Say it with me!')},()=>turn(i+1))
 }
 turn(0)
}
function goodbye(voice,title,art){
 story(voice,title,'',art)
 replayTurn()
 finish()
}
function drink(){
 choose('drinkPick','Water or milk?',[
  ['Water','water',()=>orderDrink('water')],
  ['Milk','milk',()=>orderDrink('milk')]
 ])
}
function orderDrink(art){
 const request=art==='water'?'Water, please':'Milk, please'
 conversation([
  [art+'Ask',art,request],
  [art+'Again',art,request,art+'Ask',null,'One more time!'],
  ['drinkFree',art,request,art+'Ask','What would you like to drink?'],
  ['drinkThanks',art,'Thank you, Bunny','thanksBunny',null,'Here you go!']
 ],()=>goodbye('drinkEnd','You’re welcome!',art))
}
function ballGame(){
 conversation([
  ['ballAsk','playBall','My turn, please'],
  ['ballAgain','playBall','My turn, please','ballAsk',null,'One more time!'],
  ['ballGive','playBall','Your turn, Bunny','ballModel',null,'Roll it to Bunny!'],
  ['ballFree','playBall','My turn, please','ballAsk','What do you say?','Bunny has the ball.'],
  ['ballBack','playBall','Your turn, Bunny','ballModel','Who gets the ball next?','You have the ball.']
 ],()=>goodbye('ballEnd','Here it comes!','playBall'))
}
function openBox(second){
 const help='Help me, please',art=second?'blueBox':'box'
 const lines=second?[['boxFree',art,help,'boxHelp','How do you ask for help?']]:[
  ['boxHelp',art,help],
  ['boxAgain',art,help,'boxHelp',null,'One more time!']
 ]
 conversation(lines,()=>{
  choose('boxOpen','I’ll help you!',[
   ['Tap to open',art,()=>{
    const toy=second?'playBall':'teddy'
    conversation([
     [second?'boxBall':'boxTeddy',toy,'Thank you, Bunny','thanksBunny',
      second?'What do you say?':null,second?'A ball!':'A teddy!']
    ],()=>second?goodbye('boxEnd','You’re welcome!',toy):openBox(true))
   }]
  ])
  pictures.className='repair'
 })
}
function dayAndNight(){
 const day='Good morning, Bunny',night='Good night, Bunny'
 conversation([
  ['sunHello','sun',day],
  ['sunAgain','sun',day,'sunHello',null,'One more time!'],
  ['nightHello','sleepyMoon',night],
  ['nightAgain','sleepyMoon',night,'nightHello',null,'One more time!'],
  ['sunFree','sun',day,'sunHello','What do you say?','Time to wake up!'],
  ['nightFree','sleepyMoon',night,'nightHello','What do you say?','Time for bed!']
 ],()=>goodbye('nightEnd','Sweet dreams!','sleepyMoon'))
}
