// Each puzzle supplies one answer and two distractors. Shuffle them together.
const starMissions=(()=>{
 const pick=list=>list[Math.floor(Math.random()*list.length)]
 const number=(min,max)=>min+Math.floor(Math.random()*(max-min+1))
 function shuffle(list){
  const result=[...list]
  for(let i=result.length-1;i>0;i--){
   const j=number(0,i)
   ;[result[i],result[j]]=[result[j],result[i]]
  }
  return result
 }
 function question(voice,title,question,display,choices,tip,why){
  const options=shuffle(choices.map(String))
  return {voice,title,question,display,options,correct:options.indexOf(String(choices[0])),tip,why}
 }
 const crew=['Mia','Max','Leo','Ava','Sam','Ivy','Kai','Zoe']
 const types={
  signal(){
   const add=number(1,5), terms=[number(1,7)]
   while(terms.length<5)terms.push(terms.at(-1)*2+add)
   const answer=terms.pop(), last=terms.at(-1)
   return question('signal','Radio signal','Which number comes next?',terms.join('   ')+'   ?',
    [answer,2*last,answer+add],'Double each number, then add '+add+'.',
    last+' × 2 + '+add+' = '+answer+'.')
  },
  cipher(){
   const [word,b,c]=shuffle(['DUST','SHIP','BEAM','ROCK','GLOW','LAMP','FIRE','BLUE','GOLD','WIND','DARK','DAWN'])
   const code=[...word].map(x=>String.fromCharCode(x.charCodeAt(0)+1))
   return question('cipher','Secret message','Move each letter back one step in the alphabet.',code.join('  '),
    [word,b,c],'Start with '+code[0]+'. Which letter comes just before it?',
    code.map((x,i)=>x+' → '+word[i]).join(', ')+'.')
  },
  clock(){
   const hour=number(1,10), left=number(6,21), extra=number(2,19)
   const time=m=>(hour+1+Math.floor(m/60))+':'+String((m+60)%60).padStart(2,'0')
   return question('timing','Mars time','A message is on its way. When will it arrive?',
    hour+':'+(60-left)+'  +  '+(left+extra)+' min',[time(extra),time(extra-5),time(extra+5)],
    'Count up to '+time(0)+' first.',left+' minutes to '+time(0)+', then '+extra+' more.')
  },
  days(){
   const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
   const start=number(0,6), wait=number(8,27), day=offset=>days[(start+wait+offset)%7]
   return question('timing','Launch day','Today is '+days[start]+'. We launch in '+wait+' days. Which day will it be?','',
    [day(0),day(-1),day(1)],'A whole week brings you back to the same day.',
    'Skip '+(wait-wait%7)+' days, then count forward '+wait%7+'.')
  },
  race(){
   const [a,b,c]=shuffle(crew), rank=number(0,2), order=[a,b,c]
   return question('order','Space race',b+' beat '+c+'. '+a+' beat '+b+'. Who came '+['first','second','last'][rank]+'?','',
    [order[rank],...order.filter((_,i)=>i!==rank)],'Put the faster pilot before the slower one.',
    'Finish order: '+order.join(' → ')+'.')
  },
  seats(){
   const [a,b,c]=shuffle(crew),right=pick([true,false])
   return question('logic','Three seats',a+' sits on the '+(right?'right':'left')+'. '+b+' is not in the middle. Who sits in the middle?','',
    [c,a,b],'Both end seats must be filled first.',a+' and '+b+' take the ends, leaving '+c+' in the middle.')
  },
  pets(){
   const rabbits=number(2,7),birds=number(2,7),total=rabbits+birds,legs=rabbits*4+birds*2
   return question('count','Space pets',total+' pets are rabbits or birds. They have '+legs+' legs in all. How many rabbits?','',
    [rabbits,rabbits-1,rabbits+1],'Give each pet two legs. Each rabbit needs two more.',
    legs+' − '+(total*2)+' = '+(rabbits*2)+' extra legs, so '+rabbits+' rabbits.')
  },
  pairs(){
   const count=number(4,10),pairs=count*(count-1)/2
   return question('count','High fives',count+' pilots each high-five every other pilot once. How many high fives in all?','',
    [pairs,pairs*2,pairs+count],'If you count each pilot’s high fives, each pair gets counted twice.',
    count+' × '+(count-1)+' ÷ 2 = '+pairs+' pairs.')
  },
  fuel(){
   const full=number(4,9),cost=number(3,8),spare=number(1,cost-1),total=cost*full+spare
   return question('count','Fuel stop','You have '+total+' coins. Fuel costs '+cost+' coins per can. How many full cans can you buy at most?','',
    [full,full+1,full-1],'Count groups of '+cost+'. Can you afford one more?',
    full+' cans cost '+(full*cost)+' coins. You have '+spare+' left.')
  },
  scale(){
   const weight=number(2,9),rock=number(2,8),total=2*weight+rock
   return question('logic','Moon rocks','Two equal crystals and a '+rock+' g rock weigh '+total+' g together. What does one crystal weigh?','',
    [weight+' g',(2*weight)+' g',(weight-1)+' g'],'Remove the rock, then split the weight in half.',
    '('+total+' − '+rock+') ÷ 2 = '+weight+' g.')
  },
  cycle(){
   const colors=shuffle(['Red','Blue','Gold']), index=number(7,29), pos=(index-1)%3
   return question('order','Beacon lights','The lights repeat in this order. What color is flash number '+index+'?',colors.join(' · '),
    [colors[pos],colors[(pos+1)%3],colors[(pos+2)%3]],'Cross out complete groups of three.',
    'After '+(index-pos-1)+' flashes, count '+(pos+1)+' into the next group.')
  },
  doors(){
   const colors=['Red','Blue','Green']
   const [a,b,c]=shuffle(colors)
   // The first and third claims contradict each other, so the second must be false.
   const signs=shuffle(['In '+a+'.','Not in '+b+'.','Not in '+a+'.'])
   const q=question('logic','Three doors','Only one sign is true. Which door hides the letter?','',
    [b,a,c],'Find two signs that say opposite things. One of them must be true.',
    'The '+a+' signs give one truth, so “Not in '+b+'” is false.')
   q.signs=signs
   return q
  }
 }
 const endings=[
  ['MOON','solve','moon','What shines at night and orbits Earth?'],
  ['MARS','solveMars','mars','Which planet is called the red planet?'],
  ['STAR','solveStar','callStar','What kind of object is our sun?'],
  ['RING','solveRing','ring','What do we call a band of ice and rock around Saturn?']
 ]
 // Retain only puzzle history. A blocked storage API still allows in-session play.
 const key='bunny.starRescue.v1'
 let history={}
 try{history=JSON.parse(localStorage.getItem(key))||{}}catch{}
 function draw(pool,previous,size){
  let recent=Array.isArray(previous)?[...new Set(previous.filter(id=>pool.includes(id)))]:[]
  if(recent.length%size)recent=[]
  if(recent.length===pool.length){
   const selected=shuffle(pool.filter(id=>!recent.slice(-size).includes(id))).slice(0,size)
   return [selected,selected]
  }
  const selected=shuffle(pool.filter(id=>!recent.includes(id))).slice(0,size)
  return [selected,[...recent,...selected]]
 }
 return function(){
  const [ids,recent]=draw(Object.keys(types),history.recent,4)
  const [[index],words]=draw(endings.map((_,i)=>i),history.words,1)
  const [word,solveVoice,callVoice,riddle]=endings[index]
  let letters=shuffle(word)
  if(letters.join('')===word)letters.push(letters.shift())
  const last={...history.last}
  const puzzles=shuffle(ids).map((id,i)=>{
   let q,signature
   for(let attempt=0;attempt<10;attempt++){
    q=types[id]()
    signature=[q.question,q.display,...(q.signs||[])].join('|')
    if(last[id]!==signature)break
   }
   last[id]=signature
   return {...q,id,letter:letters[i]}
  })
  history={recent,words,last}
  try{localStorage.setItem(key,JSON.stringify(history))}catch{}
  return {word,solveVoice,callVoice,riddle,puzzles}
 }
})()
