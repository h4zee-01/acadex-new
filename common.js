/* ---------- LOGIN GUARD (Supabase) ---------- */
const getSession = () => {
  try { const s = JSON.parse(localStorage.getItem('acadex_session') || 'null'); return s && s.exp > Date.now() ? s : null; } catch (e) { return null; }
};
const SESSION = getSession(), NEED = document.body.dataset.role;

// Clears the local cache, signs out of Supabase and returns to the login page
const kickOut = async () => {
  localStorage.removeItem('acadex_session');
  try { await sb.auth.signOut(); } catch (e) {}
  location.replace('index.html');
};

// The page stays hidden until Supabase confirms a valid session AND the real role matches this page
(async () => {
  try {
    if (!NEED) { document.body.hidden = false; return; }
    if (!SESSION) return kickOut();
    const {data:{session}} = await sb.auth.getSession();
    if (!session) return kickOut();
    const {data:p, error} = await sb.from('profiles').select('role,active').eq('id', session.user.id).single();
    if (error || !p || !p.active || p.role !== NEED) return kickOut();
    document.body.hidden = false;
  } catch (e) { kickOut(); }
})();

/* ===== common.js: shared by the student, teacher (and later admin) pages ===== */
const $ = s => document.querySelector(s);
const COMPACT_LISTS = {};

// Builds a reusable list that shows a few rows until the user expands it.
const compactListHTML = (id, rows, limit = 4) => {
  COMPACT_LISTS[id] = {rows, limit, open:COMPACT_LISTS[id]?.open || false};
  const state = COMPACT_LISTS[id], shown = state.open ? rows : rows.slice(0, limit);
  return shown.join('') + (rows.length > limit ? `<button class="btn ghost compact-more" onclick="toggleCompactList('${id}')">${state.open ? 'Show less' : `Show more (${rows.length - limit})`}</button>` : '');
};

// Expands or collapses a list registered with compactListHTML.
const toggleCompactList = id => {
  const state = COMPACT_LISTS[id], el = $('#' + id);
  if (!state || !el) return;
  state.open = !state.open;
  el.innerHTML = compactListHTML(id, state.rows, state.limit);
};
const toast = m => {
  const e = $('#toast'); e.textContent = m; e.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 2200);
};
const V = {};   // every page registers its views here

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


  /* ---------- HOME: CALENDAR & COURSES ---------- */
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
let CM = new Date(); CM.setDate(1);   // month being shown
let CD = iso(new Date());             // selected day

// every deadline + exam/summative date, grouped by day
let evMap = () => {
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
try { announcements.unshift(...JSON.parse(localStorage.getItem('acadex_ann_admin') || '[]')); } catch (e) {}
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
    <aside class="panel hside"><h2>📚 My Courses</h2><div class="list" id="student-courses" style="max-height:440px">${
      compactListHTML('student-courses', subjects.map(s => `<div class="row"><div>${s.ico} ${s.name}<small>${left(s)} task${left(s) == 1 ? '' : 's'} left</small></div>
        <button class="btn" onclick="location.hash='#subject/${s.id}'">Open</button></div>`))}</div></aside></div>`;
};

/* ---------- THEME (themes, colors, font, background image) ---------- */
const BASE = {
  light:{'--bg':'#ffffff', '--card':'#ffffff', '--soft':'#eef3ff', '--line':'#dbe4fb', '--ink':'#14224d', '--blue':'#2563eb', '--deep':'#1e40af', '--head':'#2563eb', '--btnt':'#ffffff'},
  dark: {'--bg':'#0f1530', '--card':'#222c58', '--soft':'#182046', '--line':'#33407a', '--ink':'#e6eaff', '--blue':'#4b7bf5', '--deep':'#1e40af', '--head':'#8fb1ff', '--btnt':'#ffffff'}
};
const THEMES = {   // ready-made looks: add your own!
  ocean:   {n:'Ocean',    sw:['#2563eb', '#eef3ff']},
  midnight:{n:'Midnight', dark:true, sw:['#4b7bf5', '#182046']},
  blossom: {n:'Blossom',  bg:'#fff5f8', panel:'#fde4ee', line:'#f6c1d6', accent:'#d6336c', head:'#c2255c', fc:'#4a1d2e', sw:['#d6336c', '#fde4ee']},
  mint:    {n:'Mint',     bg:'#f2fbf6', panel:'#dff5e8', line:'#b7e4c7', accent:'#2f9e63', head:'#237a4b', fc:'#173a28', sw:['#2f9e63', '#dff5e8']},
  lavender:{n:'Lavender', bg:'#f7f4ff', panel:'#e9e2fb', line:'#d0c4f3', accent:'#7048e8', head:'#5f3dc4', fc:'#2b2250', sw:['#7048e8', '#e9e2fb']},
  sunset:  {n:'Sunset',   bg:'#fff8f0', panel:'#ffe9d2', line:'#f8cfa3', accent:'#e8590c', head:'#d9480f', fc:'#4a2a12', sw:['#e8590c', '#ffe9d2']}
};
const THKEYS = ['bg', 'panel', 'line', 'accent', 'head', 'fc', 'btnt'];
const FONTS = {default:"'Segoe UI',system-ui,sans-serif", arial:"Arial,Helvetica,sans-serif", georgia:"Georgia,serif",
  verdana:"Verdana,Geneva,sans-serif", trebuchet:"'Trebuchet MS',sans-serif", courier:"'Courier New',monospace"};
const FNAMES = {default:'Default (Segoe UI)', arial:'Arial', georgia:'Georgia (serif)', verdana:'Verdana', trebuchet:'Trebuchet MS', courier:'Courier New (mono)'};
const DEF = {dark:false, bg:'', panel:'', line:'', accent:'', head:'', fc:'', btnt:'', font:'default', img:'', theme:'ocean'};

const shade = (hex, f) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.substr(i, 2), 16) * (1 + f)).toString(16).padStart(2, '0')).join('');
const applyTheme = (el, t) => {
  el.classList.toggle('dark', !!t.dark);
  const v = {...BASE[t.dark ? 'dark' : 'light']};
  if (t.bg) v['--bg'] = t.bg;
  if (t.panel) v['--soft'] = t.panel;
  if (t.line) v['--line'] = t.line;
  if (t.fc) v['--ink'] = t.fc;
  if (t.accent) { v['--blue'] = t.accent; v['--deep'] = shade(t.accent, -.3); v['--head'] = t.accent; }
  if (t.head) v['--head'] = t.head;
  if (t.btnt) v['--btnt'] = t.btnt;
  v['--font'] = FONTS[t.font] || FONTS.default;
  v['--bgimg'] = t.img ? `url("${t.img}")` : 'none';
  for (const k in v) el.style.setProperty(k, v[k]);
};
let TH = {...DEF};
try { TH = {...DEF, ...JSON.parse(localStorage.getItem('acadex_theme') || '{}')}; } catch (e) {}
applyTheme(document.documentElement, TH);

// warns about hard-to-read color combinations
const lum = h => { const c = [1, 3, 5].map(i => { const x = parseInt(h.substr(i, 2), 16) / 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const warnList = () => {
  const m = BASE[DR.dark ? 'dark' : 'light'], bg = DR.bg || m['--bg'], pn = DR.panel || m['--soft'], ink = DR.fc || m['--ink'],
    hd = DR.head || DR.accent || m['--head'], ac = DR.accent || m['--blue'], bt = DR.btnt || m['--btnt'], w = [];
  if (ratio(ink, pn) < 3.5 || ratio(ink, bg) < 3.5) w.push('Your font color is hard to read on your background or tab color.');
  if (Math.min(ratio(hd, pn), ratio(hd, bg)) < 3) w.push('Your heading color is hard to read on your background or tab color.');
  if (ratio(bt, ac) < 3) w.push('Your button text color is hard to read on your buttons.');
  return w;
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
  q('c-line').value = DR.line || m['--line'];
  q('c-accent').value = DR.accent || m['--blue'];
  q('c-head').value = DR.head || DR.accent || m['--head'];
  q('c-btnt').value = DR.btnt || m['--btnt'];
  q('c-fc').value = DR.fc || m['--ink'];
  q('c-font').value = DR.font || 'default';
  q('c-img').textContent = DR.img ? 'Image added ✓' : 'No image';
  document.querySelectorAll('.swt').forEach(b => b.classList.toggle('on', b.dataset.k == DR.theme));
  q('c-warn').innerHTML = warnList().map(x => '⚠️ ' + x).join('<br>');
};
const dr = (k, v) => {
  DR[k] = v;
  if (k != 'font' && k != 'img') DR.theme = '';
  if (k == 'bg' && v) DR.dark = false;  // custom background color → dark mode off
  if (k == 'dark' && v) DR.bg = '';     // dark mode on → clear the custom background color
  applyTheme($('#pv'), DR); syncCtl();
};
const pickTheme = k => {
  const t = THEMES[k], o = {dark: !!t.dark, theme: k};
  THKEYS.forEach(x => o[x] = t[x] || '');
  DR = {...DR, ...o}; applyTheme($('#pv'), DR); syncCtl();
};
const resetDR = () => { DR = {...DEF}; applyTheme($('#pv'), DR); syncCtl(); };
const saveTheme = () => {
  TH = {...DR}; applyTheme(document.documentElement, TH);
  try { localStorage.setItem('acadex_theme', JSON.stringify(TH)); toast('Saved ✅'); }
  catch (e) { toast('Saved, but the image is too big to keep after a refresh'); }
};

/* ---------- CROP TOOL (drag to move, slider to zoom) ---------- */
document.body.insertAdjacentHTML('beforeend', `<div class="modal" id="cmodal"><div class="mbox">
  <div class="mhd"><b>Crop image</b><button class="btn ghost" onclick="closeCrop()">✕</button></div>
  <div class="mbody" style="text-align:center">
    <p class="empty" style="padding:6px 0">Drag the image to move it • use the slider to zoom</p>
    <canvas id="ccv"></canvas>
    <div><input type="range" id="czoom" min="1" max="3" step=".01" value="1" style="width:80%;margin:12px 0"></div>
    <div id="cshape"><button class="btn ghost" onclick="reShape(16/9,1280)">Wide</button><button class="btn ghost" onclick="reShape(9/16,720)">Tall (phone)</button></div>
    <div class="ctrl" style="margin:12px 0"><button class="btn ghost" onclick="closeCrop()">Cancel</button><button class="btn" onclick="doCrop()">Crop &amp; use</button></div>
  </div></div></div>`);
let CR = null;
const drawCrop = () => {
  const {im, W, H} = CR, w = im.width * CR.s, h = im.height * CR.s;
  CR.x = Math.min(0, Math.max(W - w, CR.x)); CR.y = Math.min(0, Math.max(H - h, CR.y));
  const g = $('#ccv').getContext('2d'); g.clearRect(0, 0, W, H); g.drawImage(im, CR.x, CR.y, w, h);
};
const initCrop = (im, o) => {
  const W = Math.min(o.ratio < 1 ? 200 : 320, innerWidth - 90), H = Math.round(W / o.ratio), c = $('#ccv');
  c.width = W; c.height = H; c.style.borderRadius = o.round ? '50%' : '12px';
  const min = Math.max(W / im.width, H / im.height);
  CR = {im, o, W, H, min, s: min, x: (W - im.width * min) / 2, y: (H - im.height * min) / 2};
  $('#czoom').value = 1; $('#cshape').style.display = o.shapes ? 'flex' : 'none'; drawCrop();
};
const reShape = (ratio, out) => initCrop(CR.im, {...CR.o, ratio, out});
const openCrop = (file, o) => {
  if (!file) return;
  document.querySelectorAll('input[type=file]').forEach(i => i.value = ''); // lets you pick the same file again later
    if (tooBig(file, MAX_IMG_MB)) return;
  const r = new FileReader();
  r.onload = () => { const im = new Image(); im.onload = () => { initCrop(im, o); $('#cmodal').classList.add('open'); }; im.src = r.result; };
  r.readAsDataURL(file);
};
const closeCrop = () => $('#cmodal').classList.remove('open');
const doCrop = () => {
  const {im, W, H, o} = CR, k = o.out / W, c = document.createElement('canvas');
  c.width = o.out; c.height = Math.round(H * k);
  c.getContext('2d').drawImage(im, CR.x * k, CR.y * k, im.width * CR.s * k, im.height * CR.s * k);
  closeCrop(); o.cb(c.toDataURL('image/jpeg', .85));
};
{
  const cc = $('#ccv'); let d = null;
  cc.onpointerdown = e => { d = {x: e.clientX, y: e.clientY, ox: CR.x, oy: CR.y}; cc.setPointerCapture(e.pointerId); };
  cc.onpointermove = e => { if (!d) return; CR.x = d.ox + e.clientX - d.x; CR.y = d.oy + e.clientY - d.y; drawCrop(); };
  cc.onpointerup = cc.onpointercancel = () => { d = null; };
  $('#czoom').oninput = e => {
    const k = +e.target.value, cx = (CR.W / 2 - CR.x) / CR.s, cy = (CR.H / 2 - CR.y) / CR.s;
    CR.s = CR.min * k; CR.x = CR.W / 2 - cx * CR.s; CR.y = CR.H / 2 - cy * CR.s; drawCrop();
  };
}
const pickBg = f => openCrop(f, {ratio:16 / 9, out:1280, shapes:true, cb:u => dr('img', u)});
const pickPic = f => openCrop(f, {ratio:1, out:256, round:true, cb:u => { setPic(u); route(); toast('Profile picture updated ✅'); }});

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
    const col = (id, key) => `<span class="cc"><input type="color" id="${id}" oninput="dr('${key}',this.value)"><button class="btn ghost" onclick="dr('${key}','')">Reset</button></span>`;
    return `<div class="page"><button class="btn ghost back" onclick="history.back()">← Back</button><div class="cgrid2">
      <div class="panel cprev"><h2>Live preview</h2><div class="pv" id="pv">
        <div class="pvtop"><span class="ibtn burger" style="width:38px;height:38px"><span></span><span></span><span></span></span><b class="brand">ACADEX</b></div>
        <div class="welcome"><h1>Welcome, Student! 👋</h1></div>
        <div class="panel"><h2>📢 Announcements</h2>
          <div class="row"><div>Announcement title<small>Posted by Admin • Today</small></div><button class="btn">Open</button></div>
          <div class="row hidem" style="margin-top:8px"><div>Another announcement<small>Posted by Teacher • Yesterday</small></div><button class="btn ghost">Read</button></div></div></div></div>
      <div class="panel cset"><h2>Customize</h2><div class="warn" id="c-warn"></div>
        <div class="opt" style="display:block"><b>🎨 Theme</b><small>Pick a ready-made look, then tweak it if you want</small>
          <div class="sws">${Object.keys(THEMES).map(k => `<button class="swt" data-k="${k}" onclick="pickTheme('${k}')"><b class="dp"><i style="background:${THEMES[k].sw[0]}"></i><i style="background:${THEMES[k].sw[1]}"></i></b><small>${THEMES[k].n}</small></button>`).join('')}</div></div>
        ${opt('🌙 Dark mode', 'Easier on the eyes at night', `<label class="sw"><input type="checkbox" id="c-dark" onchange="dr('dark',this.checked)"><span></span></label>`)}
        ${opt('Background color', 'Turns dark mode off', col('c-bg', 'bg'))}
        ${opt('Tab color', 'Calendar, announcements, and all the squares', col('c-panel', 'panel'))}
        ${opt('Outline color', 'Borders of the tabs and elements', col('c-line', 'line'))}
        ${opt('Accent color', 'Buttons, burger menu lines and icons', col('c-accent', 'accent'))}
        ${opt('Heading color', 'Titles and headings', col('c-head', 'head'))}
        ${opt('Button text color', 'Text inside the buttons', col('c-btnt', 'btnt'))}
        ${opt('Font style', 'Pick how the text looks', `<select id="c-font" onchange="dr('font',this.value)">${Object.keys(FNAMES).map(k => `<option value="${k}">${FNAMES[k]}</option>`).join('')}</select>`)}
        ${opt('Font color', 'Color of the main text', col('c-fc', 'fc'))}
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

/* ---------- BURGER MENU PAGES ---------- */
// --- settings (saved on this device for now) ---
const SDEF = {n:{deadline:true, announce:true, messages:true, grades:true, schedule:true}, reduce:false, size:'m'};
let SET = JSON.parse(JSON.stringify(SDEF));
try { const s = JSON.parse(localStorage.getItem('acadex_settings') || 'null'); if (s) SET = {...SET, ...s, n:{...SET.n, ...(s.n || {})}}; } catch (e) {}
const saveSet = () => { try { localStorage.setItem('acadex_settings', JSON.stringify(SET)); } catch (e) {} };
const applySet = () => {
  const h = document.documentElement;
  h.classList.toggle('reduce', SET.reduce);
  ['s', 'm', 'l'].forEach(k => h.classList.toggle('fs-' + k, SET.size == k));
};
applySet();
const setN = (k, v) => { SET.n[k] = v; saveSet(); toast(v ? 'Turned on 🔔' : 'Turned off 🔕'); };
const setReduce = v => { SET.reduce = v; saveSet(); applySet(); };
const setSize = k => {
  SET.size = k; saveSet(); applySet();
  document.querySelectorAll('.szb').forEach(b => b.classList.toggle('on', b.dataset.k == k));
};
const resetData = () => {
  if (!confirm('Reset all saved settings, theme and profile picture on this device?')) return;
  Object.keys(localStorage).filter(k => k.startsWith('acadex_')).forEach(k => localStorage.removeItem(k));
  location.reload();
};
const changePw = () => {
  const [a, b, c] = ['pw1', 'pw2', 'pw3'].map(id => $('#' + id).value);
  const err = !a || !b || !c ? 'Please fill in all the fields.' : b.length < 8 ? 'New password must be at least 8 characters.'
    : b == a ? 'New password must be different from the current one.' : b != c ? 'New passwords do not match.' : '';
  $('#pwmsg').textContent = err ? '⚠️ ' + err : '';
  if (!err) { ['pw1', 'pw2', 'pw3'].forEach(id => $('#' + id).value = ''); toast('Password updated ✅ (demo)'); }
};

// --- guides ---
let GUIDES = [
  ['🏠', 'How do I move around the website?', ['Tap the small arrow button on the right edge to open the navigation cabinet.', 'Pick Task Management, Class & Exam Schedules, Teacher Availability or Grades.', 'Tap Homepage in the cabinet (or the ACADEX logo) to go back home.']],
  ['📝', 'How do I find and submit an assignment?', ['Open Task Management and tap a subject (you can also use My Courses on the homepage).', 'Tap an assignment to see its details and instructions.', 'Tap Submit assignment before the deadline. Work that is past due is marked as missed.']],
  ['⏱️', 'How does Focus Mode work?', ['Open an assignment and tap Open Timer.', 'Choose Work mode, Short Break or Long Break, and set how many minutes you want for each.', 'Tap Start focus. You can pause or reset any time.', 'Press Finished when you are done with the task.']],
  ['📅', 'Where can I see my class and exam schedules?', ['Open Class & Exam Schedules in the cabinet.', 'Choose Class Schedule or Exam and Summative Schedule, then visit your section.', 'Tap a day to see its schedule. Tap the date at the top to see the exact exam and summative dates.']],
  ['👩‍🏫', 'How do I check if a teacher is available?', ['Open Teacher Availability in the cabinet.', 'Search for the teacher by name.', 'Available teachers show where to find them. Tap a name to see their classes and proctorship for today.']],
  ['📊', 'How do I check my grades?', ['Open Grades in the cabinet and pick a School Year & Term.', 'Tap a subject to see the score of each output.', 'Totals show only after the term is finished or grades are released. 75% and above is passing.']],
  ['🎨', 'How do I customize the website?', ['Tap your profile picture (bottom left) and choose Customize Website.', 'Pick a theme or change the colors, font and background image.', 'Watch the live preview, then press Save.']],
  ['👤', 'How do I change my profile picture?', ['Tap your profile picture (bottom left) and choose Profile.', 'Tap the picture or Change photo, then pick an image.', 'Drag and zoom to crop it, then tap Crop & use.']]
];
const filterG = q => document.querySelectorAll('.gd').forEach(d => d.style.display = d.textContent.toLowerCase().includes(q.trim().toLowerCase()) ? '' : 'none');

// --- terms of use ---
const TERMS = [
  ['1. Acceptance of Terms', 'By using ACADEX you agree to follow these terms. If you do not agree, please stop using the website.'],
  ['2. Acceptable Use', ['Use ACADEX for school purposes only: tasks, schedules, grades and announcements.', 'Do not use the website for anything harmful, illegal or against school rules.', 'Do not try to hack, break, overload or misuse the website.', 'Do not access another person\'s account or information.', 'Do not post or upload offensive, violent, sexual, hateful or misleading content.', 'Do not bully, harass or threaten anyone.', 'Do not spread spam, harmful files or links.', 'Do not pretend to be another student, teacher or staff member.']],
  ['3. Your Account', 'Keep your password private and never share your account. You are responsible for everything done with your account. Tell the school admin right away if you think someone else is using it.'],
  ['4. Academic Honesty', 'Submit your own work. Do not copy others, let others do your tasks, or use ACADEX to cheat in quizzes and exams.'],
  ['5. Uploaded Content', 'Profile pictures, backgrounds and other uploads must be appropriate for school and must be yours to use. The school may remove content that breaks these terms.'],
  ['6. Privacy', 'Your information (name, section, schedules, grades) is only for school purposes and is visible only to you, your teachers and the school admins. Do not share other people\'s information.'],
  ['7. Teachers and Admins', 'Teachers and admins must post accurate lessons, tasks, schedules and grades, and use their access only for school duties.'],
  ['8. Availability and Changes', 'ACADEX may be unavailable during maintenance. These terms may be updated, and continuing to use the website means you accept the changes.'],
  ['9. Consequences', 'Breaking these terms may lead to a warning, removal of content, suspension of your account, and being reported to the school administration.'],
  ['10. Questions', 'If you have questions about these terms, please contact your school admin or the ACADEX team.']
];

// --- about (placeholder content, replace with your own) ---
const ABOUT = {
  tag: 'Learning, organized.',
  intro: 'ACADEX is an academic task management and e-learning website that helps students keep their tasks, schedules, grades and announcements in one place.',
  journey: [
    ['Spotting the problem', 'Demo text: we noticed that students juggle tasks, schedules and messages across many different apps.'],
    ['Research', 'Demo text: we asked classmates and teachers what they struggle with and what they need the most.'],
    ['Design', 'Demo text: we sketched wireframes and chose a simple, clean blue and white look.'],
    ['Building', 'Demo text: we built the website with HTML, CSS and JavaScript, page by page.'],
    ['Testing', 'Demo text: we tested on phones and computers and fixed bugs along the way.']
  ],
  why: ['Demo text: we wanted one place where students can check what is due, when classes happen, and how they are doing, without jumping between apps.',
        'Demo text: we also wanted teachers and admins to share lessons, tasks and announcements easily, so everyone stays on the same page.'],
  features: [['📝', 'Task Management'], ['📅', 'Schedules'], ['👩‍🏫', 'Teacher Availability'], ['📊', 'Grades'], ['🎨', 'Customizable']],
  team: [['Member One', 'Role'], ['Member Two', 'Role'], ['Member Three', 'Role'], ['Member Four', 'Role']]
};

Object.assign(V, {
  settings: () => {
    const tg = (k, t, s) => `<div class="opt"><div><b>${t}</b><small>${s}</small></div><label class="sw"><input type="checkbox" ${SET.n[k] ? 'checked' : ''} onchange="setN('${k}',this.checked)"><span></span></label></div>`;
    return `<div class="page pgs"><button class="btn ghost back" onclick="history.back()">← Back</button><h1 class="ttl">Settings</h1><div class="cols">
      <div class="panel"><h2>👤 Account &amp; Security</h2>
        <div class="list" style="max-height:none;margin-bottom:14px"><div class="row"><span>${ME.idlabel}</span><b${ME.id}</b></div><div class="row"><span>Email</span><b>student@school.edu</b></div></div>
        <b>Change password</b>
        <div style="display:flex;flex-direction:column;gap:8px;margin:10px 0">
          <input class="search" id="pw1" type="password" placeholder="Current password" autocomplete="current-password">
          <input class="search" id="pw2" type="password" placeholder="New password (8+ characters)" autocomplete="new-password">
          <input class="search" id="pw3" type="password" placeholder="Confirm new password" autocomplete="new-password"></div>
        <div class="warn" id="pwmsg"></div>
        <button class="btn" onclick="changePw()">Update password</button>
        <small style="display:block;opacity:.65;margin-top:10px">Demo only: real password changes will work once the login system is ready.</small></div>
      <div class="panel"><h2>🔔 Notifications</h2>
        ${tg('deadline', 'Deadline reminders', 'Assignments that are almost due')}${tg('announce', 'Announcements', 'New posts from admins and teachers')}
        ${tg('messages', 'Messages', 'New messages in your inbox')}${tg('grades', 'Grade releases', 'When your grades are available')}
        ${tg('schedule', 'Schedule changes', 'Updates to class and exam schedules')}</div>
      <div class="panel"><h2>♿ Accessibility &amp; Data</h2>
        <div class="opt" style="display:block"><b>Text size</b><small>Make the text smaller or bigger</small>
          <div class="tabs" style="justify-content:flex-start;margin-top:10px">${[['s', 'Small'], ['m', 'Medium'], ['l', 'Large']].map(([k, l]) =>
            `<button class="tab szb ${SET.size == k ? 'on' : ''}" data-k="${k}" onclick="setSize('${k}')">${l}</button>`).join('')}</div></div>
        <div class="opt"><div><b>Reduce motion</b><small>Turns off animations</small></div><label class="sw"><input type="checkbox" ${SET.reduce ? 'checked' : ''} onchange="setReduce(this.checked)"><span></span></label></div>
        <div class="opt"><div><b>Reset saved data</b><small>Clears settings, theme and profile picture on this device</small></div><button class="btn ghost" onclick="resetData()">Reset</button></div></div>
    </div></div>`;
  },

  guides: () => `<div class="page pgs"><button class="btn ghost back" onclick="history.back()">← Back</button><h1 class="ttl">Guides</h1>
    <div class="panel narrow"><input class="search" placeholder="🔍 Search guides" oninput="filterG(this.value)" style="margin-bottom:12px">${
      GUIDES.map(([i, q, steps], n) => `<details class="gd" ${n ? '' : 'open'}><summary>${i} ${q}</summary><div class="gb"><ol>${steps.map(s => `<li>${s}</li>`).join('')}</ol></div></details>`).join('')}</div></div>`,

  terms: () => `<div class="page pgs"><button class="btn ghost back" onclick="history.back()">← Back</button><h1 class="ttl">Terms of Use</h1>
    <div class="panel narrow doc"><div class="meta">Last updated: November 29, 2026</div>
      <p>Welcome to ACADEX! To keep the website safe and helpful for everyone, please read and follow these terms.</p>${
      TERMS.map(([t, b]) => `<h3>${t}</h3>${Array.isArray(b) ? `<ul>${b.map(x => `<li>${x}</li>`).join('')}</ul>` : `<p>${b}</p>`}`).join('')}</div></div>`,

  about: () => `<div class="page pgs"><button class="btn ghost back" onclick="history.back()">← Back</button>
    <section class="abhero"><h1>About ACADEX</h1><p>${ABOUT.tag}</p></section>
    <div class="warn">📝 Placeholder content: this page will tell our research journey and why we built ACADEX.</div>
    <div class="panel"><h2>What is ACADEX?</h2><p style="line-height:1.6">${ABOUT.intro}</p></div>
    <div class="cols">
      <div class="panel"><h2>🔍 Our Research Journey</h2><div class="tl">${ABOUT.journey.map(([t, d]) => `<div><b>${t}</b>${d}</div>`).join('')}</div></div>
      <div class="panel"><h2>💡 Why We Built It</h2>${ABOUT.why.map(p => `<p style="margin-bottom:10px;line-height:1.6">${p}</p>`).join('')}</div></div>
    <div class="panel"><h2>✨ What ACADEX Can Do</h2><div class="feat">${ABOUT.features.map(([i, t]) => `<div class="mem"><div style="font-size:1.8rem">${i}</div><b>${t}</b></div>`).join('')}</div></div>
    <div class="panel"><h2>👥 Meet the Team</h2><div class="team">${ABOUT.team.map(([n, r]) => `<div class="mem"><i>${n.split(' ').map(w => w[0]).join('')}</i><b>${n}</b><small>${r}</small></div>`).join('')}</div></div>
    <p class="empty" style="text-align:center">ACADEX v0.1 • Demo build</p></div>`
});

// burger menu buttons (Log out stays on hold until the login page exists)
const mb = document.querySelectorAll('#menu button');
['#settings', '#guides', '#terms', '#about'].forEach((h, i) => mb[i].onclick = () => location.hash = h);

/* ---------- ROUTER ---------- */
function route() {
  const [v = 'home', a, b] = location.hash.slice(1).split('/');
  const page = V[v] ? v : 'home';
  $('#view').innerHTML = V[page](a, b);
  $('#view').scrollTop = 0;
  closeAll();
  $('#cabinet').classList.remove('open');
  if (typeof onRoute === 'function') onRoute(page); // each dashboard adds its own cabinet buttons here
}

addEventListener('hashchange', route);

/* ---------- LOG OUT ---------- */
const logout = async () => { localStorage.removeItem('acadex_session'); try { await sb.auth.signOut(); } catch (e) {} location.replace('index.html'); };
mb[4].onclick = () => { if (confirm('Log out of ACADEX?')) logout(); };


/* ---------- Colors come only from themes: forget any custom colors saved earlier ---------- */
{
  const t = THEMES[TH.theme];
  THKEYS.forEach(k => { TH[k] = t ? (t[k] || '') : ''; });
  applyTheme(document.documentElement, TH);
  try { localStorage.setItem('acadex_theme', JSON.stringify(TH)); } catch (e) {}
}

/* ---------- Remove profile picture ---------- */
const removePic = () => {
  if (!confirm('Remove your profile picture?')) return;
  setPic(''); route(); toast('Profile picture removed');
};
const addRmPic = () => {
  if (!PIC || $('#rmpic')) return;
  const b = [...document.querySelectorAll('.pcard .btn')].find(x => x.textContent.includes('Change photo'));
  if (b) b.insertAdjacentHTML('afterend', '<button class="btn ghost" id="rmpic" style="margin:2px 4px" onclick="removePic()">Remove photo</button>');
};
new MutationObserver(addRmPic).observe($('#view'), {childList:true, subtree:true});
addRmPic();

/* ---------- Upload size limits ---------- */
const MAX_FILE_MB = 10;   // documents (assignment and lesson files)
const MAX_IMG_MB = 5;     // pictures (profile pictures, announcement images)
const tooBig = (f, mb) => {
  if (f.size <= mb * 1048576) return false;
  toast(`⚠️ "${f.name}" is too big (${(f.size / 1048576).toFixed(1)} MB). The limit is ${mb} MB.`);
  return true;
};

/* ---------- Background images are no longer allowed: forget any saved one ---------- */
if (TH.img) {
  TH.img = ''; applyTheme(document.documentElement, TH);
  try { localStorage.setItem('acadex_theme', JSON.stringify(TH)); } catch (e) {}
}
