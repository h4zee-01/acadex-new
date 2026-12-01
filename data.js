/* ===== data.js: shared school data (demo: saved in this browser; later: Supabase tables) ===== */
const DBKEY = 'acadex_db';

const seedStudents = () => {
  const FN = ['Juan', 'Maria', 'Jose', 'Ana', 'Mark', 'Liza', 'Paolo', 'Bea', 'Carlo', 'Nina', 'Miguel', 'Angela', 'Rafael', 'Katrina', 'Joshua', 'Daniela', 'Gabriel', 'Sofia', 'Nathan', 'Isabel'];
  const LN = ['Dela Cruz', 'Santos', 'Reyes', 'Garcia', 'Villanueva', 'Ramos', 'Mendoza', 'Torres', 'Flores', 'Aquino', 'Bautista', 'Castillo', 'Navarro', 'Lopez', 'Fernandez'];
  const counts = {itmawd:32, ict:30, stem:28, humss:30, abm:28}, out = [];
  Object.keys(counts).forEach((sid, si) => {
    for (let i = 0; i < counts[sid]; i++) out.push(sid == 'itmawd' && i == 0
      ? {id:'2025-00123', name:'Student Name', sec:sid, active:true}
      : {id:`2025-${String((si + 1) * 1000 + i + 1).padStart(5, '0')}`, name:`${FN[(i * 7 + si * 3) % FN.length]} ${LN[(i * 5 + si) % LN.length]}`, sec:sid, active:true});
  });
  return out;
};

const DEFAULT_DB = () => ({
  v:1,
  terms:[
    {id:'25-1', label:'SY 2025–2026 • 1st Term', finished:true},
    {id:'25-2', label:'SY 2025–2026 • 2nd Term', finished:true},
    {id:'26-1', label:'SY 2026–2027 • 1st Term', finished:false, cur:true}],
  release:{'25-1':true, '25-2':true, '26-1':false},       // are grades released for this term?
  periods:['7:00 AM to 8:30 AM', '8:30 AM to 10:00 AM', '10:00 AM to 11:30 AM', '1:00 PM to 2:30 PM'],
  examPeriods:{exam:['8:00 AM to 9:30 AM', '10:00 AM to 11:30 AM', '1:00 PM to 2:30 PM'], summ:['7:30 AM to 8:30 AM', '9:00 AM to 10:00 AM']},
  rooms:['101', '102', '115', '116', '117', '118', '201', '202', '203', '204', '205', '206', '210', '211', '212', '302', '303', '304', '305', '306', '402', '403', 'Lab 1', 'Lab 2', 'Lab 3', 'Gym'],
  sections:[
    {id:'itmawd', name:'ITMAWD', grade:11, ico:'💻', adviser:'T-2025-014', subjects:['Programming 6', 'Programming 5', 'English', 'Mathematics', 'Science', 'Physical Education']},
    {id:'ict',    name:'ICT',    grade:11, ico:'🖥️', adviser:'T-2025-007', subjects:['Computer Systems', 'Programming 5', 'English', 'Mathematics', 'Media Design', 'Physical Education']},
    {id:'stem',   name:'STEM',   grade:12, ico:'🔬', adviser:'T-2025-002', subjects:['Pre-Calculus', 'General Biology', 'English', 'General Chemistry', 'Physics', 'Computer Applications']},
    {id:'humss',  name:'HUMSS',  grade:11, ico:'📖', adviser:'', subjects:['Creative Writing', 'Philippine Politics', 'English', 'Mathematics', 'Disciplines & Ideas', 'Physical Education']},
    {id:'abm',    name:'ABM',    grade:12, ico:'📈', adviser:'', subjects:['Business Math', 'Fundamentals of ABM', 'English', 'Org & Management', 'Economics', 'Physical Education']}],
  teachers:[
    ['T-2025-014', 'Adam Sandler', 'ICT Department'], ['T-2025-002', 'Stephen Curry', 'Science Department'], ['T-2025-003', 'Gordon Ramsay', 'Humanities Department', 1],
    ['T-2025-004', 'Maria Santos', 'Mathematics Department'], ['T-2025-005', 'John Reyes', 'English Department'], ['T-2025-006', 'Ana Dela Cruz', 'Science Department'],
    ['T-2025-007', 'Mark Villanueva', 'ICT Department'], ['T-2025-008', 'Liza Ramos', 'Business Department', 1], ['T-2025-009', 'Paolo Aquino', 'ICT Department']
  ].map(([id, name, dept, absent]) => ({id, name, dept, absent:!!absent, active:true})),
  assigns:[   // [teacher, section, subject]: who teaches which subject in which section
    ['T-2025-014', 'itmawd', 'Programming 6'], ['T-2025-014', 'ict', 'Programming 5'], ['T-2025-014', 'stem', 'Computer Applications'],
    ['T-2025-007', 'itmawd', 'Programming 5'], ['T-2025-007', 'ict', 'Computer Systems'], ['T-2025-007', 'ict', 'Media Design'],
    ['T-2025-004', 'itmawd', 'Mathematics'], ['T-2025-004', 'ict', 'Mathematics'], ['T-2025-004', 'humss', 'Mathematics'], ['T-2025-004', 'abm', 'Business Math'],
    ['T-2025-005', 'itmawd', 'English'], ['T-2025-005', 'ict', 'English'], ['T-2025-005', 'stem', 'English'], ['T-2025-005', 'humss', 'English'], ['T-2025-005', 'abm', 'English'],
    ['T-2025-006', 'itmawd', 'Science'], ['T-2025-006', 'stem', 'General Biology'],
    ['T-2025-002', 'stem', 'Pre-Calculus'], ['T-2025-002', 'stem', 'Physics'], ['T-2025-002', 'itmawd', 'Physical Education'], ['T-2025-002', 'ict', 'Physical Education'], ['T-2025-002', 'humss', 'Physical Education'],
    ['T-2025-003', 'humss', 'Creative Writing'], ['T-2025-003', 'humss', 'Philippine Politics'],
    ['T-2025-008', 'abm', 'Fundamentals of ABM'], ['T-2025-008', 'abm', 'Economics'], ['T-2025-008', 'abm', 'Org & Management']
  ].map(([teacher, sec, subject]) => ({teacher, sec, subject})),
  students:seedStudents(),
  sched:[],   // class schedule slots (filled in the Schedules step)
  exams:[],   // proctor assignments (filled in the Schedules step)
  events:[    // [id, type (exam | summ | event | holiday), title, start, end, term]
    [1, 'summ', 'Summative Test 1', '2026-12-03', '', '26-1'], [2, 'summ', 'Summative Test 2', '2026-12-10', '', '26-1'], [3, 'exam', 'Term Exams', '2026-12-14', '2026-12-16', '26-1'],
    [4, 'event', 'Foundation Week', '2026-12-07', '2026-12-09', '26-1'], [5, 'holiday', 'Christmas Break', '2026-12-21', '2027-01-04', '26-1'],
    [6, 'summ', 'Summative Test 1', '2025-09-18', '', '25-1'], [7, 'summ', 'Summative Test 2', '2025-10-23', '', '25-1'], [8, 'exam', 'Term Exams', '2025-11-17', '2025-11-19', '25-1'],
    [9, 'summ', 'Summative Test 1', '2026-02-12', '', '25-2'], [10, 'summ', 'Summative Test 2', '2026-03-12', '', '25-2'], [11, 'exam', 'Term Exams', '2026-04-13', '2026-04-15', '25-2']
  ].map(([id, type, title, start, end, term]) => ({id, type, title, start, end, term, note:''})),
  audit:[]    // activity log: who changed what
});

let DB = null;
try { const d = JSON.parse(localStorage.getItem(DBKEY) || 'null'); if (d && d.v === 1) DB = d; } catch (e) {}
if (!DB) DB = DEFAULT_DB();
const saveDB = () => { try { localStorage.setItem(DBKEY, JSON.stringify(DB)); return true; } catch (e) { return false; } };
saveDB();

/* ----- helpers used by all dashboards ----- */
const tById = id => DB.teachers.find(t => t.id == id);
const tName = id => (tById(id) || {name:'—'}).name;
const secById = id => DB.sections.find(s => s.id == id);
const nStudents = sid => DB.students.filter(s => s.sec == sid && s.active !== false).length;
const tSections = tid => [...new Set(DB.assigns.filter(a => a.teacher == tid).map(a => a.sec))];   // section ids of a teacher
const advises = tid => DB.sections.filter(s => s.adviser == tid).map(s => s.id);                    // sections a teacher advises
const unassigned = () => DB.sections.flatMap(s => s.subjects.filter(sub => !DB.assigns.some(a => a.sec == s.id && a.subject == sub)).map(sub => ({sec:s, sub})));
const logA = what => {
  DB.audit.unshift({t:Date.now(), who:(typeof SESSION !== 'undefined' && SESSION) ? SESSION.name : 'Admin', what});
  DB.audit.length = Math.min(DB.audit.length, 200); saveDB();
};