const statuses = ['Not prepared','Needs review','Fully prepared'];
const items = subjects.flatMap(subject => subject.topics.flatMap(topic => topic.items));
const topicItems = new Map(subjects.flatMap(subject => subject.topics.map(topic => [topic.id,topic.items])));
const initial = {studentName:'',progress:Object.fromEntries(items.map(([id])=>[id,0])),notes:{},reminders:[],blocks:[],exams:[],sound:true};
let state = initial;
const hostedProgress = null;
try { const saved = localStorage.getItem('study-nook-portfolio-demo-v1'); if(saved) {
  const stored = JSON.parse(saved);
  state = {...initial,...stored,progress:{...initial.progress,...stored.progress}};
} } catch {}
if(hostedProgress) state.progress = hostedProgress;
let pendingProgress = Promise.resolve();
let page='syllabus', subjectIndex=0, reportFilter='all', noteId, alertTimer, audio;
const expanded = new Set(subjects.map(subject=>subject.topics[0].id));
const content = document.querySelector('#content');
const notes = document.querySelector('#notes');
const noteText = document.querySelector('#note-text');
const alertBox = document.querySelector('#alert');
const titles = {
  syllabus:['My Syllabus','Track what you know and make a plan for what’s next.'],
  coverage:['Syllabus coverage','See what’s ready and what still needs your attention.'],
  exams:['Exam countdown','Add dates from your CAIE timetable to see how many study days you have left.'],
  reminders:['Study reminders','Make time for the topics you want to revisit.'],
  timetable:['Study timetable','Build a weekly routine around your subjects and breaks.']
};
const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const esc=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const options=(values,current)=>values.map(([value,label])=>'<option value="'+esc(value)+'"'+(String(value)===String(current)?' selected':'')+'>'+esc(label)+'</option>').join('');
function save(){
  const localState = {...state};
  if(hostedProgress) delete localState.progress;
  try {localStorage.setItem('study-nook-portfolio-demo-v1',JSON.stringify(localState));}
  catch {announce('Changes are available for this session. Browser storage is unavailable.');}
}
function announce(message){
  clearTimeout(alertTimer);
  alertBox.textContent=message;
  alertTimer=setTimeout(()=>alertBox.textContent='',4500);
}
function clickSound(){
  if(!state.sound) return;
  try {
    audio ||= new AudioContext();
    if(audio.state==='suspended') audio.resume().catch(()=>{});
    const oscillator=audio.createOscillator(), gain=audio.createGain(), now=audio.currentTime;
    oscillator.type='sine';
    oscillator.frequency.setValueAtTime(510,now);
    oscillator.frequency.exponentialRampToValueAtTime(155,now+.065);
    gain.gain.setValueAtTime(.001,now);
    gain.gain.exponentialRampToValueAtTime(.08,now+.009);
    gain.gain.exponentialRampToValueAtTime(.001,now+.085);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(now);
    oscillator.stop(now+.09);
  } catch {}
}
function controls(id,name,status,group=false){
  const choices=statuses.map((label,index)=>[index,label]);
  if(status===3) choices.unshift([3,'Mixed progress']);
  return '<div class="controls"><select class="status s'+(status===3?1:status)+'" data-'+(group?'group':'item')+'="'+id+'" aria-label="Preparation for '+esc(name)+'">'+options(choices,status)+'</select><button class="note" data-note="'+id+'" aria-label="'+(state.notes[id]?'Edit':'Add')+' note for '+esc(name)+'" title="'+(state.notes[id]?'Edit note':'Add note')+'">'+(state.notes[id]?'▣':'▢')+'</button></div>';
}
function topicRow([id,name]){
  return '<div class="row"><div class="row-name">'+esc(name)+(state.notes[id]?'<small>'+esc(state.notes[id])+'</small>':'')+'</div>'+controls(id,name,state.progress[id])+'</div>';
}
function topicCard(topic){
  if(topic.items.length===1&&topic.items[0][0]===topic.id) return '<div class="topic">'+topicRow(topic.items[0])+'</div>';
  const open=expanded.has(topic.id);
  const first=state.progress[topic.items[0][0]];
  const status=topic.items.every(([id])=>state.progress[id]===first)?first:3;
  return '<div class="topic"><div class="topic-head"><button class="expand" data-expand="'+topic.id+'" aria-expanded="'+open+'">'+(open?'⌄':'›')+' &nbsp;'+topic.name+'</button>'+controls(topic.id,topic.name,status,true)+'</div>'+(open?topic.items.map(topicRow).join(''):'')+'</div>';
}
function syllabusTopics(subject){
  let paper = '';
  return subject.topics.map(topic=>{
    const heading = topic.paper && topic.paper!==paper
      ? '<h3 class="syllabus-paper">'+esc(topic.paper)+'</h3>' : '';
    paper = topic.paper;
    return heading+topicCard(topic);
  }).join('');
}
function coverage(subject,list,preview=false){
  const counts=statuses.map((_,index)=>list.filter(([id])=>state.progress[id]===index).length);
  const fullShare=counts[2]/list.length*100;
  const full=Math.round(fullShare);
  const degrees=(counts[2]+counts[1])/list.length*100;
  const colors=['var(--idle)','var(--amber)','var(--green)'];
  return '<section class="card"><div class="eyebrow">'+esc(subject.name)+'</div><h2>Syllabus coverage</h2><div class="ring" style="background:conic-gradient(var(--green) 0 '+fullShare+'%,var(--amber) '+fullShare+'% '+degrees+'%,var(--idle) '+degrees+'% 100%)"><div class="ring-inner"><span class="count">'+full+'%</span><small>fully prepared</small></div></div>'+[2,1,0].map(i=>'<div class="legend-item"><span><i class="dot" style="background:'+colors[i]+'"></i>'+statuses[i]+'</span><strong>'+counts[i]+' · '+Math.round(counts[i]/list.length*100)+'%'+'</strong></div>').join('')+(preview?'<button data-page="coverage" style="margin-top:12px;width:100%">View coverage report →</button>':'')+subjectCountdown(subject)+'</section>';
}
function reminderEntries(list){
  return list.length?list.map(reminder=>'<div class="entry"><div><strong>'+esc(reminder.title)+'</strong><small>'+esc(new Date(reminder.date).toLocaleString())+'</small></div><button data-delete="reminders" data-id="'+reminder.id+'" aria-label="Remove '+esc(reminder.title)+'">×</button></div>').join(''):'<p class="empty">No reminders scheduled.</p>';
}
function reminderList(){return [...state.reminders].sort((a,b)=>a.date.localeCompare(b.date));}
function reminderView(){
  return '<section class="card wide"><div class="panel-title"><h2>Study reminders</h2><p class="muted">Due reminders appear while this preview is open.</p></div><form class="form" id="reminder-form"><label>What to study<input name="title" required maxlength="90" placeholder="e.g. Review binary"></label><label>Date<input name="date" type="date" required></label><fieldset><legend>Time</legend><button type="button" id="reminder-time-button" aria-haspopup="dialog">◷ Choose time</button><input type="hidden" name="time"></fieldset><button class="primary">Add reminder</button></form>'+reminderEntries(reminderList())+'</section>';
}
function timetableView(){
  const rows=days.map(day=>{
    const blocks=state.blocks.filter(block=>block.day===day).sort((a,b)=>a.start.localeCompare(b.start));
    if(!blocks.length) return '';
    return '<div class="panel-title"><h3>'+day+'</h3>'+blocks.map(block=>'<div class="entry"><div><strong>'+esc(block.title)+'</strong><small>'+esc(block.start)+'–'+esc(block.end)+'</small></div><button data-delete="blocks" data-id="'+block.id+'" aria-label="Remove '+esc(block.title)+'">×</button></div>').join('')+'</div>';
  }).join('');
  return '<section class="card wide"><div class="panel-title"><h2>Weekly study plan</h2></div><form class="form" id="block-form"><label>Study block<input name="title" required maxlength="90" placeholder="e.g. Pakistan Studies revision"></label><label>Day<select name="day">'+options(days.map(day=>[day,day]),'Monday')+'</select></label><label>Start<input name="start" type="time" required></label><label>End<input name="end" type="time" required></label><button class="primary">Add block</button></form>'+(rows||'<p class="empty">Your timetable is empty.</p>')+'</section>';
}
function daysUntilExam(date, today=new Date()){
  const localDay = Date.UTC(today.getFullYear(),today.getMonth(),today.getDate());
  return (Date.parse(date+'T00:00:00Z')-localDay)/86400000;
}
function countdownLabel(daysLeft){
  if(daysLeft<0) return 'Exam passed';
  if(daysLeft===0) return 'Today';
  return daysLeft===1 ? '1 day left' : daysLeft+' days left';
}
function examMeterStyle(daysLeft){
  const urgency = 1-Math.min(30,Math.max(0,daysLeft))/30;
  const hue = 98-94*urgency;
  const color = daysLeft<0 ? '#a89e91' : 'hsl('+hue+' 48% '+(46-10*urgency)+'%)';
  return 'width:'+(12+88*urgency)+'%;background:'+color;
}
function examTimeParts(date,time,now=Date.now()){
  const target = new Date(date+'T'+(time || '00:00')).getTime();
  const seconds = Math.max(0,Math.ceil((target-now)/1000));
  return [Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60]
    .map(value=>String(value).padStart(2,'0'));
}
function examRows(subject,editable=false){
  return state.exams.filter(exam=>exam.subject===subject.name)
    .sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''))
    .map(exam=>{
      const daysLeft = daysUntilExam(exam.date);
      const target = new Date(exam.date+'T'+(exam.time || '00:00'));
      const formatted = target.toLocaleDateString(undefined,{dateStyle:'medium'});
      const timing = exam.time ? target.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}) : 'Timer counts to the start of exam day';
      const timeParts = examTimeParts(exam.date,exam.time);
      const actions = editable ?
        '<button type="button" data-exam-edit="'+esc(exam.id)+'">Edit</button>'+
        '<button type="button" data-delete="exams" data-id="'+esc(exam.id)+'">Remove</button>' : '';
      return '<div class="entry exam-entry"><div><strong>'+esc(exam.title || 'Exam')+'</strong><small>'+esc(formatted)+' · '+esc(timing)+'</small></div>'+
        '<div class="exam-actions"><span class="exam-count">'+countdownLabel(daysLeft)+'</span>'+actions+'</div>'+
        '<div class="exam-timer" role="timer" aria-live="off" data-countdown="'+esc(exam.date)+'" data-time="'+esc(exam.time||'')+'">'+
        ['days','hours','minutes','seconds'].map((unit,index)=>'<div class="exam-unit"><b>'+timeParts[index]+'</b><small>'+unit+'</small></div>').join('')+'</div>'+
        '<div class="exam-meter" aria-hidden="true"><span class="exam-meter-fill" style="'+examMeterStyle(daysLeft)+'"></span></div></div>';
    }).join('');
}
function subjectCountdown(subject){
  const rows = examRows(subject);
  return '<div class="coverage-countdown"><h3>Exam countdown</h3>'+
    (rows||'<p class="empty">Add an exam date to start the countdown.</p>')+
    '<button type="button" data-page="exams" style="margin-top:8px">'+
    (rows?'Manage exam dates':'Add exam date')+' →</button></div>';
}
function examView(){
  const subjectOptions = subjects.map(subject=>[subject.name,subject.name]);
  const groups = subjects.map(subject=>{
    const rows = examRows(subject,true);
    return rows ? '<section class="exam-subject"><h3>'+esc(subject.name)+'</h3>'+rows+'</section>' : '';
  }).join('');
  return '<section class="card wide"><div class="panel-title"><h2>My exam dates</h2></div>'+
    '<form class="form" id="exam-form"><label>Subject<select name="subject">'+options(subjectOptions,subjects[subjectIndex].name)+'</select></label>'+
    '<label>Paper (optional)<input name="title" maxlength="80" placeholder="e.g. Paper 1"></label>'+
    '<label>Exam date<input type="date" name="date" required></label>'+
    '<label>Start time (optional)<input type="time" name="time"></label>'+
    '<button class="primary" type="submit">Add exam</button></form>'+
    (groups||'<p class="empty">Add your first exam date to start a countdown.</p>')+'</section>';
}
function refreshExamCountdowns(){
  const now = Date.now();
  content.querySelectorAll('[data-countdown]').forEach(timer=>{
    const date = timer.dataset.countdown;
    const parts = examTimeParts(date,timer.dataset.time,now);
    timer.querySelectorAll('b').forEach((digit,index)=>{
      if(digit.textContent!==parts[index]) digit.textContent=parts[index];
    });
    const entry = timer.closest('.exam-entry');
    const daysLeft = daysUntilExam(date,new Date(now));
    const label = entry.querySelector('.exam-count');
    const status = countdownLabel(daysLeft);
    if(label.textContent!==status){
      label.textContent=status;
      entry.querySelector('.exam-meter-fill').style.cssText=examMeterStyle(daysLeft);
    }
  });
}
function render(){
  document.querySelector('.hero').dataset.view=page;
  document.querySelector('#title').textContent=titles[page][0];
  document.querySelector('#subtitle').textContent=titles[page][1];
  document.querySelectorAll('nav button').forEach(button=>{
    if(button.dataset.page===page) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
  const subject=subjects[subjectIndex];
  const list=subject.topics.flatMap(topic=>topic.items);
  const subjectButtons='<div class="tabs" role="group" aria-label="Subjects">'+subjects.map((s,i)=>'<button data-subject="'+i+'" aria-pressed="'+(i===subjectIndex)+'" class="'+(i===subjectIndex?'active':'')+'">'+s.name+'</button>').join('')+'</div>';
  if(page==='syllabus'){
    const source = subject.syllabusUrl
      ? '<a class="syllabus-source" href="'+esc(subject.syllabusUrl)+'" target="_blank" rel="noopener">Cambridge '+esc(subject.syllabusCode)+' · 2027 syllabus · sample topics</a>'
      : '<small>Sample syllabus</small>';
    content.innerHTML='<div class="grid"><section class="card"><div class="heading"><h2>Topic checklist</h2>'+source+'</div>'+subjectButtons+syllabusTopics(subject)+'</section><div class="stack">'+coverage(subject,list,true)+'<section class="card"><div class="heading"><h3>Study reminders</h3><button data-page="reminders" aria-label="Manage reminders">→</button></div>'+reminderEntries(reminderList().slice(0,2))+'</section></div></div>';
  }
  if(page==='coverage'){
    const visible=list.filter(([id])=>reportFilter==='all'||state.progress[id]===Number(reportFilter));
    content.innerHTML='<div class="grid"><section class="card"><div class="heading"><h2>Preparation by topic</h2></div>'+subjectButtons+'<div class="form"><label>Preparation<select id="report-filter">'+options([['all','All statuses'],...statuses.map((label,i)=>[i,label])],reportFilter)+'</select></label></div>'+(visible.length?visible.map(topicRow).join(''):'<p class="empty">No topics match these filters.</p>')+'</section><div class="stack">'+coverage(subject,list)+'</div></div>';
  }
  if(page==='reminders') content.innerHTML=reminderView();
  if(page==='exams') content.innerHTML=examView();
  if(page==='timetable') content.innerHTML=timetableView();
}
function refreshFocus(selector, fallback){
  render();
  (document.querySelector(selector) || (fallback && document.querySelector(fallback)))?.focus();
}
function renderSound(){
  const button=document.querySelector('#sound');
  button.textContent=state.sound?'♪  Sound on':'♪  Sound off';
  button.setAttribute('aria-pressed',state.sound);
}
document.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button) return;
  const {page:next,subject,expand,note,delete:remove,id}=button.dataset;
  if(button.id==='sound'){
    state.sound=!state.sound;
    save();
    renderSound();
  }
  clickSound();
  if(next){
    page=next;
    window.scrollTo({top:0,behavior:'instant'});
    refreshFocus('nav [data-page="'+next+'"]');
  }
  if(subject!==undefined){
    subjectIndex=Number(subject);
    reportFilter='all';
    refreshFocus('[data-subject="'+subject+'"]');
  }
  if(expand){
    if(expanded.has(expand)) expanded.delete(expand); else expanded.add(expand);
    refreshFocus('[data-expand="'+expand+'"]');
  }
  if(note){
    noteId=note;
    const name=items.find(([itemId])=>itemId===note)?.[1]||subjects.flatMap(s=>s.topics).find(t=>t.id===note)?.name;
    document.querySelector('#note-title').textContent=name+' note';
    noteText.value=state.notes[note]||'';
    notes.showModal();
    noteText.focus();
  }
  if(button.id==='cancel-note') notes.close();
  if(remove){
    state[remove]=state[remove].filter(entry=>entry.id!==id);
    save();
    const formNames = {blocks:'block',reminders:'reminder',exams:'exam'};
    refreshFocus('#'+formNames[remove]+'-form input','[data-page="reminders"]');
    const removedLabels = {blocks:'Study block',reminders:'Reminder',exams:'Exam'};
    announce(removedLabels[remove]+' removed.');
  }
  if(button.dataset.examEdit){
    const exam = state.exams.find(entry=>entry.id===button.dataset.examEdit);
    const form = document.querySelector('#exam-form');
    form.dataset.examId=exam.id;
    form.elements.subject.value=exam.subject;
    form.elements.title.value=exam.title;
    form.elements.date.value=exam.date;
    form.elements.time.value=exam.time||'';
    form.querySelector('button[type="submit"]').textContent='Save changes';
    form.elements.date.focus();
  }
});
async function updateProgress(ids,status){
  if(hostedProgress){
    const body = new URLSearchParams({status});
    ids.forEach(id=>body.append('item',id));
    const response = await fetch('/progress',{method:'POST',body});
    if(response.status===403 || response.status===409){
      window.location.replace('/workspace');
      throw new Error('Progress access ended');
    }
    if(!response.ok) throw new Error('Progress save failed');
  }
  for(const id of ids) state.progress[id]=status;
  save();
}
content.addEventListener('change',event=>{
  const select=event.target;
  const {item,group}=select.dataset;
  if(item||group){
    const status=Number(select.value);
    if(status===3) return;
    clickSound();
    const ids = item ? [item] : topicItems.get(group).map(([id])=>id);
    const selector = item?'[data-item="'+item+'"]':'[data-group="'+group+'"]';
    const saveProgress = pendingProgress.then(()=>updateProgress(ids,status)).catch(()=>{
      announce('Progress could not be saved.');
    }).then(()=>{
      if(pendingProgress!==saveProgress) return;
      if(document.activeElement===select) refreshFocus(selector,'#report-filter');
      else if(page==='syllabus' || page==='coverage') render();
    });
    pendingProgress = saveProgress;
  }
  if(select.id==='report-filter'){
    reportFilter=select.value;
    refreshFocus('#'+select.id);
  }
});
document.querySelector('#note-form').addEventListener('submit',event=>{
  event.preventDefault();
  state.notes[noteId]=noteText.value.trim();
  save();
  notes.close();
  refreshFocus('[data-note="'+noteId+'"]');
  announce('Study note saved.');
});
content.addEventListener('submit',event=>{
  event.preventDefault();
  const form=event.target;
  const data=Object.fromEntries(new FormData(form));
  data.title=data.title.trim();
  if(form.id==='exam-form'){
    if(!subjects.some(subject=>subject.name===data.subject) || !Number.isFinite(daysUntilExam(data.date))){
      announce('Choose a subject and a valid exam date.');
      return;
    }
    const existing = state.exams.find(exam=>exam.id===form.dataset.examId);
    if(existing) Object.assign(existing,data);
    else state.exams.push({...data,id:globalThis.crypto?.randomUUID?.()||Date.now().toString(36)});
    save();
    refreshFocus('#exam-form select');
    announce(existing?'Exam date updated.':'Exam date added.');
    return;
  }
  if(!data.title){announce('Enter a study title.');return;}
  const id=globalThis.crypto?.randomUUID?.()||Date.now().toString(36);
  if(form.id==='reminder-form'){
    if(!data.time){
      announce('Choose a reminder time.');
      document.querySelector('#reminder-time-button').focus();
      return;
    }
    data.date += 'T'+data.time;
    delete data.time;
    if(new Date(data.date)<=new Date()){announce('Choose a future date and time.');return;}
    state.reminders.push({...data,id,shown:false});
    announce('Reminder added.');
  } else {
    if(data.end<=data.start){announce('Choose an end time after the start time.');return;}
    state.blocks.push({...data,id});
    announce('Study block added.');
  }
  save();
  refreshFocus('#'+form.id+' input');
});
function checkReminders(){
  const due=state.reminders.filter(reminder=>!reminder.shown&&new Date(reminder.date)<=new Date());
  if(!due.length) return;
  due.forEach(reminder=>reminder.shown=true);
  save();
  announce('Study reminder: '+due.map(reminder=>reminder.title).join(', '));
}
renderSound();
render();
const opening = document.querySelector('#opening');
const workspace = document.querySelector('#workspace');
const profile = document.querySelector('#student-profile');
const nameInput = document.querySelector('#student-name');
const workspaceName = document.querySelector('#workspace-name');
const editName = document.querySelector('#edit-name');
const cancelProfile = document.querySelector('#cancel-profile');
const reminderClock = document.querySelector('#reminder-clock');
const clockFace = document.querySelector('#clock-face');
const clockMinutes = document.querySelector('#clock-minutes');
const clockPeriod = document.querySelector('#clock-period');
let clockHour = 12;

clockFace.innerHTML = Array.from({length:12},(_,index)=>{
  const angle = index * Math.PI / 6;
  const hour = index || 12;
  return '<button type="button" data-hour="'+hour+'" aria-pressed="false" style="left:'+
    (50+Math.sin(angle)*37)+'%;top:'+(50-Math.cos(angle)*37)+'%">'+hour+'</button>';
}).join('');

function selectClockHour(hour){
  clockHour = hour;
  clockFace.querySelectorAll('[data-hour]').forEach(button=>{
    button.setAttribute('aria-pressed',Number(button.dataset.hour)===hour);
  });
}

content.addEventListener('click',event=>{
  if(event.target.id!=='reminder-time-button') return;
  const value = event.target.form.elements.time.value;
  const [hour,minute] = value ? value.split(':').map(Number) : [16,0];
  clockMinutes.value = minute;
  clockPeriod.value = hour<12 ? 'AM' : 'PM';
  selectClockHour(hour%12 || 12);
  reminderClock.showModal();
  clockFace.querySelector('[aria-pressed="true"]').focus();
});
clockFace.addEventListener('click',event=>{
  if(event.target.dataset.hour) selectClockHour(Number(event.target.dataset.hour));
});
document.querySelector('#cancel-clock').addEventListener('click',()=>reminderClock.close());
document.querySelector('#clock-form').addEventListener('submit',event=>{
  event.preventDefault();
  const opener = document.querySelector('#reminder-time-button');
  const hour = clockHour%12 + (clockPeriod.value==='PM' ? 12 : 0);
  const minutes = String(clockMinutes.valueAsNumber).padStart(2,'0');
  opener.form.elements.time.value = String(hour).padStart(2,'0')+':'+minutes;
  opener.textContent = clockHour+':'+minutes+' '+clockPeriod.value;
  reminderClock.close();
});

function showProfile(){
  document.querySelector('#profile-title').textContent = state.studentName ? 'Edit your name' : 'Make this workspace yours';
  cancelProfile.hidden = !state.studentName;
  nameInput.value = state.studentName;
  nameInput.setCustomValidity('');
  profile.showModal();
}

editName.addEventListener('click',showProfile);
cancelProfile.addEventListener('click',()=>profile.close());
profile.addEventListener('cancel',event=>{
  if(!state.studentName) event.preventDefault();
});
nameInput.addEventListener('input',()=>nameInput.setCustomValidity(''));
document.querySelector('#profile-form').addEventListener('submit',event=>{
  event.preventDefault();
  const name = nameInput.value.trim();
  if(!name){
    nameInput.setCustomValidity('Enter your name.');
    nameInput.reportValidity();
    return;
  }
  state.studentName = name;
  workspaceName.textContent = name + "'s Workspace";
  save();
  profile.close();
});

function openWorkspace(){
  if(opening.hidden) return;
  clearTimeout(openingTimer);
  opening.hidden = true;
  workspace.hidden = false;
  document.querySelector('nav [aria-current="page"]').focus({preventScroll:true});
  if(state.studentName) workspaceName.textContent = state.studentName + "'s Workspace";
  else showProfile();
  checkReminders();
  setInterval(checkReminders,15000);
  setInterval(refreshExamCountdowns,1000);
}
const openingTimer = setTimeout(openWorkspace,4500);

const installHelp=document.querySelector('#install-help');
document.querySelector('#install-open').addEventListener('click',()=>installHelp.showModal());
document.querySelector('#install-close').addEventListener('click',()=>installHelp.close());
if(location.protocol==='file:') document.querySelector('#install-detail').textContent='This is a preview file. Home Screen installation and offline setup need the hosted HTTPS website link. Your checklists and notes can still be tried here.';
let offlinePrepared=false;
function updateDeviceStatus(){
 const label=document.querySelector('#device-status');
 label.textContent=navigator.onLine
  ? (offlinePrepared?'Saved on this device · Offline access ready':'Saved on this device')
  : (offlinePrepared?'Offline · Changes save on this device':'Offline · Changes save on this device. Reconnect once to prepare offline launch.');
}
window.addEventListener('online',updateDeviceStatus);
window.addEventListener('offline',updateDeviceStatus);
if('serviceWorker' in navigator && (location.protocol==='https:' || location.hostname==='localhost' || location.hostname==='127.0.0.1')){
 navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(()=>navigator.serviceWorker.ready).then(()=>{offlinePrepared=true;updateDeviceStatus();}).catch(()=>{document.querySelector('#device-status').textContent='Saved on this device · Offline setup unavailable';});
}
updateDeviceStatus();
