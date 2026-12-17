/* ===== icons.js: swaps emojis for Lucide icons (Iconify). Remove the 2 script lines in your HTML pages to go back to emojis. ===== */
(() => {
  const SET = 'lucide';
  // emoji → icon name. To change an icon, change the name on the right (browse icons at icon-sets.iconify.design/lucide)
  const MAP = {
    '🏠':'house', '📝':'notebook-pen', '📅':'calendar-days', '🗓️':'calendar-range', '📊':'bar-chart-3',
    '👩‍🏫':'presentation', '🧑‍🏫':'presentation', '🏫':'school', '👥':'users', '👩‍🎓':'graduation-cap', '🎓':'graduation-cap', '👤':'user',
    '⚙️':'settings', '📖':'book-open', '📄':'file-text', 'ℹ️':'info', '🚪':'log-out', '🔔':'bell', '🔕':'bell-off', '✉️':'mail', '🎨':'palette', '🌙':'moon',
    '👋':'hand', '📋':'clipboard-list', '⏰':'alarm-clock', '📚':'library', '📢':'megaphone', '🛡️':'shield-check',
    '✅':'circle-check', '❌':'circle-x', '⚠️':'triangle-alert', '🔒':'lock', '🔓':'lock-open', '🔑':'key-round', '🚫':'ban', '⏳':'hourglass',
    '📥':'inbox', '🤒':'thermometer', '🕳️':'circle-dashed', '👁️':'eye', '🎉':'party-popper', '🏖️':'tree-palm', '🧪':'flask-conical', '❗':'circle-alert',
    '🔍':'search', '🔎':'search', '📎':'paperclip', '✍️':'pen-line', '🖼️':'image', '✏️':'pencil', '🗑️':'trash-2', '⬇️':'download', '▶️':'play',
    '📷':'camera', '💾':'save', '🔧':'wrench', '📕':'file-text', '📘':'file-text', '📗':'file-spreadsheet',
    '💻':'laptop', '🖥️':'monitor', '🔬':'microscope', '📈':'trending-up', '📐':'ruler',
    '🚧':'construction', '♿':'accessibility', '⏱️':'timer', '✨':'sparkles', '💡':'lightbulb'
  };
  const clean = s => s.replace(/\uFE0F/g, '');
  const ICON = Object.fromEntries(Object.entries(MAP).map(([k, v]) => [clean(k), `${SET}:${v}`]));
  const keys = Object.keys(ICON).sort((a, b) => b.length - a.length);   // longest first (👩‍🏫 before 👩)
  const RX = new RegExp('(' + keys.join('|') + ')\\uFE0F?', 'g'), RT = new RegExp(RX.source);
  const SKIP = new Set(['OPTION', 'SELECT', 'TEXTAREA', 'SCRIPT', 'STYLE', 'TITLE', 'NOSCRIPT', 'IFRAME', 'CANVAS', 'ICONIFY-ICON']);   // places an icon can't go

  const textNodes = root => {
    if (root.nodeType == 3) return [root];
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), out = [];
    while (w.nextNode()) out.push(w.currentNode);
    return out;
  };
  const swap = root => textNodes(root).forEach(n => {
    if (!n.parentNode || SKIP.has(n.parentNode.nodeName) || !RT.test(n.nodeValue)) return;
    const s = n.nodeValue, f = document.createDocumentFragment(); let last = 0, m;
    RX.lastIndex = 0;
    while ((m = RX.exec(s))) {
      if (m.index > last) f.append(s.slice(last, m.index));
      const ic = document.createElement('iconify-icon'); ic.setAttribute('icon', ICON[m[1]]); ic.setAttribute('aria-hidden', 'true'); f.append(ic);
      last = RX.lastIndex;
    }
    if (last < s.length) f.append(s.slice(last));
    n.replaceWith(f);
  });

  // keep swapping whenever the pages draw new content (menus, popups, toasts...)
  const CFG = {childList:true, subtree:true, characterData:true};
  const obs = new MutationObserver(ms => {
    obs.disconnect();
    ms.forEach(m => m.type == 'characterData' ? (m.target.isConnected && swap(m.target)) : m.addedNodes.forEach(n => { if (n.isConnected && n.nodeType != 8) swap(n); }));
    obs.observe(document.body, CFG);
  });
  swap(document.body); obs.observe(document.body, CFG);

  // helpers for testing (type them in the Console, F12)
  window.checkIcons = () => [...new Set(Object.values(ICON))].forEach(n => fetch('https://api.iconify.design/' + n.replace(':', '/') + '.svg')
    .then(r => { if (!r.ok) console.warn('Missing icon:', n); }).catch(() => {}));
  window.listEmoji = () => {
    const found = new Set(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) (w.currentNode.nodeValue.match(/\p{Extended_Pictographic}/gu) || []).forEach(e => found.add(e));
    console.log('Emojis still on this page:', [...found].join(' ') || 'none 🎉');
  };
})();