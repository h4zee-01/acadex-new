/* ===== student-data.js: loads this student's data from Supabase into the shapes the page already uses =====
   No sample data lives here: everything comes from the database (RLS decides what this student may see).
   Rule: text inside SD.subjects is already HTML-escaped, so the page can insert it directly. */
(() => {
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const BR = s => E(s).replace(/\r?\n/g, '<br>');
  const ICO = [[/program|computer/i, '💻'], [/math/i, '📐'], [/creative writing/i, '✍️'], [/english|literature/i, '📚'],
    [/bio|chem|physic|science/i, '🔬'], [/physical/i, '🏃'], [/media|design/i, '🎨'], [/politic|discipline|social/i, '🏛️'],
    [/econom|business|abm|org|account/i, '📈']];
  const icoOf = n => (ICO.find(([r]) => r.test(n)) || [0, '📘'])[1];
  const q = async (label, p) => { const {data, error} = await p; if (error) throw new Error(`${label}: ${error.message}`); return data || []; };
  const day0 = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const dayDiff = d => Math.round((day0(d) - day0(new Date())) / 864e5);
  const rel = ts => { const n = -dayDiff(ts); return n <= 0 ? 'Today' : n == 1 ? 'Yesterday' : n < 7 ? `${n} days ago`
    : new Date(ts).toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'}); };

  const pageReady = () => { try { return !!(DB && student && announcements && V && route); } catch (e) { return false; } };   // false while data.js / common.js are still loading
  const waitForPage = async () => {
    for (let i = 0; i < 200 && !pageReady(); i++) await new Promise(r => setTimeout(r, 50));
    if (!pageReady()) throw new Error('data.js or common.js did not load. Check the script tags in student-dashboard.html.');
  };

  window.loadStudentData = async () => {
    const {data:{user}} = await sb.auth.getUser();
    if (!user) throw new Error('Not logged in');
    const uid = user.id;

    const [me, det, terms, periods, rooms, sections, subs, tas, tchs, tdet, sched, exams, events, asg, lessons, subm, grades, anns] = await Promise.all([
      q('profile', sb.from('profiles').select('login_id,first_name,last_name').eq('id', uid)),
      q('student details', sb.from('student_details').select('section_id,first_term_id').eq('profile_id', uid)),
      q('terms', sb.from('terms').select('id,label,sort_order,finished,is_current,grades_released').order('sort_order')),
      q('periods', sb.from('periods').select('kind,slot,label').order('slot')),
      q('rooms', sb.from('rooms').select('name').order('name')),
      q('sections', sb.from('sections').select('id,name,grade,ico,adviser_id').order('grade').order('name')),
      q('section subjects', sb.from('section_subjects').select('id,section_id,name').order('id')),
      q('teaching assignments', sb.from('teaching_assignments').select('section_subject_id,teacher_id')),
      q('teachers', sb.from('profiles').select('id,login_id,first_name,last_name,active').eq('role', 'teacher')),
      q('teacher details', sb.from('teacher_details').select('profile_id,dept,absent')),
      q('class schedule', sb.from('class_schedule').select('section_id,day,slot,section_subject_id,room')),
      q('exam schedule', sb.from('exam_schedule').select('kind,section_id,day,slot,section_subject_id,room,proctor_id')),
      q('events', sb.from('events').select('id,type,title,start_date,end_date,term_id,note').order('start_date')),
      q('assignments', sb.from('assignments').select('id,section_subject_id,term_id,title,kind,instructions,due_at,points,mode,shuffle_answers,created_at').order('due_at')),
      q('lessons', sb.from('lessons').select('id,section_subject_id,term_id,title,body,kind,file_path,file_name,link_url,video_url').order('created_at')),
      q('submissions', sb.from('submissions').select('assignment_id,submitted_at,file_path,file_name').eq('student_id', uid)),
      q('grades', sb.from('grades').select('assignment_id,score,mc_score,comment').eq('student_id', uid)),
      q('announcements', sb.from('announcements').select('cat,title,body,img_url,author_name,created_at').order('created_at', {ascending:false}))
    ]);

    const P = me[0], D = det[0];
    if (!P) throw new Error('Profile not found');
    const full = `${P.first_name} ${P.last_name}`;
    const tLogin = {}, tFull = {}, subName = {}, subSec = {}, teacherOfSS = {};
    tchs.forEach(t => { tLogin[t.id] = t.login_id; tFull[t.id] = `${t.first_name} ${t.last_name}`; });
    subs.forEach(s => { subName[s.id] = s.name; subSec[s.id] = s.section_id; });
    tas.forEach(a => { teacherOfSS[a.section_subject_id] = a.teacher_id; });
    const mySec = sections.find(s => D && s.id == D.section_id);
    const cur = terms.find(t => t.is_current) || terms[terms.length - 1];

    // the shared school data the page already reads (same shape as data.js); it is never saved to the browser
    DB = {
      v:1, seeded2:true, audit:[],
      terms: terms.map(t => ({id:t.id, label:t.label, finished:t.finished, cur:t.is_current})),
      release: Object.fromEntries(terms.map(t => [t.id, !!t.grades_released])),
      periods: periods.filter(p => p.kind == 'class').map(p => p.label),
      examPeriods: {exam: periods.filter(p => p.kind == 'exam').map(p => p.label), summ: periods.filter(p => p.kind == 'summ').map(p => p.label)},
      rooms: rooms.map(r => r.name),
      sections: sections.map(s => ({id:s.id, name:s.name, grade:s.grade, ico:s.ico, adviser:tLogin[s.adviser_id] || '',
        subjects: subs.filter(x => x.section_id == s.id).map(x => x.name)})),
      teachers: tchs.map(t => { const d = tdet.find(x => x.profile_id == t.id);
        return {id:t.login_id, name:`${t.first_name} ${t.last_name}`, dept:(d && d.dept) || '', absent:!!(d && d.absent), active:t.active}; }),
      assigns: tas.map(a => ({teacher:tLogin[a.teacher_id] || '', sec:subSec[a.section_subject_id], subject:subName[a.section_subject_id]})),
      students: [{id:E(P.login_id), name:E(full), sec:D ? D.section_id : '', active:true}],
      sched: sched.map(e => ({sec:e.section_id, day:e.day, slot:e.slot, subject:subName[e.section_subject_id], room:e.room || ''})),
      exams: exams.map(x => ({kind:x.kind, sec:x.section_id, day:x.day, slot:x.slot, subject:subName[x.section_subject_id] || '', room:x.room || '', proctor:tLogin[x.proctor_id] || ''})),
      events: events.map(e => ({id:e.id, type:e.type, title:e.title, start:e.start_date, end:e.end_date || '', term:e.term_id, note:e.note || ''}))
    };

    Object.assign(student, {name:E(full), id:E(P.login_id), section:mySec ? E(mySec.name) : '—', year:mySec ? 'Grade ' + mySec.grade : '—'});

    // assignments → the task shape the page uses (due / given = days from today)
    const mkTask = a => {
      const s = subm.find(x => x.assignment_id == a.id), g = grades.find(x => x.assignment_id == a.id);
      const over = !!a.due_at && new Date(a.due_at) < new Date();
      let due = a.due_at ? dayDiff(a.due_at) : 30;
      if (over && due >= 0) due = -1;
      return {
        id:a.id, n:E(a.title), type:E(a.kind), due, given:dayDiff(a.created_at), over, term:a.term_id, mode:a.mode,
        points:Number(a.points), shuffle:!!a.shuffle_answers, st:s ? 'done' : 'active',
        desc:a.instructions ? BR(a.instructions) : 'Read the instructions carefully, answer all items, and submit before the deadline.',
        subm:s ? {name:E(s.file_name || ''), path:s.file_path || ''} : null,
        grade:g ? {score:g.score === null ? null : Number(g.score), comment:E(g.comment || '')} : null
      };
    };
    const lessonOf = l => {
      const body = String(l.body || '');
      return {title:E(l.title), body:E(body.length > 140 ? body.slice(0, 140) + '…' : body),
        url:l.kind == 'video' ? l.video_url : l.kind == 'link' ? l.link_url : '', path:l.kind == 'file' ? (l.file_path || '') : ''};
    };
    const SUBJECTS = (D ? subs.filter(x => x.section_id == D.section_id) : []).map(ss => {
      const all = asg.filter(a => a.section_subject_id == ss.id).map(mkTask).sort((a, b) => a.due - b.due);
      const items = lessons.filter(l => l.section_subject_id == ss.id).map(lessonOf);
      const teacher = tFull[teacherOfSS[ss.id]];
      return {id:String(ss.id), name:E(ss.name), ico:icoOf(ss.name), desc:E(teacher ? `Taught by ${teacher}.` : 'No teacher assigned yet.'),
        lessons:items.map(l => l.title), lessonItems:items, tasks:all.filter(k => cur && k.term == cur.id), all};
    });

    // announcements (the page already renders this list)
    announcements.splice(0, announcements.length, ...anns.map(a => ({cat:a.cat, t:E(a.title), x:BR(a.body), by:E(a.author_name), d:rel(a.created_at),
      img:/^https:\/\//.test(a.img_url || '') ? E(a.img_url) : ''})));

    window.SD = {uid, subjects:SUBJECTS};
  };

  // start: load the data, then run the dashboard
  const addScript = src => new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Could not load ' + src));
    document.body.appendChild(s);
  });
  const showError = e => {
    console.error('STUDENT DATA ERROR:', e);
    const v = document.getElementById('view');
    if (v) v.innerHTML = '<div class="page"><div class="panel"><h2>We could not load your data</h2><p>' + E(e && e.message || e) +
      '</p><p><small>Please send this message to the ACADEX developer.</small></p><button class="btn" onclick="location.reload()">Try again</button></div></div>';
    document.body.hidden = false;
  };
  if (window.__studentBoot) return;
  window.__studentBoot = true;
  (async () => {
    try {
      await waitForPage();
      if ([...document.scripts].some(t => /student-dashboard\.js/.test(t.getAttribute('src') || '')))
        throw new Error('student-dashboard.html still has its own <script src="student-dashboard.js"> line. Remove it: student-data.js starts the dashboard by itself.');
      await window.loadStudentData();
      await addScript('student-dashboard.js');
      await addScript('student-actions.js');
    } catch (e) { showError(e); }
  })();
})();