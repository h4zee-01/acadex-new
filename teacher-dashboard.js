/* ===== teacher.js: teacher dashboard (common.js must load first) ===== */
const TID = 'T-2025-014';   // later: the logged-in teacher (SESSION.id)
const ME = {idLabel:'Employee ID', id:TID, name:tById(TID).name, dept:tById(TID).dept};

// sections this teacher is assigned to, read from the shared school data (the admin manages it)
const mySections = tSections(TID).map(id => {
  const s = secById(id);
  return {id, name:s.name, grade:s.grade, ico:s.ico, students:nStudents(id), subject:DB.assigns.filter(a => a.teacher == TID && a.sec == id).map(a => a.subject).join(', ')};
});
const secRows = () => mySections.map(s => `<div class="row"><div>${s.ico} ${s.name}<small>Grade ${s.grade} • ${s.subject} • ${s.students} students</small></div>
  <button class="btn" onclick="location.hash='#tsec/${s.id}'">Open</button></div>`).join('');

GUIDES = [
  ['🏠', 'How do I move around the website?', ['Tap the small arrow button on the right edge to open the navigation cabinet.', 'Pick Task Management, Class & Exam Schedules or Grades.', 'Tap Homepage in the cabinet (or the ACADEX logo) to go back home.']],
  ['📢', 'How do I post or edit an announcement?', ['On the homepage, tap + New in the Teacher tab.', 'Write a title and a message. You can also add a picture and crop it.', 'Tap Post. To change it later, tap the ✏️ on your announcement, then Save or Delete.']],
  ['🎨', 'How do I customize the website?', ['Tap your profile picture (bottom left) and choose Customize Website.', 'Pick a theme or change the colors, font and background image.', 'Watch the live preview, then press Save.']],
  ['👤', 'How do I change my profile picture?', ['Tap your profile picture (bottom left) and choose Profile.', 'Tap the picture or Change photo, then pick an image.', 'Drag and zoom to crop it, then tap Crop & use.']]
];

// calendar events (sample for now; real assignment deadlines come with Task Management)
evMap = () => {
  const o = {}, add = (k, e) => (o[k] = o[k] || []).push(e);
  mySections.forEach(s => TD[s.id].as.forEach(a => add(a.due, {t:'t', n:`📝 ${a.t}`, s:`${s.name} • Deadline`})));
  const d = new Date(); d.setDate(d.getDate() + 7);
  add(iso(d), {t:'x', n:'👁️ Proctoring: Summative Test 1 (STEM)', s:'Exam duty'});
  return o;
};

/* ---------- ANNOUNCEMENTS: post / edit / delete ---------- */
let EA = -1, EI = '';   // EA = index being edited (-1 = new), EI = image data
document.body.insertAdjacentHTML('beforeend', `<div class="modal" id="emodal" onclick="if(event.target===this)closeE()"><div class="mbox">
  <div class="mhd"><b id="e-h">New announcement</b><button class="btn ghost" onclick="closeE()">✕</button></div>
  <div class="mbody" style="display:flex;flex-direction:column;gap:10px;padding-top:12px">
    <input class="search" id="e-t" placeholder="Title" maxlength="80">
    <textarea class="search" id="e-x" rows="5" placeholder="Write your announcement…" style="resize:vertical"></textarea>
    <img id="e-prev" class="aimg" alt="" style="display:none;margin:0">
    <div class="cc"><label class="btn ghost" style="cursor:pointer">🖼️ Add / change image<input type="file" accept="image/*" hidden onchange="pickAnnImg(this.files[0])"></label>
      <button class="btn ghost" onclick="rmImg()">Remove image</button></div>
    <div class="ctrl" style="margin:6px 0"><button class="btn ghost" id="e-del" onclick="delAnn()">🗑️ Delete</button>
      <button class="btn ghost" onclick="closeE()">Cancel</button><button class="btn" id="e-save" onclick="saveAnn()">Post</button></div>
  </div></div></div>`);
$('#cmodal').style.zIndex = 55; // the crop window must open above this editor

const annPrev = () => { const p = $('#e-prev'); p.src = EI; p.style.display = EI ? 'block' : 'none'; };
const rmImg = () => { EI = ''; annPrev(); };
const pickAnnImg = f => openCrop(f, {ratio:16 / 9, out:960, cb:u => { EI = u; annPrev(); }});
const closeE = () => $('#emodal').classList.remove('open');
const editAnn = i => {
  EA = i;
  const a = i < 0 ? {t:'', x:'', img:''} : announcements[i];
  $('#e-t').value = a.t; $('#e-x').value = a.x; EI = a.img || ''; annPrev();
  $('#e-h').textContent = i < 0 ? 'New announcement' : 'Edit announcement';
  $('#e-save').textContent = i < 0 ? 'Post' : 'Save';
  $('#e-del').style.display = i < 0 ? 'none' : '';
  $('#emodal').classList.add('open');
};
const saveMine = () => {
  try { localStorage.setItem('acadex_ann_teacher', JSON.stringify(announcements.filter(a => a.own))); return true; } catch (e) { return false; }
};
const saveAnn = () => {
  const t = $('#e-t').value.trim(), x = $('#e-x').value.trim();
  if (!t || !x) return toast('Please add a title and a message ✍️');
  const d = new Date().toLocaleDateString('en-US', {month:'short', day:'numeric'});
  if (EA < 0) announcements.unshift({own:true, cat:'teacher', t, x, by:ME.name, d, img:EI});
  else Object.assign(announcements[EA], {t, x, img:EI});
  const ok = saveMine(); closeE(); route();
  toast(ok ? 'Announcement saved ✅' : 'Saved, but the image is too big to keep after a refresh');
};
const delAnn = () => {
  if (!confirm('Delete this announcement?')) return;
  announcements.splice(EA, 1); saveMine(); closeE(); route(); toast('Announcement deleted 🗑️');
};
addEventListener('keydown', e => { if (e.key === 'Escape') closeE(); });

// the Teacher tab: shows everything, with a + New button and ✏️ on your own posts
const tList = () => announcements.map((a, i) => [a, i]).filter(([a]) => a.cat == 'teacher').map(([a, i]) =>
  `<div class="anc" onclick="openA(${i})">${a.img ? `<img src="${a.img}" alt="">` : '<span class="noimg">📄</span>'}
    <div><h4>${a.t}</h4><p>${a.x}</p><div class="ameta"><span class="chip a">Teacher</span>${a.d}${a.own ? ' • You' : ''}</div></div>
    ${a.own ? `<button class="btn ghost" style="padding:6px 10px;margin-left:auto;flex-shrink:0" onclick="event.stopPropagation();editAnn(${i})" aria-label="Edit">✏️</button>` : ''}</div>`).join('')
  || '<p class="empty">No announcements yet.</p>';
const tPanel = () => `<section class="panel apanel"><h2>👩‍🏫 Teacher<button class="btn" style="margin-left:auto;padding:4px 12px;font-size:.75rem" onclick="editAnn(-1)">+ New</button></h2><div class="alist">${tList()}</div></section>`;

/* ---------- PAGES ---------- */
V.home = () => `<div class="hlay">
  <aside class="panel hside"><h2>📅 Calendar</h2><div id="cal">${calHTML()}</div></aside>
  <div class="hmid">
    <section class="welcome"><h1>Welcome, Teacher! 👋</h1><p>Ready to teach today?</p>
      <div class="wpills"><span>🏫 ${mySections.length} sections</span><span>👩‍🎓 ${mySections.reduce((a, s) => a + s.students, 0)} students</span></div></section>
    <div class="agrid">${aPanel('admin', '🛡️')}${tPanel()}${aPanel('general', '📢')}</div>
  </div>
  <aside class="panel hside"><h2>🏫 My Sections</h2><div class="list" id="teacher-sections" style="max-height:440px">${compactListHTML('teacher-sections', mySections.map(s => `<div class="row"><div>${s.ico} ${s.name}<small>Grade ${s.grade} • ${s.subject} • ${s.students} students</small></div><button class="btn" onclick="location.hash='#tsec/${s.id}'">Open</button></div>`))}</div></aside></div>`;

V.profile = () => `<div class="page"><button class="btn ghost back" onclick="history.back()">← Back</button><div class="cols pcols">
  <div class="panel pcard">
    <div class="pav" onclick="$('#pf').click()" title="Change photo">${PIC ? `<img src="${PIC}" alt="">`
      : '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>'}<span class="pcam">📷</span></div>
    <input type="file" id="pf" accept="image/*" hidden onchange="pickPic(this.files[0])">
    <button class="btn ghost" onclick="$('#pf').click()">Change photo</button>
    <div class="list" style="max-height:none;margin-top:6px">
      <div class="row"><span>Name</span><b>${ME.name}</b></div>
      <div class="row"><span>Department</span><b>${ME.dept}</b></div>
      <div class="row"><span>${ME.idLabel}</span><b>${ME.id}</b></div>
      <div class="row"><span>Sections</span><b>${mySections.length}</b></div></div></div>
  <div class="panel"><h2>Assigned Sections</h2><div class="list" style="max-height:520px">${secRows()}</div></div>
</div></div>`;

// pages coming in the next steps (they get replaced one by one)
const soon = (t, i) => () => `<div class="page"><button class="btn ghost back" onclick="history.back()">← Back</button>
  <div class="panel narrow" style="text-align:center;padding:40px 20px"><div style="font-size:3rem">${i}</div><h2>${t}</h2><p>Coming up next 🚧</p></div></div>`;
Object.assign(V, {tasks:soon('Task Management', '📝'), schedule:soon('Class & Exam Schedules', '📅'), grades:soon('Grades', '📊'), tsec:soon('Section', '🏫')});

/* ---------- CABINET ---------- */
const PAGES = {task:['tasks', 'tsec'], sched:['schedule', 'classes', 'exams'], grade:['grades', 'gsec']}; // later steps add their pages here
function onRoute(page) {
  const nav = (el, inside, ico, title, sub, hash) => {
    el.innerHTML = inside
      ? '<div class="ico">🏠</div><div><h3>Homepage</h3><p>Back to the start</p></div>'
      : `<div class="ico">${ico}</div><div><h3>${title}</h3><p>${sub}</p></div>`;
    el.onclick = () => location.hash = inside ? '#home' : hash;
  };
  nav($('#navTask'), PAGES.task.includes(page), '📝', 'Task Management', 'Assignments &amp; lessons', '#tasks');
  nav($('#navSched'), PAGES.sched.includes(page), '📅', 'Class &amp; Exam Schedules', 'Your classes and duties', '#schedule');
  nav($('#navGrade'), PAGES.grade.includes(page), '📊', 'Grades', 'Grade your students', '#grades');
}

/* ---------- TASK MANAGEMENT: assignments & lessons ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const fdate = s => s ? new Date(s + 'T00:00:00').toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'}) : '—';
const dstr = off => { const d = new Date(); d.setDate(d.getDate() + off); return iso(d); };
const fsz = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
const fico = n => /pdf$/i.test(n) ? '📕' : /pptx?$/i.test(n) ? '📊' : /docx?$/i.test(n) ? '📘' : /xlsx?$/i.test(n) ? '📗' : /(png|jpe?g|gif|webp)$/i.test(n) ? '🖼️' : '📎';
const ytId = u => (String(u).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/) || [])[1] || '';
const toBlobUrl = async u => URL.createObjectURL(await (await fetch(u)).blob());
const secOf = id => mySections.find(s => s.id == id) || mySections[0];
const ACC = '.pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.txt,.zip,image/*';
const QN = {mc:'Multiple choice', sa:'Short answer', pg:'Paragraph'};

// data: TD[sectionId] = {as: assignments, ls: lessons}  (saved in this browser for the demo)
const seedTD = () => ({
  itmawd:{as:[
    {id:1, t:'01 LMS Activity 2', type:'Quiz', x:'Answer all items. Choose the best answer for each question.', due:dstr(3), pts:20, mode:'online', file:null, qs:[
      {t:'mc', q:'Which keyword creates a subclass in Java?', pts:10, o:['extends', 'implements', 'inherits', 'super'], a:0},
      {t:'sa', q:'What is the superclass of all Java classes?', pts:10, o:[], a:0}]},
    {id:2, t:'Lab Exercise: Class Hierarchy', type:'Activity', x:'Download the worksheet, complete it, and submit your answers.', due:dstr(7), pts:50, mode:'file', file:{n:'lab-worksheet.pdf', s:0, t:'application/pdf', u:''}, qs:[]}],
  ls:[{id:1, t:'Lesson 1: Classes & Objects', x:'An introduction to classes and objects in Java.', kind:'file', file:{n:'lesson1-classes.pptx', s:0, t:'', u:''}, url:'', vid:''}]}
});
let TD = null;
try { TD = JSON.parse(localStorage.getItem('acadex_t_data') || 'null'); } catch (e) {}
if (!TD) TD = seedTD();
mySections.forEach(s => TD[s.id] = TD[s.id] || {as:[], ls:[]});
const saveTD = () => { try { localStorage.setItem('acadex_t_data', JSON.stringify(TD)); return true; } catch (e) { return false; } };

const readFile = (f, cb) => {
  if (!f) return;
    if (tooBig(f, MAX_FILE_MB)) return;
  const o = {n:f.name, s:f.size, t:f.type, u:''};
  if (f.size > 1.5 * 1048576) { toast('Big file: only its name is kept in this demo'); return cb(o); }
  const r = new FileReader(); r.onload = () => { o.u = r.result; cb(o); }; r.readAsDataURL(f);
};
const fileChip = f => `<div class="fchip"><span class="fico">${fico(f.n)}</span><div><b>${esc(f.n)}</b><small>${f.s ? fsz(f.s) : 'Demo file'}</small></div></div>`;

/* ----- modals (built once) ----- */
document.body.insertAdjacentHTML('beforeend', `
<div class="modal" id="asgmod" onclick="if(event.target===this)closeAsg()"><div class="mbox" style="width:min(640px,100%);max-height:90vh">
  <div class="mhd"><b id="a-h">New assignment</b><button class="btn ghost" onclick="closeAsg()">✕</button></div>
  <div class="mbody assignment-body" style="display:flex;flex-direction:column;gap:10px;padding-top:12px">
    <input class="search" id="a-t" placeholder="Assignment title" maxlength="80" oninput="AS.t=this.value">
    <div class="fgrid">
      <label>Type<select class="search" id="a-type" onchange="AS.type=this.value">${['Quiz', 'Activity', 'Project', 'Essay', 'Report'].map(t => `<option>${t}</option>`).join('')}</select></label>
      <label>Deadline<input type="date" class="search" id="a-due" onchange="AS.due=this.value"></label>
      <label>Total points<input type="number" min="1" max="1000" class="search" id="a-pts" oninput="AS.pts=+this.value"></label></div>
    <textarea class="search" id="a-x" rows="3" placeholder="Instructions / description" style="resize:vertical;display:block;width:100%;min-height:88px;flex:0 0 auto" oninput="AS.x=this.value"></textarea>
    <small style="opacity:.65">Add a file, build questions on the website, or include both.</small>
    <div id="a-file"><label class="btn ghost" style="cursor:pointer">📎 Choose file<input type="file" hidden accept="${ACC}" onchange="pickAF(this.files[0]);this.value=''"></label><div id="a-fchip"></div></div>
    <div id="a-online" style="display:flex;flex-direction:column;gap:8px"><label class="cc" style="justify-content:flex-start;font-weight:600"><input type="checkbox" id="a-shuffle" onchange="AS.shuffleAnswers=this.checked"> Shuffle multiple-choice answers for students</label>
      <div id="qs" style="display:flex;flex-direction:column;gap:8px"></div>
      <div class="cc" style="flex-wrap:wrap"><button class="btn ghost" onclick="addQ('mc')">+ Multiple choice</button><button class="btn ghost" onclick="addQ('sa')">+ Short answer</button><button class="btn ghost" onclick="addQ('pg')">+ Paragraph</button></div></div>
    <div class="ctrl" style="margin:6px 0"><button class="btn ghost" onclick="closeAsg()">Cancel</button><button class="btn" onclick="saveAsg()">Save</button></div>
  </div></div></div>

<div class="modal" id="lessmod" onclick="if(event.target===this)closeLes()"><div class="mbox" style="width:min(600px,100%)">
  <div class="mhd"><b id="l-h">New lesson</b><button class="btn ghost" onclick="closeLes()">✕</button></div>
  <div class="mbody" style="display:flex;flex-direction:column;gap:10px;padding-top:12px">
    <input class="search" id="l-t" placeholder="Lesson title" maxlength="80" oninput="LS.t=this.value">
    <textarea class="search" id="l-x" rows="3" placeholder="Description of the lesson (optional)" style="resize:vertical" oninput="LS.x=this.value"></textarea>
    <div class="tabs" style="justify-content:flex-start"><button class="tab" id="k-file" onclick="setLKind('file')">📎 Upload a file</button><button class="tab" id="k-yt" onclick="setLKind('yt')">▶️ YouTube link</button></div>
    <div id="l-file"><label class="btn ghost" style="cursor:pointer">📎 Choose file<input type="file" hidden accept="${ACC}" onchange="pickLF(this.files[0]);this.value=''"></label>
      <div id="l-fchip"></div><small style="opacity:.65">PDF, PowerPoint, Word, Excel, images and more</small></div>
    <div id="l-yt" style="display:none"><input class="search" id="l-url" placeholder="Paste the YouTube link…" oninput="ytChk(this.value)"><small id="l-ytm" style="display:block;margin-top:6px"></small></div>
    <div class="ctrl" style="margin:6px 0"><button class="btn ghost" onclick="closeLes()">Cancel</button><button class="btn" onclick="saveLes()">Save</button></div>
  </div></div></div>

<div class="modal" id="viewmod" onclick="if(event.target===this)closeV()"><div class="mbox" style="width:min(680px,100%)">
  <div class="mhd"><b id="v-h"></b><button class="btn ghost" onclick="closeV()">✕</button></div>
  <div class="mbody" id="v-b"></div>
  <div class="ctrl" style="padding:12px;border-top:1px solid var(--line);margin:0"><button class="btn ghost" id="v-del">🗑️ Delete</button><button class="btn" id="v-edit">✏️ Edit</button></div>
</div></div>`);
addEventListener('keydown', e => { if (e.key === 'Escape') { closeAsg(); closeLes(); closeV(); } });

/* ----- assignment editor ----- */
let AS = null, ASid = '';
const newAssign = sid => { ASid = sid; AS = {id:0, t:'', type:'Quiz', x:'', due:'', pts:20, mode:'file', file:null, qs:[], shuffleAnswers:false}; openAsg(); };
const editAssign = (sid, id) => { ASid = sid; AS = JSON.parse(JSON.stringify(TD[sid].as.find(a => a.id == id))); openAsg(); };
const openAsg = () => {
  $('#a-h').textContent = AS.id ? 'Edit assignment' : 'New assignment';
  $('#a-t').value = AS.t; $('#a-type').value = AS.type; $('#a-due').value = AS.due; $('#a-due').min = iso(new Date()); $('#a-x').value = AS.x;
  AS.shuffleAnswers = !!AS.shuffleAnswers; $('#a-shuffle').checked = AS.shuffleAnswers; showAF(); renderQs();
  $('#asgmod').classList.add('open');
};
const closeAsg = () => $('#asgmod').classList.remove('open');
const sumPts = () => {
  const p = $('#a-pts');
  if (AS.qs.length) AS.pts = AS.qs.reduce((n, q) => n + (+q.pts || 0), 0);
  p.readOnly = AS.qs.length > 0; p.value = AS.pts;
};
const showAF = () => { $('#a-fchip').innerHTML = AS.file ? fileChip(AS.file) : '<small style="opacity:.65">No file chosen yet</small>'; };
const pickAF = f => readFile(f, o => { AS.file = o; showAF(); });
// Adds a question with an independent correct-answer choice.
const addQ = t => { AS.qs.push(t == 'mc' ? {t, q:'', pts:5, o:['', '', '', ''], a:null} : {t, q:'', pts:5, o:[], a:0}); renderQs(); };
// Removes a question and keeps copied-option source indexes valid.
const delQ = i => {
  AS.qs.splice(i, 1);
  AS.qs.forEach(q => {
    if (q.reuseFrom === i) delete q.reuseFrom;
    else if (Number.isInteger(q.reuseFrom) && q.reuseFrom > i) q.reuseFrom--;
  });
  renderQs();
};
// Copies only filled option text so the target question keeps its own correct-answer selection.
const reuseChoices = (i, sourceIndex) => {
  const source = AS.qs[sourceIndex], target = AS.qs[i];
  if (!source || !target || source.t != 'mc' || target.t != 'mc') return;
  const choices = source.o.filter(o => String(o).trim());
  if (choices.length < 2) return toast('The source question needs at least two filled choices.');
  target.o = choices; target.a = null; target.reuseFrom = sourceIndex; renderQs();
};
// Returns a copied question to its own editable answer configuration.
const resetQChoices = i => { delete AS.qs[i].reuseFrom; renderQs(); };
const addOpt = i => { if (AS.qs[i].o.length < 6) { AS.qs[i].o.push(''); renderQs(); } };
const delOpt = (i, j) => {
  const q = AS.qs[i]; if (q.o.length <= 2) return toast('A question needs at least 2 options');
  q.o.splice(j, 1);
  if (q.a === j) q.a = null; else if (Number.isInteger(q.a) && q.a > j) q.a--;
  renderQs();
};
// Renders question fields, option-copy controls, and answer selection state.
const renderQs = () => {
  $('#qs').innerHTML = AS.qs.length ? AS.qs.map((q, i) => `<div class="qcard">
    <div class="qhd"><span>Q${i + 1} • ${QN[q.t]}</span><span class="cc"><input class="search" type="number" min="1" value="${q.pts}" title="Points" onchange="AS.qs[${i}].pts=+this.value||1;sumPts()"><button class="btn ghost" onclick="delQ(${i})">🗑️</button></span></div>
    <input class="search" placeholder="Type your question" value="${esc(q.q)}" oninput="AS.qs[${i}].q=this.value">
    ${q.t == 'mc' ? `<label class="fgrid" style="grid-template-columns:minmax(0,1fr)"><span>Copy options from another question</span><select class="search" onchange="if(this.value==='own')resetQChoices(${i});else if(this.value!=='')reuseChoices(${i},+this.value)"><option value="own" ${q.reuseFrom == null ? 'selected' : ''}>Use this question's options</option>${AS.qs.map((source, j) => source.t == 'mc' && j != i ? `<option value="${j}" ${q.reuseFrom === j ? 'selected' : ''}>Copy options from Q${j + 1}</option>` : '').join('')}</select></label>` +
      (q.reuseFrom != null ? `<small>Options copied from Q${q.reuseFrom + 1}. Select the correct answer for this question.</small>` : '') +
      q.o.map((o, j) => `<div class="orow"><input type="radio" name="r${i}" ${q.a === j ? 'checked' : ''} title="Correct answer" onchange="AS.qs[${i}].a=${j}">
        <input class="search" placeholder="Option ${j + 1}" value="${esc(o)}" oninput="AS.qs[${i}].o[${j}]=this.value"><button class="btn ghost" onclick="delOpt(${i},${j})">✕</button></div>`).join('')
        + `<button class="btn ghost" onclick="addOpt(${i})">+ Add option</button><small style="opacity:.65">Select the circle next to the correct answer.</small>`
      : `<small style="opacity:.65">${q.t == 'sa' ? 'Students type a short answer.' : 'Students write a longer answer.'}</small>`}</div>`).join('')
    : '<p class="empty">No questions yet. Add one below ⬇️</p>';
  sumPts();
};
const saveAsg = () => {
  const a = AS;
  if (!a.t.trim()) return toast('Please add a title ✍️');
  if (!a.due) return toast('Please pick a deadline 📅');
  if (a.due < iso(new Date())) return toast('The deadline must be today or a future date.');
  if (!a.file && !a.qs.length) return toast('Add a file or at least one question.');
  if (a.qs.length) {
    for (const [i, q] of a.qs.entries()) {
      if (!q.q.trim()) return toast(`Question ${i + 1} is empty`);
      if (q.t == 'mc' && q.o.filter(o => o.trim()).length < 2) return toast(`Question ${i + 1} needs at least 2 options`);
      if (q.t == 'mc' && (!Number.isInteger(q.a) || !q.o[q.a]?.trim())) return toast(`Question ${i + 1}: select the correct answer.`);
    }
  }
  if (!(a.pts > 0)) return toast('Points must be more than 0');
  a.t = a.t.trim();
  a.mode = a.file && a.qs.length ? 'mixed' : a.qs.length ? 'online' : 'file';
  const L = TD[ASid].as;
  if (!a.id) { a.id = Date.now(); L.push(a); } else L[L.findIndex(x => x.id == a.id)] = a;
  const ok = saveTD(); closeAsg(); route();
  toast(ok ? 'Assignment saved ✅' : 'Saved, but the file is too big to keep after a refresh');
};

/* ----- lesson editor ----- */
let LS = null, LSid = '';
const newLesson = sid => { LSid = sid; LS = {id:0, t:'', x:'', kind:'file', file:null, url:'', vid:''}; openLes(); };
const editLesson = (sid, id) => { LSid = sid; LS = JSON.parse(JSON.stringify(TD[sid].ls.find(x => x.id == id))); openLes(); };
const openLes = () => {
  $('#l-h').textContent = LS.id ? 'Edit lesson' : 'New lesson';
  $('#l-t').value = LS.t; $('#l-x').value = LS.x; $('#l-url').value = LS.url;
  ytChk(LS.url); setLKind(LS.kind); showLF();
  $('#lessmod').classList.add('open');
};
const closeLes = () => $('#lessmod').classList.remove('open');
const setLKind = k => {
  LS.kind = k;
  $('#k-file').classList.toggle('on', k == 'file'); $('#k-yt').classList.toggle('on', k == 'yt');
  $('#l-file').style.display = k == 'file' ? '' : 'none'; $('#l-yt').style.display = k == 'yt' ? '' : 'none';
};
const ytChk = v => { LS.url = v; LS.vid = ytId(v); $('#l-ytm').textContent = !v ? '' : LS.vid ? '✅ Video found' : '⚠️ That does not look like a YouTube link'; };
const showLF = () => { $('#l-fchip').innerHTML = LS.file ? fileChip(LS.file) : '<small style="opacity:.65">No file chosen yet</small>'; };
const pickLF = f => readFile(f, o => { LS.file = o; showLF(); });
const saveLes = () => {
  const l = LS;
  if (!l.t.trim()) return toast('Please add a title ✍️');
  if (l.kind == 'file' && !l.file) return toast('Please choose a file 📎');
  if (l.kind == 'yt' && !l.vid) return toast('Please paste a valid YouTube link ▶️');
  l.t = l.t.trim();
  if (l.kind == 'file') { l.url = ''; l.vid = ''; } else l.file = null;
  const L = TD[LSid].ls;
  if (!l.id) { l.id = Date.now(); L.push(l); } else L[L.findIndex(x => x.id == l.id)] = l;
  const ok = saveTD(); closeLes(); route();
  toast(ok ? 'Lesson saved ✅' : 'Saved, but the file is too big to keep after a refresh');
};

/* ----- viewer (assignment or lesson) ----- */
const fileBlock = f => !f ? '' : fileChip(f) + (f.u ? `<a class="btn" href="${f.u}" download="${esc(f.n)}">⬇️ Download</a>` : '<small style="opacity:.65">No preview in this demo.</small>')
  + (f.u && /pdf$/i.test(f.n) ? '<iframe class="vpdf" id="pdfprev" title="PDF preview"></iframe>' : '');
// Identifies assignments that include website-built questions, including mixed assignments.
const hasOnlineQs = a => Array.isArray(a.qs) && a.qs.length > 0;
// Identifies assignments that include an uploaded file.
const hasFileContent = a => !!a.file;
// Returns the content type label used in assignment lists and details.
const assignmentMode = a => hasOnlineQs(a) && hasFileContent(a) ? 'File + Online' : hasOnlineQs(a) ? 'Online' : 'File';
// Builds a stable shuffled answer order for assignment previews without changing the saved answer key.
const shuffledMcOptions = (a, q, questionIndex) => {
  const options = q.o.map((text, index) => ({text, index}));
  let seed = Array.from(`${a.id}:${questionIndex}`).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  for (let i = options.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1); [options[i], options[j]] = [options[j], options[i]];
  }
  if (options.length > 1 && options.every((option, index) => option.index === index)) options.reverse();
  return options;
};
const showV = (head, html, file, onEdit, kind, sid, id) => {
  $('#v-h').textContent = head; $('#v-b').innerHTML = html;
  if (file && file.u && /pdf$/i.test(file.n)) toBlobUrl(file.u).then(b => { const p = $('#pdfprev'); if (p) p.src = b; });
  $('#v-edit').onclick = () => { closeV(); onEdit(); };
  $('#v-del').onclick = () => {
    if (!confirm('Delete this ' + (kind == 'as' ? 'assignment' : 'lesson') + '?')) return;
    TD[sid][kind] = TD[sid][kind].filter(x => x.id != id); saveTD(); closeV(); route(); toast('Deleted 🗑️');
  };
  $('#viewmod').classList.add('open');
};
const closeV = () => { $('#viewmod').classList.remove('open'); $('#v-b').innerHTML = ''; };
// Displays an assignment preview, applying shuffled option order when enabled.
const viewA = (sid, id) => {
  const a = TD[sid].as.find(x => x.id == id), hasQs = hasOnlineQs(a);
  const questionHtml = hasQs ? a.qs.map((q, i) => {
    const options = q.t == 'mc' ? (a.shuffleAnswers ? shuffledMcOptions(a, q, i) : q.o.map((text, index) => ({text, index}))) : [];
    return `<div class="vq"><b>Q${i + 1}. ${esc(q.q)}</b><small>${QN[q.t]} • ${q.pts} pts</small>${q.t == 'mc'
      ? options.map((option, j) => `<div class="${option.index == q.a ? 'ok' : ''}">${option.index == q.a ? '✓' : '◯'} ${esc(option.text)}</div>`).join('') : ''}</div>`;
  }).join('') : '';
  showV(a.type + ' • ' + secOf(sid).name,
    `<h2 class="atitle">${esc(a.t)}</h2><div class="ameta"><span class="chip ${hasQs ? 'a' : 'n'}">${assignmentMode(a)}</span>Due ${fdate(a.due)} • ${a.pts} pts</div>
     ${a.x ? `<p class="afull">${esc(a.x)}</p>` : ''}${a.shuffleAnswers ? '<small style="opacity:.7">Multiple-choice answers are shown in shuffled order.</small>' : ''}` + fileBlock(a.file) + questionHtml,
    a.file, () => editAssign(sid, id), 'as', sid, id);
};
const viewL = (sid, id) => {
  const l = TD[sid].ls.find(x => x.id == id);
  showV('Lesson • ' + secOf(sid).name,
    `<h2 class="atitle">${esc(l.t)}</h2>${l.x ? `<p class="afull">${esc(l.x)}</p>` : ''}` +
    (l.kind == 'yt' ? `<iframe class="vframe" src="https://www.youtube.com/embed/${l.vid}" allowfullscreen title="Lesson video"></iframe>` : fileBlock(l.file)),
    l.file, () => editLesson(sid, id), 'ls', sid, id);
};

/* ----- pages ----- */
Object.assign(V, {
  tasks: () => {
    const all = mySections.flatMap(s => TD[s.id].as.map(a => ({a, s}))).sort((x, y) => x.a.due < y.a.due ? -1 : 1);
    return `<div class="page"><h1 class="ttl">Task Management</h1><div class="cols">
      <div class="panel"><h2>Select a section</h2><div class="list" style="max-height:none">${mySections.map(s =>
        `<div class="row clk" onclick="location.hash='#tsec/${s.id}'"><div>${s.ico} ${s.name}<small>Grade ${s.grade} • ${s.subject}</small><small>${TD[s.id].as.length} assignments • ${TD[s.id].ls.length} lessons</small></div><span class="chip a">Open</span></div>`).join('')}</div></div>
      <div class="panel"><h2>Activities</h2><div class="list">${all.length ? all.map(({a, s}) =>
        `<div class="row clk" onclick="viewA('${s.id}',${a.id})"><div>${esc(a.t)}<small>${s.name} • Due ${fdate(a.due)}</small></div><span class="chip ${hasOnlineQs(a) ? 'a' : 'n'}">${assignmentMode(a)}</span></div>`).join('')
        : '<p class="empty">No activities yet. Open a section to add one.</p>'}</div></div>
    </div></div>`;
  },
  tsec: id => {
    const s = secOf(id), d = TD[s.id];
    const as = [...d.as].sort((x, y) => x.due < y.due ? -1 : 1);
    return `<div class="page"><button class="btn ghost back" onclick="history.back()">← Back</button><div class="cols">
      <div class="panel"><h2 style="font-size:1.4rem">${s.name}</h2><p>${s.subject}<br>Grade ${s.grade} • ${s.students} students</p><div class="art">${s.ico}</div></div>
      <div class="panel"><div class="hd"><h2 style="margin:0">Assignments</h2><button class="btn" onclick="newAssign('${s.id}')">+ New</button></div>
        <div class="list" style="margin-top:12px">${as.length ? as.map(a =>
          `<div class="row clk" onclick="viewA('${s.id}',${a.id})"><div>${esc(a.t)}<small>${a.type} • Due ${fdate(a.due)} • ${a.pts} pts</small></div><span class="chip ${hasOnlineQs(a) ? 'a' : 'n'}">${assignmentMode(a)}</span></div>`).join('')
          : '<p class="empty">No assignments yet. Tap + New.</p>'}</div></div>
      <div class="panel"><div class="hd"><h2 style="margin:0">Lessons</h2><button class="btn" onclick="newLesson('${s.id}')">+ New</button></div>
        <div class="list" style="margin-top:12px">${d.ls.length ? d.ls.map(l =>
          `<div class="row clk" onclick="viewL('${s.id}',${l.id})"><div>${l.kind == 'yt' ? '▶️' : fico(l.file.n)} ${esc(l.t)}<small>${l.kind == 'yt' ? 'YouTube video' : esc(l.file.n)}</small></div><span class="chip n">Open</span></div>`).join('')
          : '<p class="empty">No lessons yet. Tap + New.</p>'}</div></div>
    </div></div>`;
  }
});
GUIDES.splice(1, 0,
  ['📝', 'How do I give an assignment?', ['Open Task Management and pick a section.', 'Tap + New under Assignments.', 'Fill in the title, type, deadline and instructions.', 'Upload a file, or choose Build on the website and add questions (multiple choice, short answer, paragraph).', 'Tap Save. Tap an assignment any time to view, edit or delete it.']],
  ['📚', 'How do I upload a lesson?', ['Open a section and tap + New under Lessons.', 'Add a title and an optional description.', 'Upload a PDF, PowerPoint or other file, or paste a YouTube link.', 'Tap Save.']]);

/* ---------- SCHEDULES (assigned classes & proctoring) ---------- */
const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const times = ['7:00 AM to 8:30 AM', '8:30 AM to 10:00 AM', '10:00 AM to 11:30 AM', '1:00 PM to 2:30 PM'];
const examT = {exam:['8:00 AM to 9:30 AM', '10:00 AM to 11:30 AM', '1:00 PM to 2:30 PM'], summ:['7:30 AM to 8:30 AM', '9:00 AM to 10:00 AM']};

// the admin will upload these later. day index 0 = Monday ... 4 = Friday, entries = [time slot, section id, room]
let CLS = {
  0:[[0, 'itmawd', '304'], [1, 'ict', '305'], [3, 'stem', '402']],
  1:[[0, 'ict', '305'], [2, 'itmawd', '304']],
  2:[[1, 'stem', '402'], [2, 'ict', '305'], [3, 'itmawd', '304']],
  3:[[0, 'itmawd', '304'], [3, 'stem', '402']],
  4:[[1, 'itmawd', '304'], [2, 'stem', '402']]
};
let PRO = {   // proctoring duty: exam / summative → day → [time slot, section id, room]
  exam:{0:[[0, 'stem', '402']], 2:[[1, 'itmawd', '304']], 4:[[2, 'ict', '305']]},
  summ:{1:[[0, 'itmawd', '304']], 3:[[1, 'stem', '402']]}
};

/* terms, exam dates, date chip & term filter (same as the student side) */
const terms = [
  {id:'25-1', label:'SY 2025–2026 • 1st Term', finished:true,  released:true},
  {id:'25-2', label:'SY 2025–2026 • 2nd Term', finished:true,  released:true},
  {id:'26-1', label:'SY 2026–2027 • 1st Term', finished:false, released:false, cur:true}
];
const tKey = t => (+t.id.slice(0, 2)) * 10 + (+t.id.slice(-1));
const curId = () => (terms.find(t => t.cur) || terms[terms.length - 1]).id;
let ST = curId();
const isCur = () => ST == curId();
const so = () => isCur() ? 0 : 1 + tKey(terms.find(t => t.id == ST)) % 4; // placeholder: older terms show a different week

let examDates = {   // [type, name, start 'YYYY-MM-DD', optional end date] — edit with the real dates!
  '25-1': [['summ', 'Summative Test 1', '2025-09-18'], ['summ', 'Summative Test 2', '2025-10-23'], ['exam', 'Term Exams', '2025-11-17', '2025-11-19']],
  '25-2': [['summ', 'Summative Test 1', '2026-02-12'], ['summ', 'Summative Test 2', '2026-03-12'], ['exam', 'Term Exams', '2026-04-13', '2026-04-15']],
  '26-1': [['summ', 'Summative Test 1', '2026-12-03'], ['summ', 'Summative Test 2', '2026-12-10'], ['exam', 'Term Exams', '2026-12-14', '2026-12-16']]
};
const dObj = s => new Date(s + 'T00:00:00');
const fmtD = (d, o) => d.toLocaleDateString('en-US', o);
document.body.insertAdjacentHTML('beforeend', `<div class="modal" id="dmodal" onclick="if(event.target===this)closeD()"><div class="mbox">
  <div class="mhd"><b id="dmt"></b><button class="btn ghost" onclick="closeD()">✕</button></div><div class="mbody" id="dmb"></div></div></div>`);
const closeD = () => $('#dmodal').classList.remove('open');
const openD = withTerm => {
  const id = withTerm ? ST : curId(), t = terms.find(x => x.id == id), today = new Date(); today.setHours(0, 0, 0, 0);
  const ev = (examDates[id] || []).slice().sort((a, b) => a[2] < b[2] ? -1 : 1);
  let next = true;
  $('#dmt').textContent = 'Exam & Summative Dates • ' + t.label;
  $('#dmb').innerHTML = ev.length ? `<table class="tbl"><thead><tr><th>Event</th><th>Date</th><th>Day</th><th>Status</th></tr></thead><tbody>${
    ev.map(([k, n, a, b]) => {
      const s = dObj(a), e = dObj(b || a), O = {month:'short', day:'numeric'}, W = {weekday:'long'};
      const dt = b ? `${fmtD(s, O)} – ${fmtD(e, O)}, ${e.getFullYear()}` : `${fmtD(s, O)}, ${s.getFullYear()}`;
      const dy = b ? `${fmtD(s, W)} – ${fmtD(e, W)}` : fmtD(s, W);
      const left2 = Math.round((s - today) / 864e5);
      const st = today > e ? '<span class="chip x">Done</span>'
        : today >= s ? `<span class="chip a">${b ? 'Ongoing' : 'Today'}</span>`
        : `<span class="chip n">In ${left2} day${left2 == 1 ? '' : 's'}</span>`;
      const hi = today <= e && next ? (next = false, 'cur') : '';
      return `<tr class="${hi}"><td data-l="Event"><div class="av"><b>${n}</b><small class="loc">${k == 'summ' ? 'Summative Test' : 'Exam'}</small></div></td>
        <td data-l="Date">${dt}</td><td data-l="Day">${dy}</td><td data-l="Status">${st}</td></tr>`;
    }).join('')}</tbody></table>` : '<p class="empty">No exam or summative dates posted yet.</p>';
  $('#dmodal').classList.add('open');
};
addEventListener('keydown', e => { if (e.key === 'Escape') closeD(); });
addEventListener('hashchange', closeD);

const dateStr = () => new Date().toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric', year:'numeric'});
const bar = () => `<div class="bar"><button class="dchip" onclick="openD(true)" title="See exam and summative dates">📅 ${dateStr()} ▾</button>
  <label class="filter" style="margin:0">School Year &amp; Term <select onchange="setST(this.value)">${
    terms.map(t => `<option value="${t.id}" ${t.id == ST ? 'selected' : ''}>${t.label}</option>`).join('')}</select></label></div>`;
const setST = v => { ST = v; route(); };

/* ----- tables & day picker ----- */
const realToday = () => (new Date().getDay() + 6) % 7;     // Mon = 0 ... Sun = 6
const todayIdx = () => Math.min(realToday(), realToday() > 4 ? 0 : 4);
const tbl = (head, rows, empty) => rows.length
  ? `<table class="tbl"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>` : `<p class="empty">${empty}</p>`;
let clsTable = di => tbl(['Subject', 'Section', 'Room', 'Time'],
  (CLS[(di + so()) % 5] || []).slice().sort((a, b) => a[0] - b[0]).map(([k, sid, room]) => {
    const s = secOf(sid);
    return `<tr><td data-l="Subject"><b>${esc(s.subject)}</b></td><td data-l="Section">${s.name}</td><td data-l="Room">${room}</td><td data-l="Time">${times[k]}</td></tr>`;
  }), 'No classes on this day 🎉');
let proTable = (kind, di) => tbl(['Section', 'Subject', 'Room', 'Time'],
  ((PRO[kind] || {})[(di + so()) % 5] || []).slice().sort((a, b) => a[0] - b[0]).map(([k, sid, room]) => {
    const s = secOf(sid);
    return `<tr><td data-l="Section"><b>${s.name}</b></td><td data-l="Subject">${esc(s.subject)}</td><td data-l="Room">${room}</td><td data-l="Time">${examT[kind][k]}</td></tr>`;
  }), 'No proctoring duty on this day 🎉');
const dayBtns = sel => days.map((d, i) => `<button class="row day ${i == sel ? 'on' : ''}" data-d="${i}" onclick="pickTDay(${i})"><span>${d}${i == realToday() ? ' • Today' : ''}</span><span>→</span></button>`).join('');

let TK = '', TDI = 0;   // TK = '' (class schedule) | 'exam' | 'summ'
const showSlots = () => {
  $('#dayT').textContent = days[TDI];
  $('#slots').innerHTML = TK ? proTable(TK, TDI) : clsTable(TDI);
  document.querySelectorAll('.day').forEach(b => b.classList.toggle('on', b.dataset.d == TDI));
};
const pickTDay = i => { TDI = i; showSlots(); if (innerWidth < 640) $('#dayT').scrollIntoView({behavior:'smooth', block:'start'}); };
const setTK = k => { TK = k; document.querySelectorAll('.ktab').forEach(b => b.classList.toggle('on', b.dataset.k == k)); showSlots(); };

Object.assign(V, {
  schedule: () => `<div class="page"><h1 class="ttl">Schedules</h1><div class="cols">
    <div class="panel sc"><h2>Class Schedule</h2><p>Your assigned classes: section, subject, room and time.</p><button class="btn" onclick="location.hash='#classes'">Visit</button></div>
    <div class="panel sc"><h2>Exam and Summative Schedule</h2><p>The exams and summative tests you are assigned to proctor.</p><button class="btn" onclick="location.hash='#exams'">Visit</button></div>
  </div></div>`,

  classes: () => {
    TK = ''; TDI = todayIdx();
    return `<div class="page"><button class="btn ghost back" onclick="history.back()">← Back</button><div class="cols">
      <div class="panel"><h2 style="font-size:1.4rem">My Class Schedule</h2><p style="margin-bottom:12px">${mySections.length} sections • ${esc(ME.name)}</p><div class="list">${dayBtns(TDI)}</div></div>
      <div class="panel"><h2 id="dayT">${days[TDI]}</h2><div class="list" id="slots">${clsTable(TDI)}</div></div>
    </div></div>`;
  },

  exams: () => {
    if (!TK) TK = 'exam'; TDI = todayIdx();
    const tab = (k, l) => `<button class="tab ktab ${TK == k ? 'on' : ''}" data-k="${k}" onclick="setTK('${k}')">${l}</button>`;
    return `<div class="page"><button class="btn ghost back" onclick="history.back()">← Back</button><div class="cols">
      <div class="panel"><h2 style="font-size:1.4rem">Proctoring Schedule</h2>
        <div class="tabs" style="justify-content:flex-start;margin:10px 0">${tab('exam', 'Exams')}${tab('summ', 'Summative Tests')}</div><div class="list">${dayBtns(TDI)}</div></div>
      <div class="panel"><h2 id="dayT">${days[TDI]}</h2><div class="list" id="slots">${proTable(TK, TDI)}</div></div>
    </div></div>`;
  }
});
// date chip + term filter under the Back button
['classes', 'exams'].forEach(k => { const f = V[k]; V[k] = (...a) => f(...a).replace('</button>', '</button>' + bar()); });

GUIDES.splice(3, 0, ['📅', 'Where can I see my schedule?', ['Open Class & Exam Schedules in the cabinet.', 'Class Schedule shows your classes: subject, section, room and time. Exam and Summative Schedule shows the tests you proctor.', 'Tap a day to see its schedule. Tap the date at the top to see the exact exam and summative dates, and use the School Year & Term filter for other terms.']]);

/* ---------- GRADES: terms, sections, students, grading, averages & submissions ---------- */
const FN = ['Juan', 'Maria', 'Jose', 'Ana', 'Mark', 'Liza', 'Paolo', 'Bea', 'Carlo', 'Nina', 'Miguel', 'Angela', 'Rafael', 'Katrina', 'Joshua', 'Daniela', 'Gabriel', 'Sofia', 'Nathan', 'Isabel'];
const LN = ['Dela Cruz', 'Santos', 'Reyes', 'Garcia', 'Villanueva', 'Ramos', 'Mendoza', 'Torres', 'Flores', 'Aquino', 'Bautista', 'Castillo', 'Navarro', 'Lopez', 'Fernandez'];
const hs = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const pc = (s, t) => t ? Math.round(s / t * 100) : 0;
const fts = t => new Date(t).toLocaleString('en-US', {month:'short', day:'numeric', hour:'numeric', minute:'2-digit'});
const chipH = (c, t) => `<span class="chip ${c}">${t}</span>`;
const COUNT_MISSING = false;   // false = only graded work counts in the output average; true = missing past-due work counts as 0

// sections by term: the current term uses mySections, older terms are sample data (later: Supabase)
const PASTSEC = {
  '25-2':[{id:'p-itmawd', name:'ITMAWD', grade:11, subject:'Programming 5', students:30, ico:'💻'}, {id:'p-ict', name:'ICT', grade:11, subject:'Computer Systems', students:28, ico:'🖥️'}],
  '25-1':[{id:'q-ict', name:'ICT', grade:11, subject:'Computer Systems', students:29, ico:'🖥️'}, {id:'q-stem', name:'STEM', grade:12, subject:'Computer Applications', students:27, ico:'🔬'}]
};
const allSecs = () => [...mySections, ...Object.values(PASTSEC).flat()];
const anySec = id => allSecs().find(s => s.id == id) || mySections[0];
const secsFor = t => t == curId() ? mySections : (PASTSEC[t] || []);
const isPast = sid => !mySections.some(s => s.id == sid);

// sample students (the ITMAWD list includes the demo student from the student page)
const RO = {};
let rosterOf = sid => RO[sid] || (RO[sid] = (() => {
  const si = allSecs().findIndex(s => s.id == sid), n = anySec(sid).students;
  return Array.from({length:n}, (_, i) => sid == 'itmawd' && i == 0 ? {id:student.id, n:student.name}
    : {id:`2025-${String((si + 1) * 1000 + i + 1).padStart(5, '0')}`, n:`${FN[(i * 7 + si * 3) % FN.length]} ${LN[(i * 5 + si) % LN.length]}`})
    .sort((a, b) => a.n.localeCompare(b.n));
})());

// assignments: current term = what you created; older terms = sample outputs (read-only)
const PASTAS = [['Quiz 1', 'Quiz', 40], ['Activity 1', 'Activity', 20], ['Midterm Project', 'Project', 100], ['Quiz 2', 'Quiz', 40]];
const asOf = sid => isPast(sid) ? PASTAS.map(([t, type, pts], i) => ({id:`${sid}-${i}`, t, type, pts, mode:'file', due:`2025-10-0${i + 1}`, x:'', file:null, qs:[], past:true})) : TD[sid].as;

// DEMO submissions: about 70% of students "submit" (older terms: almost everyone). Real ones come from Supabase later.
const subOf = (a, st) => {
  const h = hs(a.id + ':' + st.id);
  if (a.past) return h % 20 ? {at:new Date(a.due + 'T12:00:00').getTime(), ans:null, file:{n:`${st.n.split(' ').pop().toLowerCase()}-${a.t.toLowerCase().replace(/\W+/g, '-')}.pdf`}} : null;
  if (h % 10 >= 7) return null;
  const due = new Date(a.due + 'T23:59:00').getTime();
  const at = Math.min(due - (h % 3) * 864e5, Date.now() - (h % 48 + 1) * 36e5);
  return {at,
    ans:hasOnlineQs(a) ? a.qs.map((q, i) => q.t == 'mc' ? (hs(h + ':' + i) % 3 ? q.a : (q.a + 1) % q.o.length) : q.t == 'sa' ? 'Sample short answer.' : 'Sample paragraph answer written by the student.') : null,
    file:hasFileContent(a) ? {n:`${st.n.split(' ').pop().toLowerCase()}-activity.pdf`} : null};
};
const sugg = (a, sub) => a.qs.reduce((n, q, i) => n + (q.t == 'mc' && sub.ans[i] == q.a ? +q.pts : 0), 0); // auto-check for multiple choice
// Totals points earned from configured multiple-choice answer keys.
const autoMcScore = (a, sub) => hasOnlineQs(a) && sub ? sugg(a, sub) : 0;
// Checks whether an assignment still needs a teacher to grade subjective responses.
const needsManualScore = a => !hasOnlineQs(a) || a.qs.some(q => q.t != 'mc');
const findA = aid => { for (const sc of allSecs()) { const a = asOf(sc.id).find(x => x.id == aid); if (a) return {a, sc}; } };

// grades you give (saved in this browser for the demo)
let GR = {};
try { GR = JSON.parse(localStorage.getItem('acadex_t_grades') || '{}'); } catch (e) {}
const saveGR = () => { try { localStorage.setItem('acadex_t_grades', JSON.stringify(GR)); } catch (e) {} };
// Returns saved grades or calculates complete multiple-choice-only submissions automatically.
const grOf = (a, st) => {
  if (a.past) return subOf(a, st) ? {s:Math.round(a.pts * (55 + hs(a.id + ':' + st.id) % 45) / 100), c:''} : null;
  const saved = (GR[a.id] || {})[st.id], sub = subOf(a, st);
  if (sub && hasOnlineQs(a) && !needsManualScore(a)) return {s:autoMcScore(a, sub), c:'', auto:true};
  if (saved) return saved;
  return null;
};

// OUTPUT AVERAGE = average of the outputs graded on ACADEX only (points-weighted). It is NOT the official final grade.
const avgOf = (as, st) => {
  let sc = 0, tt = 0;
  as.forEach(a => {
    const g = grOf(a, st);
    if (g) { sc += g.s; tt += a.pts; }
    else if (COUNT_MISSING && !subOf(a, st) && new Date(a.due + 'T23:59:00') < new Date()) tt += a.pts;
  });
  return tt ? pc(sc, tt) : null;
};
const secAvg = sid => {
  const as = asOf(sid), v = rosterOf(sid).map(st => avgOf(as, st)).filter(x => x !== null);
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null;
};

/* ----- grading window ----- */
document.body.insertAdjacentHTML('beforeend', `<div class="modal" id="gmod" onclick="if(event.target===this)closeG()"><div class="mbox" style="width:min(640px,100%);max-height:90vh">
  <div class="mhd"><b id="g-h"></b><button class="btn ghost" onclick="closeG()">✕</button></div>
  <div class="mbody" id="g-b"></div>
  <div style="padding:12px;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:8px">
    <div class="cc" style="flex-wrap:wrap"><label class="cc" style="font-weight:600">Manual points <input class="search" id="g-s" type="number" min="0" step="0.5" style="width:90px"><span id="g-max"></span></label></div>
    <small id="g-auto" style="opacity:.7"></small>
    <textarea class="search" id="g-c" rows="2" placeholder="Comment for the student (optional)" style="resize:vertical"></textarea>
    <div class="ctrl" style="margin:0"><button class="btn ghost" onclick="closeG()">Cancel</button><button class="btn" id="g-save" onclick="saveG()">Save grade</button></div>
  </div></div></div>`);
addEventListener('keydown', e => { if (e.key === 'Escape') closeG(); });
let GG = null;
const closeG = () => $('#gmod').classList.remove('open');
const openG = (aid, stid) => {
  const {a, sc} = findA(aid), st = rosterOf(sc.id).find(x => x.id == stid), sub = subOf(a, st), g = grOf(a, st), ro = !!a.past;
  const mcScore = autoMcScore(a, sub), mcMax = hasOnlineQs(a) ? a.qs.filter(q => q.t == 'mc').reduce((n, q) => n + (+q.pts || 0), 0) : 0;
  const manualMax = hasOnlineQs(a) ? a.qs.filter(q => q.t != 'mc').reduce((n, q) => n + (+q.pts || 0), 0) : a.pts;
  const manualScore = g ? (g.manualS ?? Math.max(0, g.s - mcScore)) : 0;
  GG = {a, st, mcScore, mcMax, manualMax};
  $('#g-h').textContent = `${st.n} • ${st.id}`;
  const submittedFile = hasFileContent(a) ? `${fileChip({n:sub.file.n, s:0})}<small style="opacity:.65">Demo file: real files will open here once the backend is ready.</small>` : '';
  const submittedQuestions = hasOnlineQs(a) ? a.qs.map((q, i) => { const an = sub.ans[i]; return `<div class="vq"><b>Q${i + 1}. ${esc(q.q)}</b><small>${QN[q.t]} • ${q.pts} pts</small>${q.t == 'mc'
    ? `<div class="${an == q.a ? 'ok' : ''}">${an == q.a ? '✓' : '×'} ${esc(q.o[an] ?? '—')}</div>${an == q.a ? '' : `<small>Correct answer: ${esc(q.o[q.a])}</small>`}`
    : `<div>${esc(an)}</div>`}</div>`; }).join('') : '';
  $('#g-b').innerHTML = `<h2 class="atitle">${esc(a.t)}</h2><div class="ameta"><span class="chip n">${sc.name}</span>${a.type} • ${a.pts} pts • Submitted ${fts(sub.at)}${ro ? ' ' + chipH('x', 'Past term, read-only') : ''}</div>${submittedFile}${submittedQuestions}`;
  $('#g-s').value = manualScore; $('#g-s').max = manualMax; $('#g-max').textContent = '/ ' + manualMax; $('#g-c').value = g ? g.c : '';
  $('#g-auto').textContent = mcMax ? `Auto-graded multiple choice: ${mcScore} / ${mcMax} points. Total after manual grading: ${mcScore} + your score.` : '';
  $('#g-s').disabled = ro || manualMax === 0; $('#g-c').disabled = ro;
  $('#g-save').style.display = ro ? 'none' : '';
  $('#gmod').classList.add('open');
};
// Saves automatic MC points together with the teacher's manual subjective score.
const saveG = () => {
  const v = $('#g-s').value, manualS = v === '' ? 0 : +v;
  if (isNaN(manualS) || manualS < 0 || manualS > GG.manualMax) return toast(`Enter manual points from 0 to ${GG.manualMax}`);
  const s = GG.mcScore + manualS;
  (GR[GG.a.id] = GR[GG.a.id] || {})[GG.st.id] = {s, mcS:GG.mcScore, manualS, c:$('#g-c').value.trim(), at:Date.now()};
  saveGR(); closeG(); route(); toast('Grade saved ✅');
};

/* ----- state ----- */
let GT = curId(), GA = {}, GV = 'asg', SF = 'todo', SS = '', SA = '';
const setGT = v => { GT = v; SS = ''; SA = ''; SF = v == curId() ? 'todo' : 'all'; route(); };

/* ----- section page ----- */
const gBody = sid => {
  const as = [...asOf(sid)].sort((x, y) => x.due < y.due ? -1 : 1);
  if (!as.some(x => x.id == GA[sid])) GA[sid] = as[0] ? as[0].id : '';
  const a = as.find(x => x.id == GA[sid]);
  if (!a) return `<p class="empty">No assignments in this section yet.</p><button class="btn" onclick="location.hash='#tsec/${sid}'">Go to Task Management</button>`;
  const late = new Date(a.due + 'T23:59:00') < new Date();
  const rows = rosterOf(sid).map(st => ({st, sub:subOf(a, st), gr:grOf(a, st)}));
  const done = rows.filter(r => r.gr), n = rows.filter(r => r.sub).length;
  const avg = done.length ? Math.round(done.reduce((t, r) => t + pc(r.gr.s, a.pts), 0) / done.length) : null;
  return `<div style="margin-top:12px"><label class="filter" style="margin:0;justify-content:flex-start">Assignment <select onchange="pickGA('${sid}',this.value)">${
      as.map(x => `<option value="${x.id}" ${x.id == a.id ? 'selected' : ''}>${esc(x.t)}</option>`).join('')}</select></label></div>
    <div class="cc" style="flex-wrap:wrap;margin:12px 0">${chipH('n', `📥 Submitted ${n}/${rows.length}`)}${chipH('f', `⏳ To grade ${n - done.length}`)}${chipH('a', `✅ Graded ${done.length}`)}${avg === null ? '' : chipH('n', `Average ${avg}%`)}</div>
    <div class="list" style="max-height:60vh">${tbl(['Name', 'ID', 'Status', 'Score', ''], rows.map(r => {
      const g = r.gr, p = g ? pc(g.s, a.pts) : 0;
      const score = g ? `${g.s} / ${a.pts} (${p}%) ${p >= 75 ? '✅' : '❌'}` : (!r.sub && late ? `0 / ${a.pts} (0%) ❌` : '—');
      return `<tr><td data-l="Name"><b>${esc(r.st.n)}</b></td><td data-l="ID">${r.st.id}</td>
        <td data-l="Status">${!r.sub ? chipH('x', late ? 'Missing' : 'Not yet') : g ? chipH('a', 'Graded') : chipH('f', 'To grade')}</td><td data-l="Score">${score}</td>
        <td data-l="">${r.sub ? `<button class="btn ${g ? 'ghost' : ''}" onclick="openG('${a.id}','${r.st.id}')">${g ? 'Review' : 'Grade'}</button>` : ''}</td></tr>`;
    }), 'No students found.')}</div>`;
};
const avgBody = sid => {
  const as = asOf(sid), rows = rosterOf(sid).map(st => ({st, avg:avgOf(as, st), n:as.filter(a => grOf(a, st)).length}));
  const sa = secAvg(sid), g = rows.filter(r => r.avg !== null).length;
  return `<div class="cc" style="flex-wrap:wrap;margin:12px 0">${chipH('n', `Section average ${sa === null ? '—' : sa + '%'}`)}${chipH('a', `✅ ${g}/${rows.length} students with graded outputs`)}</div>
    <div class="warn">ℹ️ The output average only counts the outputs graded on ACADEX. It is <b>not</b> the official final grade. Official grades are released by the school.</div>
    <div class="list" style="max-height:60vh;margin-top:10px">${tbl(['Name', 'ID', 'Graded outputs', 'Output average', 'Level'], rows.map(r =>
      `<tr><td data-l="Name"><b>${esc(r.st.n)}</b></td><td data-l="ID">${r.st.id}</td><td data-l="Graded outputs">${r.n} / ${as.length}</td>
       <td data-l="Output average">${r.avg === null ? '—' : r.avg + '%'}</td><td data-l="Level">${r.avg === null ? '—' : r.avg >= 75 ? chipH('a', '75% and up') : chipH('f', 'Below 75%')}</td></tr>`), 'No students found.')}</div>`;
};
const pickGA = (sid, v) => { GA[sid] = v; $('#gbody').innerHTML = gBody(sid); };
const setGV = (sid, k) => {
  GV = k; document.querySelectorAll('.gvtab').forEach(b => b.classList.toggle('on', b.dataset.k == k));
  $('#gbody').innerHTML = k == 'avg' ? avgBody(sid) : gBody(sid);
};

/* ----- submissions tab (filters: status, section, assignment) ----- */
const subList = () => secsFor(GT).filter(sc => !SS || sc.id == SS).flatMap(sc => asOf(sc.id).filter(a => !SA || a.id == SA)
  .flatMap(a => rosterOf(sc.id).map(st => ({sc, a, st, sub:subOf(a, st), gr:grOf(a, st)})).filter(x => x.sub))).sort((x, y) => y.sub.at - x.sub.at);
const subFil = () => {
  const secs = secsFor(GT), as = secs.filter(sc => !SS || sc.id == SS).flatMap(sc => asOf(sc.id).map(a => ({a, sc})));
  return `<div class="fgrid" style="margin:10px 0"><label>Section<select class="search" onchange="setSS(this.value)"><option value="">All sections</option>${
      secs.map(sc => `<option value="${sc.id}" ${sc.id == SS ? 'selected' : ''}>${sc.name} • ${esc(sc.subject)}</option>`).join('')}</select></label>
    <label>Assignment<select class="search" onchange="setSA(this.value)"><option value="">All assignments</option>${
      as.map(({a, sc}) => `<option value="${a.id}" ${a.id == SA ? 'selected' : ''}>${esc(a.t)}${SS ? '' : ' (' + sc.name + ')'}</option>`).join('')}</select></label></div>`;
};
const subsHTML = () => {
  const all = subList().filter(x => SF == 'all' || (SF == 'todo' ? !x.gr : !!x.gr)), shown = all.slice(0, 60);
  return shown.length ? `<small style="opacity:.65">${all.length} submission${all.length == 1 ? '' : 's'}</small>` + shown.map(({sc, a, st, sub, gr}) =>
    `<div class="row clk" onclick="openG('${a.id}','${st.id}')"><div>${esc(st.n)}<small>${st.id} • ${esc(a.t)} • ${sc.name}</small><small>Submitted ${fts(sub.at)}</small></div>${
      gr ? chipH('a', `${gr.s}/${a.pts}`) : chipH('f', 'To grade')}</div>`).join('')
    + (all.length > 60 ? '<small style="text-align:center;opacity:.65">Showing the 60 newest</small>' : '') : '<p class="empty">Nothing here 🎉</p>';
};
const refreshSub = () => { $('#subfil').innerHTML = subFil(); $('#sublist').innerHTML = subsHTML(); };
const setSS = v => { SS = v; if (SA && v && !asOf(v).some(a => a.id == SA)) SA = ''; refreshSub(); };
const setSA = v => { SA = v; refreshSub(); };
const setSF = k => { SF = k; document.querySelectorAll('.sftab').forEach(b => b.classList.toggle('on', b.dataset.k == k)); $('#sublist').innerHTML = subsHTML(); };

Object.assign(V, {
  grades: () => {
    const cur = GT == curId(), secs = secsFor(GT);
    const tab = (k, l) => `<button class="tab sftab ${SF == k ? 'on' : ''}" data-k="${k}" onclick="setSF('${k}')">${l}</button>`;
    const list = secs.map(sc => {
      const as = asOf(sc.id), ros = rosterOf(sc.id), av = secAvg(sc.id);
      const tg = cur ? as.reduce((n, a) => n + ros.filter(st => subOf(a, st) && !grOf(a, st)).length, 0) : 0;
      return `<div class="row clk" onclick="location.hash='#gsec/${sc.id}'"><div>${sc.ico} ${sc.name}<small>${esc(sc.subject)} • ${sc.students} students</small><small>Output average: ${av === null ? '—' : av + '%'}</small></div>${
        tg ? chipH('f', `${tg} to grade`) : chipH('x', cur ? 'All graded' : 'View')}</div>`;
    }).join('') || '<p class="empty">No sections assigned in this term.</p>';
    return `<div class="page"><h1 class="ttl">Grades</h1><div class="cols">
      <div class="panel"><div class="hd"><h2 style="margin:0">My Sections</h2><label class="filter" style="margin:0">School Year &amp; Term <select onchange="setGT(this.value)">${
        terms.map(t => `<option value="${t.id}" ${t.id == GT ? 'selected' : ''}>${t.label}</option>`).join('')}</select></label></div>
        <div class="list" style="max-height:none;margin-top:12px">${list}</div></div>
      <div class="panel"><h2>Submissions</h2><div class="tabs" style="justify-content:flex-start">${tab('todo', 'To grade')}${tab('done', 'Graded')}${tab('all', 'All')}</div>
        <div id="subfil">${subFil()}</div><div class="list" id="sublist">${subsHTML()}</div></div>
    </div></div>`;
  },
  gsec: sid => {
    const sc = anySec(sid), tab = (k, l) => `<button class="tab gvtab ${GV == k ? 'on' : ''}" data-k="${k}" onclick="setGV('${sid}','${k}')">${l}</button>`;
    return `<div class="page"><button class="btn ghost back" onclick="history.back()">← Back</button>
      <div class="panel"><div class="hd"><h2 style="font-size:1.4rem;margin:0">${sc.ico} ${sc.name} • ${esc(sc.subject)}</h2>${isPast(sid) ? chipH('x', 'Past term • read-only') : chipH('a', 'Current term')}</div>
        <div class="tabs" style="justify-content:flex-start;margin-top:12px">${tab('asg', 'By assignment')}${tab('avg', 'Output averages')}</div>
        <div id="gbody">${GV == 'avg' ? avgBody(sid) : gBody(sid)}</div></div></div>`;
  }
});
GUIDES.splice(4, 0, ['📊', 'How do I grade my students?', ['Open Grades in the cabinet. Use School Year & Term to look at previous terms.', 'Tap a section to see its students (name and ID), then pick an assignment.', 'Tap Grade next to a student who submitted, check their work, type the score and an optional comment, then Save grade.', 'Use the Submissions tab to grade across all your sections, and filter by section or assignment to pick what to grade first.', 'The Output averages tab shows each student\'s average of the outputs graded here. It is not the official final grade.']]);

/* ---------- CONNECTED TO THE SHARED SCHOOL DATA (the admin manages it) ---------- */
try{
  CLS = {}; PRO = {exam:{}, summ:{}};
  DB.sched.filter(e => teacherOf(e.sec, e.subject) == TID).forEach(e => (CLS[e.day] = CLS[e.day] || []).push([e.slot, e.sec, e.room, e.subject]));
  DB.exams.filter(x => x.proctor == TID).forEach(x => (PRO[x.kind][x.day] = PRO[x.kind][x.day] || []).push([x.slot, x.sec, x.room, x.subject]));
  clsTable = di => tbl(['Subject', 'Section', 'Room', 'Time'], (CLS[(di + so()) % 5] || []).slice().sort((a, b) => a[0] - b[0]).map(([k, sid, room, sub]) =>
    `<tr><td data-l="Subject"><b>${esc(sub)}</b></td><td data-l="Section">${esc(secName(sid))}</td><td data-l="Room">${esc(room)}</td><td data-l="Time">${DB.periods[k]}</td></tr>`), 'No classes on this day 🎉');
  proTable = (kind, di) => tbl(['Section', 'Subject', 'Room', 'Time'], ((PRO[kind] || {})[(di + so()) % 5] || []).slice().sort((a, b) => a[0] - b[0]).map(([k, sid, room, sub]) =>
    `<tr><td data-l="Section"><b>${esc(secName(sid))}</b></td><td data-l="Subject">${esc(sub)}</td><td data-l="Room">${esc(room)}</td><td data-l="Time">${DB.examPeriods[kind][k]}</td></tr>`), 'No proctoring duty on this day 🎉');

  examDates = {};
  DB.events.filter(e => e.type == 'exam' || e.type == 'summ').forEach(e => (examDates[e.term] = examDates[e.term] || []).push([e.type, e.title, e.start, e.end || undefined]));

  // calendar: your assignment deadlines + every school event
  evMap = () => {
    const o = {}, add = (k, e) => (o[k] = o[k] || []).push(e);
    mySections.forEach(s => TD[s.id].as.forEach(a => add(a.due, {t:'t', n:`📝 ${a.t}`, s:`${s.name} • Deadline`})));
    DB.events.forEach(ev => { for (let d = dObj(ev.start), e = dObj(ev.end || ev.start); d <= e; d.setDate(d.getDate() + 1))
      add(iso(d), {t:ev.type == 'exam' || ev.type == 'summ' ? 'x' : 't', n:ev.title, s:({exam:'Exam', summ:'Summative Test', event:'School event', holiday:'Holiday'})[ev.type]}); });
    return o;
  };

  // Adviser row on the profile
  const pf = V.profile;
  V.profile = (...a) => pf(...a).replace('<div class="row"><span>Sections</span>', `${advises(TID).length
    ? `<div class="row"><span>🎓 Adviser of</span><b>${advises(TID).map(id => esc(secName(id))).join(', ')}</b></div>` : ''}<div class="row"><span>Sections</span>`);
} catch (e) { console.error('Teacher connect block failed:', e); }

/* ---------- Upload file controls ---------- */
(() => {
  const assignmentFile = $('#a-file'), fileInput = assignmentFile.querySelector('input[type=file]');
  const fileLabel = assignmentFile.querySelector('label.btn');
  const upload = document.createElement('button'); upload.type = 'button'; upload.className = 'btn ghost'; upload.textContent = 'Upload a file';
  // Opens the assignment file picker while leaving website questions available.
  upload.onclick = () => fileInput.click();
  assignmentFile.appendChild(fileInput); fileLabel.remove(); assignmentFile.insertBefore(upload, assignmentFile.firstChild);
  assignmentFile.insertAdjacentHTML('beforeend', '<small style="display:block;opacity:.65">Tap "Upload a file" to add or replace the file.</small>');
  const lessonFile = $('#l-file'), lessonInput = lessonFile.querySelector('input[type=file]');
  const lessonTab = $('#k-file');
  const lessonLabel = lessonFile.querySelector('label.btn');
  lessonFile.appendChild(lessonInput); lessonLabel.remove();
  // Opens the lesson file picker when its existing upload tab is selected.
  lessonTab.onclick = () => { const wasFile = LS.kind == 'file'; setLKind('file'); if (wasFile || !LS.file) lessonInput.click(); };
})();
  /* NEXT BLOCKS GO ABOVE THIS LINE */

// student lists now come from Accounts (older terms keep their sample lists)
const ro0 = rosterOf;
rosterOf = sid => secById(sid) ? DB.students.filter(s => s.sec == sid && s.active !== false).map(s => ({id:s.id, n:s.name})).sort((a, b) => a.n.localeCompare(b.n)) : ro0(sid);

route(); // always the last line
