// Run with node tests/missions.cjs. Load the browser script with a fake store.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const source = fs.readFileSync(require.resolve('../puzzles.js'), 'utf8')
const voices = require('../lines.json')
const storage = new Map()
const localStorage = {getItem:key=>storage.get(key), setItem:(key,value)=>storage.set(key,value)}
const load = () => vm.runInNewContext(source+'\nstarMissions', {localStorage})

function verify(q) {
  assert(voices[q.voice] && q.why && q.tip)
  assert.equal(new Set(q.options).size,3)
  const answer = q.options[q.correct]
  const [a,b,c,d] = ((q.question+' '+q.display).match(/\d+/g)||[]).map(Number)
  const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
  switch(q.id) {
    case 'signal': return assert.equal(+answer,2*d + b-2*a)
    case 'cipher': return assert.equal(answer,[...q.display.replaceAll(' ','')].map(x=>String.fromCharCode(x.charCodeAt(0)-1)).join(''))
    case 'clock': {
      const [hour,minute] = answer.split(':').map(Number)
      return assert.equal(hour*60+minute,a*60+b+c)
    }
    case 'days': return assert.equal(answer,days[(days.findIndex(day=>q.question.includes(day))+a)%7])
    case 'race': {
      const [middle,,last,first] = q.question.replaceAll('.','').split(' ')
      return assert.equal(answer,q.question.endsWith('first?')?first:q.question.endsWith('last?')?last:middle)
    }
    case 'seats': return assert(!q.question.includes(answer))
    case 'pets': return assert.equal(4*answer+2*(a-answer),b)
    case 'pairs': return assert.equal(+answer,a*(a-1)/2)
    case 'fuel': return assert.equal(+answer,Math.floor(a/b))
    case 'scale': return assert.equal(2*parseInt(answer)+a,b)
    case 'cycle': return assert.equal(answer,q.display.split(' · ')[(a-1)%3])
    case 'doors': {
      const possible = q.options.filter(color=>q.signs.filter(sign=>
        sign.startsWith('Not')!==sign.includes(color)).length===1)
      assert.equal(possible.length,1)
      return assert.equal(answer,possible[0])
    }
    default: assert.fail(q.id)
  }
}
let next = load(), previous = [], lastWord
const types = new Set(), words = new Set()
for(let i=0;i<1200;i++) {
  if(i%7===0)next=load()
  const {word,solveVoice,callVoice,puzzles} = next()
  assert(voices[solveVoice] && voices[callVoice])
  assert.notEqual(word,lastWord)
  lastWord=word
  words.add(word)
  if(i%4===3){assert.equal(words.size,4);words.clear()}
  const letters = puzzles.map(q=>q.letter)
  assert.notEqual(letters.join(''),word)
  assert.equal(letters.sort().join(''),[...word].sort().join(''))
  assert.equal(puzzles.length,4)
  for(const q of puzzles) {
    assert(!previous.includes(q.id))
    types.add(q.id)
    verify(q)
  }
  previous=puzzles.map(q=>q.id)
  if(i%3===2){assert.equal(types.size,12);types.clear()}
}
console.log('Passed 1,200 missions with 4,800 clues, including reloads.')
