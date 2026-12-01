/* ===== admin-dashboard.js (data.js and common.js must load first) ===== */
const ME = {idLabel:'Admin ID', id:'A-001', name:'Admin', dept:'School Administration'};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const dObj = s => new Date(s + 'T00:00:00');
const MAXSEC = 4;   // teachers with more sections than this get an "overloaded" warning (ask your teacher for the real limit)
const EVN = {exam:'Exam', summ:'Summative Test', event:'School event', holiday:'Holiday'};

GUIDES = [
  ['🏠', 'How do I move around the website?', ['Tap the small arrow button on the right edge to open the navigation cabinet.', 'Pick a page: Teacher Assignments, School Overview, Schedules, Teacher Availability, Events or Accounts.', 'Tap Homepage in the cabinet (or the ACADEX logo) to go back home.']],
  ['📢', 'How do I post or edit an announcement?', ['On the homepage, tap + New in the Admin or General tab.', 'Choose where to post it, write a title and a message, and add a picture if you want (you can crop it).', 'Tap Post. To change it later, tap the ✏️ on your announcement, then Save or Delete. Teacher announcements are read-only for you.']],
  ['🎨', 'How do I customize the website?', ['Tap your profile picture (bottom left) and choose Customize Website.', 'Pick a theme or change the colors, font and background image.', 'Watch the live preview, then press Save.']],
  ['👤', 'How do I change my profile picture?', ['Tap your profile picture (bottom left) and choose Profile.', 'Tap the picture or Change photo, then pick an image.', 'Drag and zoom to crop it, then tap Crop & use.']]
];

// calendar: every event and exam date from the shared data
evMap = () => {
  const o = {};
  DB.events.forEach(ev => {
    for (let d = dObj(ev.start), e = dObj(ev.end || ev.start); d <= e; d.setDate(d.getDate() + 1))
      (o[iso(d)] = o[iso(d)] || []).push({t:ev.type == 'exam' || ev.type == 'summ' ? 'x' : 't', n:ev.title, s:EVN[ev.type]});
  });
  return o;
};

/* ---------- ANNOUNCEMENTS: the admin manages the Admin and General tabs ---------- */
let EA = -1, EI = '';   // EA = index being edited (-1 = new), EI = image data
document.body.insertAdjacentHTML('beforeend', `<div class="modal" id="emodal" onclick="if(event.target===this)closeE()"><div class="mbox">
  <div class="mhd"><b id="e-h">New announcement</b><button class="btn ghost" onclick="closeE()">✕</button></div>
  <div class="mbody" style="display:flex;flex-direction:column;gap:10px;padding-top:12px">
    <label class="lgf">Post to<select class="search" id="e-c"><option value="admin">Admin announcements</option><option value="general">General announcements</option></select></label>
    <input class="search" id="e-t" placeholder="Title" maxlength="80">
    <textarea class="search" id="e-x" rows="5" placeholder="Write your announcement…" style="resize:vertical"></textarea>
    <img id="e-prev" class="aimg" alt="" style="display:none;margin:0">
    <div class="cc"><label class="btn ghost" style="cursor:pointer">🖼️ Add / change image<input type="file" accept="image/*" hidden onchange="pickAnnImg(this.files[0])"></label>
      <button class="btn ghost" onclick="rmImg()">Remove image</button></div>
    <div class="ctrl" style="margin:6px 0"><button class="btn ghost" id="e-del" onclick="delAnn()">🗑️ Delete</button>
      <button class="btn ghost" onclick="closeE()">Cancel</button><button class="btn" id="e-save" onclick="saveAnn()">Post</button></div>
  </div></div></div>`);
$('#cmodal').style.zIndex = 55;   // the crop window must open above this editor

const annPrev = () => { const p = $('#e-prev'); p.src = EI; p.style.display = EI ? 'block' : 'none'; };
const rmImg = () => { EI = ''; annPrev(); };
const pickAnnImg = f => openCrop(f, {ratio:16 / 9, out:960, cb:u => { EI = u; annPrev(); }});
const closeE = () => $('#emodal').classList.remove('open');
const editAnn = (i, cat) => {
  EA = i;
  const a = i < 0 ? {cat:cat || 'admin', t:'', x:'', img:''} : announcements[i];
  $('#e-c').value = a.cat; $('#e-t').value = a.t; $('#e-x').value = a.x; EI = a.img || ''; annPrev();
  $('#e-h').textContent = i < 0 ? 'New announcement' : 'Edit announcement';
  $('#e-save').textContent = i < 0 ? 'Post' : 'Save';
  $('#e-del').style.display = i < 0 ? 'none' : '';
  $('#emodal').classList.add('open');
};
const saveMine = () => {
  try { localStorage.setItem('acadex_ann_admin', JSON.stringify(announcements.filter(a => a.adm))); return true; } catch (e) { return false; }
};
const saveAnn = () => {
  const c = $('#e-c').value, t = $('#e-t').value.trim(), x = $('#e-x').value.trim();
  if (!t || !x) return toast('Please add a title and a message ✍️');
  const d = new Date().toLocaleDateString('en-US', {month:'short', day:'numeric'});
  if (EA < 0) { announcements.unshift({adm:true, cat:c, t, x, by:ME.name, d, img:EI}); logA(`Posted a ${tagName[c]} announcement: ${t}`); }
  else { Object.assign(announcements[EA], {cat:c, t, x, img:EI}); logA(`Edited an announcement: ${t}`); }
  const ok = saveMine(); closeE(); route();
  toast(ok ? 'Announcement saved ✅' : 'Saved, but the image is too big to keep after a refresh');
};
const delAnn = () => {
  if (!confirm('Delete this announcement?')) return;
  logA('Deleted an announcement: ' + announcements[EA].t);
  announcements.splice(EA, 1); saveMine(); closeE(); route(); toast('Announcement deleted 🗑️');
};
addEventListener('keydown', e => { if (e.key === 'Escape') closeE(); });

// Admin and General tabs (with + New and ✏️ on your own posts)
const mList = cat => announcements.map((a, i) => [a, i]).filter(([a]) => a.cat == cat).map(([a, i]) =>
  `<div class="anc" onclick="openA(${i})">${a.img ? `<img src="${a.img}" alt="">` : '<span class="noimg">📄</span>'}
    <div><h4>${esc(a.t)}</h4><p>${esc(a.x)}</p><div class="ameta"><span class="chip ${tagCls[a.cat]}">${tagName[a.cat]}</span>${a.d}${a.adm ? ' • You' : ''}</div></div>
    ${a.adm ? `<button class="btn ghost" style="padding:6px 10px;margin-left:auto;flex-shrink:0" onclick="event.stopPropagation();editAnn(${i})" aria-label="Edit">✏️</button>` : ''}</div>`).join('')
  || '<p class="empty">No announcements yet.</p>';
const mPanel = (cat, ico) => `<section class="panel apanel"><h2>${ico} ${tagName[cat]}<button class="btn" style="margin-left:auto;padding:4px 12px;font-size:.75rem" onclick="editAnn(-1,'${cat}')">+ New</button></h2><div class="alist">${mList(cat)}</div></section>`;

/* ---------- NEEDS ATTENTION (replaces "My Courses") ---------- */
const needs = () => {
  const out = [], pl = n => n == 1 ? '' : 's', un = unassigned();
  if (un.length) out.push(['📚', `${un.length} subject${pl(un.length)} without a teacher`, un.slice(0, 3).map(u => `${u.sec.name} • ${u.sub}`).join(', ') + (un.length > 3 ? '…' : ''), 'assign']);
  const noAdv = DB.sections.filter(s => !s.adviser);
  if (noAdv.length) out.push(['🎓', `${noAdv.length} section${pl(noAdv.length)} without an adviser`, noAdv.map(s => s.name).join(', '), 'assign']);
  const idle = DB.teachers.filter(t => t.active !== false && !tSections(t.id).length);
  if (idle.length) out.push(['🧑‍🏫', `${idle.length} teacher${pl(idle.length)} without sections`, idle.map(t => t.name).join(', '), 'assign']);
  const over = DB.teachers.filter(t => tSections(t.id).length > MAXSEC);
  if (over.length) out.push(['📈', `${over.length} teacher${pl(over.length)} with more than ${MAXSEC} sections`, over.map(t => `${t.name} (${tSections(t.id).length})`).join(', '), 'assign']);
  const abs = DB.teachers.filter(t => t.absent);
  if (abs.length) out.push(['🤒', `${abs.length} teacher${pl(abs.length)} absent today`, abs.map(t => t.name).join(', '), 'avail']);
  return out;
};
const needsHTML = () => needs().map(([ico, t, s, pg]) =>
  `<div class="row clk" onclick="location.hash='#${pg}'"><div>${ico} ${t}<small>${esc(s)}</small></div><span class="chip n">View</span></div>`).join('') || '<p class="empty">Everything looks good 🎉</p>';

/* ---------- PAGES ---------- */
V.home = () => `<div class="hlay">
  <aside class="panel hside"><h2>📅 Calendar</h2><div id="cal">${calHTML()}</div></aside>
  <div class="hmid">
    <section class="welcome"><h1>Welcome, Admin! 👋</h1><p>Here is your school at a glance.</p>
      <div class="wpills"><span>🏫 ${DB.sections.length} sections</span><span>🧑‍🏫 ${DB.teachers.length} teachers</span><span>👩‍🎓 ${DB.students.length} students</span></div></section>
    <div class="agrid">${mPanel('admin', '🛡️')}${aPanel('teacher', '👩‍🏫')}${mPanel('general', '📢')}</div>
  </div>
  <aside class="panel hside"><h2>⚠️ Needs Attention</h2>
    <div class="cc" style="flex-wrap:wrap;margin-bottom:12px"><button class="btn" onclick="editAnn(-1,'admin')">+ Announcement</button>
      <button class="btn ghost" onclick="location.hash='#events'">+ Event</button><button class="btn ghost" onclick="location.hash='#assign'">Assign teacher</button></div>
    <div class="list" style="max-height:none">${needsHTML()}</div></aside></div>`;

const NAV = [['assign', '🧑‍🏫', 'Teacher Assignments', 'Sections, teachers &amp; subjects'], ['overview', '🏫', 'School Overview', 'Numbers, terms &amp; activity'],
  ['schedule', '📅', 'Schedules', 'Classes, proctors &amp; vacancies'], ['avail', '👩‍🏫', 'Teacher Availability', 'Who is in, out or absent'],
  ['events', '🗓️', 'Events', 'Exam dates &amp; school events'], ['accounts', '👥', 'Accounts', 'Students &amp; teachers']];

V.profile = () => `<div class="page"><button class="btn ghost back" onclick="history.back()">← Back</button><div class="cols pcols">
  <div class="panel pcard">
    <div class="pav" onclick="$('#pf').click()" title="Change photo">${PIC ? `<img src="${PIC}" alt="">`
      : '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>'}<span class="pcam">📷</span></div>
    <input type="file" id="pf" accept="image/*" hidden onchange="pickPic(this.files[0])">
    <button class="btn ghost" onclick="$('#pf').click()">Change photo</button>
    <div class="list" style="max-height:none;margin-top:6px">
      <div class="row"><span>Name</span><b>${esc(ME.name)}</b></div>
      <div class="row"><span>Role</span><b>Administrator</b></div>
      <div class="row"><span>Department</span><b>${esc(ME.dept)}</b></div>
      <div class="row"><span>${ME.idLabel}</span><b>${ME.id}</b></div></div></div>
  <div class="panel"><h2>Admin Tools</h2><div class="list" style="max-height:520px">${NAV.map(([k, ico, t, s]) =>
    `<div class="row clk" onclick="location.hash='#${k}'"><div>${ico} ${t}<small>${s}</small></div><span class="chip a">Open</span></div>`).join('')}</div></div>
</div></div>`;

// pages coming in the next steps (they get replaced one by one)
const soon = (t, i) => () => `<div class="page"><button class="btn ghost back" onclick="history.back()">← Back</button>
  <div class="panel narrow" style="text-align:center;padding:40px 20px"><div style="font-size:3rem">${i}</div><h2>${t}</h2><p>Coming up next 🚧</p></div></div>`;
Object.assign(V, {assign:soon('Teacher Assignments', '🧑‍🏫'), overview:soon('School Overview', '🏫'), schedule:soon('Schedules', '📅'),
  avail:soon('Teacher Availability', '👩‍🏫'), events:soon('Events', '🗓️'), accounts:soon('Accounts', '👥')});

/* ---------- CABINET ---------- */
function onRoute(page) {
  NAV.forEach(([k, ico, t, s], i) => {
    const el = $('#nav' + i), inside = page.startsWith(k);   // sub-pages will start with the same name
    el.innerHTML = inside ? '<div class="ico">🏠</div><div><h3>Homepage</h3><p>Back to the start</p></div>'
      : `<div class="ico">${ico}</div><div><h3>${t}</h3><p>${s}</p></div>`;
    el.onclick = () => location.hash = inside ? '#home' : '#' + k;
  });
}

/* NEXT BLOCKS GO ABOVE THIS LINE */
route(); // always the last line