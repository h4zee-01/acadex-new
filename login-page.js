/* ===== login.js: DEMO login (the real login will use Supabase) ===== */
const $ = s => document.querySelector(s);
const HOME = {student:'student-dashboard.html', teacher:'teacher-dashboard.html', admin:'admin-dashboard.html'};
const ADMIN_READY = true;   // set to true once admin.html exists
const ROLES = {
  student:{label:'Student ID or email', sub:'Sign in to your student dashboard'},
  teacher:{label:'Employee ID or email', sub:'Sign in to your teacher dashboard'},
  admin:  {label:'Admin username or email', sub:'Sign in to the admin dashboard'}
};
// DEMO accounts: in the real site these live in Supabase, never in the page code!
const DEMO = [
  {role:'student', id:'2025-00123', email:'student@acadex.test', pw:'student123', name:'Student Name'},
  {role:'teacher', id:'T-2025-014', email:'teacher@acadex.test', pw:'teacher123', name:'Adam Sandler'},
  {role:'admin',   id:'admin',      email:'admin@acadex.test',   pw:'admin123',   name:'Admin'}
];
let role = 'student', fails = 0, lockUntil = 0;

const toast = m => {
  const e = $('#toast'); e.textContent = m; e.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 3000);
};
const getSession = () => {
  try { const s = JSON.parse(localStorage.getItem('acadex_session') || 'null'); return s && s.exp > Date.now() ? s : null; } catch (e) { return null; }
};
const go = r => {
  if (r == 'admin' && !ADMIN_READY) return toast('Welcome, admin! The admin dashboard is coming soon 🚧');
  location.replace(HOME[r]);
};
const fail = m => { $('#lerr').textContent = '⚠️ ' + m; };

const setRole = r => {
  role = r;
  document.querySelectorAll('#rt .tab').forEach(b => b.classList.toggle('on', b.dataset.r == r));
  $('#llab').textContent = ROLES[r].label; $('#lsub').textContent = ROLES[r].sub; $('#lerr').textContent = '';
};
document.querySelectorAll('#rt .tab').forEach(b => b.onclick = () => setRole(b.dataset.r));

$('#lshow').onclick = () => {
  const p = $('#lpw'), show = p.type == 'password';
  p.type = show ? 'text' : 'password'; $('#lshow').textContent = show ? 'Hide' : 'Show';
};

// 🔒 SECURITY START (login check) -----------------------------------------
// To turn security back ON: delete the DEV BYPASS block at the bottom, then delete the lines that say /* and */ around this part.
/*
$('#lf').addEventListener('submit', e => {
  e.preventDefault();
  if (Date.now() < lockUntil) return fail(`Too many tries. Please wait ${Math.ceil((lockUntil - Date.now()) / 1000)} seconds.`);
  const id = $('#lid').value.trim().toLowerCase(), pw = $('#lpw').value;
  // 1) find the account by its credentials
  const acc = DEMO.find(a => (a.id.toLowerCase() == id || a.email == id) && a.pw == pw);
  // 2) the account's REAL role must match the tab. The tab alone never gives access.
  if (!acc || acc.role != role) {
    if (++fails >= 5) { fails = 0; lockUntil = Date.now() + 30000; }
    return fail('Incorrect ID/email, password, or account type. Please check and try again.');
  }
  fails = 0;
  localStorage.setItem('acadex_session', JSON.stringify({role:acc.role, id:acc.id, name:acc.name, exp:Date.now() + ($('#lrm').checked ? 7 * 864e5 : 8 * 36e5)}));
  go(acc.role);
});
*/
// 🔒 SECURITY END ---------------------------------------------------------

// 🔒 SECURITY START (auto-redirect when already logged in) ----------------
/*
const s = getSession();
if (s) { setRole(s.role); go(s.role); }
*/
// 🔒 SECURITY END ---------------------------------------------------------

// ⚠️ DEV BYPASS START: any click on "Log in" opens the dashboard of the tab you picked. DELETE THIS WHOLE BLOCK when security is back.
$('#lf').noValidate = true;   // lets you click Log in even with empty fields
$('#lf').addEventListener('submit', e => {
  e.preventDefault();
  localStorage.setItem('acadex_session', JSON.stringify({role, id:'dev', name:'Dev User', exp:Date.now() + 8 * 36e5}));
  go(role);
});
// ⚠️ DEV BYPASS END