  const $ = s => document.querySelector(s);

  /* ---------- DATA (edit these!) ---------- */
  // due = days from today (negative = already passed)
  const mk = (n, type, due, desc, st) => ({n, type, due, given: due - 7, st: st || 'active',
    desc: desc || 'Read the instructions carefully, answer all items, and submit before the deadline.'});
  const subjects = [
    {id:'prog4', name:'Programming 4', ico:'💻', desc:'Advanced Java: object-oriented design, collections, and building small apps.',
     lessons:['Lesson 1: Classes & Objects','Lesson 2: Inheritance','Lesson 3: Interfaces','Lesson 4: Collections'],
     tasks:[mk('01 LMS Activity 2','Quiz',2,'Answer all items. Choose the best answer for each question.'), mk('02 Lab Exercise','Activity',6),
            mk('Midterm Project','Project',-3), mk('00 Orientation Quiz','Quiz',-10,'','done')]},
    {id:'math', name:'Mathematics', ico:'📐', desc:'Algebra, functions, and problem solving.',
     lessons:['Lesson 1: Functions','Lesson 2: Graphs','Lesson 3: Word Problems'],
     tasks:[mk('Problem Set 3','Activity',1), mk('Unit Quiz','Quiz',9), mk('Problem Set 2','Activity',-5)]},
    {id:'eng', name:'English Communication', ico:'📚', desc:'Academic writing, reading, and presentations.',
     lessons:['Lesson 1: Essay Structure','Lesson 2: Citations'],
     tasks:[mk('Reflection Paper','Essay',3), mk('Oral Presentation','Activity',12)]},
    {id:'sci', name:'Science', ico:'🔬', desc:'Foundations of physics and chemistry.',
     lessons:['Lesson 1: Matter','Lesson 2: Energy'],
     tasks:[mk('Lab Report 1','Report',-2), mk('Chapter Quiz','Quiz',5)]}
  ];

  /* ---------- HELPERS ---------- */
  const fd = o => { const x = new Date(); x.setDate(x.getDate() + o); return x.toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'}); };
  const fmt = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  const S = t => t.st === 'done' ? 'Completed' : t.due < 0 ? 'Missed' : t.due <= 3 ? 'Almost due' : 'Active';
  const sub = id => subjects.find(s => s.id === id);
  const left = s => s.tasks.filter(t => t.st !== 'done').length;
  const rows = (s, only) => s.tasks.map((t, i) => [t, i]).filter(([t]) => !only || t.st !== 'done').map(([t, i]) =>
    `<div class="row"><div>${t.n}<small>${S(t)} • Due ${fd(t.due)}</small></div>
     <button class="btn ghost" onclick="location.hash='#task/${s.id}/${i}'">Open</button></div>`).join('') || '<p class="empty">All done! 🎉</p>';
  const toast = m => { const e = $('#toast'); e.textContent = m; e.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 2200); };

  /* ---------- FOCUS TIMER (keeps running across pages) ---------- */
  const T = {mode:'work', len:{work:25, short:5, long:15}, left:1500, run:false, end:0, ctx:null};
  const toggle = () => { if (T.run) T.run = false; else { T.run = true; T.end = Date.now() + T.left * 1000; } paint(); };
  const reset = () => { T.run = false; T.left = T.len[T.mode] * 60; paint(); };
  const setMode = m => { T.mode = m; reset(); route(); };
  const setLen = (k, v) => { T.len[k] = Math.max(1, Math.min(180, +v || 1)); if (T.mode === k && !T.run) T.left = T.len[k] * 60; route(); };
  const finish = () => {
    const s = T.ctx && sub(T.ctx.s), t = s && s.tasks[T.ctx.i];
    if (t && t.st !== 'done') { t.st = 'done'; toast('Task marked as finished ✅'); } else toast('Timer reset');
    reset(); route();
  };
  const submit = () => { const t = sub(T.ctx.s).tasks[T.ctx.i]; t.st = 'done'; toast('Assignment submitted ✅'); route(); };
  const paint = () => {
    document.querySelectorAll('.tv').forEach(e => e.textContent = fmt(T.left));
    document.querySelectorAll('.go').forEach(e => e.textContent = T.run ? 'Pause' : 'Start focus');
    document.querySelectorAll('.now').forEach(e => e.textContent = 'Actual time: ' + new Date().toLocaleTimeString([], {hour:'numeric', minute:'2-digit', second:'2-digit'}));
  };
  setInterval(() => {
    if (T.run) { T.left = Math.max(0, Math.ceil((T.end - Date.now()) / 1000)); if (!T.left) { T.run = false; toast("⏰ Time's up!"); } }
    paint();
  }, 250);

  /* ---------- VIEWS ---------- */
  const V = {
    home: () => `
      <section class="welcome"><h1>Welcome, Student! 👋</h1><p>Ready to tackle today's tasks?</p></section>
      <section class="announce"><h2>📢 Announcements</h2>
        <div class="item">Announcement title goes here<small>Posted by Admin • Today</small></div>
        <div class="item">Another announcement goes here<small>Posted by Teacher • Yesterday</small></div>
      </section>`,

    tasks: () => {
      const all = subjects.flatMap(s => s.tasks), open = all.filter(t => t.st !== 'done');
      const stat = (n, label, ico) => `<div class="stat"><div><b>${n}</b><span>${label}</span></div><i>${ico}</i></div>`;
      return `<div class="page"><h1 class="ttl">Task Management</h1><div class="cols">
        <div class="panel"><h2>Your overview</h2><div class="stats">
          ${stat(open.filter(t => t.due >= 0).length, 'Active Tasks', '📋')}
          ${stat(all.length - open.length, 'Completed Tasks', '✅')}
          ${stat(open.filter(t => t.due < 0).length, 'Missed Activities', '❗')}
          ${stat(open.filter(t => t.due >= 0 && t.due <= 3).length, 'Almost Due', '⏰')}
        </div></div>
        <div class="panel"><h2>Courses</h2><div class="list">
          ${subjects.map(s => `<div class="row"><div>${s.ico} ${s.name}<small>${left(s)} left</small></div>
            <button class="btn" onclick="location.hash='#subject/${s.id}'">Open</button></div>`).join('')}
        </div></div></div></div>`;
    },

    subject: id => {
      const s = sub(id) || subjects[0];
      return `<div class="page"><button class="btn ghost back" onclick="history.back()">← Back</button><div class="cols">
        <div class="panel"><h2 style="font-size:1.4rem">${s.name}</h2><p>${s.desc}</p><div class="art">${s.ico}</div></div>
        <div class="panel"><h2>Assignments</h2><div class="list">${rows(s)}</div></div>
        <div class="panel"><h2>Lessons</h2><div class="list">
          ${s.lessons.map(l => `<div class="row"><div>${l}</div><button class="btn ghost" onclick="toast('Lessons coming soon 📚')">Open</button></div>`).join('')}
        </div></div></div></div>`;
    },

    task: (id, i) => {
      const s = sub(id) || subjects[0], t = s.tasks[+i] || s.tasks[0], done = t.st === 'done';
      T.ctx = {s: s.id, i: s.tasks.indexOf(t)};
      return `<div class="page"><button class="btn ghost back" onclick="history.back()">← Back</button><div class="cols">
        <div class="panel"><h2 style="font-size:1.4rem">${s.name}</h2><div class="meta">
          <p><b>Assignment:</b> ${t.n}</p><p><b>Type:</b> ${t.type}</p><p><b>Date given:</b> ${fd(t.given)}</p>
          <p><b>Deadline:</b> ${fd(t.due)}</p><p><b>Status:</b> ${S(t)}</p></div>
          <button class="btn" ${done ? 'disabled' : ''} onclick="submit()">${done ? 'Submitted ✓' : 'Submit assignment'}</button></div>
        <div class="panel"><h2>Description &amp; Instructions</h2><p>${t.desc}</p></div>
        <div><div class="panel"><h2>Remaining assignments</h2><div class="list">${rows(s, true)}</div></div>
          <div class="panel timer"><div class="hd"><b>Focus mode</b><button class="btn ghost" onclick="location.hash='#timer'">Open Timer</button></div>
            <div class="clock tv" style="font-size:2.6rem;margin:8px 0"></div><button class="btn go" onclick="toggle()"></button></div></div>
      </div></div>`;
    },

    timer: () => {
      const s = (T.ctx && sub(T.ctx.s)) || subjects[0];
      const tab = (k, l) => `<button class="tab ${T.mode === k ? 'on' : ''}" onclick="setMode('${k}')">${l}</button>`;
      const inp = (k, l) => `<label>${l} <input type="number" min="1" max="180" value="${T.len[k]}" onchange="setLen('${k}',this.value)"></label>`;
      return `<div class="page"><div class="cols">
        <div class="panel timer"><div class="hd"><h2 style="margin:0">Focus Mode</h2><span class="now"></span></div>
          <div class="tabs" style="margin-top:14px">${tab('work', 'Work mode')}${tab('short', 'Short Break')}${tab('long', 'Long Break')}</div>
          <div class="clock tv"></div>
          <div class="ctrl"><button class="btn go" onclick="toggle()"></button><button class="btn ghost" onclick="reset()">Reset</button>
            <button class="btn ghost" onclick="finish()">Finished</button></div>
          <div class="set">${inp('work', 'Work')}${inp('short', 'Short break')}${inp('long', 'Long break')}<span>(minutes)</span></div></div>
        <div><div class="panel"><h2>Remaining assignments: ${s.name}</h2><div class="list">${rows(s, true)}</div></div>
          <button class="btn ghost" style="margin-top:20px" onclick="history.back()">Go back</button></div>
      </div></div>`;
    }
  };

  /* ---------- MENUS ---------- */
  const pairs = {'#burger':'#menu', '#bell':'#notif', '#mail':'#inbox', '#avatar':'#pop'};
  const closeAll = () => {
    document.querySelectorAll('.drop').forEach(d => d.classList.remove('open'));
    document.querySelectorAll('.trig').forEach(t => t.classList.remove('active'));
  };
  for (const [btn, box] of Object.entries(pairs)) {
    $(btn).addEventListener('click', () => {
      const was = $(box).classList.contains('open');
      closeAll();
      $(box).classList.toggle('open', !was);
      $(btn).classList.toggle('active', !was);
    });
  }
  document.addEventListener('click', e => { if (!e.target.closest('.drop, .trig')) closeAll(); });
  $('#handle').addEventListener('click', () => { closeAll(); $('#cabinet').classList.toggle('open'); });

  /* ---------- SCHEDULE ---------- */
const days = ['Monday','Tuesday','Wednesday','Thursday','Friday'];
const times = ['7:00 AM to 8:30 AM','8:30 AM to 10:00 AM','10:00 AM to 11:30 AM','1:00 PM to 2:30 PM'];
// rooms line up with each section's subj list (same order)
const rooms = {
  itmawd:['304','304','201','202','Lab 1','Gym'],
  humss: ['210','211','201','202','212','Gym'],
  abm:   ['115','116','203','117','118','Gym'],
  stem:  ['402','403','204','Lab 2','Lab 3','Gym'],
  ict:   ['305','306','205','206','Lab 1','Gym']
};
const secs = [  // edit sections & subjects here!
  {id:'itmawd', name:'ITMAWD', grade:11, subj:['Programming 6','Programming 5','English','Mathematics','Science','Physical Education']},
  {id:'humss',  name:'HUMSS',  grade:11, subj:['Creative Writing','Philippine Politics','English','Mathematics','Disciplines & Ideas','Physical Education']},
  {id:'abm',    name:'ABM',    grade:12, subj:['Business Math','Fundamentals of ABM','English','Org & Management','Economics','Physical Education']},
  {id:'stem',   name:'STEM',   grade:12, subj:['Pre-Calculus','General Biology','English','General Chemistry','Physics','Physical Education']},
  {id:'ict',    name:'ICT',    grade:11, subj:['Computer Systems','Programming 1','English','Mathematics','Media Design','Physical Education']}
];
let F = 'all';
const secCards = () => secs.filter(s => F === 'all' || s.grade == F).map(s =>
  `<div class="sec"><div><h3>${s.name}</h3><small>Grade ${s.grade}</small></div>
   <button class="btn" onclick="location.hash='#section/${s.id}'">Visit</button></div>`).join('') || '<p class="empty">No sections found.</p>';
const setFilter = v => { F = v; $('#secs').innerHTML = secCards(); };
const pickDay = (id, d) => {
  document.querySelectorAll('.day').forEach(b => b.classList.toggle('on', b.dataset.d === d));
  $('#dayT').textContent = d;
  $('#slots').innerHTML = slotRows(secs.find(s => s.id === id), d);
  if (innerWidth < 640) $('#dayT').scrollIntoView({behavior:'smooth', block:'start'});
};

Object.assign(V, {
  schedule: () => `<div class="page"><h1 class="ttl">Schedules</h1><div class="cols">
    <div class="panel sc"><h2>Class Schedule</h2><p>Check the weekly class schedule of each section.</p>
      <button class="btn" onclick="location.hash='#classes'">Visit</button></div>
    <div class="panel sc"><h2>Exam and Summative Schedule</h2><p>See upcoming exams and summative tests.</p>
      <button class="btn" onclick="toast('Exam schedule coming soon 📝')">Visit</button></div>
  </div></div>`,

  classes: () => `<div class="page"><button class="btn ghost back" onclick="history.back()">← Back</button>
    <div class="panel"><h2 style="font-size:1.5rem">Class Schedule</h2>
      <div class="filter"><label>Filter <select onchange="setFilter(this.value)">
        <option value="all" ${F == 'all' ? 'selected' : ''}>All grades</option>
        <option value="11" ${F == '11' ? 'selected' : ''}>Grade 11</option>
        <option value="12" ${F == '12' ? 'selected' : ''}>Grade 12</option></select></label></div>
      <div class="hscroll" id="secs">${secCards()}</div></div></div>`,

  section: id => {
    const s = secs.find(x => x.id === id) || secs[0];
    return `<div class="page"><button class="btn ghost back" onclick="history.back()">← Back</button><div class="cols">
      <div class="panel"><h2 style="font-size:1.5rem">${s.name}</h2><p style="margin-bottom:12px">Class Schedule • Grade ${s.grade}</p>
        <div class="list">${days.map((d, i) =>
          `<button class="row day ${i ? '' : 'on'}" data-d="${d}" onclick="pickDay('${s.id}','${d}')"><span>${d}</span><span>→</span></button>`).join('')}</div></div>
      <div class="panel"><h2 id="dayT">Monday</h2><div class="list" id="slots">${slotRows(s, 'Monday')}</div></div>
    </div></div>`;
  }
});

/* ---------- EXAM & SUMMATIVE ---------- */
const examT = {exam:['8:00 AM to 9:30 AM','10:00 AM to 11:30 AM','1:00 PM to 2:30 PM'], summ:['7:30 AM to 8:30 AM','9:00 AM to 10:00 AM']};
const kindName = {exam:'Exams', summ:'Summative Tests'};
let K = 'exam';
const exCards = () => secs.filter(s => F === 'all' || s.grade == F).map(s =>
  `<div class="sec"><div><h3>${s.name}</h3><small>Grade ${s.grade} • ${kindName[K]}</small></div>
   <button class="btn" onclick="location.hash='#examsec/${K}/${s.id}'">Visit</button></div>`).join('') || '<p class="empty">No sections found.</p>';
const setKind = k => {
  K = k;
  document.querySelectorAll('.ktab').forEach(b => b.classList.toggle('on', b.dataset.k === k));
  $('#secs').innerHTML = exCards();
};
const setEx = v => { F = v; $('#secs').innerHTML = exCards(); };
const pickEx = (id, k, d) => {
  document.querySelectorAll('.day').forEach(b => b.classList.toggle('on', b.dataset.d === d));
  $('#dayT').textContent = d;
  $('#slots').innerHTML = exRows(secs.find(s => s.id === id), d, k);
  if (innerWidth < 640) $('#dayT').scrollIntoView({behavior:'smooth', block:'start'});
};

Object.assign(V, {
  // overrides the old schedule hub so the Exam card now opens #exams
  schedule: () => `<div class="page"><h1 class="ttl">Schedules</h1><div class="cols">
    <div class="panel sc"><h2>Class Schedule</h2><p>Check the weekly class schedule of each section.</p>
      <button class="btn" onclick="location.hash='#classes'">Visit</button></div>
    <div class="panel sc"><h2>Exam and Summative Schedule</h2><p>See upcoming exams and summative tests, each with its own schedule.</p>
      <button class="btn" onclick="location.hash='#exams'">Visit</button></div>
  </div></div>`,

  exams: () => `<div class="page"><button class="btn ghost back" onclick="history.back()">← Back</button>
    <div class="panel"><h2 style="font-size:1.5rem">Exam and Summative Schedule</h2>
      <div class="tabs" style="margin-bottom:14px">
        <button class="tab ktab ${K == 'exam' ? 'on' : ''}" data-k="exam" onclick="setKind('exam')">Exams</button>
        <button class="tab ktab ${K == 'summ' ? 'on' : ''}" data-k="summ" onclick="setKind('summ')">Summative Tests</button>
      </div>
      <div class="filter"><label>Filter <select onchange="setEx(this.value)">
        <option value="all" ${F == 'all' ? 'selected' : ''}>All grades</option>
        <option value="11" ${F == '11' ? 'selected' : ''}>Grade 11</option>
        <option value="12" ${F == '12' ? 'selected' : ''}>Grade 12</option></select></label></div>
      <div class="hscroll" id="secs">${exCards()}</div></div></div>`,

  examsec: (kind, id) => {
    const s = secs.find(x => x.id === id) || secs[0], k = examT[kind] ? kind : 'exam';
    K = k;
    return `<div class="page"><button class="btn ghost back" onclick="history.back()">← Back</button><div class="cols">
      <div class="panel"><h2 style="font-size:1.5rem">${s.name}</h2><p style="margin-bottom:12px">${kindName[k]} Schedule • Grade ${s.grade}</p>
        <div class="list">${days.map((d, i) =>
          `<button class="row day ${i ? '' : 'on'}" data-d="${d}" onclick="pickEx('${s.id}','${k}','${d}')"><span>${d}</span><span>→</span></button>`).join('')}</div></div>
      <div class="panel"><h2 id="dayT">Monday</h2><div class="list" id="slots">${exRows(s, 'Monday', k)}</div></div>
    </div></div>`;
  }
});
/*For Teacher availability, add a function where if date changes the schedule for that date should be displayed on the dashboard or table instead of displaying the old one*/

/* ---------- TEACHER AVAILABILITY ---------- */
const slotMin = [[420,510],[510,600],[600,690],[780,870]]; // minutes of the day, same order as `times`
const teachers = [ // [name, where they can be found, absent? 1 = yes]
  ['Adam Sandler','In Faculty',0], ['Stephen Curry','In Faculty',0], ['Gordon Ramsay','In Faculty',1],
  ['Maria Santos','In Library',0], ['John Reyes','In Faculty',0], ['Ana Dela Cruz','In Faculty',0],
  ['Mark Villanueva','In Computer Lab',0], ['Liza Ramos','In Faculty',1]
].map(([n, loc, x]) => ({n, loc, x}));
const stLabel = {a:'Available', n:'Not Available', x:'Absent'};
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const dayIdx = () => (new Date().getDay() + 6) % 7; // Mon = 0 ... Sun = 6

// today's classes of teacher i (placeholder generator, swap with real data later)

// in class right now = Not Available, absent = Absent, otherwise Available


const tRows = q => {
  const r = teachers.map((t, i) => [t, i, tStatus(t, i)]).filter(([t]) => t.n.toLowerCase().includes(q.trim().toLowerCase()));
  return r.length ? `<table class="tbl"><thead><tr><th>Name</th><th>Availability</th></tr></thead><tbody>${
    r.map(([t, i, s]) => `<tr><td data-l="Name"><button class="tlink" onclick="openT(${i})">${t.n}</button></td>
      <td data-l="Availability"><div class="av"><span class="chip ${s}">${stLabel[s]}</span>${s == 'a' ? `<small class="loc">${t.loc}</small>` : ''}</div></td></tr>`).join('')
  }</tbody></table>` : '<p class="empty">No teachers found.</p>';
};
const refreshT = () => {
  const l = $('#tlist'); if (!l) return;
  l.innerHTML = tRows($('#tq').value);
  const c = {a:0, n:0, x:0};
  teachers.forEach((t, i) => c[tStatus(t, i)]++);
  for (const k in c) $('#c-' + k).textContent = c[k];
};

const closeT = () => { const m = $('#tmodal'); if (m) m.classList.remove('open'); };
addEventListener('keydown', e => { if (e.key === 'Escape') closeT(); });

// live date & time + auto-refresh every minute
let lastM = -1;
setInterval(() => {
  const d = new Date();
  document.querySelectorAll('.tnow').forEach(e => e.innerHTML =
    d.toLocaleTimeString([], {hour:'numeric', minute:'2-digit'}) + '<br>Date: ' + d.toLocaleDateString('en-US', {month:'2-digit', day:'2-digit', year:'2-digit'}));
  if (d.getMinutes() !== lastM) { lastM = d.getMinutes(); refreshT(); }
}, 1000);

Object.assign(V, {
  teachers: () => {
    const stat = (label, k) => `<div class="stat"><span>${label}</span><b id="c-${k}">0</b></div>`;
    return `<div class="page"><button class="btn ghost back" onclick="history.back()">← Back</button>
      <div class="panel"><h2 style="font-size:1.5rem">Teacher Schedule</h2><div class="tgrid">
        <div><div class="list" id="tlist" style="max-height:430px">${tRows('')}</div></div>
        <div class="tside"><input class="search" id="tq" placeholder="🔍 Search teacher name" oninput="refreshT()">
          <div class="tstats">${stat('Available', 'a')}${stat('Not Available', 'n')}${stat('Absent', 'x')}</div></div>
      </div></div></div>
      <div class="modal" id="tmodal" onclick="if(event.target===this)closeT()"><div class="mbox">
        <div class="mhd"><b id="tmn"></b><span class="tnow"></span><button class="btn ghost" onclick="closeT()">✕</button></div>
        <div class="mbody" id="tmb"></div></div></div>`;
  }
});
setTimeout(refreshT, 0); // fills the counts on first load

/* ---------- ASSIGNED TEACHERS & PROCTORS ---------- */
const examMin = {exam:[[480,570],[600,690],[780,870]], summ:[[450,510],[540,600]]}; // same order as examT
const NT = teachers.length;
// who teaches section si, on day d (0 = Mon), in slot k / who proctors it (needs teachers >= sections)
const classTeacher = (si, d, k) => (si + d + k * 2) % NT;
const proctorOf = (si, kind, d, k) => (si + d * 3 + k * 2 + (kind == 'summ' ? 1 : 0)) % NT;

// a teacher's classes / proctorships on day d, built from the same assignments the tables use
const tClasses = (i, d) => {
  if (d > 4) return [];
  const out = [];
  secs.forEach((s, si) => times.forEach((t, k) => {
    if (classTeacher(si, d, k) != i) return;
    const j = (d * 3 + k) % s.subj.length;
    out.push({t, r: rooms[s.id][j], s: s.name, a: slotMin[k][0], b: slotMin[k][1]});
  }));
  return out.sort((x, y) => x.a - y.a);
};
const tProct = (i, d) => {
  if (d > 4) return [];
  const out = [];
  ['exam', 'summ'].forEach(kind => secs.forEach((s, si) => examT[kind].forEach((t, k) => {
    if (proctorOf(si, kind, d, k) != i) return;
    const j = (d * 2 + k + (kind == 'summ' ? 3 : 0)) % s.subj.length;
    out.push({t, r: rooms[s.id][j], s: s.name, kind, a: examMin[kind][k][0], b: examMin[kind][k][1]});
  })));
  return out.sort((x, y) => x.a - y.a);
};

// absent > in class or proctoring right now (not available) > available
const busy = (list, m) => list.some(c => m >= c.a && m < c.b);
const tStatus = (t, i) => {
  if (t.x) return 'x';
  const d = dayIdx(), m = nowMin();
  return busy(tClasses(i, d), m) || busy(tProct(i, d), m) ? 'n' : 'a';
};
const tCell = i => {
  const t = teachers[i], s = tStatus(t, i);
  return `<div class="av"><b>${t.n}</b><br><span class="chip ${s}">${stLabel[s]}</span></div>`;
};



// teacher popup: Classes + Proctorship tabs
const tabT = (i, w) => {
  const rows = w == 'p' ? tProct(i, dayIdx()) : tClasses(i, dayIdx()), m = nowMin();
  const tabs = `<div class="tabs" style="margin:10px 0 4px">
    <button class="tab ${w == 'c' ? 'on' : ''}" onclick="tabT(${i},'c')">Classes</button>
    <button class="tab ${w == 'p' ? 'on' : ''}" onclick="tabT(${i},'p')">Proctorship</button></div>`;
  $('#tmb').innerHTML = tabs + (rows.length ? `<table class="tbl"><thead><tr><th>${w == 'p' ? 'Exam Time' : 'Class Time'}</th><th>Room</th><th>Section</th>${w == 'p' ? '<th>Type</th>' : ''}</tr></thead><tbody>${
    rows.map(c => `<tr class="${m >= c.a && m < c.b ? 'cur' : ''}"><td data-l="Time">${c.t}</td><td data-l="Room">${c.r}</td><td data-l="Section">${c.s}</td>${
      w == 'p' ? `<td data-l="Type">${c.kind == 'summ' ? 'Summative' : 'Exam'}</td>` : ''}</tr>`).join('')
  }</tbody></table>` : `<p class="empty">${w == 'p' ? 'No proctorship today 🎉' : 'No classes today 🎉'}</p>`);
};
const openT = i => {
  const s = tStatus(teachers[i], i);
  $('#tmn').innerHTML = `Name: ${teachers[i].n} <span class="chip ${s}">${stLabel[s]}</span>`;
  tabT(i, 'c');
  $('#tmodal').classList.add('open');
};

/* ---------- GRADES ---------- */
const PASS = 75; // passing percentage
const terms = [  // finished OR released = true  →  totals are shown, otherwise "Not available"
  {id:'25-1', label:'SY 2025–2026 • 1st Term', finished:true,  released:true},
  {id:'25-2', label:'SY 2025–2026 • 2nd Term', finished:true,  released:true},
  {id:'26-1', label:'SY 2026–2027 • 1st Term', finished:false, released:false, cur:true}
];
const pts = {Quiz:40, Activity:20, Project:100, Essay:50, Report:50}; // total points per type
const hs = str => [...str].reduce((a, c) => a + c.charCodeAt(0), 0);
let GT = '26-1', GS = subjects[0].id;

// outputs of subject s in term t → {n, type, score, total, m(issed)}
// placeholder scores for completed work; the teacher will give real ones later
const gOuts = (t, s) => t.cur ? s.tasks.map(k => {
  const total = pts[k.type] || 50, done = k.st == 'done', missed = !done && k.due < 0;
  return {n: k.n, type: k.type, total, m: missed, score: done ? Math.round(total * (60 + hs(k.n) % 40) / 100) : missed ? 0 : null};
}) : [['Quiz 1','Quiz'], ['Activity 1','Activity'], ['Project','Project']].map(([n, type]) => {
  const total = pts[type];
  return {n, type, total, m: false, score: Math.round(total * (60 + hs(t.id + s.id + n) % 40) / 100)};
});
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const gSum = outs => {
  const g = outs.filter(o => o.score !== null);
  return g.length ? pct(g.reduce((a, o) => a + o.score, 0), g.reduce((a, o) => a + o.total, 0)) : null;
};
const gShow = t => t.finished || t.released;
const remark = p => p === null ? '<span class="chip x">Pending</span>'
  : p >= PASS ? '<span class="chip a">Passed</span>' : '<span class="chip f">Not Passed</span>';
const na = '<span class="chip x">Not available</span>';

const gLeft = () => {
  const t = terms.find(x => x.id == GT), show = gShow(t);
  const ps = subjects.map(s => ({s, p: gSum(gOuts(t, s))})), gs = ps.filter(x => x.p !== null);
  const avg = gs.length ? Math.round(gs.reduce((a, x) => a + x.p, 0) / gs.length) : null;
  return `<h2>Grade per Subject</h2><table class="tbl"><thead><tr><th>Subject</th><th>Grade</th><th>Remarks</th></tr></thead><tbody>${
    ps.map(({s, p}) => `<tr class="${s.id == GS ? 'cur' : ''}"><td data-l="Subject"><button class="tlink" onclick="pickG('${s.id}')">${s.ico} ${s.name}</button></td>
      <td data-l="Grade">${show ? (p === null ? '—' : p + '%') : na}</td><td data-l="Remarks">${show ? remark(p) : '—'}</td></tr>`).join('')
  }</tbody></table><div class="row" style="margin-top:12px"><b>General average</b><span>${show ? (avg === null ? '—' : avg + '% ') + remark(avg) : na}</span></div>`;
};
const gRight = () => {
  const t = terms.find(x => x.id == GT), s = subjects.find(x => x.id == GS) || subjects[0], outs = gOuts(t, s), p = gSum(outs);
  return `<h2>Outputs: ${s.name}</h2><table class="tbl"><thead><tr><th>Name</th><th>Type</th><th>Score</th><th>Remarks</th></tr></thead><tbody>${
    outs.map(o => { const q = o.score === null ? null : pct(o.score, o.total);
      return `<tr><td data-l="Name"><div class="av"><b>${o.n}</b>${o.m ? '<small class="loc">Missed (past due)</small>' : ''}</div></td><td data-l="Type">${o.type}</td>
        <td data-l="Score">${o.score === null ? '—' : `${o.score} / ${o.total} (${q}%)`}</td><td data-l="Remarks">${remark(q)}</td></tr>`; }).join('')
  }</tbody></table><div class="row" style="margin-top:12px"><b>Total grade</b><span>${gShow(t) ? (p === null ? '—' : p + '% ') + remark(p) : na}</span></div>`;
};
const refreshG = () => { $('#gl').innerHTML = gLeft(); $('#gr').innerHTML = gRight(); };
const pickG = id => { GS = id; refreshG(); };
const setTerm = v => { GT = v; GS = subjects[0].id; refreshG(); };

Object.assign(V, {
  grades: () => `<div class="page"><button class="btn ghost back" onclick="history.back()">← Back</button>
    <div class="panel"><div class="hd"><h2 style="font-size:1.5rem;margin:0">Grades</h2>
      <label class="filter" style="margin:0">School Year &amp; Term <select onchange="setTerm(this.value)">${
        terms.map(t => `<option value="${t.id}" ${t.id == GT ? 'selected' : ''}>${t.label}</option>`).join('')}</select></label></div></div>
    <div class="ggrid"><div class="panel" id="gl">${gLeft()}</div><div class="panel" id="gr">${gRight()}</div></div></div>`
});

/* ---------- TERM FILTER & DATE BAR ---------- */
const tKey = t => (+t.id.slice(0, 2)) * 10 + (+t.id.slice(-1));
const curId = () => (terms.find(t => t.cur) || terms[terms.length - 1]).id;
let ST = curId(); // selected term for the schedule pages
const isCur = () => ST == curId();
const so = () => isCur() ? 0 : 1 + tKey(terms.find(t => t.id == ST)) % 4; // placeholder: older terms get a different schedule
// live Available/Absent chips only make sense for the current term
const tc = i => isCur() ? tCell(i) : `<div class="av"><b>${teachers[i].n}</b></div>`;

const slotRows = (s, d) => {
  const di = (days.indexOf(d) + so()) % 5, si = secs.indexOf(s);
  return `<table class="tbl"><thead><tr><th>Subject</th><th>Teacher</th><th>Room</th><th>Time</th></tr></thead><tbody>${
    times.map((t, k) => {
      const j = (di * 3 + k) % s.subj.length;
      return `<tr><td data-l="Subject"><b>${s.subj[j]}</b></td><td data-l="Teacher">${tc(classTeacher(si, di, k))}</td><td data-l="Room">${rooms[s.id][j]}</td><td data-l="Time">${t}</td></tr>`;
    }).join('')}</tbody></table>`;
};
const exRows = (s, d, kind) => {
  const di = (days.indexOf(d) + so()) % 5, si = secs.indexOf(s);
  return `<table class="tbl"><thead><tr><th>Subject</th><th>Proctor</th><th>Room</th><th>Time</th></tr></thead><tbody>${
    examT[kind].map((t, n) => {
      const j = (di * 2 + n + (kind == 'summ' ? 3 : 0)) % s.subj.length;
      return `<tr><td data-l="Subject"><b>${s.subj[j]}</b></td><td data-l="Proctor">${tc(proctorOf(si, kind, di, n))}</td><td data-l="Room">${rooms[s.id][j]}</td><td data-l="Time">${t}</td></tr>`;
    }).join('')}</tbody></table>`;
};

/* exam & summative dates: [type, name, start 'YYYY-MM-DD', optional end date] — edit with the real dates! */
const examDates = {
  '25-1': [['summ','Summative Test 1','2025-09-18'], ['summ','Summative Test 2','2025-10-23'], ['exam','Term Exams','2025-11-17','2025-11-19']],
  '25-2': [['summ','Summative Test 1','2026-02-12'], ['summ','Summative Test 2','2026-03-12'], ['exam','Term Exams','2026-04-13','2026-04-15']],
  '26-1': [['summ','Summative Test 1','2026-12-03'], ['summ','Summative Test 2','2026-12-10'], ['exam','Term Exams','2026-12-14','2026-12-16']]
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
      const hi = today <= e && next ? (next = false, 'cur') : ''; // highlights the next one coming up
      return `<tr class="${hi}"><td data-l="Event"><div class="av"><b>${n}</b><small class="loc">${k == 'summ' ? 'Summative Test' : 'Exam'}</small></div></td>
        <td data-l="Date">${dt}</td><td data-l="Day">${dy}</td><td data-l="Status">${st}</td></tr>`;
    }).join('')}</tbody></table>` : '<p class="empty">No exam or summative dates posted yet.</p>';
  $('#dmodal').classList.add('open');
};
addEventListener('keydown', e => { if (e.key === 'Escape') closeD(); });
addEventListener('hashchange', closeD);

const dateStr = () => new Date().toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric', year:'numeric'});
const bar = withTerm => `<div class="bar">${withTerm ?
  `<button class="dchip" onclick="openD(true)" title="See exam and summative dates">📅 ${dateStr()} ▾</button><label class="filter" style="margin:0">School Year &amp; Term <select onchange="setST(this.value)">${
    terms.map(t => `<option value="${t.id}" ${t.id == ST ? 'selected' : ''}>${t.label}</option>`).join('')}</select></label>`
  : `<span class="dchip">📅 ${dateStr()}</span>`}</div>`;
const setST = v => { ST = v; route(); };

// adds the bar under the Back button of each page
['classes', 'section', 'exams', 'examsec'].forEach(k => { const f = V[k]; V[k] = (...a) => f(...a).replace('</button>', '</button>' + bar(true)); });
const tf = V.teachers;
V.teachers = (...a) => tf(...a).replace('</button>', '</button>' + bar(false));

/* ---------- HOME: CALENDAR & COURSES ---------- */
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
let CM = new Date(); CM.setDate(1);   // month being shown
let CD = iso(new Date());             // selected day

// every deadline + exam/summative date, grouped by day
const evMap = () => {
  const o = {}, add = (k, e) => (o[k] = o[k] || []).push(e);
  subjects.forEach(s => s.tasks.forEach(t => {
    const x = new Date(); x.setDate(x.getDate() + t.due);
    add(iso(x), {t:'t', n:`${s.ico} ${t.n}`, s:`${s.name} • Deadline • ${S(t)}`});
  }));
  Object.values(examDates).flat().forEach(([k, n, a, b]) => {
    for (let d = dObj(a), e = dObj(b || a); d <= e; d.setDate(d.getDate() + 1))
      add(iso(d), {t:'x', n, s: k == 'summ' ? 'Summative Test' : 'Exam'});
  });
  return o;
};
const calHTML = () => {
  const y = CM.getFullYear(), m = CM.getMonth(), first = new Date(y, m, 1).getDay(), n = new Date(y, m + 1, 0).getDate();
  const ev = evMap(), tk = iso(new Date());
  let cells = ['S','M','T','W','T','F','S'].map(d => `<span class="cw">${d}</span>`).join('') + '<span></span>'.repeat(first);
  for (let d = 1; d <= n; d++) {
    const k = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, e = ev[k] || [];
    cells += `<button class="cd ${k == tk ? 'today' : ''} ${k == CD ? 'sel' : ''}" onclick="calPick('${k}')">${d}<span class="dots">${
      e.some(x => x.t == 't') ? '<b></b>' : ''}${e.some(x => x.t == 'x') ? '<b class="x"></b>' : ''}</span></button>`;
  }
  const list = (ev[CD] || []).map(x => `<div class="row"><div>${x.n}<small>${x.s}</small></div></div>`).join('') || '<p class="empty">Nothing scheduled this day.</p>';
  return `<div class="hd"><button class="ibtn" onclick="calNav(-1)" aria-label="Previous month">‹</button>
    <b>${CM.toLocaleDateString('en-US', {month:'long', year:'numeric'})}</b>
    <button class="ibtn" onclick="calNav(1)" aria-label="Next month">›</button></div>
    <div class="cgrid">${cells}</div><div class="list" style="max-height:150px;margin-top:10px">${list}</div>`;
};
const calNav = d => { CM.setMonth(CM.getMonth() + d); $('#cal').innerHTML = calHTML(); };
const calPick = k => { CD = k; $('#cal').innerHTML = calHTML(); };

// adds the three new tabs under the announcements
// announcements: cat = 'admin' | 'teacher' | 'general', img = picture path/URL ('' = text only)
const ph = (e, a, b) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="800" height="360" fill="url(#g)"/><text x="400" y="230" font-size="150" text-anchor="middle">${e}</text></svg>`);
const tagName = {admin:'Admin', teacher:'Teacher', general:'General'};
const tagCls = {admin:'f', teacher:'a', general:'n'};
const announcements = [
  {cat:'admin', t:'Welcome to the New Term!', by:'Admin Office', d:'Today', img:ph('🎓', '#2563eb', '#1e40af'),
   x:'Classes for the 1st term are now ongoing. Please check your schedules and join your sections on time. We wish everyone a great and productive term!'},
  {cat:'admin', t:'Enrollment Records Update', by:'Admin Office', d:'2 days ago', img:'',
   x:'Students with incomplete enrollment records should visit the registrar before the end of the month to avoid any issues with their grades.'},
  {cat:'teacher', t:'Programming 4: Quiz Reminder', by:'Adam Sandler', d:'Yesterday', img:ph('💻', '#3b82f6', '#1e3a8a'),
   x:'The LMS Activity 2 quiz is due this week. Review your lessons on classes and inheritance before taking it, and ask me if anything is unclear.'},
  {cat:'teacher', t:'Mathematics: Bring Your Calculators', by:'Maria Santos', d:'3 days ago', img:'',
   x:'Please bring a scientific calculator for the unit quiz on functions. Sharing calculators will not be allowed during the quiz.'},
  {cat:'general', t:'Summative Test Schedule Posted', by:'Admin Office', d:'2 days ago', img:'',
   x:'The dates for the summative tests and term exams are now available. Tap the date on the schedule page to see them.'},
  {cat:'general', t:'Foundation Week Is Coming!', by:'Admin Office', d:'4 days ago', img:ph('🎉', '#60a5fa', '#1d4ed8'),
   x:'Get ready for games, performances and fun activities for everyone. Watch this space for the full program and the schedule of events.'}
];
const aList = cat => announcements.map((a, i) => [a, i]).filter(([a]) => a.cat == cat).map(([a, i]) =>
  `<div class="anc" onclick="openA(${i})">${a.img ? `<img src="${a.img}" alt="">` : '<span class="noimg">📄</span>'}
    <div><h4>${a.t}</h4><p>${a.x}</p><div class="ameta"><span class="chip ${tagCls[a.cat]}">${tagName[a.cat]}</span>${a.d}</div></div></div>`).join('')
  || '<p class="empty">No announcements yet.</p>';
const aPanel = (cat, ico) => `<section class="panel apanel"><h2>${ico} ${tagName[cat]}<span class="swipe">swipe ›</span></h2><div class="alist">${aList(cat)}</div></section>`;

// full announcement popup (text + image)
document.body.insertAdjacentHTML('beforeend', `<div class="modal" id="amodal" onclick="if(event.target===this)closeA()"><div class="mbox">
  <div class="mhd"><b>Announcement</b><button class="btn ghost" onclick="closeA()">✕</button></div><div class="mbody" id="amb"></div></div></div>`);
const closeA = () => $('#amodal').classList.remove('open');
const openA = i => {
  const a = announcements[i];
  $('#amb').innerHTML = `${a.img ? `<img class="aimg" src="${a.img}" alt="${a.t}">` : ''}<h2 class="atitle">${a.t}</h2>
    <div class="ameta"><span class="chip ${tagCls[a.cat]}">${tagName[a.cat]}</span>${a.by} • ${a.d}</div><p class="afull">${a.x}</p>`;
  $('#amodal').classList.add('open');
};
addEventListener('keydown', e => { if (e.key === 'Escape') closeA(); });
addEventListener('hashchange', closeA);

V.home = () => {
  const open = subjects.flatMap(s => s.tasks).filter(t => t.st !== 'done');
  const act = open.filter(t => t.due >= 0).length, soon = open.filter(t => t.due >= 0 && t.due <= 3).length;
  return `<div class="hlay">
    <aside class="panel hside"><h2>📅 Calendar</h2><div id="cal">${calHTML()}</div></aside>
    <div class="hmid">
      <section class="welcome"><h1>Welcome, Student! 👋</h1><p>Ready to tackle today's tasks?</p>
        <div class="wpills"><span>📋 ${act} active task${act == 1 ? '' : 's'}</span><span>⏰ ${soon} almost due</span></div></section>
      <div class="agrid">${aPanel('admin', '🛡️')}${aPanel('teacher', '👩‍🏫')}${aPanel('general', '📢')}</div>
    </div>
    <aside class="panel hside"><h2>📚 My Courses</h2><div class="list" style="max-height:none">${
      subjects.map(s => `<div class="row"><div>${s.ico} ${s.name}<small>${left(s)} task${left(s) == 1 ? '' : 's'} left</small></div>
        <button class="btn" onclick="location.hash='#subject/${s.id}'">Open</button></div>`).join('')}</div></aside></div>`;
};

/* ---------- THEME (dark mode, colors, font, background image) ---------- */
const BASE = {
  light:{'--bg':'#ffffff', '--card':'#ffffff', '--soft':'#eef3ff', '--line':'#dbe4fb', '--ink':'#14224d', '--blue':'#2563eb'},
  dark: {'--bg':'#0f1530', '--card':'#222c58', '--soft':'#182046', '--line':'#33407a', '--ink':'#e6eaff', '--blue':'#4b7bf5'}
};
const FONTS = {default:"'Segoe UI',system-ui,sans-serif", arial:"Arial,Helvetica,sans-serif", georgia:"Georgia,serif",
  verdana:"Verdana,Geneva,sans-serif", trebuchet:"'Trebuchet MS',sans-serif", courier:"'Courier New',monospace"};
const FNAMES = {default:'Default (Segoe UI)', arial:'Arial', georgia:'Georgia (serif)', verdana:'Verdana', trebuchet:'Trebuchet MS', courier:'Courier New (mono)'};
const DEF = {dark:false, bg:'', panel:'', font:'default', fc:'', img:''};

const applyTheme = (el, t) => {
  el.classList.toggle('dark', !!t.dark);
  const v = {...BASE[t.dark ? 'dark' : 'light']};
  if (t.bg) v['--bg'] = t.bg;
  if (t.panel) v['--soft'] = t.panel;
  if (t.fc) v['--ink'] = t.fc;
  v['--font'] = FONTS[t.font] || FONTS.default;
  v['--bgimg'] = t.img ? `url("${t.img}")` : 'none';
  for (const k in v) el.style.setProperty(k, v[k]);
};
let TH = {...DEF};
try { TH = {...DEF, ...JSON.parse(localStorage.getItem('acadex_theme') || '{}')}; } catch (e) {}
applyTheme(document.documentElement, TH);

// resize uploaded pictures so they stay small (sq = square crop for profile pictures)
const readImg = (file, max, sq, cb) => {
  const r = new FileReader();
  r.onload = () => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'), g = c.getContext('2d');
      if (sq) { const s = Math.min(im.width, im.height); c.width = c.height = max; g.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, max, max); }
      else { const k = Math.min(1, max / Math.max(im.width, im.height)); c.width = im.width * k; c.height = im.height * k; g.drawImage(im, 0, 0, c.width, c.height); }
      cb(c.toDataURL('image/jpeg', .8));
    };
    im.src = r.result;
  };
  r.readAsDataURL(file);
};

// draft (what the preview shows) vs saved (TH)
let DR = {...TH};
const syncCtl = () => {
  const q = id => $('#' + id);
  if (!q('c-dark')) return;
  const m = BASE[DR.dark ? 'dark' : 'light'];
  q('c-dark').checked = !!DR.dark;
  q('c-bg').value = DR.bg || m['--bg'];
  q('c-panel').value = DR.panel || m['--soft'];
  q('c-fc').value = DR.fc || m['--ink'];
  q('c-font').value = DR.font || 'default';
  q('c-img').textContent = DR.img ? 'Image added ✓' : 'No image';
};
const dr = (k, v) => {
  DR[k] = v;
  if (k == 'bg' && v) DR.dark = false;  // custom background color → dark mode off
  if (k == 'dark' && v) DR.bg = '';     // dark mode on → clear the custom background color
  applyTheme($('#pv'), DR); syncCtl();
};
const resetDR = () => { DR = {...DEF}; applyTheme($('#pv'), DR); syncCtl(); };
const saveTheme = () => {
  TH = {...DR}; applyTheme(document.documentElement, TH);
  try { localStorage.setItem('acadex_theme', JSON.stringify(TH)); toast('Saved ✅'); }
  catch (e) { toast('Saved, but the image is too big to keep after a refresh'); }
};
const pickBg = f => f && readImg(f, 1280, false, u => dr('img', u));

/* ---------- PROFILE ---------- */
const student = {name:'Student Name', section:'ITMAWD', year:'Grade 11', id:'2025-00123'};
const avSvg = $('#avatar').innerHTML;
let PIC = '';
try { PIC = localStorage.getItem('acadex_pic') || ''; } catch (e) {}
const setPic = u => {
  PIC = u; $('#avatar').innerHTML = u ? `<img src="${u}" alt="">` : avSvg;
  try { localStorage.setItem('acadex_pic', u); } catch (e) {}
};
setPic(PIC);
const pickPic = f => f && readImg(f, 256, true, u => { setPic(u); route(); toast('Profile picture updated ✅'); });
const courseHTML = () => [...terms].reverse().map(t =>
  `<h3 class="th">${t.label}<span class="chip ${t.cur ? 'a' : 'x'}">${t.cur ? 'Ongoing' : 'Completed'}</span></h3>${
    subjects.map(s => `<div class="row"><div>${s.ico} ${s.name}<small>Section ${student.section}</small></div>${
      t.cur ? `<button class="btn" onclick="location.hash='#subject/${s.id}'">Open</button>` : '<span class="chip x">Completed</span>'}</div>`).join('')}`).join('');

Object.assign(V, {
  profile: () => `<div class="page"><button class="btn ghost back" onclick="history.back()">← Back</button><div class="cols pcols">
    <div class="panel pcard">
      <div class="pav" onclick="$('#pf').click()" title="Change photo">${PIC ? `<img src="${PIC}" alt="">`
        : '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>'}<span class="pcam">📷</span></div>
      <input type="file" id="pf" accept="image/*" hidden onchange="pickPic(this.files[0])">
      <button class="btn ghost" onclick="$('#pf').click()">Change photo</button>
      <div class="list" style="max-height:none;margin-top:6px">
        <div class="row"><span>Name</span><b>${student.name}</b></div>
        <div class="row"><span>Section</span><b>${student.section}</b></div>
        <div class="row"><span>Year Level</span><b>${student.year}</b></div>
        <div class="row"><span>Student ID</span><b>${student.id}</b></div></div></div>
    <div class="panel"><h2>Enrolled Courses</h2><div class="list" style="max-height:520px">${courseHTML()}</div></div>
  </div></div>`,

  customize: () => {
    DR = {...TH};
    setTimeout(() => { applyTheme($('#pv'), DR); syncCtl(); }, 0);
    const opt = (t, s, ctl) => `<div class="opt"><div><b>${t}</b><small>${s}</small></div>${ctl}</div>`;
    return `<div class="page"><button class="btn ghost back" onclick="history.back()">← Back</button><div class="cgrid2">
      <div class="panel cprev"><h2>Live preview</h2><div class="pv" id="pv">
        <div class="welcome"><h1>Welcome, Student! 👋</h1></div>
        <div class="panel"><h2>📢 Announcements</h2>
          <div class="row"><div>Announcement title<small>Posted by Admin • Today</small></div><button class="btn">Open</button></div>
          <div class="row hidem" style="margin-top:8px"><div>Another announcement<small>Posted by Teacher • Yesterday</small></div></div></div></div></div>
      <div class="panel cset"><h2>Customize</h2>
        ${opt('🌙 Dark mode', 'Easier on the eyes at night', `<label class="sw"><input type="checkbox" id="c-dark" onchange="dr('dark',this.checked)"><span></span></label>`)}
        ${opt('Background color', 'Turns dark mode off', `<span class="cc"><input type="color" id="c-bg" oninput="dr('bg',this.value)"><button class="btn ghost" onclick="dr('bg','')">Reset</button></span>`)}
        ${opt('Tab color', 'Calendar, announcements, and all the squares', `<span class="cc"><input type="color" id="c-panel" oninput="dr('panel',this.value)"><button class="btn ghost" onclick="dr('panel','')">Reset</button></span>`)}
        ${opt('Font style', 'Pick how the text looks', `<select id="c-font" onchange="dr('font',this.value)">${Object.keys(FNAMES).map(k => `<option value="${k}">${FNAMES[k]}</option>`).join('')}</select>`)}
        ${opt('Font color', 'Color of the main text', `<span class="cc"><input type="color" id="c-fc" oninput="dr('fc',this.value)"><button class="btn ghost" onclick="dr('fc','')">Reset</button></span>`)}
        ${opt('Background image', '<span id="c-img">No image</span>', `<span class="cc"><label class="btn ghost" style="cursor:pointer">Upload<input type="file" accept="image/*" hidden onchange="pickBg(this.files[0])"></label><button class="btn ghost" onclick="dr('img','')">Remove</button></span>`)}
      </div>
      <div class="csave"><button class="btn ghost" onclick="resetDR()">Reset all</button><button class="btn" onclick="saveTheme()">Save</button></div>
    </div></div>`;
  }
});

// profile popup buttons (bottom-left avatar)
const pb = document.querySelectorAll('#pop button');
pb[0].onclick = () => location.hash = '#profile';
pb[1].onclick = () => location.hash = '#customize';

// Hide / Show button for the live preview (mobile)
const cf = V.customize;
V.customize = (...a) => cf(...a).replace('<h2>Live preview</h2>', '<h2>Live preview<button class="btn ghost ptog" onclick="togPrev(this)">Hide</button></h2>');
const togPrev = b => {
  const p = b.closest('.cprev');
  p.classList.toggle('min');
  b.textContent = p.classList.contains('min') ? 'Show' : 'Hide';
};

/* ---------- ROUTER ---------- */
function route() {
  const [v = 'home', a, b] = location.hash.slice(1).split('/');
  const page = V[v] ? v : 'home';
  $('#view').innerHTML = V[page](a, b);
  $('#view').scrollTop = 0;
  closeAll();
  $('#cabinet').classList.remove('open');
  // cabinet button turns into "Homepage" while you're inside its section
  const nav = (el, inside, ico, title, sub, hash) => {
    el.innerHTML = inside
      ? '<div class="ico">🏠</div><div><h3>Homepage</h3><p>Back to the start</p></div>'
      : `<div class="ico">${ico}</div><div><h3>${title}</h3><p>${sub}</p></div>`;
    el.onclick = () => location.hash = inside ? '#home' : hash;
  };
  nav($('#navTask'), ['tasks','subject','task','timer'].includes(page), '📝', 'Task Management', 'Assignments &amp; focus mode', '#tasks');
  nav(document.querySelectorAll('#cabinet .card')[1], ['schedule','classes','section','exams','examsec'].includes(page), '📅', 'Class &amp; Exam Schedules', "What's coming up", '#schedule');
  paint();
  nav(document.querySelectorAll('#cabinet .card')[2], page === 'teachers', '👩‍🏫', 'Teacher Availability', 'Find open slots', '#teachers');
  nav(document.querySelectorAll('#cabinet .card')[3], page === 'grades', '📊', 'Grades', 'Check your marks', '#grades');
}
addEventListener('hashchange', route);
route();



/*-----NUTS-----*/