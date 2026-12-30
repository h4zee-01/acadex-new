/* ===== login-page.js: Supabase login ===== */
const $ = s => document.querySelector(s);
const HOME = {student:'student-dashboard.html', teacher:'teacher-dashboard.html', admin:'admin-dashboard.html'};
const ROLES = {
  student:{label:'Student ID or email', sub:'Sign in to your student dashboard'},
  teacher:{label:'Employee ID or email', sub:'Sign in to your teacher dashboard'},
  admin:  {label:'Admin username or email', sub:'Sign in to the admin dashboard'}
};
let role = 'student', fails = 0, lockUntil = 0;

const toast = m => {
  const e = $('#toast'); e.textContent = m; e.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 3000);
};
const fail = m => { $('#lerr').textContent = '⚠️ ' + m; };
const go = r => location.replace(HOME[r]);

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

// An email stays as typed; an ID becomes id@acadex.local (how tester accounts are named)
const toEmail = v => v.includes('@') ? v : `${v}@acadex.local`;

// Small local cache so the pages still being migrated keep working; real security is Supabase + RLS
const cacheSession = (p, remember) => localStorage.setItem('acadex_session', JSON.stringify({
  role:p.role, id:p.login_id, name:`${p.first_name} ${p.last_name}`,
  exp:Date.now() + (remember ? 7 * 864e5 : 8 * 36e5)}));

$('#lf').noValidate = true;
$('#lf').addEventListener('submit', async e => {
  e.preventDefault();
  if (Date.now() < lockUntil) return fail(`Too many tries. Please wait ${Math.ceil((lockUntil - Date.now()) / 1000)} seconds.`);
  const id = $('#lid').value.trim().toLowerCase(), pw = $('#lpw').value;
  if (!id || !pw) return fail('Please enter your ID/email and password.');
  const btn = $('.lgbtn'); btn.disabled = true;
  try {
    // 1) Supabase checks the password (we never see or store it)
    const {data, error} = await sb.auth.signInWithPassword({email:toEmail(id), password:pw});
    if (error) throw error;
    // 2) the REAL role comes from the database, never from the tab
    const {data:p, error:pe} = await sb.from('profiles')
      .select('login_id,role,first_name,last_name,active').eq('id', data.user.id).single();
    if (pe || !p) throw new Error('no profile');
    if (!p.active) { await sb.auth.signOut(); return fail('This account is inactive. Please contact your school admin.'); }
    if (p.role !== role) throw new Error('wrong tab');
    fails = 0; cacheSession(p, $('#lrm').checked); go(p.role);
  } catch (err) {
    console.error('LOGIN ERROR:', err);
    await sb.auth.signOut();
    await sb.auth.signOut();
    if (++fails >= 5) { fails = 0; lockUntil = Date.now() + 30000; }
    fail('Incorrect ID/email, password, or account type. Please check and try again.');
  } finally { btn.disabled = false; }
});

// already logged in? skip the login page
(async () => {
  const {data:{session}} = await sb.auth.getSession();
  let c = null; try { c = JSON.parse(localStorage.getItem('acadex_session') || 'null'); } catch (e) {}
  if (session && c && c.exp > Date.now()) { setRole(c.role); go(c.role); }
})();