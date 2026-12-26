import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=path=>readFileSync(resolve(root,path),'utf8');
const edition=JSON.parse(read('edition.json'));

// A minimal DOM adapter exercises real application handlers. This is not a browser emulator.
function mount(saved) {
  const nodes=new Map();
  const storage=new Map(saved?[[edition.storageKey,JSON.stringify(saved)]]:[]);
  const document={activeElement:null,handlers:{},querySelector(selector){
    if(!nodes.has(selector))nodes.set(selector,{
      hidden:selector==='#workspace',dataset:{},handlers:{},value:'',innerHTML:'',
      addEventListener(type,fn){this.handlers[type]=fn;},setAttribute(){},removeAttribute(){},
      querySelectorAll(){return [];},focus(){},showModal(){this.open=true;},close(){this.open=false;},
      setCustomValidity(){},reportValidity(){}
    });
    return nodes.get(selector);
  },querySelectorAll(){return [];},addEventListener(type,fn){this.handlers[type]=fn;}};
  const context=vm.createContext({document,localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,val)=>storage.set(key,val)},
    window:{addEventListener(){},scrollTo(){}},navigator:{onLine:true},location:{protocol:'file:',hostname:''},
    setTimeout(){return 1;},clearTimeout(){},setInterval(){return 1;},URLSearchParams,Date,console,
    FormData:class{constructor(form){return Object.entries(form.data);}},crypto:{randomUUID:()=> 'test-id'}});
  vm.runInContext(read('web/js/syllabus.js')+'\n'+read('web/js/app.js'),context);
  return {run:source=>vm.runInContext(source,context),document,storage};
}

test('curriculum has stable unique IDs and the expected subject coverage',()=>{
  const app=mount();
  assert.deepEqual(JSON.parse(app.run('JSON.stringify(subjects.map(s=>s.topics.flatMap(t=>t.items).length))')),edition.expectedEntries);
  assert.equal(app.run('subjects.length'),2);
  assert.equal(app.run('new Set(items.map(i=>i[0])).size'),app.run('items.length'));
  assert.equal(app.run('subjects.every(s=>s.topics.every(t=>t.items.length>0))'),true);
});
test('changing a topic prepares all its children, without changing the other subject',async()=>{
  const app=mount();
  app.run("content.handlers.change({target:{dataset:{group:subjects[0].topics[0].id},value:'2'}})");
  await app.run('pendingProgress');
  assert.equal(app.run('subjects[0].topics[0].items.every(([id])=>state.progress[id]===2)'),true);
  assert.equal(app.run('subjects[1].topics.every(t=>t.items.every(([id])=>state.progress[id]===0))'),true);
});
test('a partial topic displays mixed progress',async()=>{
  const app=mount();
  await app.run('updateProgress([items[0][0]],2)');
  assert.match(app.run('topicCard(subjects[0].topics[0])'),/Mixed progress/);
});
test('saved notes and preparation survive a fresh app session',async()=>{
  const app=mount();
  await app.run('updateProgress([items[0][0]],1)');
  app.run("noteId=items[0][0];noteText.value='  Revisit this idea  ';document.querySelector('#note-form').handlers.submit({preventDefault(){}})");
  const saved=JSON.parse(app.storage.get(edition.storageKey));
  const reopened=mount(saved);
  assert.equal(reopened.run('state.progress[items[0][0]]'),1);
  assert.equal(reopened.run('state.notes[items[0][0]]'),'Revisit this idea');
});
test('notes render as text, including HTML-like input',()=>{
  const app=mount();
  app.run("state.notes[items[0][0]]='<img src=x onerror=alert(1)>'");
  const row=app.run('topicRow(items[0])');
  assert.match(row,/&lt;img/);assert.doesNotMatch(row,/<img src=x/);
});
test('coverage counts are isolated to the selected subject',async()=>{
  const app=mount();
  await app.run('updateProgress([items[0][0]],2)');
  assert.match(app.run('coverage(subjects[0],subjects[0].topics.flatMap(t=>t.items))'),/Fully prepared<\/span><strong>1 ·/);
  assert.match(app.run('coverage(subjects[1],subjects[1].topics.flatMap(t=>t.items))'),/Fully prepared<\/span><strong>0 · 0%/);
});
test('exam dates stay with their subject and include a live timer',()=>{
  const app=mount();
  app.run("state.exams=[{id:'exam',subject:subjects[0].name,title:'Paper 1',date:'2099-05-10',time:'09:00'}]");
  assert.match(app.run('subjectCountdown(subjects[0])'),/data-countdown="2099-05-10"/);
  assert.doesNotMatch(app.run('subjectCountdown(subjects[1])'),/data-countdown=/);
});
test('countdown clamps expired exams to zero and calculates local calendar days',()=>{
  const app=mount();
  assert.equal(app.run("examTimeParts('2027-05-10','09:00',new Date('2027-05-11T09:00').getTime()).join(':')"),'00:00:00:00');
  assert.equal(app.run("daysUntilExam('2027-05-10',new Date(2027,4,9,23,30))"),1);
});
test('a timetable entry with reversed times is rejected',()=>{
  const app=mount();
  app.run("content.handlers.submit({preventDefault(){},target:{id:'block-form',data:{title:'Revision',day:'Monday',start:'12:00',end:'11:00'}}})");
  assert.equal(app.run('state.blocks.length'),0);
});
test('offline installation lists files that actually exist',async()=>{
  const handlers={},installed=[];
  const context=vm.createContext({self:{registration:{scope:'https://example.test/'},addEventListener(type,fn){handlers[type]=fn;}},
    caches:{async open(){return {async addAll(paths){installed.push(...paths);}};}}});
  vm.runInContext(read('web/sw.js'),context);
  let pending;handlers.install({waitUntil(value){pending=value;}});await pending;
  assert.ok(installed.includes('./js/app.js'));assert.ok(installed.includes('./fonts/Quicksand.ttf'));
  for(const path of installed)assert.ok(existsSync(resolve(root,'web',path)),path);
});
test('offline navigation falls back to the cached app shell',async()=>{
  const handlers={},fallback={html:'cached app'};
  const context=vm.createContext({URL,self:{location:{origin:'https://example.test'},registration:{scope:'https://example.test/'},addEventListener(type,fn){handlers[type]=fn;}},
    fetch:async()=>{throw Error('offline');},caches:{async match(path){assert.equal(path,'./index.html');return fallback;}}});
  vm.runInContext(read('web/sw.js'),context);
  let response;handlers.fetch({request:{url:'https://example.test/',method:'GET',mode:'navigate'},respondWith(value){response=value;}});
  assert.equal(await response,fallback);
});
