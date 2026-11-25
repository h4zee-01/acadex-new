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
        <div class="panel"><h2>Activities</h2><div class="list">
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
const slotRows = (s, d) => `<table class="tbl"><thead><tr><th>Subject</th><th>Room</th><th>Time</th></tr></thead><tbody>${
  times.map((t, k) => {
    const i = (days.indexOf(d) * 3 + k) % s.subj.length;
    return `<tr><td data-l="Subject"><b>${s.subj[i]}</b></td><td data-l="Room">${rooms[s.id][i]}</td><td data-l="Time">${t}</td></tr>`;
  }).join('')}</tbody></table>`;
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
const exRows = (s, d, k) => `<table class="tbl"><thead><tr><th>Subject</th><th>Room</th><th>Time</th></tr></thead><tbody>${
  examT[k].map((t, i) => {
    const j = (days.indexOf(d) * 2 + i + (k == 'summ' ? 3 : 0)) % s.subj.length;
    return `<tr><td data-l="Subject"><b>${s.subj[j]}</b></td><td data-l="Room">${rooms[s.id][j]}</td><td data-l="Time">${t}</td></tr>`;
  }).join('')}</tbody></table>`;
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
}
addEventListener('hashchange', route);
route();

