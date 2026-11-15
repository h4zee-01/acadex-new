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
        <div class="panel"><h2>Go do your activities</h2><div class="list">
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

  /* ---------- ROUTER ---------- */
  function route() {
    const [v = 'home', a, b] = location.hash.slice(1).split('/');
    const page = V[v] ? v : 'home';
    $('#view').innerHTML = V[page](a, b);
    $('#view').scrollTop = 0;
    closeAll();
    $('#cabinet').classList.remove('open');
    const home = page === 'home';
    $('#navTask').innerHTML = home
      ? '<div class="ico">📝</div><div><h3>Task Management</h3><p>Assignments &amp; focus mode</p></div>'
      : '<div class="ico">🏠</div><div><h3>Homepage</h3><p>Back to the start</p></div>';
    $('#navTask').onclick = () => location.hash = home ? '#tasks' : '#home';
    paint();
  }
  addEventListener('hashchange', route);
  route();