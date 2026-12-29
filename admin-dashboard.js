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
let needs = () => {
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
// Builds the Needs Attention rows and uses the shared compact list behavior.
const needsPanelHTML = () => {
  const items = needs().sort((a, b) => needsRank(a[1]) - needsRank(b[1]));
  const rows = items.map(([ico, t, detail, page]) =>
    `<div class="row clk" onclick="location.hash='#${page}'"><div>${ico} ${t}<small>${esc(detail)}</small></div><span class="chip n">View</span></div>`);
  if (!rows.length) rows.push('<p class="empty">Everything looks good 🎉</p>');
  return compactListHTML('needs-list', rows, 2);
};

// Ranks urgent schedule and staffing issues before routine warnings.
const needsRank = title => {
  const text = title.toLowerCase();
  if (text.includes('schedule conflict')) return 0;
  if (text.includes('without a teacher')) return 1;
  if (text.includes('without a section')) return 2;
  if (text.includes('absent today')) return 3;
  if (text.includes('without an adviser')) return 4;
  if (text.includes('more than')) return 5;
  if (text.includes('without sections')) return 6;
  if (text.includes('vacant')) return 7;
  return 8;
};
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
    <div class="list" id="needs-list" style="max-height:260px">${needsPanelHTML()}</div></aside></div>`;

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

/* ---------- TEACHER ASSIGNMENTS ---------- */
const pl = n => n == 1 ? '' : 's';
const chipH = (c, t) => `<span class="chip ${c}">${t}</span>`;
const subCount = s => s.subjects.filter(sub => DB.assigns.some(a => a.sec == s.id && a.subject == sub)).length;
let TQ = '';   // teacher search text

const secList = () => DB.sections.map(s => {
  const n = subCount(s);
  return `<div class="row clk" onclick="location.hash='#assignsec/${s.id}'"><div>${s.ico} ${esc(s.name)}<small>Grade ${s.grade} • ${nStudents(s.id)} students</small>
    <small>🎓 Adviser: ${s.adviser ? esc(tName(s.adviser)) : '—'}</small></div>${chipH(n == s.subjects.length && n ? 'a' : 'f', `${n}/${s.subjects.length} subjects`)}</div>`;
}).join('') || '<p class="empty">No sections yet. Tap + New.</p>';

const teachList = () => DB.teachers.filter(t => t.active !== false && t.name.toLowerCase().includes(TQ.toLowerCase())).map(t => {
  const n = tSections(t.id).length, subs = DB.assigns.filter(a => a.teacher == t.id).length;
  return `<div class="row clk" onclick="openTeacher('${t.id}')"><div>${esc(t.name)}<small>${esc(t.dept)} • ${subs} subject${pl(subs)}</small></div>
    <div class="cc" style="flex-wrap:wrap;justify-content:flex-end">${advises(t.id).length ? chipH('f', 'Adviser') : ''}${t.absent ? chipH('x', 'Absent') : ''}${chipH(n > MAXSEC ? 'f' : n ? 'a' : 'x', `${n} section${pl(n)}`)}</div></div>`;
}).join('') || '<p class="empty">No teachers found.</p>';
const refreshLists = () => { if ($('#seclist')) { $('#seclist').innerHTML = secList(); $('#tlist').innerHTML = teachList(); } };

/* ----- section editor ----- */
const subRows = s => s.subjects.map((sub, i) => {
  const a = DB.assigns.find(x => x.sec == s.id && x.subject == sub);
  return `<div class="row" style="flex-wrap:wrap"><div style="min-width:120px"><b>${esc(sub)}</b>${a ? '' : '<small>⚠️ No teacher yet</small>'}</div>
    <div class="cc"><select class="search" style="width:170px" onchange="setTeacher('${s.id}',${i},this.value)"><option value="">— Unassigned —</option>${
      DB.teachers.filter(t => t.active !== false).map(t => `<option value="${t.id}" ${a && a.teacher == t.id ? 'selected' : ''}>${esc(t.name)}${t.absent ? ' (absent)' : ''}</option>`).join('')}</select>
    <button class="btn ghost" onclick="delSub('${s.id}',${i})" aria-label="Remove subject">✕</button></div></div>`;
}).join('') || '<p class="empty">No subjects yet. Add one below ⬇️</p>';

const setTeacher = (sid, i, tid) => {
  const s = secById(sid), sub = s.subjects[i];
  DB.assigns = DB.assigns.filter(a => !(a.sec == sid && a.subject == sub));
  if (tid) {
    DB.assigns.push({teacher:tid, sec:sid, subject:sub}); logA(`Assigned ${tName(tid)} to ${s.name} • ${sub}`);
    const n = tSections(tid).length; toast(n > MAXSEC ? `⚠️ ${tName(tid)} now has ${n} sections` : 'Saved ✅');
  } else { logA(`Unassigned the teacher of ${s.name} • ${sub}`); toast('Teacher removed'); }
  saveDB(); $('#subl').innerHTML = subRows(s);
};
const addSub = sid => {
  const s = secById(sid), v = $('#newsub').value.trim();
  if (!v) return toast('Type a subject name ✍️');
  if (s.subjects.some(x => x.toLowerCase() == v.toLowerCase())) return toast('That subject is already in this section');
  s.subjects.push(v); logA(`Added the subject ${v} to ${s.name}`); saveDB(); $('#newsub').value = ''; $('#subl').innerHTML = subRows(s);
};
const delSub = (sid, i) => {
  const s = secById(sid), sub = s.subjects[i];
  if (!confirm(`Remove "${sub}" from ${s.name}?`)) return;
  DB.assigns = DB.assigns.filter(a => !(a.sec == sid && a.subject == sub)); s.subjects.splice(i, 1);
  logA(`Removed the subject ${sub} from ${s.name}`); saveDB(); $('#subl').innerHTML = subRows(s);
};
const secEdit = (sid, k, v) => {
  const s = secById(sid);
  if (k == 'name' && !String(v).trim()) return toast('The name cannot be empty');
  if (k == 'grade' && !(v >= 7 && v <= 12)) return toast('Grade level must be 7 to 12');
  s[k] = typeof v == 'string' ? v.trim() : v; logA(`Edited the section ${s.name} (${k})`); saveDB(); toast('Saved ✅');
};
const setAdviser = (sid, tid) => {
  const s = secById(sid); s.adviser = tid;
  logA(tid ? `Made ${tName(tid)} the adviser of ${s.name}` : `Removed the adviser of ${s.name}`); saveDB(); toast('Saved ✅');
};
const newSec = () => {
  const id = 's' + Date.now();
  DB.sections.push({id, name:'New Section', grade:11, ico:'🏫', adviser:'', subjects:[]}); logA('Created a new section'); saveDB();
  location.hash = '#assignsec/' + id;
};
const delSec = sid => {
  const s = secById(sid);
  if (nStudents(sid)) return toast('This section still has students. Move them first (Accounts).');
  if (!confirm(`Delete the section ${s.name}?`)) return;
  DB.assigns = DB.assigns.filter(a => a.sec != sid); DB.sections = DB.sections.filter(x => x.id != sid);
  logA(`Deleted the section ${s.name}`); saveDB(); location.hash = '#assign';
};

/* ----- teacher window ----- */
document.body.insertAdjacentHTML('beforeend', `<div class="modal" id="tmod" onclick="if(event.target===this)closeTeacher()"><div class="mbox">
  <div class="mhd"><b id="t-h"></b><button class="btn ghost" onclick="closeTeacher()">✕</button></div><div class="mbody" id="t-b"></div></div></div>`);
addEventListener('keydown', e => { if (e.key === 'Escape') closeTeacher(); });
let TID2 = '';
const closeTeacher = () => $('#tmod').classList.remove('open');
const openTeacher = id => { TID2 = id; drawTeacher(); $('#tmod').classList.add('open'); };
const fillSubs = () => {
  const s = secById($('#a-sec').value), free = s ? s.subjects.filter(sub => !DB.assigns.some(a => a.sec == s.id && a.subject == sub)) : [];
  $('#a-sub').innerHTML = free.map(sub => `<option>${esc(sub)}</option>`).join('') || '<option value="">All subjects are assigned</option>';
};
const drawTeacher = () => {
  const t = tById(TID2), mine = DB.assigns.map((a, k) => [a, k]).filter(([a]) => a.teacher == t.id), adv = advises(t.id), n = tSections(t.id).length;
  $('#t-h').innerHTML = `${esc(t.name)} ${adv.length ? chipH('f', 'Adviser') : ''}`;
  $('#t-b').innerHTML = `<div class="cc" style="flex-wrap:wrap;margin:6px 0 12px">${chipH(n > MAXSEC ? 'f' : 'n', `${n} section${pl(n)}`)}${chipH('n', `${mine.length} subject${pl(mine.length)}`)}${t.absent ? chipH('x', 'Absent today') : ''}</div>
    ${adv.length ? `<div class="row" style="margin-bottom:8px"><span>🎓 Adviser of</span><b>${adv.map(id => esc(secById(id).name)).join(', ')}</b></div>` : ''}
    ${n > MAXSEC ? `<div class="warn">⚠️ More than ${MAXSEC} sections. This teacher may be overloaded.</div>` : ''}
    <div class="list" style="max-height:none">${mine.map(([a, k]) => `<div class="row"><div>${esc(secById(a.sec).name)}<small>${esc(a.subject)}</small></div>
      <button class="btn ghost" onclick="unassign(${k})" aria-label="Unassign">✕</button></div>`).join('') || '<p class="empty">No subjects assigned yet.</p>'}</div>
    <b style="display:block;margin:14px 0 6px">+ Assign to a subject</b>
    <div class="fgrid"><select class="search" id="a-sec" onchange="fillSubs()">${DB.sections.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select><select class="search" id="a-sub"></select></div>
    <button class="btn" style="margin-top:10px" onclick="addAssign()">Assign</button>
    <small style="display:block;opacity:.65;margin-top:8px">Only subjects without a teacher are listed. To change a subject's teacher, use the section page.</small>`;
  fillSubs();
};
const addAssign = () => {
  const sid = $('#a-sec').value, sub = $('#a-sub').value;
  if (!sub) return toast('Nothing left to assign in that section');
  DB.assigns.push({teacher:TID2, sec:sid, subject:sub}); logA(`Assigned ${tName(TID2)} to ${secById(sid).name} • ${sub}`); saveDB();
  const n = tSections(TID2).length; drawTeacher(); refreshLists(); toast(n > MAXSEC ? `⚠️ ${tName(TID2)} now has ${n} sections` : 'Assigned ✅');
};
const unassign = k => {
  const a = DB.assigns[k]; logA(`Unassigned ${tName(a.teacher)} from ${secById(a.sec).name} • ${a.subject}`);
  DB.assigns.splice(k, 1); saveDB(); drawTeacher(); refreshLists(); toast('Unassigned');
};

Object.assign(V, {
  assign: () => `<div class="page"><h1 class="ttl">Teacher Assignments</h1><div class="cols">
    <div class="panel"><div class="hd"><h2 style="margin:0">Sections</h2><button class="btn" onclick="newSec()">+ New</button></div>
      <div class="list" id="seclist" style="margin-top:12px;max-height:520px">${secList()}</div></div>
    <div class="panel"><h2>Teachers</h2><input class="search" placeholder="🔍 Search teacher name" value="${esc(TQ)}" oninput="TQ=this.value;$('#tlist').innerHTML=teachList()" style="margin-bottom:10px">
      <div class="list" id="tlist" style="max-height:480px">${teachList()}</div></div>
  </div></div>`,

  assignsec: id => {
    const s = secById(id);
    if (!s) return V.assign();
    return `<div class="page"><button class="btn ghost back" onclick="history.back()">← Back</button><div class="cols">
      <div class="panel"><h2 style="font-size:1.4rem">${s.ico} Section details</h2>
        <div class="fgrid" style="margin-bottom:10px">
          <label>Name<input class="search" value="${esc(s.name)}" onchange="secEdit('${s.id}','name',this.value)"></label>
          <label>Grade level<input class="search" type="number" min="7" max="12" value="${s.grade}" onchange="secEdit('${s.id}','grade',+this.value)"></label>
          <label>Icon<input class="search" value="${esc(s.ico)}" maxlength="2" onchange="secEdit('${s.id}','ico',this.value)"></label></div>
        <label class="lgf">🎓 Adviser<select class="search" onchange="setAdviser('${s.id}',this.value)"><option value="">— No adviser —</option>${
          DB.teachers.filter(t => t.active !== false).map(t => `<option value="${t.id}" ${t.id == s.adviser ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
        <small style="display:block;opacity:.65;margin:6px 0 12px">Students will see an <b>Adviser</b> tag next to this teacher.</small>
        <div class="row"><span>Students</span><b>${nStudents(s.id)}</b></div>
        <button class="btn ghost" style="margin-top:12px" onclick="delSec('${s.id}')">🗑️ Delete section</button></div>
      <div class="panel"><h2>Subjects &amp; teachers</h2><div class="list" id="subl" style="max-height:none">${subRows(s)}</div>
        <div class="cc" style="margin-top:12px"><input class="search" id="newsub" placeholder="New subject name" maxlength="40"><button class="btn" onclick="addSub('${s.id}')">+ Add</button></div>
        <small style="display:block;opacity:.65;margin-top:8px">Changes save automatically.</small></div>
    </div></div>`;
  }
});
GUIDES.splice(1, 0, ['🧑‍🏫', 'How do I assign teachers to sections?', ['Open Teacher Assignments in the cabinet.', 'Tap a section to pick its adviser, add or remove subjects, and choose the teacher of each subject. Changes save automatically.', 'Or tap a teacher to see all their subjects, assign them to new ones, or unassign them.', 'Watch for the warnings: a subject without a teacher, or a teacher with too many sections.']]);

/* ---------- SCHOOL OVERVIEW ---------- */
const tbl = (head, rows, empty) => rows.length
  ? `<table class="tbl"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>` : `<p class="empty">${empty}</p>`;
const stat = (n, l, i) => `<div class="stat"><div><b>${n}</b><span>${l}</span></div><i>${i}</i></div>`;
const fmtT = t => new Date(t).toLocaleString('en-US', {month:'short', day:'numeric', hour:'numeric', minute:'2-digit'});
const ORD = {1:'1st', 2:'2nd', 3:'3rd', 4:'4th'};
const termById = id => DB.terms.find(t => t.id == id);
const termKey = t => (+t.id.slice(0, 2)) * 10 + (+t.id.slice(-1));

const secTable = () => tbl(['Section', 'Grade', 'Students', 'Adviser', 'Teachers', 'Subjects'], DB.sections.map(s => {
  const nt = new Set(DB.assigns.filter(a => a.sec == s.id).map(a => a.teacher)).size, n = subCount(s);
  return `<tr class="clk" onclick="location.hash='#assignsec/${s.id}'"><td data-l="Section"><b>${s.ico} ${esc(s.name)}</b></td><td data-l="Grade">${s.grade}</td>
    <td data-l="Students">${nStudents(s.id)}</td><td data-l="Adviser">${s.adviser ? esc(tName(s.adviser)) : '—'}</td><td data-l="Teachers">${nt}</td>
    <td data-l="Subjects">${chipH(n == s.subjects.length && n ? 'a' : 'f', `${n}/${s.subjects.length}`)}</td></tr>`;
}), 'No sections yet.');

const tchTable = () => tbl(['Name', 'Department', 'Sections', 'Subjects', 'Status'],
  DB.teachers.filter(t => t.active !== false).sort((a, b) => a.name.localeCompare(b.name)).map(t => {
    const n = tSections(t.id).length;
    return `<tr class="clk" onclick="openTeacher('${t.id}')"><td data-l="Name"><div class="av"><b>${esc(t.name)}</b>${advises(t.id).length ? ' ' + chipH('f', 'Adviser') : ''}</div></td>
      <td data-l="Department">${esc(t.dept)}</td><td data-l="Sections">${chipH(n > MAXSEC ? 'f' : n ? 'n' : 'x', n)}</td>
      <td data-l="Subjects">${DB.assigns.filter(a => a.teacher == t.id).length}</td><td data-l="Status">${t.absent ? chipH('x', 'Absent') : chipH('a', 'Present')}</td></tr>`;
  }), 'No teachers yet.');

/* ----- school years & terms ----- */
const termRows = () => [...DB.terms].reverse().map(t => `<div class="row" style="flex-wrap:wrap"><div style="min-width:150px"><b>${esc(t.label)}</b><small>${t.cur ? 'Current term' : t.finished ? 'Finished' : 'Not current'}</small></div>
  <div class="cc" style="flex-wrap:wrap;justify-content:flex-end">
    ${t.cur ? chipH('a', 'Current') : `<button class="btn ghost" onclick="setCur('${t.id}')">Make current</button>`}
    <span class="cc" style="gap:6px;font-size:.8rem;font-weight:600">Finished<label class="sw"><input type="checkbox" ${t.finished ? 'checked' : ''} onchange="setFin('${t.id}',this.checked)"><span></span></label></span>
    <span class="cc" style="gap:6px;font-size:.8rem;font-weight:600">Averages visible<label class="sw"><input type="checkbox" ${DB.release[t.id] ? 'checked' : ''} onchange="setRel('${t.id}',this.checked)"><span></span></label></span>
  </div></div>`).join('');
const redrawTerms = () => { $('#termlist').innerHTML = termRows(); };
const setCur = id => { DB.terms.forEach(t => t.cur = t.id == id); logA(`Set ${termById(id).label} as the current term`); saveDB(); redrawTerms(); toast('Current term updated ✅'); };
const setFin = (id, v) => { termById(id).finished = v; logA(`Marked ${termById(id).label} as ${v ? 'finished' : 'not finished'}`); saveDB(); toast('Saved ✅'); };
const setRel = (id, v) => {
  DB.release[id] = v; logA(`${v ? 'Showed' : 'Hid'} the output averages of ${termById(id).label} to students`); saveDB();
  toast(v ? 'Students can now see the output averages 👁️' : 'Output averages hidden from students');
};
const addTerm = () => {
  const y = +$('#ty').value, k = $('#tk').value;
  if (!(y >= 2020 && y <= 2099)) return toast('Please enter a valid school year');
  const id = `${String(y).slice(2)}-${k}`;
  if (termById(id)) return toast('That term already exists');
  DB.terms.push({id, label:`SY ${y}–${y + 1} • ${ORD[k]} Term`, finished:false}); DB.release[id] = false;
  DB.terms.sort((a, b) => termKey(a) - termKey(b)); logA(`Added the term SY ${y}–${y + 1} • ${ORD[k]} Term`); saveDB(); redrawTerms(); toast('Term added ✅');
};

const logRows = () => DB.audit.slice(0, 40).map(a => `<div class="row"><div>${esc(a.what)}<small>${esc(a.who)} • ${fmtT(a.t)}</small></div></div>`).join('')
  || '<p class="empty">No activity yet. The changes you make will show up here.</p>';

Object.assign(V, {
  overview: () => {
    const act = DB.students.filter(s => s.active !== false).length, adv = new Set(DB.sections.map(s => s.adviser).filter(Boolean)).size;
    return `<div class="page pgs"><h1 class="ttl">School Overview</h1>
      <div class="panel"><h2>School at a glance</h2><div class="stats" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">
        ${stat(DB.sections.length, 'Sections', '🏫')}${stat(act, 'Students', '👩‍🎓')}${stat(DB.teachers.filter(t => t.active !== false).length, 'Teachers', '🧑‍🏫')}
        ${stat(adv, 'Advisers', '🎓')}${stat(unassigned().length, 'Subjects without a teacher', '⚠️')}</div></div>
      <div class="panel"><h2>🏫 Sections</h2><div class="list" style="max-height:none">${secTable()}</div></div>
      <div class="panel"><h2>🧑‍🏫 Teachers</h2><div class="list" style="max-height:none">${tchTable()}</div></div>
      <div class="cols">
        <div class="panel"><h2>🗓️ School Years &amp; Terms</h2>
          <div class="warn">ℹ️ "Averages visible" only decides if students can see their <b>output averages</b> on ACADEX. Official grades are released by the school, not by this website.</div>
          <div class="list" id="termlist" style="max-height:340px;margin-top:10px">${termRows()}</div>
          <b style="display:block;margin:14px 0 6px">+ Add a term</b>
          <div class="fgrid"><label>School year starts<input class="search" id="ty" type="number" min="2020" max="2099" value="${new Date().getFullYear()}"></label>
            <label>Term<select class="search" id="tk">${[1, 2, 3, 4].map(k => `<option value="${k}">${ORD[k]} Term</option>`).join('')}</select></label></div>
          <button class="btn" style="margin-top:10px" onclick="addTerm()">Add term</button></div>
        <div class="panel"><h2>📝 Activity Log</h2><div class="list" style="max-height:480px">${logRows()}</div></div>
      </div></div>`;
  }
});
GUIDES.splice(2, 0, ['🏫', 'What is in the School Overview?', ['School at a glance shows how many sections, students, teachers and advisers there are, and how many subjects still have no teacher.', 'The Sections and Teachers tables list everyone. Tap a row to open it.', 'School Years & Terms lets you set the current term, mark it finished, and choose if students can see their output averages. Official grades are released by the school.', 'The Activity Log shows who changed what and when.']]);

/* ---------- SCHEDULES ---------- */
const DS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const SV = {tab:'cls', by:'sec', sec:(DB.sections[0] || {}).id || '', tid:(DB.teachers[0] || {}).id || '', kind:'exam'};
const PMn = () => DB.periods.map(pMin);
const EMn = k => DB.examPeriods[k].map(pMin);
const slotAt = (sec, d, p) => DB.sched.find(e => e.sec == sec && e.day == d && e.slot == p);
const exAt = (kind, sec, d, p) => DB.exams.find(x => x.kind == kind && x.sec == sec && x.day == d && x.slot == p);
const busyT = (tid, d, p, exSec) => DB.sched.find(e => e.day == d && e.slot == p && e.sec != exSec && teacherOf(e.sec, e.subject) == tid);
const busyR = (room, d, p, exSec) => DB.sched.find(e => e.day == d && e.slot == p && e.sec != exSec && e.room == room);
const busyP = (tid, kind, d, p, ex) => {   // why a proctor can't take this exam slot ('' = free)
  const m = EMn(kind)[p], o = DB.exams.find(x => x !== ex && x.proctor == tid && x.day == d && overlap(EMn(x.kind)[x.slot], m));
  if (o) return 'proctoring ' + secName(o.sec);
  const c = DB.sched.find(e => e.day == d && teacherOf(e.sec, e.subject) == tid && overlap(PMn()[e.slot], m));
  return c ? 'teaching ' + secName(c.sec) : '';
};
const busyXR = (room, kind, d, p, ex) => DB.exams.find(x => x !== ex && x.room == room && x.day == d && overlap(EMn(x.kind)[x.slot], EMn(kind)[p]));

/* ----- grid cells ----- */
const tmL = s => s.replace(' to ', '–');
const cell = (sec, d, p) => {
  const e = slotAt(sec, d, p), tm = tmL(DB.periods[p]);
  if (!e) return `<div class="slot vac" onclick="editSlot('${sec}',${d},${p})"><span><small class="tm">${tm}</small>＋ Vacant</span></div>`;
  const tid = teacherOf(sec, e.subject), bad = !tid || busyT(tid, d, p, sec) || busyR(e.room, d, p, sec);
  return `<div class="slot ${bad ? 'bad' : ''}" onclick="editSlot('${sec}',${d},${p})"><div class="tm">${tm}</div><b>${esc(e.subject)}</b>
    <small>${tid ? esc(tName(tid)) : '⚠️ No teacher'}</small><small>🚪 ${esc(e.room)}</small></div>`;
};
const tcell = (tid, d, p) => {
  const e = DB.sched.find(x => x.day == d && x.slot == p && teacherOf(x.sec, x.subject) == tid), tm = tmL(DB.periods[p]);
  return e ? `<div class="slot" style="cursor:default"><div class="tm">${tm}</div><b>${esc(e.subject)}</b><small>${esc(secName(e.sec))}</small><small>🚪 ${esc(e.room)}</small></div>`
    : `<div class="slot vac" style="cursor:default"><span><small class="tm">${tm}</small>Free</span></div>`;
};
const xcell = (kind, sec, d, p) => {
  const x = exAt(kind, sec, d, p), tm = tmL(DB.examPeriods[kind][p]);
  if (!x) return `<div class="slot vac" onclick="editEx('${kind}','${sec}',${d},${p})"><span><small class="tm">${tm}</small>＋ Vacant</span></div>`;
  const bad = !x.proctor || busyP(x.proctor, kind, d, p, x) || busyXR(x.room, kind, d, p, x);
  return `<div class="slot ${bad ? 'bad' : ''}" onclick="editEx('${kind}','${sec}',${d},${p})"><div class="tm">${tm}</div><b>${esc(x.subject)}</b>
    <small>👁️ ${x.proctor ? esc(tName(x.proctor)) : '⚠️ No proctor'}</small><small>🚪 ${esc(x.room)}</small></div>`;
};
const weekHTML = (n, fn) => `<div class="sweek">${DAYN.map((dn, d) => `<div class="sday"><h4>${dn}</h4>${Array.from({length:n}, (_, p) => fn(d, p)).join('')}</div>`).join('')}</div>`;

/* ----- conflict checks ----- */
const issues = () => {
  const out = [], pm = PMn(), em = {exam:EMn('exam'), summ:EMn('summ')}, grp = {};
  DB.sched.forEach(e => {
    const tid = teacherOf(e.sec, e.subject), fix = ['cls', e.sec, e.day, e.slot];
    if (!tid) out.push({ico:'👤', msg:`${secName(e.sec)} • ${e.subject} (${DAYN[e.day]}, ${DB.periods[e.slot]}) has no teacher assigned`, fix});
    else (grp[`t|${tid}|${e.day}|${e.slot}`] = grp[`t|${tid}|${e.day}|${e.slot}`] || []).push(e);
    (grp[`r|${e.room}|${e.day}|${e.slot}`] = grp[`r|${e.room}|${e.day}|${e.slot}`] || []).push(e);
  });
  Object.entries(grp).forEach(([k, arr]) => {
    if (arr.length < 2) return;
    const [ty, who, d, p] = k.split('|'), names = arr.map(e => secName(e.sec)).join(', ');
    out.push({ico:ty == 't' ? '🧑‍🏫' : '🚪', fix:['cls', arr[0].sec, +d, +p],
      msg:ty == 't' ? `${tName(who)} is teaching ${arr.length} sections at once (${names}) on ${DAYN[d]}, ${DB.periods[p]}` : `Room ${who} is used by ${arr.length} sections at once (${names}) on ${DAYN[d]}, ${DB.periods[p]}`});
  });
  DB.exams.forEach((x, i) => {
    const m = em[x.kind][x.slot], when = `${x.kind == 'exam' ? 'Exam' : 'Summative'} • ${secName(x.sec)} • ${DAYN[x.day]} ${DB.examPeriods[x.kind][x.slot]}`, fix = ['exm', x.kind, x.sec, x.day, x.slot];
    if (!x.proctor) out.push({ico:'👁️', msg:`${when}: no proctor assigned`, fix});
    else {
      const o = DB.exams.find((y, j) => j != i && y.proctor == x.proctor && y.day == x.day && overlap(em[y.kind][y.slot], m));
      if (o && i < DB.exams.indexOf(o)) out.push({ico:'👁️', msg:`${tName(x.proctor)} proctors ${secName(x.sec)} and ${secName(o.sec)} at the same time (${DAYN[x.day]} ${DB.examPeriods[x.kind][x.slot]})`, fix});
      const c = DB.sched.find(e => e.day == x.day && teacherOf(e.sec, e.subject) == x.proctor && overlap(pm[e.slot], m));
      if (c) out.push({ico:'👁️', msg:`${tName(x.proctor)} proctors ${when} but is teaching ${secName(c.sec)} then`, fix});
    }
    const r = DB.exams.find((y, j) => j != i && y.room == x.room && y.day == x.day && overlap(em[y.kind][y.slot], m));
    if (r && i < DB.exams.indexOf(r)) out.push({ico:'🚪', msg:`Room ${x.room} is used by ${secName(x.sec)} and ${secName(r.sec)} at the same time (${DAYN[x.day]})`, fix});
  });
  return out;
};
const openFix = f => {
  if (f[0] == 'cls') { SV.tab = 'cls'; SV.by = 'sec'; SV.sec = f[1]; rerender(); editSlot(f[1], f[2], f[3]); }
  else { SV.tab = 'exm'; SV.kind = f[1]; SV.sec = f[2]; rerender(); editEx(f[1], f[2], f[3], f[4]); }
};

/* ----- the page ----- */
const schAll = () => {
  if (!secById(SV.sec)) SV.sec = (DB.sections[0] || {}).id || '';
  const iss = issues(), tb = (k, l) => `<button class="tab ${SV.tab == k ? 'on' : ''}" onclick="setSV('tab','${k}')">${l}</button>`;
  const secSel = `<label class="filter" style="margin:0">Section <select onchange="setSV('sec',this.value)">${DB.sections.map(s => `<option value="${s.id}" ${s.id == SV.sec ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>`;
  let body = '';
  if (SV.tab == 'cls') {
    const bt = (k, l) => `<button class="tab ${SV.by == k ? 'on' : ''}" onclick="setSV('by','${k}')">${l}</button>`, vac = DB.periods.length * 5 - DB.sched.filter(e => e.sec == SV.sec).length;
    const tchSel = `<label class="filter" style="margin:0">Teacher <select onchange="setSV('tid',this.value)">${DB.teachers.filter(t => t.active !== false).map(t => `<option value="${t.id}" ${t.id == SV.tid ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>`;
    body = `<div class="hd" style="margin:12px 0"><div class="tabs">${bt('sec', 'By section')}${bt('tch', 'By teacher')}</div>${SV.by == 'sec' ? secSel : tchSel}</div>
      <div class="cc" style="flex-wrap:wrap;margin-bottom:10px">${SV.by == 'sec' ? chipH(vac ? 'f' : 'a', `${vac} vacant slot${pl(vac)}`) + '<small style="opacity:.65">Tap a slot to edit it. Dashed slots are vacant.</small>'
        : '<small style="opacity:.65">The teacher\'s week. Dashed slots are free time. To change classes, use By section.</small>'}</div>
      ${weekHTML(DB.periods.length, SV.by == 'sec' ? (d, p) => cell(SV.sec, d, p) : (d, p) => tcell(SV.tid, d, p))}`;
  } else if (SV.tab == 'exm') {
    const kt = (k, l) => `<button class="tab ${SV.kind == k ? 'on' : ''}" onclick="setSV('kind','${k}')">${l}</button>`;
    const nx = DB.examPeriods[SV.kind].length, vx = nx * 5 - DB.exams.filter(x => x.kind == SV.kind && x.sec == SV.sec).length;
    body = `<div class="hd" style="margin:12px 0"><div class="tabs">${kt('exam', 'Exams')}${kt('summ', 'Summative Tests')}</div>${secSel}</div>
      <div class="cc" style="flex-wrap:wrap;margin-bottom:10px">${chipH(vx ? 'f' : 'a', `${vx} vacant slot${pl(vx)}`)}<small style="opacity:.65">Tap a slot to set the subject, room and proctor.</small></div>
      ${weekHTML(nx, (d, p) => xcell(SV.kind, SV.sec, d, p))}`;
  } else {
    const vacs = DB.sections.map(s => {
      const list = []; for (let d = 0; d < 5; d++) for (let p = 0; p < DB.periods.length; p++) if (!slotAt(s.id, d, p)) list.push(`${DS[d]} ${DB.periods[p].split(' to ')[0]}`);
      const ex = ['exam', 'summ'].map(k => DB.examPeriods[k].length * 5 - DB.exams.filter(x => x.kind == k && x.sec == s.id).length);
      return `<div class="row clk" onclick="SV.tab='cls';SV.by='sec';SV.sec='${s.id}';rerender()"><div>${s.ico} ${esc(s.name)}<small>${list.length ? `${list.length} vacant class slot${pl(list.length)}: ${list.slice(0, 6).join(', ')}${list.length > 6 ? '…' : ''}` : 'No vacant class slots'}</small>
        <small>Exams: ${ex[0]} vacant • Summative: ${ex[1]} vacant</small></div>${chipH(list.length ? 'f' : 'a', list.length || '✓')}</div>`;
    }).join('');
    body = `<b style="display:block;margin:14px 0 6px">⚠️ Conflicts (${iss.length})</b>
      <div class="list" style="max-height:340px">${iss.map(i => `<div class="row"><div>${i.ico} ${esc(i.msg)}</div><button class="btn ghost" onclick='openFix(${JSON.stringify(i.fix)})'>Fix</button></div>`).join('') || '<p class="empty">No conflicts 🎉</p>'}</div>
      <b style="display:block;margin:14px 0 6px">🕳️ Vacant time slots</b><div class="list" style="max-height:none">${vacs}</div>`;
  }
  return `<div class="tabs" style="justify-content:flex-start">${tb('cls', '📚 Classes')}${tb('exm', '📝 Exams &amp; Summative')}${tb('iss', `⚠️ Issues${iss.length ? ` (${iss.length})` : ''}`)}</div>${body}`;
};
const rerender = () => { const b = $('#schbody'); if (b) b.innerHTML = schAll(); };
const setSV = (k, v) => { SV[k] = v; rerender(); };

/* ----- class slot editor ----- */
document.body.insertAdjacentHTML('beforeend', `
<div class="modal" id="slotmod" onclick="if(event.target===this)closeSlot()"><div class="mbox">
  <div class="mhd"><b id="sl-h"></b><button class="btn ghost" onclick="closeSlot()">✕</button></div><div class="mbody" id="sl-b"></div></div></div>
<div class="modal" id="exmod" onclick="if(event.target===this)closeEx()"><div class="mbox">
  <div class="mhd"><b id="ex-h"></b><button class="btn ghost" onclick="closeEx()">✕</button></div><div class="mbody" id="ex-b"></div></div></div>`);
addEventListener('keydown', e => { if (e.key === 'Escape') { closeSlot(); closeEx(); } });
let SL = null, XL = null;
const closeSlot = () => $('#slotmod').classList.remove('open');
const closeEx = () => $('#exmod').classList.remove('open');
const warnH = t => `<div class="warn">${t}</div>`;
const editSlot = (sec, d, p) => {
  const e = slotAt(sec, d, p);
  SL = {sec, d, p, subject:e ? e.subject : '', room:e ? e.room : (DB.rooms.find(r => !busyR(r, d, p, sec)) || '')};
  drawSlot(); $('#slotmod').classList.add('open');
};
const drawSlot = () => {
  const {sec, d, p} = SL, s = secById(sec), tid = SL.subject ? teacherOf(sec, SL.subject) : '';
  const tb = tid && busyT(tid, d, p, sec), rb = SL.room && busyR(SL.room, d, p, sec);
  $('#sl-h').textContent = `${s.name} • ${DAYN[d]} • ${DB.periods[p]}`;
  $('#sl-b').innerHTML = `<label class="lgf">Subject<select class="search" onchange="SL.subject=this.value;drawSlot()"><option value="">— Vacant (no class) —</option>${s.subjects.map(sub => {
      const t = teacherOf(sec, sub), b = t && busyT(t, d, p, sec);
      return `<option value="${esc(sub)}" ${sub == SL.subject ? 'selected' : ''} ${b ? 'disabled' : ''}>${esc(sub)}${b ? ' (teacher busy)' : ''}${t ? '' : ' (no teacher)'}</option>`; }).join('')}</select></label>
    <div class="row" style="margin-top:10px"><span>Teacher</span><b>${SL.subject ? (tid ? esc(tName(tid)) : '—') : '—'}</b></div>
    ${SL.subject && !tid ? warnH('⚠️ This subject has no teacher yet. Assign one in Teacher Assignments.') : ''}
    ${tb ? warnH(`⚠️ ${esc(tName(tid))} is already teaching ${esc(secName(tb.sec))} at this time.`) : ''}
    <label class="lgf" style="margin-top:10px">Room<select class="search" onchange="SL.room=this.value;drawSlot()">${DB.rooms.map(r => {
      const b = busyR(r, d, p, sec); return `<option ${r == SL.room ? 'selected' : ''} ${b ? 'disabled' : ''}>${esc(r)}${b ? ' (in use)' : ''}</option>`; }).join('')}</select></label>
    ${rb ? warnH(`⚠️ Room ${esc(SL.room)} is already used by ${esc(secName(rb.sec))} at this time.`) : ''}
    <div class="ctrl" style="margin:14px 0 4px"><button class="btn ghost" onclick="closeSlot()">Cancel</button><button class="btn" onclick="saveSlot()">${SL.subject ? 'Save' : 'Clear slot'}</button></div>`;
};
const saveSlot = () => {
  const {sec, d, p} = SL, old = slotAt(sec, d, p), when = `${DAYN[d]} ${DB.periods[p]}`;
  if (!SL.subject) { if (old) { DB.sched.splice(DB.sched.indexOf(old), 1); logA(`Cleared ${secName(sec)} on ${when}`); } }
  else {
    const tid = teacherOf(sec, SL.subject);
    if (tid && busyT(tid, d, p, sec)) return toast('That teacher is already teaching another section then');
    if (!SL.room) return toast('Please choose a room');
    if (busyR(SL.room, d, p, sec)) return toast('That room is already in use then');
    if (old) Object.assign(old, {subject:SL.subject, room:SL.room}); else DB.sched.push({sec, day:d, slot:p, subject:SL.subject, room:SL.room});
    logA(`Scheduled ${secName(sec)} • ${SL.subject} on ${when} (room ${SL.room})`);
  }
  saveDB(); closeSlot(); rerender(); toast('Saved ✅');
};

/* ----- exam & summative editor (with proctor) ----- */
const editEx = (kind, sec, d, p) => {
  const x = exAt(kind, sec, d, p), s = secById(sec);
  XL = {kind, sec, d, p, old:x, subject:x ? x.subject : (s.subjects[0] || ''), proctor:x ? x.proctor : '', room:x ? x.room : (DB.rooms.find(r => !busyXR(r, kind, d, p, null)) || '')};
  drawEx(); $('#exmod').classList.add('open');
};
const drawEx = () => {
  const {kind, sec, d, p, old} = XL, s = secById(sec), pr = XL.proctor ? busyP(XL.proctor, kind, d, p, old) : '', rb = XL.room && busyXR(XL.room, kind, d, p, old);
  $('#ex-h').textContent = `${kind == 'exam' ? 'Exam' : 'Summative'} • ${s.name} • ${DAYN[d]} • ${DB.examPeriods[kind][p]}`;
  $('#ex-b').innerHTML = `<label class="lgf">Subject<select class="search" onchange="XL.subject=this.value">${s.subjects.map(sub => `<option value="${esc(sub)}" ${sub == XL.subject ? 'selected' : ''}>${esc(sub)}</option>`).join('')}</select></label>
    <label class="lgf" style="margin-top:10px">Room<select class="search" onchange="XL.room=this.value;drawEx()">${DB.rooms.map(r => {
      const b = busyXR(r, kind, d, p, old); return `<option ${r == XL.room ? 'selected' : ''} ${b ? 'disabled' : ''}>${esc(r)}${b ? ' (in use)' : ''}</option>`; }).join('')}</select></label>
    ${rb ? warnH(`⚠️ Room ${esc(XL.room)} is already used by ${esc(secName(rb.sec))} then.`) : ''}
    <label class="lgf" style="margin-top:10px">👁️ Proctor<select class="search" onchange="XL.proctor=this.value;drawEx()"><option value="">— No proctor yet —</option>${DB.teachers.filter(t => t.active !== false).map(t => {
      const why = busyP(t.id, kind, d, p, old);
      return `<option value="${t.id}" ${t.id == XL.proctor ? 'selected' : ''} ${why ? 'disabled' : ''}>${esc(t.name)}${why ? ` (busy: ${why})` : ''}${t.absent ? ' (absent today)' : ''}</option>`; }).join('')}</select></label>
    ${pr ? warnH(`⚠️ ${esc(tName(XL.proctor))} is busy then (${esc(pr)}).`) : ''}
    <div class="ctrl" style="margin:14px 0 4px">${old ? '<button class="btn ghost" onclick="clearEx()">🗑️ Remove</button>' : ''}<button class="btn ghost" onclick="closeEx()">Cancel</button><button class="btn" onclick="saveEx()">Save</button></div>`;
};
const saveEx = () => {
  const {kind, sec, d, p, old} = XL, when = `${kind == 'exam' ? 'exam' : 'summative test'} of ${secName(sec)} on ${DAYN[d]} ${DB.examPeriods[kind][p]}`;
  if (!XL.room) return toast('Please choose a room');
  if (busyXR(XL.room, kind, d, p, old)) return toast('That room is already in use then');
  if (XL.proctor && busyP(XL.proctor, kind, d, p, old)) return toast('That proctor is busy then');
  const v = {kind, sec, day:d, slot:p, subject:XL.subject, room:XL.room, proctor:XL.proctor};
  if (old) Object.assign(old, v); else DB.exams.push(v);
  logA(`Set the ${when}: ${XL.subject}, room ${XL.room}, proctor ${XL.proctor ? tName(XL.proctor) : 'none yet'}`); saveDB(); closeEx(); rerender(); toast('Saved ✅');
};
const clearEx = () => {
  const {old, kind, sec, d, p} = XL; DB.exams.splice(DB.exams.indexOf(old), 1);
  logA(`Removed the ${kind == 'exam' ? 'exam' : 'summative test'} slot of ${secName(sec)} on ${DAYN[d]} ${DB.examPeriods[kind][p]}`); saveDB(); closeEx(); rerender(); toast('Removed');
};

Object.assign(V, {schedule: () => `<div class="page pgs"><h1 class="ttl">Schedules</h1><div class="panel" id="schbody">${schAll()}</div></div>`});
GUIDES.splice(3, 0, ['📅', 'How do I edit the schedules?', ['Open Schedules in the cabinet. Classes shows one section\'s week (or one teacher\'s week with By teacher).', 'Tap a slot to choose the subject and room. The teacher comes from Teacher Assignments. Teachers and rooms that are already busy then are greyed out.', 'Dashed slots are vacant. Exams & Summative works the same way and also lets you choose the proctor.', 'The Issues tab lists conflicts (double-booked teachers, rooms or proctors) with a Fix button, and all vacant time slots.']]);

/* ---------- EVENTS: exam & summative dates, school events, holidays ---------- */
const EVI = {exam:'📝', summ:'🧪', event:'🎉', holiday:'🏖️'};
const curTerm = () => (DB.terms.find(t => t.cur) || DB.terms[DB.terms.length - 1] || {}).id || '';
let EVF = {term:curTerm(), type:''};   // filters ('' = all)
const evRange = ev => {
  const o = {month:'short', day:'numeric'}, a = dObj(ev.start), b = ev.end ? dObj(ev.end) : null;
  return b ? `${a.toLocaleDateString('en-US', o)} – ${b.toLocaleDateString('en-US', o)}, ${b.getFullYear()}` : `${a.toLocaleDateString('en-US', o)}, ${a.getFullYear()}`;
};
const evDays = ev => {
  const o = {weekday:'long'}, a = dObj(ev.start), b = ev.end ? dObj(ev.end) : null;
  return b ? `${a.toLocaleDateString('en-US', o)} – ${b.toLocaleDateString('en-US', o)}` : a.toLocaleDateString('en-US', o);
};
const evStatus = ev => {
  const t = new Date(); t.setHours(0, 0, 0, 0);
  const s = dObj(ev.start), e = dObj(ev.end || ev.start);
  if (t > e) return chipH('x', 'Done');
  if (t >= s) return chipH('a', ev.end ? 'Ongoing' : 'Today');
  const n = Math.round((s - t) / 864e5); return chipH('n', `In ${n} day${pl(n)}`);
};
const evRows = () => DB.events.filter(e => (!EVF.term || e.term == EVF.term) && (!EVF.type || e.type == EVF.type))
  .sort((a, b) => a.start < b.start ? -1 : 1).map(e => `<div class="row clk" onclick="editEvent(${e.id})"><div>${EVI[e.type]} ${esc(e.title)}
    <small>${evRange(e)} • ${evDays(e)}</small><small>${EVN[e.type]}${termById(e.term) ? ' • ' + esc(termById(e.term).label) : ''}</small></div>${evStatus(e)}</div>`).join('')
  || '<p class="empty">No events here. Tap + New.</p>';
const drawEv = () => {
  $('#evlist').innerHTML = evRows();
  document.querySelectorAll('.evt').forEach(b => b.classList.toggle('on', b.dataset.k == EVF.type));
};

document.body.insertAdjacentHTML('beforeend', `<div class="modal" id="evmod" onclick="if(event.target===this)closeEv()"><div class="mbox">
  <div class="mhd"><b id="ev-h"></b><button class="btn ghost" onclick="closeEv()">✕</button></div>
  <div class="mbody" style="display:flex;flex-direction:column;gap:10px;padding-top:12px">
    <label class="lgf">Type<select class="search" id="ev-ty">${Object.keys(EVN).map(k => `<option value="${k}">${EVI[k]} ${EVN[k]}</option>`).join('')}</select></label>
    <input class="search" id="ev-t" placeholder="Title (for example: Summative Test 1)" maxlength="60">
    <div class="fgrid"><label>Start date<input type="date" class="search" id="ev-s"></label><label>End date (optional)<input type="date" class="search" id="ev-e"></label></div>
    <label class="lgf">School year &amp; term<select class="search" id="ev-te"></select></label>
    <textarea class="search" id="ev-n" rows="2" placeholder="Note (optional)" style="resize:vertical"></textarea>
    <div class="ctrl" style="margin:6px 0"><button class="btn ghost" id="ev-del" onclick="delEvent()">🗑️ Delete</button><button class="btn ghost" onclick="closeEv()">Cancel</button><button class="btn" onclick="saveEvent()">Save</button></div>
  </div></div></div>`);
addEventListener('keydown', e => { if (e.key === 'Escape') closeEv(); });
let EVID = 0;
const closeEv = () => $('#evmod').classList.remove('open');
const editEvent = id => {
  EVID = id;
  const e = id ? DB.events.find(x => x.id == id) : {type:EVF.type || 'summ', title:'', start:'', end:'', term:EVF.term || curTerm(), note:''};
  $('#ev-h').textContent = id ? 'Edit event' : 'New event';
  $('#ev-ty').value = e.type; $('#ev-t').value = e.title; $('#ev-s').value = e.start; $('#ev-e').value = e.end || ''; $('#ev-n').value = e.note || '';
  $('#ev-te').innerHTML = DB.terms.map(t => `<option value="${t.id}" ${t.id == e.term ? 'selected' : ''}>${esc(t.label)}</option>`).join('');
  $('#ev-del').style.display = id ? '' : 'none';
  $('#evmod').classList.add('open');
};
const saveEvent = () => {
  const v = {type:$('#ev-ty').value, title:$('#ev-t').value.trim(), start:$('#ev-s').value, end:$('#ev-e').value, term:$('#ev-te').value, note:$('#ev-n').value.trim()};
  if (!v.title) return toast('Please add a title ✍️');
  if (!v.start) return toast('Please pick a start date 📅');
  if (v.end && v.end < v.start) return toast('The end date cannot be before the start date');
  if (EVID) { Object.assign(DB.events.find(x => x.id == EVID), v); logA(`Edited the event ${v.title}`); }
  else { DB.events.push({id:Math.max(0, ...DB.events.map(x => x.id)) + 1, ...v}); logA(`Added the ${EVN[v.type].toLowerCase()} ${v.title} (${evRange(v)})`); }
  saveDB(); closeEv(); if ($('#evlist')) drawEv(); toast('Saved ✅');
};
const delEvent = () => {
  const e = DB.events.find(x => x.id == EVID);
  if (!confirm(`Delete "${e.title}"?`)) return;
  DB.events = DB.events.filter(x => x.id != EVID); logA(`Deleted the event ${e.title}`); saveDB(); closeEv(); if ($('#evlist')) drawEv(); toast('Deleted 🗑️');
};

Object.assign(V, {
  events: () => {
    const tab = (k, l) => `<button class="tab evt ${EVF.type == k ? 'on' : ''}" data-k="${k}" onclick="EVF.type='${k}';drawEv()">${l}</button>`;
    return `<div class="page pgs"><h1 class="ttl">Events</h1><div class="panel">
      <div class="hd"><label class="filter" style="margin:0">School Year &amp; Term <select onchange="EVF.term=this.value;drawEv()"><option value="">All terms</option>${
        DB.terms.map(t => `<option value="${t.id}" ${t.id == EVF.term ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}</select></label>
        <button class="btn" onclick="editEvent(0)">+ New</button></div>
      <div class="tabs" style="justify-content:flex-start;margin:12px 0">${tab('', 'All')}${tab('exam', '📝 Exams')}${tab('summ', '🧪 Summative')}${tab('event', '🎉 Events')}${tab('holiday', '🏖️ Holidays')}</div>
      <div class="warn">ℹ️ Exam and summative dates show on the Schedules pages of students and teachers (they tap the date at the top). Every event shows on the calendars.</div>
      <div class="list" id="evlist" style="max-height:none;margin-top:10px">${evRows()}</div></div></div>`;
  }
});
GUIDES.splice(4, 0, ['🗓️', 'How do I manage exam dates and events?', ['Open Events in the cabinet and pick a School Year & Term.', 'Tap + New, choose the type (Exam, Summative Test, School event or Holiday), then add the title and dates. The end date is only for events that last several days.', 'Tap an event to edit or delete it. Exam and summative dates appear on the Schedules pages of students and teachers, and every event appears on the calendars.']]);

// Needs Attention also shows schedule problems
const needs0 = needs;
needs = () => {
  const out = needs0(), iss = issues();
  if (iss.length) out.unshift(['🚫', `${iss.length} schedule conflict${pl(iss.length)}`, iss.slice(0, 2).map(i => i.msg).join(' • ') + (iss.length > 2 ? '…' : ''), 'schedule']);
  const vac = DB.sections.reduce((n, s) => n + DB.periods.length * 5 - DB.sched.filter(e => e.sec == s.id).length, 0);
  if (vac) out.push(['🕳️', `${vac} vacant class slot${pl(vac)}`, 'Fill them in Schedules', 'schedule']);
  return out;
};

/* ---------- TEACHER AVAILABILITY (the admin can mark teachers absent) ---------- */
const ST_L = {a:'Available', n:'Not Available', x:'Absent'};
const dateStr = () => new Date().toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric', year:'numeric'});
const dayIdx = () => (new Date().getDay() + 6) % 7;   // Mon = 0 ... Sun = 6
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
let AQ = '', AVT = '', AVW = 'c';

// today's classes and proctoring of a teacher, from the schedules you edit
const tClassesToday = tid => dayIdx() > 4 ? [] : DB.sched.filter(e => e.day == dayIdx() && teacherOf(e.sec, e.subject) == tid)
  .map(e => ({t:DB.periods[e.slot], r:e.room, s:secName(e.sec), sub:e.subject, m:pMin(DB.periods[e.slot])})).sort((x, y) => x.m[0] - y.m[0]);
const tProctToday = tid => dayIdx() > 4 ? [] : DB.exams.filter(x => x.day == dayIdx() && x.proctor == tid)
  .map(x => ({t:DB.examPeriods[x.kind][x.slot], r:x.room, s:secName(x.sec), kind:x.kind, m:pMin(DB.examPeriods[x.kind][x.slot])})).sort((x, y) => x.m[0] - y.m[0]);

// right now: absent (you marked it) → not available (teaching or proctoring) → available
const tNow = tid => {
  const t = tById(tid), m = nowMin();
  if (t.absent) return {st:'x', why:'Marked absent'};
  const c = tClassesToday(tid).find(e => m >= e.m[0] && m < e.m[1]);
  if (c) return {st:'n', why:`Teaching ${c.s}`};
  const p = tProctToday(tid).find(e => m >= e.m[0] && m < e.m[1]);
  if (p) return {st:'n', why:`Proctoring ${p.s}`};
  return {st:'a', why:'In Faculty'};
};

const avRows = () => {
  const L = DB.teachers.filter(t => t.active !== false && t.name.toLowerCase().includes(AQ.trim().toLowerCase())).sort((a, b) => a.name.localeCompare(b.name));
  return tbl(['Name', 'Availability', ''], L.map(t => {
    const s = tNow(t.id);
    return `<tr><td data-l="Name"><div class="av"><button class="tlink" onclick="openAv('${t.id}')">${esc(t.name)}</button>${advises(t.id).length ? '<br>' + chipH('f', 'Adviser') : ''}</div></td>
      <td data-l="Availability"><div class="av">${chipH(s.st, ST_L[s.st])}<small class="loc">${esc(s.why)}</small></div></td>
      <td data-l=""><button class="btn ${t.absent ? '' : 'ghost'}" onclick="setAbsent('${t.id}',${!t.absent})">${t.absent ? 'Mark present' : 'Mark absent'}</button></td></tr>`;
  }), 'No teachers found.');
};
const avStats = () => {
  const c = {a:0, n:0, x:0}; DB.teachers.filter(t => t.active !== false).forEach(t => c[tNow(t.id).st]++);
  return ['a', 'n', 'x'].map(k => `<div class="stat"><span>${ST_L[k]}</span><b>${c[k]}</b></div>`).join('');
};
const refreshAv = () => { if ($('#avlist')) { $('#avlist').innerHTML = avRows(); $('#avstats').innerHTML = avStats(); } };
setInterval(refreshAv, 30000);   // follows the real time

const setAbsent = (tid, v) => {
  const t = tById(tid); t.absent = v;
  logA(`Marked ${t.name} as ${v ? 'absent' : 'present'}`); saveDB(); refreshAv();
  toast(v ? `${t.name} is now marked absent 🤒` : `${t.name} is marked present ✅`);
};

/* ----- teacher window: today's classes and proctorship ----- */
document.body.insertAdjacentHTML('beforeend', `<div class="modal" id="avmod" onclick="if(event.target===this)closeAv()"><div class="mbox">
  <div class="mhd"><b id="av-h"></b><button class="btn ghost" onclick="closeAv()">✕</button></div><div class="mbody" id="av-b"></div></div></div>`);
addEventListener('keydown', e => { if (e.key === 'Escape') closeAv(); });
const closeAv = () => $('#avmod').classList.remove('open');
const openAv = id => { AVT = id; AVW = 'c'; drawAv(); $('#avmod').classList.add('open'); };
const avTab = w => { AVW = w; drawAv(); };
const drawAv = () => {
  const t = tById(AVT), s = tNow(t.id), m = nowMin(), cl = tClassesToday(t.id), pr = tProctToday(t.id), p = AVW == 'p', rows = p ? pr : cl;
  const tab = (k, l) => `<button class="tab ${AVW == k ? 'on' : ''}" onclick="avTab('${k}')">${l}</button>`;
  $('#av-h').innerHTML = `${esc(t.name)} ${chipH(s.st, ST_L[s.st])}`;
  $('#av-b').innerHTML = `<div class="tabs" style="margin:10px 0 4px">${tab('c', `Classes (${cl.length})`)}${tab('p', `Proctorship (${pr.length})`)}</div>
    ${t.absent && (cl.length || pr.length) ? `<div class="warn">⚠️ ${esc(t.name)} is absent but has ${cl.length} class${cl.length == 1 ? '' : 'es'} and ${pr.length} proctoring dut${pr.length == 1 ? 'y' : 'ies'} today. Consider changing them in Schedules.</div>` : ''}
    ${tbl([p ? 'Exam Time' : 'Class Time', 'Room', 'Section', p ? 'Type' : 'Subject'], rows.map(r =>
      `<tr class="${m >= r.m[0] && m < r.m[1] ? 'cur' : ''}"><td data-l="Time">${r.t}</td><td data-l="Room">${esc(r.r)}</td><td data-l="Section">${esc(r.s)}</td>
       <td data-l="${p ? 'Type' : 'Subject'}">${p ? (r.kind == 'summ' ? 'Summative' : 'Exam') : esc(r.sub)}</td></tr>`), p ? 'No proctorship today 🎉' : 'No classes today 🎉')}
    <div class="ctrl" style="margin:14px 0 4px"><button class="btn ${t.absent ? '' : 'ghost'}" onclick="setAbsent('${t.id}',${!t.absent});drawAv()">${t.absent ? '✅ Mark present' : '🤒 Mark absent'}</button></div>`;
};

Object.assign(V, {
  avail: () => `<div class="page pgs"><h1 class="ttl">Teacher Availability</h1><div class="panel">
    <div class="bar" style="margin-bottom:12px"><span class="dchip">📅 ${dateStr()}</span></div>
    <div class="tgrid"><div><div class="list" id="avlist" style="max-height:480px">${avRows()}</div></div>
      <div class="tside"><input class="search" placeholder="🔍 Search teacher name" value="${esc(AQ)}" oninput="AQ=this.value;refreshAv()">
        <div class="tstats" id="avstats">${avStats()}</div>
        <small style="display:block;opacity:.65;margin-top:10px">Availability follows the real date and time and the schedules. <b>Absent</b> is set by you with the button.</small></div></div></div></div>`
});
GUIDES.splice(5, 0, ['👩‍🏫', 'How do I mark a teacher absent?', ['Open Teacher Availability in the cabinet.', 'Tap Mark absent next to the teacher, or tap their name to see today\'s classes and proctoring first.', 'Absent teachers show as Absent on the student and teacher pages. The window warns you if they still have classes or proctoring today, so you can change them in Schedules.', 'Tap Mark present when they are back.']]);

/* ---------- ACCOUNTS: students & teachers ---------- */
const AC = {tab:'stu', q:'', sec:'', st:'active', letter:'all', sort:'last-az', page:1, perPage:25, selected:[]};   // account filters and selection
let ARCHIVE_RULES = {student:90, teacher:30};
try { ARCHIVE_RULES = {...ARCHIVE_RULES, ...JSON.parse(localStorage.getItem('acadex_archive_rules') || '{}')}; } catch (e) {}
let ACID = '';                                              // id being edited ('' = new)
const nextStuId = () => '2025-' + String(Math.max(0, ...DB.students.map(s => +s.id.split('-')[1] || 0)) + 1).padStart(5, '0');
const nextTchId = () => 'T-2025-' + String(Math.max(0, ...DB.teachers.map(t => +t.id.split('-')[2] || 0)) + 1).padStart(3, '0');
const isAct = x => x.active !== false;
const isArchived = x => x.archived === true;
// Reads separate name fields when present and derives them from legacy full names otherwise.
const accountNameParts = account => {
  if (account.firstName || account.lastName) return {first:account.firstName || '', last:account.lastName || ''};
  const words = String(account.name || '').trim().split(/\s+/).filter(Boolean);
  return {first:words.shift() || '', last:words.join(' ')};
};

// Formats names as Last, First without changing stored account fields.
const formatAccountName = account => {
  const {first, last} = accountNameParts(account);
  return last ? `${last}, ${first}` : first;
};

// Sorts account records by surname or by their available creation order.
const sortAccounts = (a, b) => {
  if (AC.sort == 'newest' || AC.sort == 'oldest') {
    const order = x => x.createdAt ? new Date(x.createdAt).getTime() : +(String(x.id).match(/\d+$/) || [0])[0];
    return (order(a) - order(b)) * (AC.sort == 'newest' ? -1 : 1);
  }
  const byLast = accountNameParts(a).last.localeCompare(accountNameParts(b).last, undefined, {sensitivity:'base'});
  return (AC.sort == 'last-za' ? -byLast : byLast) || accountNameParts(a).first.localeCompare(accountNameParts(b).first, undefined, {sensitivity:'base'});
};

// Builds pagination controls for the currently filtered account list.
const accountPager = total => {
  const pages = Math.max(1, Math.ceil(total / AC.perPage));
  AC.page = Math.min(AC.page, pages);
  return `<div class="cc" style="justify-content:flex-end;margin-top:12px"><small>${total ? (AC.page - 1) * AC.perPage + 1 : 0}–${Math.min(AC.page * AC.perPage, total)} of ${total}</small><button class="btn ghost" ${AC.page <= 1 ? 'disabled' : ''} onclick="AC.page--;drawAc()">Previous</button><span>Page ${AC.page} of ${pages}</span><button class="btn ghost" ${AC.page >= pages ? 'disabled' : ''} onclick="AC.page++;drawAc()">Next</button><select class="search" style="width:auto" onchange="AC.perPage=+this.value;AC.page=1;drawAc()"><option ${AC.perPage == 25 ? 'selected' : ''}>25</option><option ${AC.perPage == 50 ? 'selected' : ''}>50</option><option ${AC.perPage == 100 ? 'selected' : ''}>100</option></select></div>`;
};
const hit = (x, text) => {
  if (!(text).toLowerCase().includes(AC.q.trim().toLowerCase())) return false;
  if (AC.st == 'archived') return isArchived(x);
  if (isArchived(x)) return AC.st == 'all';
  return AC.st == 'all' || (AC.st == 'active') == isAct(x);
};

// Checks the shared search text and surname-letter filter for an account.
const accountMatches = (account, text) => hit(account, `${text} ${account.name || ''} ${account.firstName || ''} ${account.lastName || ''} ${formatAccountName(account)}`)
  && (AC.letter == 'all' || accountNameParts(account).last.toLocaleUpperCase().startsWith(AC.letter));

const stuRows = () => {
  const L = DB.students.filter(s => accountMatches(s, s.id) && (AC.sec == '' || (AC.sec == '-' ? !s.sec : s.sec == AC.sec))).sort(sortAccounts);
  const act = DB.students.filter(s => !isArchived(s) && isAct(s)).length, arch = DB.students.filter(isArchived).length, none = DB.students.filter(s => !isArchived(s) && isAct(s) && !s.sec).length;
  return `<div class="cc" style="flex-wrap:wrap;margin-bottom:10px">${chipH('a', `${act} active`)}${chipH('x', `${DB.students.length - act - arch} inactive`)}${arch ? chipH('f', `${arch} archived`) : ''}${none ? chipH('f', `${none} without a section`) : ''}<small style="opacity:.65">${L.length} shown</small></div>`
    + `<div class="cc" style="margin:8px 0">${AC.selected.length ? `<button class="btn ghost" onclick="bulkArchiveAccounts()">Archive selected (${AC.selected.length})</button><button class="btn ghost" onclick="bulkScheduleArchive()">Auto archive selected (${AC.selected.length})</button><button class="btn ghost" onclick="exportSelectedAccounts()">Export selected (${AC.selected.length})</button>` : ''}</div>`
    + tbl(['', 'Name', 'ID', 'Section', 'Status', 'Actions'], L.slice((AC.page - 1) * AC.perPage, AC.page * AC.perPage).map(s => `<tr class="clk" onclick="editStu('${s.id}')"><td data-l="Select"><input type="checkbox" ${AC.selected.includes(s.id) ? 'checked' : ''} onclick="event.stopPropagation()" onchange="setAccountSelected('${s.id}',this.checked)"></td><td data-l="Name"><b>${esc(formatAccountName(s))}</b></td><td data-l="ID">${s.id}</td>
      <td data-l="Section">${s.sec ? esc(secName(s.sec)) : chipH('f', 'None')}</td><td data-l="Status">${isArchived(s) ? chipH('x', 'Archived') : isAct(s) ? chipH('a', 'Active') : chipH('x', 'Inactive')}${s.exitDate ? `<small>Graduation: ${esc(s.exitDate)}</small>` : ''}</td><td data-l="Actions"><button class="btn ghost" onclick="event.stopPropagation();archiveAccount('stu','${s.id}')">${isArchived(s) ? 'Restore' : 'Archive'}</button> <button class="btn ghost" onclick="event.stopPropagation();scheduleAccountExit('stu','${s.id}')">Auto archive</button> <button class="btn ghost" onclick="event.stopPropagation();deleteAccount('stu','${s.id}')">Delete</button></td></tr>`), 'No students found.')
    + accountPager(L.length);
};
const tchRows = () => {
  const L = DB.teachers.filter(t => accountMatches(t, `${t.id} ${t.dept}`)).sort(sortAccounts);
  return `<div class="cc" style="flex-wrap:wrap;margin-bottom:10px">${chipH('a', `${DB.teachers.filter(t => !isArchived(t) && isAct(t)).length} active`)}${chipH('x', `${DB.teachers.filter(t => !isArchived(t) && !isAct(t)).length} inactive`)}${DB.teachers.some(isArchived) ? chipH('f', `${DB.teachers.filter(isArchived).length} archived`) : ''}<small style="opacity:.65">${L.length} shown</small></div>`
    + `<div class="cc" style="margin:8px 0">${AC.selected.length ? `<button class="btn ghost" onclick="bulkArchiveAccounts()">Archive selected (${AC.selected.length})</button><button class="btn ghost" onclick="bulkScheduleArchive()">Auto archive selected (${AC.selected.length})</button><button class="btn ghost" onclick="exportSelectedAccounts()">Export selected (${AC.selected.length})</button>` : ''}</div>`
    + tbl(['', 'Name', 'ID', 'Department', 'Sections', 'Status', 'Actions'], L.slice((AC.page - 1) * AC.perPage, AC.page * AC.perPage).map(t => `<tr class="clk" onclick="editTch('${t.id}')"><td data-l="Select"><input type="checkbox" ${AC.selected.includes(t.id) ? 'checked' : ''} onclick="event.stopPropagation()" onchange="setAccountSelected('${t.id}',this.checked)"></td><td data-l="Name"><div class="av"><b>${esc(formatAccountName(t))}</b>${advises(t.id).length ? ' ' + chipH('f', 'Adviser') : ''}</div></td>
      <td data-l="ID">${t.id}</td><td data-l="Department">${esc(t.dept)}</td><td data-l="Sections">${tSections(t.id).length}</td><td data-l="Status">${isArchived(t) ? chipH('x', 'Archived') : isAct(t) ? chipH('a', 'Active') : chipH('x', 'Inactive')}${t.exitDate ? `<small>Resignation: ${esc(t.exitDate)}</small>` : ''}</td><td data-l="Actions"><button class="btn ghost" onclick="event.stopPropagation();archiveAccount('tch','${t.id}')">${isArchived(t) ? 'Restore' : 'Archive'}</button> <button class="btn ghost" onclick="event.stopPropagation();scheduleAccountExit('tch','${t.id}')">Auto archive</button> <button class="btn ghost" onclick="event.stopPropagation();deleteAccount('tch','${t.id}')">Delete</button></td></tr>`), 'No teachers found.') + accountPager(L.length);
};

// Archives or restores an account while preserving its related records.
const archiveAccount = (kind, id) => {
  const list = kind == 'stu' ? DB.students : DB.teachers, account = list.find(x => x.id == id);
  if (!account) return;
  const backup = JSON.stringify(DB);
  if (isArchived(account)) {
    account.archived = false;
    account.active = account.archiveActive !== false;
    delete account.archiveActive;
    delete account.exitDate; delete account.exitReason;
    logA(`Restored ${kind == 'stu' ? 'student' : 'teacher'} account ${id}`);
  } else {
    account.archiveActive = isAct(account);
    account.archived = true; account.active = false;
    logA(`Archived ${kind == 'stu' ? 'student' : 'teacher'} account ${id}`);
  }
  if (!saveDB()) { Object.assign(DB, JSON.parse(backup)); return toast('Could not save this change in browser storage'); }
  acAll(); toast(isArchived(account) ? 'Account archived' : 'Account restored');
};

// Keeps account selection synced with the current list display.
const setAccountSelected = (id, checked) => {
  AC.selected = checked ? [...new Set([...AC.selected, id])] : AC.selected.filter(x => x != id);
  drawAc();
};

// Archives selected current-tab accounts while preserving associated records.
const bulkArchiveAccounts = () => {
  const list = AC.tab == 'stu' ? DB.students : DB.teachers, targets = list.filter(x => AC.selected.includes(x.id) && !isArchived(x));
  if (!targets.length) return toast('Select accounts that are not already archived');
  const backup = JSON.stringify(DB);
  targets.forEach(x => { x.archiveActive = isAct(x); x.archived = true; x.active = false; });
  if (!saveDB()) { Object.assign(DB, JSON.parse(backup)); return toast('Could not save the archive changes in browser storage'); }
  logA(`Archived ${targets.length} ${AC.tab == 'stu' ? 'student' : 'teacher'} account${pl(targets.length)}`);
  AC.selected = []; acAll(); toast(`Archived ${targets.length} account${pl(targets.length)}`);
};

// Schedules the selected accounts for auto-archive using one shared exit date.
const bulkScheduleArchive = () => {
  const list = AC.tab == 'stu' ? DB.students : DB.teachers, targets = list.filter(x => AC.selected.includes(x.id) && !isArchived(x));
  if (!targets.length) return toast('Select accounts that are not already archived');
  const reason = AC.tab == 'stu' ? 'graduation' : 'resignation';
  const date = prompt(`Enter the ${reason} date for the selected accounts (YYYY-MM-DD):`);
  if (date === null) return;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date), parsed = match && new Date(+match[1], +match[2] - 1, +match[3]);
  if (!parsed || parsed.getFullYear() != +match[1] || parsed.getMonth() != +match[2] - 1 || parsed.getDate() != +match[3]) return toast('Enter a valid date as YYYY-MM-DD');
  const backup = JSON.stringify(DB);
  targets.forEach(a => { a.exitDate = date; a.exitReason = reason; });
  if (!saveDB()) { Object.assign(DB, JSON.parse(backup)); return toast('Could not save the auto-archive dates'); }
  logA(`Scheduled auto-archive for ${targets.length} ${AC.tab == 'stu' ? 'student' : 'teacher'} accounts`);
  AC.selected = []; acAll(); toast(`Scheduled ${targets.length} account${pl(targets.length)} for auto-archive`);
};

// Exports selected accounts from the active Students or Teachers tab as CSV.
const exportSelectedAccounts = () => {
  const student = AC.tab == 'stu', list = student ? DB.students : DB.teachers;
  const fields = student ? ['id', 'firstName', 'lastName', 'name', 'sec', 'active', 'archived', 'exitDate'] : ['id', 'firstName', 'lastName', 'name', 'dept', 'email', 'active', 'archived', 'exitDate'];
  const targets = list.filter(x => AC.selected.includes(x.id));
  if (!targets.length) return toast('Select accounts to export');
  const quote = value => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const csv = [fields, ...targets.map(account => fields.map(field => account[field] ?? ''))].map(row => row.map(quote).join(',')).join('\r\n');
  const link = document.createElement('a'), url = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8'}));
  link.href = url; link.download = `${student ? 'students' : 'teachers'}-selected.csv`; link.click(); URL.revokeObjectURL(url);
};

// Deletes selected current-tab accounts and cleans their local references.
const bulkDeleteAccounts = () => {
  const list = AC.tab == 'stu' ? DB.students : DB.teachers, targets = list.filter(x => AC.selected.includes(x.id));
  if (!targets.length) return toast('Select accounts to delete');
  const ids = new Set(targets.map(x => x.id)), backup = JSON.stringify(DB), refs = AC.tab == 'tch'
    ? DB.assigns.filter(a => ids.has(a.teacher)).length + DB.sections.filter(s => ids.has(s.adviser)).length + DB.exams.filter(x => ids.has(x.proctor)).length : 0;
  const message = AC.tab == 'stu'
    ? `Permanently delete ${targets.length} student account${pl(targets.length)} and their saved grades? This cannot be undone.`
    : `Permanently delete ${targets.length} teacher account${pl(targets.length)} and ${refs} assignment, adviser, or proctor reference${pl(refs)}? This cannot be undone.`;
  if (!confirm(message)) return;
  for (let i = list.length - 1; i >= 0; i--) if (ids.has(list[i].id)) list.splice(i, 1);
  if (AC.tab == 'tch') {
    DB.assigns = DB.assigns.filter(a => !ids.has(a.teacher));
    DB.sections.forEach(s => { if (ids.has(s.adviser)) s.adviser = ''; });
    DB.exams.forEach(x => { if (ids.has(x.proctor)) x.proctor = ''; });
  }
  if (!saveDB()) { Object.assign(DB, JSON.parse(backup)); return toast('Could not save the deletion in browser storage'); }
  if (AC.tab == 'stu') try {
    const grades = JSON.parse(localStorage.getItem('acadex_t_grades') || '{}');
    Object.values(grades).forEach(assignment => ids.forEach(id => { if (assignment) delete assignment[id]; }));
    localStorage.setItem('acadex_t_grades', JSON.stringify(grades));
  } catch (e) { toast('Accounts deleted, but saved grades could not be cleaned up'); }
  logA(`Permanently deleted ${targets.length} ${AC.tab == 'stu' ? 'student' : 'teacher'} account${pl(targets.length)}`);
  AC.selected = []; acAll(); toast(`Permanently deleted ${targets.length} account${pl(targets.length)}`);
};

// Routes the single-account delete button through the bulk confirmation flow.
const deleteAccount = (kind, id) => {
  AC.tab = kind; AC.selected = [id]; acAll(); bulkDeleteAccounts();
};

// Sets the graduation or resignation date used by automatic archive rules.
const scheduleAccountExit = (kind, id) => {
  const list = kind == 'stu' ? DB.students : DB.teachers, account = list.find(x => x.id == id);
  if (!account) return;
  const reason = kind == 'stu' ? 'graduation' : 'resignation';
  const date = prompt(`Enter the ${reason} date (YYYY-MM-DD):`, account.exitDate || '');
  if (date === null) return;
  if (date) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date), parsed = match && new Date(+match[1], +match[2] - 1, +match[3]);
    if (!parsed || parsed.getFullYear() != +match[1] || parsed.getMonth() != +match[2] - 1 || parsed.getDate() != +match[3]) return toast('Enter a valid date as YYYY-MM-DD');
  }
  account.exitReason = reason; account.exitDate = date;
  if (!date) { delete account.exitReason; delete account.exitDate; }
  saveDB(); logA(`${date ? 'Scheduled' : 'Cleared'} auto-archive for ${account.name}`); acAll();
};

// Archives accounts whose exit date plus the configured delay has passed.
const runAutoArchive = () => {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let count = 0;
  [['student', DB.students], ['teacher', DB.teachers]].forEach(([kind, list]) => list.forEach(a => {
    if (!a.exitDate || isArchived(a)) return;
    const due = new Date(a.exitDate + 'T00:00:00');
    due.setDate(due.getDate() + Math.max(0, +ARCHIVE_RULES[kind] || 0));
    if (due <= today) { a.archiveActive = isAct(a); a.archived = true; a.active = false; count++; }
  }));
  if (count) { saveDB(); logA(`Auto-archived ${count} account${pl(count)}`); acAll(); }
};

// Saves demo archive delays for graduation and resignation.
const saveArchiveRules = () => {
  ARCHIVE_RULES.student = Math.max(0, Math.floor(+$('#ar-student').value || 0));
  ARCHIVE_RULES.teacher = Math.max(0, Math.floor(+$('#ar-teacher').value || 0));
  try { localStorage.setItem('acadex_archive_rules', JSON.stringify(ARCHIVE_RULES)); toast('Auto-archive delays saved'); runAutoArchive(); }
  catch (e) { toast('Could not save the auto-archive delays'); }
};

const drawAc = () => { $('#aclist').innerHTML = AC.tab == 'stu' ? stuRows() : tchRows(); };
const acHTML = () => {
  const stu = AC.tab == 'stu', tab = (k, l) => `<button class="tab ${AC.tab == k ? 'on' : ''}" onclick="AC.tab='${k}';AC.page=1;AC.selected=[];acAll()">${l}</button>`;
  const so = (v, l) => `<option value="${v}" ${AC.st == v ? 'selected' : ''}>${l}</option>`;
  const letters = ['all', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
  return `<div class="hd"><div class="tabs">${tab('stu', '👩‍🎓 Students')}${tab('tch', '🧑‍🏫 Teachers')}</div><div class="cc"><button class="btn ghost" onclick="openImport()">Import CSV</button><button class="btn" onclick="${stu ? 'newStu()' : 'newTch()'}">+ New ${stu ? 'student' : 'teacher'}</button></div></div>
    <div class="panel" style="margin-top:12px;padding:12px"><b>Demo auto-archive</b><div class="cc" style="justify-content:flex-start;margin-top:8px"><label>Students: days after graduation<input class="search" id="ar-student" type="number" min="0" value="${ARCHIVE_RULES.student}" style="width:130px"></label><label>Teachers: days after resignation<input class="search" id="ar-teacher" type="number" min="0" value="${ARCHIVE_RULES.teacher}" style="width:130px"></label><button class="btn ghost" onclick="saveArchiveRules()">Save delays</button></div><small style="display:block;margin-top:6px;opacity:.7">Set a graduation or resignation date with Auto archive. Accounts archive after the number of days above.</small></div>
    <div class="fgrid" style="margin:12px 0"><input class="search" placeholder="🔍 Search name or ID" value="${esc(AC.q)}" oninput="AC.q=this.value;AC.page=1;drawAc()">
      ${stu ? `<select class="search" onchange="AC.sec=this.value;AC.page=1;acAll()"><option value="">All sections</option><option value="-" ${AC.sec == '-' ? 'selected' : ''}>No section</option>${
        DB.sections.map(s => `<option value="${s.id}" ${AC.sec == s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>` : ''}
      <select class="search" onchange="AC.st=this.value;AC.page=1;acAll()">${so('active', 'Active')}${so('inactive', 'Inactive')}${so('archived', 'Archived')}${so('all', 'All')}</select><select class="search" aria-label="Last-name initial" onchange="AC.letter=this.value;AC.page=1;acAll()">${letters.map(letter => `<option value="${letter}" ${AC.letter == letter ? 'selected' : ''}>${letter == 'all' ? 'All initials' : letter}</option>`).join('')}</select><select class="search" aria-label="Sort accounts" onchange="AC.sort=this.value;AC.page=1;acAll()"><option value="last-az" ${AC.sort == 'last-az' ? 'selected' : ''}>Last name A–Z</option><option value="last-za" ${AC.sort == 'last-za' ? 'selected' : ''}>Last name Z–A</option><option value="newest" ${AC.sort == 'newest' ? 'selected' : ''}>Newest accounts</option><option value="oldest" ${AC.sort == 'oldest' ? 'selected' : ''}>Oldest accounts</option></select></div>
    <div id="aclist">${stu ? stuRows() : tchRows()}</div>
    <div class="warn" style="margin-top:12px">ℹ️ Archived accounts can be restored. Permanent deletion removes linked local records. Backend login provisioning remains to be connected.</div>`;
};
const acAll = () => { const b = $('#acbody'); if (b) b.innerHTML = acHTML(); };

// Opens the CSV importer using the currently selected account type.
const openImport = () => {
  $('#import-h').textContent = `Import ${AC.tab == 'stu' ? 'students' : 'teachers'}`;
  $('#import-format').textContent = AC.tab == 'stu' ? 'CSV columns: id,name,sec (section ID; sec may be blank)' : 'CSV columns: id,name,dept,email (email may be blank)';
  $('#import-csv').value = '';
  $('#import-file').value = '';
  $('#import-result').textContent = '';
  $('#importmod').classList.add('open');
};

// Parses CSV rows, including quoted values and escaped quotes.
const parseCSV = text => {
  const rows = [], row = [];
  let cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted && c == '"' && text[i + 1] == '"') { cell += '"'; i++; }
    else if (c == '"') quoted = !quoted;
    else if (!quoted && c == ',') { row.push(cell.trim()); cell = ''; }
    else if (!quoted && (c == '\n' || c == '\r')) {
      if (c == '\r' && text[i + 1] == '\n') i++;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push([...row]);
      row.length = 0; cell = '';
    } else cell += c;
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push([...row]);
  return rows;
};

// Imports valid CSV records into the selected local account array.
const importAccounts = () => {
  const rows = parseCSV($('#import-csv').value);
  if (rows.length < 2) return toast('Paste a CSV header and at least one account row');
  const heads = rows.shift().map(h => h.toLowerCase()), required = AC.tab == 'stu' ? ['id', 'name', 'sec'] : ['id', 'name', 'dept', 'email'];
  if (required.some(h => !heads.includes(h))) return toast(`CSV needs these columns: ${required.join(', ')}`);
  const ix = Object.fromEntries(required.map(h => [h, heads.indexOf(h)])), existing = new Set((AC.tab == 'stu' ? DB.students : DB.teachers).map(a => a.id));
  const seen = new Set(), added = [], errors = [];
  rows.forEach((cells, i) => {
    const id = cells[ix.id] || '', name = cells[ix.name] || '';
    if (!id || !name) return errors.push(`Row ${i + 2}: ID and name are required`);
    if (existing.has(id) || seen.has(id)) return errors.push(`Row ${i + 2}: duplicate ID ${id}`);
    if (AC.tab == 'stu') {
      const sec = cells[ix.sec] || '';
      if (sec && !secById(sec)) return errors.push(`Row ${i + 2}: unknown section ${sec}`);
      added.push({id, name, sec, active:true, createdAt:new Date().toISOString()});
    } else added.push({id, name, dept:cells[ix.dept] || '', email:cells[ix.email] || '', absent:false, active:true, createdAt:new Date().toISOString()});
    seen.add(id);
  });
  if (!added.length) { $('#import-result').textContent = errors.slice(0, 4).join(' • ') || 'No valid account rows found.'; return; }
  const list = AC.tab == 'stu' ? DB.students : DB.teachers;
  list.push(...added);
  if (!saveDB()) { list.splice(list.length - added.length, added.length); return toast('Could not save these accounts in browser storage'); }
  logA(`Bulk imported ${added.length} ${AC.tab == 'stu' ? 'student' : 'teacher'} accounts`);
  closeImport(); acAll(); toast(`Imported ${added.length} account${pl(added.length)}${errors.length ? `; skipped ${errors.length} invalid or duplicate row${pl(errors.length)}` : ''}`);
};

// Closes the bulk account import dialog.
const closeImport = () => $('#importmod').classList.remove('open');

// Loads a selected CSV file into the import text area.
const loadImportFile = file => {
  if (!file) return;
  file.text().then(text => { $('#import-csv').value = text; }).catch(() => toast('Could not read that CSV file'));
};

document.body.insertAdjacentHTML('beforeend', `<div class="modal" id="importmod" onclick="if(event.target===this)closeImport()"><div class="mbox">
  <div class="mhd"><b id="import-h">Import accounts</b><button class="btn ghost" onclick="closeImport()">✕</button></div>
  <div class="mbody" style="display:flex;flex-direction:column;gap:10px;padding-top:12px">
    <p id="import-format" class="empty"></p>
    <label class="btn ghost" style="align-self:flex-start;cursor:pointer">Choose CSV file<input id="import-file" type="file" accept=".csv,text/csv" hidden onchange="loadImportFile(this.files[0])"></label>
    <textarea class="search" id="import-csv" rows="10" placeholder="Paste CSV content here" spellcheck="false" style="resize:vertical"></textarea>
    <p id="import-result" class="empty"></p>
    <div class="ctrl" style="margin:4px 0"><button class="btn ghost" onclick="closeImport()">Cancel</button><button class="btn" onclick="importAccounts()">Import accounts</button></div>
  </div></div></div>`);

/* ----- student & teacher windows ----- */
document.body.insertAdjacentHTML('beforeend', `
<div class="modal" id="stumod" onclick="if(event.target===this)closeAcM()"><div class="mbox">
  <div class="mhd"><b id="st-h"></b><button class="btn ghost" onclick="closeAcM()">✕</button></div>
  <div class="mbody" style="display:flex;flex-direction:column;gap:10px;padding-top:12px">
    <label class="lgf">Full name<input class="search" id="st-n" maxlength="60"></label>
    <label class="lgf">Student ID<input class="search" id="st-i" maxlength="20"></label>
    <label class="lgf">Section<select class="search" id="st-s"></select></label>
    <label class="cc" style="font-weight:600;justify-content:space-between">Active account<span class="sw"><input type="checkbox" id="st-a"><span></span></span></label>
    <div class="ctrl" style="margin:6px 0"><button class="btn ghost" id="st-rp" onclick="resetPw()">🔑 Reset password</button><button class="btn ghost" onclick="closeAcM()">Cancel</button><button class="btn" onclick="saveStu()">Save</button></div>
  </div></div></div>
<div class="modal" id="tchmod" onclick="if(event.target===this)closeAcM()"><div class="mbox">
  <div class="mhd"><b id="tc-h"></b><button class="btn ghost" onclick="closeAcM()">✕</button></div>
  <div class="mbody" style="display:flex;flex-direction:column;gap:10px;padding-top:12px">
    <label class="lgf">Full name<input class="search" id="tc-n" maxlength="60"></label>
    <label class="lgf">Employee ID<input class="search" id="tc-i" maxlength="20"></label>
    <label class="lgf">Department<input class="search" id="tc-d" maxlength="40"></label>
    <label class="lgf">Email<input class="search" id="tc-e" type="email" maxlength="80"></label>
    <label class="cc" style="font-weight:600;justify-content:space-between">Active account<span class="sw"><input type="checkbox" id="tc-a"><span></span></span></label>
    <div class="ctrl" style="margin:6px 0"><button class="btn ghost" id="tc-rp" onclick="resetPw()">🔑 Reset password</button><button class="btn ghost" onclick="closeAcM()">Cancel</button><button class="btn" onclick="saveTch()">Save</button></div>
  </div></div></div>`);
addEventListener('keydown', e => { if (e.key === 'Escape') closeAcM(); });
const closeAcM = () => { $('#stumod').classList.remove('open'); $('#tchmod').classList.remove('open'); };
const resetPw = () => { logA(`Requested a password reset for ${ACID}`); toast('Password reset links will be emailed once the backend is connected 🔧'); };

const editStu = id => {
  ACID = id;
  const s = id ? DB.students.find(x => x.id == id) : {id:nextStuId(), name:'', sec:AC.sec && AC.sec != '-' ? AC.sec : '', active:true};
  $('#st-h').textContent = id ? 'Edit student' : 'New student';
  $('#st-n').value = s.name; $('#st-i').value = s.id; $('#st-i').readOnly = !!id; $('#st-a').checked = isAct(s);
  $('#st-s').innerHTML = `<option value="">— No section —</option>` + DB.sections.map(x => `<option value="${x.id}" ${x.id == s.sec ? 'selected' : ''}>${esc(x.name)} • Grade ${x.grade}</option>`).join('');
  $('#st-rp').style.display = id ? '' : 'none';
  $('#stumod').classList.add('open');
};
const newStu = () => editStu('');
const saveStu = () => {
  const n = $('#st-n').value.trim(), id = $('#st-i').value.trim(), sec = $('#st-s').value, act = $('#st-a').checked;
  if (!n) return toast('Please add the student\'s name ✍️');
  if (!id) return toast('Please add a student ID');
  if (!ACID) { if (DB.students.some(x => x.id == id)) return toast('That student ID already exists'); DB.students.push({id, name:n, sec, active:act, createdAt:new Date().toISOString()}); logA(`Added the student ${n} (${id})${sec ? ' to ' + secName(sec) : ''}`); }
  else { const s = DB.students.find(x => x.id == ACID), moved = s.sec != sec; Object.assign(s, {name:n, sec, active:act}); logA(`Edited the student ${n}${moved ? `, moved to ${sec ? secName(sec) : 'no section'}` : ''}${act ? '' : ' (inactive)'}`); }
  saveDB(); closeAcM(); acAll(); toast('Saved ✅');
};
const editTch = id => {
  ACID = id;
  const t = id ? tById(id) : {id:nextTchId(), name:'', dept:'', email:'', active:true};
  $('#tc-h').textContent = id ? 'Edit teacher' : 'New teacher';
  $('#tc-n').value = t.name; $('#tc-i').value = t.id; $('#tc-i').readOnly = !!id; $('#tc-d').value = t.dept; $('#tc-e').value = t.email || ''; $('#tc-a').checked = isAct(t);
  $('#tc-rp').style.display = id ? '' : 'none';
  $('#tchmod').classList.add('open');
};
const newTch = () => editTch('');
const saveTch = () => {
  const n = $('#tc-n').value.trim(), id = $('#tc-i').value.trim(), dept = $('#tc-d').value.trim(), email = $('#tc-e').value.trim(), act = $('#tc-a').checked;
  if (!n) return toast('Please add the teacher\'s name ✍️');
  if (!id) return toast('Please add an employee ID');
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return toast('That email does not look right');
  if (!ACID) { if (tById(id)) return toast('That employee ID already exists'); DB.teachers.push({id, name:n, dept, email, absent:false, active:act, createdAt:new Date().toISOString()}); logA(`Added the teacher ${n} (${id})`); }
  else {
    const t = tById(ACID);
    if (isAct(t) && !act) {   // deactivating: free up everything they were responsible for
      const k = DB.assigns.filter(a => a.teacher == ACID).length;
      if (!confirm(`${n} teaches ${k} subject${pl(k)}. Deactivating removes these assignments (and any adviser or proctor roles). Continue?`)) return;
      DB.assigns = DB.assigns.filter(a => a.teacher != ACID);
      DB.sections.forEach(s => { if (s.adviser == ACID) s.adviser = ''; });
      DB.exams.forEach(x => { if (x.proctor == ACID) x.proctor = ''; });
    }
    Object.assign(t, {name:n, dept, email, active:act}); logA(`Edited the teacher ${n}${act ? '' : ' (inactive)'}`);
  }
  saveDB(); closeAcM(); acAll(); toast('Saved ✅');
};

Object.assign(V, {accounts: () => { runAutoArchive(); return `<div class="page pgs"><h1 class="ttl">Accounts</h1><div class="panel" id="acbody">${acHTML()}</div></div>`; }});
setInterval(runAutoArchive, 60000);
GUIDES.splice(6, 0, ['👥', 'How do I manage accounts?', ['Open Accounts in the cabinet. Use the Students and Teachers tabs, and the search and filters, to find someone.', 'Tap + New to add an account, or tap a row to edit it. To move a student, change their section.', 'Use the Active switch to deactivate an account instead of deleting it, so grades and records are kept. Deactivating a teacher also removes their subject assignments, adviser role and proctoring.']]);

// Needs Attention: students without a section
const needs1 = needs;
needs = () => {
  const out = needs1(), ns = DB.students.filter(s => isAct(s) && !s.sec).length;
  if (ns) out.push(['👩‍🎓', `${ns} student${pl(ns)} without a section`, 'Put them in a section in Accounts', 'accounts']);
  return out;
};

/* NEXT BLOCKS GO ABOVE THIS LINE */

route(); // always the last line
