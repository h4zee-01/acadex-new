/* ===== student-actions.js: real lessons, quiz taking and file hand-in (loads after student-dashboard.js) ===== */
(() => {
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const MAX_BYTES = 10 * 1024 * 1024;   // the server enforces the same 10 MB limit
  const OK_TYPES = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/plain',
    'application/zip', 'application/x-zip-compressed', 'image/png', 'image/jpeg', 'image/webp'];
  const back = '<button class="btn ghost back" onclick="history.back()">← Back</button>';
  const msgPage = m => `<div class="page">${back}<div class="panel"><p class="empty">${m}</p></div></div>`;
  let QZ = null;   // the quiz that is open right now

  /* ---------- subject page: real lessons ---------- */
  const lessonRows = s => (s.lessonItems || []).map((l, k) =>
    `<div class="row"><div>${l.title}${l.body ? `<small>${l.body}</small>` : ''}</div>
     <button class="btn ghost" onclick="openLesson('${s.id}',${k})">Open</button></div>`).join('') || '<p class="empty">No lessons yet.</p>';
  V.subject = id => {
    const s = sub(id) || subjects[0];
    if (!s) return msgPage('No subjects found for your section yet.');
    return `<div class="page">${back}<div class="cols">
      <div class="panel"><h2 style="font-size:1.4rem">${s.name}</h2><p>${s.desc}</p><div class="art">${s.ico}</div></div>
      <div class="panel"><h2>Assignments</h2><div class="list">${rows(s)}</div></div>
      <div class="panel"><h2>Lessons</h2><div class="list">${lessonRows(s)}</div></div></div></div>`;
  };
  window.openLesson = async (sid, k) => {
    const l = ((sub(sid) || {}).lessonItems || [])[k];
    if (!l) return;
    if (l.url) return void window.open(l.url, '_blank', 'noopener');
    if (!l.path) return toast('This lesson has no file yet');
    const w = window.open('', '_blank');   // opened first so the browser does not block it
    const {data, error} = await sb.storage.from('course-files').createSignedUrl(l.path, 300);
    if (error || !data) { if (w) w.close(); return toast('Could not open the file'); }
    if (w) { w.opener = null; w.location.href = data.signedUrl; }
  };

  /* ---------- assignment page ---------- */
  const resultHTML = t => {
    if (!t.grade && t.st !== 'done') return '';
    if (!t.grade || t.grade.score === null) return `<p><b>Score:</b> ${t.st === 'done' ? (t.mode == 'online' ? 'Pending review by your teacher' : 'Waiting to be graded') : '—'}</p>`;
    return `<p><b>Score:</b> ${t.grade.score} / ${t.points}</p>${t.grade.comment ? `<p><b>Teacher's comment:</b> ${t.grade.comment}</p>` : ''}`;
  };
  const actionHTML = (s, t, idx) => {
    if (t.mode === 'online') {
      if (t.st === 'done') return '<button class="btn" disabled>Submitted ✓</button>';
      if (t.over) return '<button class="btn" disabled>Deadline passed</button>';
      return `<button class="btn" onclick="location.hash='#quiz/${s.id}/${idx}'">Take quiz</button>`;
    }
    if (t.over) return `<button class="btn" disabled>${t.st === 'done' ? 'Submitted ✓ (deadline passed)' : 'Deadline passed'}</button>`;
    return `<div>${t.subm && t.subm.name ? `<p><small>Your file: <b>${t.subm.name}</b>. You can replace it until the deadline.</small></p>` : ''}
      <input type="file" id="tfile" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.zip,.png,.jpg,.jpeg,.webp">
      <p><small>Max 10 MB: PDF, Word, PowerPoint, Excel, text, ZIP or image.</small></p>
      <button class="btn" id="tsend" onclick="submitFileTask()">${t.st === 'done' ? 'Replace file' : 'Submit file'}</button></div>`;
  };
  V.task = (id, i) => {
    const s = sub(id) || subjects[0], t = s && (s.tasks[+i] || s.tasks[0]);
    if (!s || !t) return msgPage('No assignments here yet.');
    const idx = s.tasks.indexOf(t);
    T.ctx = {s:s.id, i:idx};
    return `<div class="page">${back}<div class="cols">
      <div class="panel"><h2 style="font-size:1.4rem">${s.name}</h2><div class="meta">
        <p><b>Assignment:</b> ${t.n}</p><p><b>Type:</b> ${t.type}</p><p><b>Date given:</b> ${fd(t.given)}</p>
        <p><b>Deadline:</b> ${fd(t.due)}</p><p><b>Status:</b> ${S(t)}</p><p><b>Points:</b> ${t.points}</p>${resultHTML(t)}</div>
        ${actionHTML(s, t, idx)}</div>
      <div class="panel"><h2>Description &amp; Instructions</h2><p>${t.desc}</p></div>
      <div><div class="panel"><h2>Remaining assignments</h2><div class="list">${rows(s, true)}</div></div>
        <div class="panel timer"><div class="hd"><b>Focus mode</b><button class="btn ghost" onclick="location.hash='#timer'">Open Timer</button></div>
          <div class="clock tv" style="font-size:2.6rem;margin:8px 0"></div><button class="btn go" onclick="toggle()"></button></div></div>
    </div></div>`;
  };

  /* ---------- file hand-in: upload to Storage, then save the record (the server re-checks everything) ---------- */
  window.submitFileTask = async () => {
    const s = sub(T.ctx.s), t = s.tasks[T.ctx.i], f = (document.getElementById('tfile') || {}).files?.[0], btn = document.getElementById('tsend');
    if (!f) return toast('Choose a file first 📎');
    if (f.size > MAX_BYTES) return toast('That file is over 10 MB. Please choose a smaller one.');
    if (!OK_TYPES.includes(f.type)) return toast('This file type is not allowed. Use PDF, Word, PowerPoint, Excel, text, ZIP or an image.');
    btn.disabled = true; btn.textContent = 'Uploading…';
    const path = `${SD.uid}/${t.id}/${Date.now()}-${f.name.replace(/[^A-Za-z0-9._-]/g, '_').slice(-80)}`;
    const up = await sb.storage.from('submissions').upload(path, f, {contentType:f.type, upsert:false});
    if (up.error) { btn.disabled = false; btn.textContent = 'Submit file'; return toast('Upload failed. ' + (t.over ? 'The deadline may have passed.' : 'Please try again.')); }
    const r = await sb.rpc('submit_file', {p_assignment:t.id, p_path:path, p_name:f.name.slice(0, 200)});
    if (r.error) { await sb.storage.from('submissions').remove([path]); btn.disabled = false; btn.textContent = 'Submit file'; return toast(r.error.message); }
    if (t.subm && t.subm.path) sb.storage.from('submissions').remove([t.subm.path]);   // tidy up the file being replaced
    t.st = 'done'; t.subm = {name:E(f.name), path}; toast('Assignment submitted ✅'); route();
  };

  /* ---------- online quiz ---------- */
  V.quiz = (id, i) => {
    const s = sub(id), t = s && s.tasks[+i];
    if (!s || !t || t.mode !== 'online') return msgPage('Quiz not found.');
    T.ctx = {s:s.id, i:+i};
    if (t.st === 'done') return msgPage('You already submitted this quiz.');
    if (t.over) return msgPage('The deadline for this quiz has passed.');
    setTimeout(() => loadQuiz(s, t, +i), 0);
    return `<div class="page">${back}<div class="panel" id="qz"><h2>${t.n}</h2><p class="empty">Loading questions…</p></div></div>`;
  };
  const loadQuiz = async (s, t, idx) => {
    const {data, error} = await sb.from('questions').select('id,pos,type,prompt,points,question_options(pos,label)').eq('assignment_id', t.id).order('pos');
    const box = document.getElementById('qz');
    if (!box) return;
    if (error || !data || !data.length) { box.innerHTML = `<h2>${t.n}</h2><p class="empty">${error ? 'Could not load the questions.' : 'This quiz has no questions yet.'}</p>`; return; }
    const qs = data.map(x => ({...x, options:[...(x.question_options || [])].sort((a, b) => a.pos - b.pos)}));
    if (t.shuffle) qs.forEach(x => x.options.sort(() => Math.random() - 0.5));
    QZ = {s, t, idx, qs};
    const total = qs.reduce((a, x) => a + Number(x.points), 0);
    box.innerHTML = `<h2>${t.n}</h2><p><small>${qs.length} question${qs.length == 1 ? '' : 's'} • ${total} points • one attempt only</small></p>` +
      qs.map((x, n) => `<div class="panel" style="margin-top:12px"><p><b>${n + 1}. ${E(x.prompt)}</b> <small>(${Number(x.points)} pt${x.points == 1 ? '' : 's'})</small></p>${
        x.type === 'mc'
          ? x.options.map(o => `<label class="row" style="cursor:pointer"><span><input type="radio" name="q${x.id}" value="${o.pos}"> ${E(o.label)}</span></label>`).join('')
          : `<textarea id="qa${x.id}" rows="3" maxlength="2000" style="width:100%" placeholder="Type your answer"></textarea>`}</div>`).join('') +
      '<button class="btn" id="qsend" style="margin-top:14px" onclick="submitQuiz()">Submit answers</button>';
  };
  window.submitQuiz = async () => {
    if (!QZ) return;
    const {s, t, idx, qs} = QZ, answers = [];
    qs.forEach(x => {
      if (x.type === 'mc') { const c = document.querySelector(`input[name="q${x.id}"]:checked`); if (c) answers.push({q:x.id, choice:+c.value}); }
      else { const v = (document.getElementById('qa' + x.id).value || '').trim(); if (v) answers.push({q:x.id, txt:v}); }
    });
    const msg = answers.length < qs.length ? `You answered ${answers.length} of ${qs.length} questions. Submit anyway? You only get one attempt.` : 'Submit your answers? You only get one attempt.';
    if (!confirm(msg)) return;
    const btn = document.getElementById('qsend'); btn.disabled = true; btn.textContent = 'Submitting…';
    const {data, error} = await sb.rpc('submit_online', {p_assignment:t.id, p_answers:answers});
    if (error) { btn.disabled = false; btn.textContent = 'Submit answers'; return toast(error.message); }
    const mcTotal = qs.filter(x => x.type === 'mc').reduce((a, x) => a + Number(x.points), 0);
    t.st = 'done'; t.subm = {name:'', path:''}; t.grade = {score:data.pending_review ? null : Number(data.mc_score), comment:''};
    QZ = null;
    const box = document.getElementById('qz');
    if (box) box.innerHTML = `<h2>Submitted ✅</h2><p>Multiple-choice score: <b>${Number(data.mc_score)} / ${mcTotal}</b></p>${
      data.pending_review ? '<p>Your short answers will be reviewed by your teacher. Your final score will appear on the assignment page once it is graded.</p>' : ''}
      <button class="btn" onclick="location.hash='#task/${s.id}/${idx}'">Back to assignment</button>`;
  };

  route();   // show the page again with the real views above
})();