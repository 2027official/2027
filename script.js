'use strict';
/* =========================================================
   2027 Goal Tracker — script.js
   Vanilla JS. All data stays in the visitor's browser.
   ========================================================= */
(function () {

  /* ---------------- helpers ---------------- */
  const $  = (s, c) => (c || document).querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast('Browser storage is full or unavailable.'); } }
  };
  const K = { goals: 'y2027.goals', settings: 'y2027.settings' };
  const CATEGORIES = ['Personal', 'Education', 'Career', 'Business', 'Finance', 'Health', 'Fitness', 'Travel', 'Family', 'Skills', 'Other'];
  const PRIORITIES = ['Low', 'Medium', 'High'];
  const QUOTES = [
    'Small steps every day become giant leaps by December 2027.',
    'You do not have to be extreme, just consistent.',
    'A goal without a plan is a wish. You have the plan — now work it.',
    'Discipline is choosing what you want most over what you want now.',
    '2027 will be the year you look back on and say: that is when it changed.',
    'Progress, not perfection. Keep moving forward.',
    'The best time to start was yesterday. The second best time is now.',
    'Your future self is watching what you do today.',
    'Dream big. Start small. Act now.',
    'One year from now you will wish you had started today.',
    'Focus on the step in front of you, not the whole staircase.',
    'Motivation gets you started. Habit keeps you going.',
    'Do something today that your future self will thank you for.',
    'You are one decision away from a completely different 2027.'
  ];

  /* ---------------- state ---------------- */
  let goals = store.get(K.goals, []);
  let settings = store.get(K.settings, null) || {
    theme: 'dark',
    reminder: { enabled: false, time: '06:00' },
    reminderSentOn: ''
  };
  let deferredInstall = null;

  const todayStr = () => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };

  /* ---------------- toast ---------------- */
  let toastTimer;
  function toast(msg, ms) {
    const t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), ms || 3200);
  }

  /* safe element builder (textContent only => no HTML injection) */
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* ---------------- theme ---------------- */
  function applyTheme() {
    document.documentElement.dataset.theme = settings.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = settings.theme === 'dark' ? '#0f1226' : '#f6f7fb';
  }
  function toggleTheme() {
    settings.theme = settings.theme === 'dark' ? 'light' : 'dark';
    store.set(K.settings, settings);
    applyTheme();
  }

  /* ---------------- countdown ---------------- */
  const Y_START = new Date(2027, 0, 1, 0, 0, 0);
  const Y_END   = new Date(2027, 11, 31, 23, 59, 59);

  function diffParts(target, now) {
    let s = Math.max(0, Math.floor((target - now) / 1000));
    const d = Math.floor(s / 86400); s -= d * 86400;
    const h = Math.floor(s / 3600);  s -= h * 3600;
    const m = Math.floor(s / 60);
    return { d: d, h: h, m: m, s: s - m * 60 };
  }
  function cdHTML(p) {
    const u = (v, l) => '<div class="cd-unit"><span class="cd-num">' + String(v).padStart(2, '0') +
      '</span><span class="cd-label">' + l + '</span></div>';
    return u(p.d, 'Days') + u(p.h, 'Hours') + u(p.m, 'Min') + u(p.s, 'Sec');
  }
  function tickCountdown() {
    if (!$('#cd1')) return;
    const now = new Date();
    const before = now < Y_START, after = now > Y_END;
    $('#cd1-label').textContent = before ? 'Time until 2027 begins' : '2027 has started';
    $('#cd2-label').textContent = after ? '2027 has ended' : 'Time left in 2027';
    $('#cd1').innerHTML = after
      ? '<p class="cd-done">The year 2027 has started. Make it count.</p>'
      : cdHTML(diffParts(Y_START, now));
    $('#cd2').innerHTML = after
      ? '<p class="cd-done">2027 has ended. Start planning your next great year.</p>'
      : cdHTML(diffParts(Y_END, now));
    const pct = before ? 0 : (after ? 100 : Math.min(100, Math.max(0, (now - Y_START) / (Y_END - Y_START) * 100)));
    $('#year-progress-label').textContent = pct.toFixed(1) + '%';
    $('#year-progress-bar').style.width = pct + '%';
  }

  /* ---------------- goals: model ---------------- */
  function saveGoals() { store.set(K.goals, goals); }
  function getGoal(id) { return goals.find(g => g.id === id); }
  function progressOf(g) {
    if (!g.milestones || !g.milestones.length) return g.completed ? 100 : 0;
    const done = g.milestones.filter(m => m.done).length;
    return Math.round(done / g.milestones.length * 100);
  }
  function isOverdue(g) { return !g.completed && g.targetDate && g.targetDate < todayStr(); }

  function upsertGoal(data) {
    if (data.id) {
      const g = getGoal(data.id);
      if (g) { Object.assign(g, data, { updatedAt: Date.now() }); toast('Goal updated.'); }
    } else {
      goals.push(Object.assign({}, data, {
        id: uid(), createdAt: Date.now(), updatedAt: Date.now(),
        completed: false, completedAt: null, milestones: []
      }));
      toast('Goal added. Dream it, plan it, track it!');
    }
    saveGoals(); renderAll(); resetForm();
  }
  function deleteGoal(id) {
    const g = getGoal(id);
    if (!g) return;
    if (!confirm('Delete the goal "' + g.title + '"? This cannot be undone.')) return;
    goals = goals.filter(x => x.id !== id);
    saveGoals(); renderAll(); toast('Goal deleted.');
  }
  function toggleComplete(id) {
    const g = getGoal(id);
    if (!g) return;
    g.completed = !g.completed;
    g.completedAt = g.completed ? Date.now() : null;
    g.updatedAt = Date.now();
    saveGoals(); renderAll();
    toast(g.completed ? 'Congratulations, goal completed!' : 'Goal moved back to active.');
  }
  function toggleMilestone(gid, mid) {
    const g = getGoal(gid), m = g && g.milestones.find(x => x.id === mid);
    if (!m) return;
    m.done = !m.done;
    g.updatedAt = Date.now();
    if (g.milestones.every(x => x.done) && !g.completed) {
      g.completed = true; g.completedAt = Date.now();
      toast('All milestones done — goal completed. Amazing!');
    }
    saveGoals(); renderAll();
  }
  function addMilestone(gid, text) {
    const g = getGoal(gid);
    const clean = (text || '').trim();
    if (!g || !clean) return;
    if (clean.length > 120) { toast('Milestone is too long (max 120 characters).'); return; }
    g.milestones.push({ id: uid(), text: clean, done: false });
    g.updatedAt = Date.now();
    saveGoals(); renderAll();
  }

  /* ---------------- form ---------------- */
  function resetForm() {
    const f = $('#goal-form');
    if (!f) return;
    f.reset();
    $('#g-id').value = '';
    $('#g-save').textContent = 'Add Goal';
    $('#g-cancel').hidden = true;
  }
  function editGoal(id) {
    const g = getGoal(id);
    if (!g) return;
    $('#g-id').value = g.id;
    $('#g-title').value = g.title;
    $('#g-desc').value = g.description || '';
    $('#g-category').value = g.category;
    $('#g-priority').value = g.priority;
    $('#g-date').value = g.targetDate || '';
    $('#g-save').textContent = 'Save Changes';
    $('#g-cancel').hidden = false;
    $('#app').scrollIntoView({ behavior: 'smooth' });
    $('#g-title').focus();
  }
  function bindForm() {
    const f = $('#goal-form');
    if (!f) return;
    f.addEventListener('submit', e => {
      e.preventDefault();
      const title = $('#g-title').value.trim();
      if (title.length < 2) { toast('Please enter a goal title (at least 2 characters).'); return; }
      const desc = $('#g-desc').value.trim();
      if (desc.length > 500) { toast('Description is too long (max 500 characters).'); return; }
      upsertGoal({
        id: $('#g-id').value || undefined,
        title: title,
        description: desc,
        category: $('#g-category').value,
        priority: $('#g-priority').value,
        targetDate: $('#g-date').value || null
      });
    });
    $('#g-cancel').addEventListener('click', e => { e.preventDefault(); resetForm(); });
  }

  /* ---------------- filters + rendering ---------------- */
  function currentFilter() {
    return {
      q: $('#f-search').value.trim().toLowerCase(),
      cat: $('#f-category').value, pri: $('#f-priority').value,
      st: $('#f-status').value, sort: $('#f-sort').value
    };
  }
  function filteredGoals() {
    const f = currentFilter();
    const list = goals.filter(g => {
      if (f.cat !== 'all' && g.category !== f.cat) return false;
      if (f.pri !== 'all' && g.priority !== f.pri) return false;
      if (f.st === 'active' && g.completed) return false;
      if (f.st === 'completed' && !g.completed) return false;
      if (f.st === 'overdue' && !isOverdue(g)) return false;
      if (f.q && !(g.title + ' ' + (g.description || '')).toLowerCase().includes(f.q)) return false;
      return true;
    });
    const priRank = { High: 0, Medium: 1, Low: 2 };
    switch (f.sort) {
      case 'deadline-asc':  list.sort((a, b) => (a.targetDate || '9999') < (b.targetDate || '9999') ? -1 : 1); break;
      case 'deadline-desc': list.sort((a, b) => (a.targetDate || '0000') > (b.targetDate || '0000') ? -1 : 1); break;
      case 'created-asc':   list.sort((a, b) => a.createdAt - b.createdAt); break;
      case 'priority':      list.sort((a, b) => priRank[a.priority] - priRank[b.priority]); break;
      default:              list.sort((a, b) => b.createdAt - a.createdAt);
    }
    return list;
  }

  function goalCard(g) {
    const card = el('article', 'card goal-card' + (g.completed ? ' done' : ''));
    card.dataset.id = g.id;

    const head = el('div', 'goal-head');
    const titleWrap = el('div');
    titleWrap.appendChild(el('h3', 'goal-title', g.title));
    const badges = el('div', 'badges');
    badges.appendChild(el('span', 'badge cat', g.category));
    badges.appendChild(el('span', 'badge pri ' + String(g.priority).toLowerCase(), g.priority));
    if (isOverdue(g)) badges.appendChild(el('span', 'badge overdue', 'Overdue'));
    if (g.completed) badges.appendChild(el('span', 'badge done', 'Completed'));
    if (g.targetDate) badges.appendChild(el('span', 'badge date', 'Due ' + g.targetDate));
    titleWrap.appendChild(badges);

    const actions = el('div', 'goal-actions');
    const bDone = el('button', 'btn small ' + (g.completed ? 'ghost' : 'primary'), g.completed ? 'Reopen' : 'Complete');
    bDone.type = 'button';
    bDone.addEventListener('click', () => toggleComplete(g.id));
    const bEdit = el('button', 'btn small ghost', 'Edit');
    bEdit.type = 'button';
    bEdit.addEventListener('click', () => editGoal(g.id));
    const bDel = el('button', 'btn small danger', 'Delete');
    bDel.type = 'button';
    bDel.setAttribute('aria-label', 'Delete goal: ' + g.title);
    bDel.addEventListener('click', () => deleteGoal(g.id));
    actions.append(bDone, bEdit, bDel);

    head.append(titleWrap, actions);
    card.appendChild(head);
    if (g.description) card.appendChild(el('p', 'goal-desc', g.description));

    const pct = progressOf(g);
    const prog = el('div', 'goal-progress');
    const bar = el('div', 'bar');
    const fill = el('span');
    fill.style.width = pct + '%';
    bar.appendChild(fill);
    prog.append(bar, el('strong', null, pct + '%'));
    card.appendChild(prog);

    const msWrap = el('div', 'milestones');
    if (g.milestones && g.milestones.length) {
      const ul = el('ul', 'ms-list ms');
      g.milestones.forEach(m => {
        const li = el('li');
        const cb = document.createElement('input');
        cb.type = 'checkbox'; cb.checked = !!m.done;
        cb.setAttribute('aria-label', 'Toggle milestone: ' + m.text);
        cb.addEventListener('change', () => toggleMilestone(g.id, m.id));
        li.append(cb, el('span', 'ms-text' + (m.done ? ' done' : ''), m.text));
        ul.appendChild(li);
      });
      msWrap.appendChild(ul);
    }
    const row = el('div', 'ms-add');
    const inp = document.createElement('input');
    inp.type = 'text'; inp.maxLength = 120;
    inp.placeholder = 'Add a milestone or subtask...';
    inp.setAttribute('aria-label', 'New milestone for goal: ' + g.title);
    const bAdd = el('button', 'btn small ghost', 'Add');
    bAdd.type = 'button';
    bAdd.addEventListener('click', () => addMilestone(g.id, inp.value));
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); addMilestone(g.id, inp.value); }
    });
    row.append(inp, bAdd);
    msWrap.appendChild(row);
    card.appendChild(msWrap);
    return card;
  }

  function renderGoals() {
    const wrap = $('#goals-list');
    if (!wrap) return;
    wrap.textContent = '';
    const list = filteredGoals();
    const gc = $('#goal-count');
    if (gc) gc.textContent = list.length + ' goal' + (list.length === 1 ? '' : 's') + ' shown';

    if (!list.length) {
      const empty = el('div', 'card empty-state');
      empty.appendChild(el('p', null, goals.length
        ? 'No goals match your filters. Try clearing them.'
        : 'You have not set any goals for 2027 yet. This year is yours to design.'));
      const cta = el('button', 'btn primary', 'Start My 2027 Journey');
      cta.type = 'button';
      cta.addEventListener('click', () => {
        $('#app').scrollIntoView({ behavior: 'smooth' });
        setTimeout(() => $('#g-title').focus(), 500);
      });
      empty.appendChild(cta);
      wrap.appendChild(empty);
      return;
    }
    list.forEach(g => wrap.appendChild(goalCard(g)));
  }

  function renderDashboard() {
    const grid = $('#stats');
    if (!grid) return;
    const total = goals.length;
    const done = goals.filter(g => g.completed).length;
    const overdue = goals.filter(isOverdue).length;
    const overall = total ? Math.round(goals.reduce((a, g) => a + progressOf(g), 0) / total) : 0;
    grid.textContent = '';
    [['Total Goals', total], ['Completed', done], ['Pending', total - done],
     ['Overdue', overdue], ['Overall Progress', overall + '%']].forEach(pair => {
      const c = el('div', 'card stat');
      c.appendChild(el('span', 'stat-num', String(pair[1])));
      c.appendChild(el('span', 'stat-label', pair[0]));
      grid.appendChild(c);
    });

    const upEl = $('#upcoming');
    upEl.textContent = '';
    const upcoming = goals.filter(g => !g.completed && g.targetDate)
      .sort((a, b) => (a.targetDate < b.targetDate ? -1 : 1)).slice(0, 5);
    if (!upcoming.length) upEl.appendChild(el('li', 'muted', 'No upcoming deadlines. Add target dates to your goals.'));
    upcoming.forEach(g => {
      const li = el('li');
      const a = el('a', null, g.title); a.href = '#app';
      a.addEventListener('click', e => { e.preventDefault(); editGoal(g.id); });
      li.append(a, el('span', 'muted', ' — due ' + g.targetDate));
      upEl.appendChild(li);
    });

    const recEl = $('#recent');
    recEl.textContent = '';
    const recent = goals.slice().sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5);
    if (!recent.length) recEl.appendChild(el('li', 'muted', 'No activity yet. Add your first goal!'));
    recent.forEach(g => {
      const li = el('li');
      const a = el('a', null, g.title); a.href = '#app';
      a.addEventListener('click', e => { e.preventDefault(); editGoal(g.id); });
      li.appendChild(a);
      recEl.appendChild(li);
    });

    const start = new Date(new Date().getFullYear(), 0, 0);
    const day = Math.floor((Date.now() - start) / 864e5);
    $('#daily-quote').textContent = 'Daily motivation: ' + QUOTES[day % QUOTES.length];
  }

  function renderAll() { renderDashboard(); renderGoals(); }

  function bindFilters() {
    ['f-search', 'f-category', 'f-priority', 'f-status', 'f-sort'].forEach(id => {
      const n = $('#' + id);
      if (n) n.addEventListener(id === 'f-search' ? 'input' : 'change', renderGoals);
    });
  }

  function populateSelects() {
    const gc = $('#g-category'), fc = $('#f-category');
    if (gc) CATEGORIES.forEach(c => gc.append(new Option(c, c)));
    if (fc) CATEGORIES.forEach(c => fc.append(new Option(c, c)));
    const gp = $('#g-priority'), fp = $('#f-priority');
    if (gp) PRIORITIES.forEach(p => gp.append(new Option(p, p)));
    if (fp) PRIORITIES.forEach(p => fp.append(new Option(p, p)));
    const rt = $('#rem-time');
    if (rt) rt.value = settings.reminder.time;
  }

  /* ---------------- reminders ---------------- */
  function updateReminderUI() {
    const hasN = 'Notification' in window;
    const perm = hasN ? Notification.permission : 'unsupported';
    const state = $('#rem-permission-state');
    if (state) state.textContent = hasN
      ? 'Notification permission: ' + perm + '. Reminder time: ' + settings.reminder.time + ' (your local timezone).'
      : 'This browser does not support the Notification API. In-app reminders will still appear while the page is open.';
    const en = $('#rem-enable');
    if (en) en.checked = !!(settings.reminder.enabled && hasN && Notification.permission === 'granted');
  }
  async function requestPermission() {
    if (!('Notification' in window)) { toast('This browser does not support notifications.'); return false; }
    if (Notification.permission === 'granted') { toast('Notifications are already enabled.'); updateReminderUI(); return true; }
    const p = await Notification.requestPermission();
    updateReminderUI();
    if (p === 'granted') { toast('Notifications enabled. See you at ' + settings.reminder.time + '!'); return true; }
    toast('Notification permission was not granted.');
    return false;
  }
  function checkReminder() {
    if (!settings.reminder.enabled || !('Notification' in window) || Notification.permission !== 'granted') return;
    const now = new Date();
    const hhmm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const today = todayStr();
    if (hhmm === settings.reminder.time && settings.reminderSentOn !== today) {
      settings.reminderSentOn = today;           /* avoids duplicate reminders */
      store.set(K.settings, settings);
      const active = goals.filter(g => !g.completed).length;
      const body = active
        ? 'Good morning! You have ' + active + ' active goal' + (active === 1 ? '' : 's') + ' for 2027. Small steps every day.'
        : 'Good morning! All your 2027 goals are complete. Time to dream bigger.';
      try { new Notification('2027 Goal Tracker — Daily Reminder', { body: body }); }
      catch (e) { toast('Reminder: ' + body, 8000); }
    }
  }
  function reminderLoop() { checkReminder(); setInterval(checkReminder, 20000); }
  function bindReminders() {
    const en = $('#rem-enable');
    if (en) en.addEventListener('change', async e => {
      if (e.target.checked) {
        const ok = await requestPermission();
        settings.reminder.enabled = ok;
        if (!ok) e.target.checked = false;
      } else {
        settings.reminder.enabled = false;
        toast('Daily reminders disabled.');
      }
      store.set(K.settings, settings);
      updateReminderUI();
    });
    const rt = $('#rem-time');
    if (rt) rt.addEventListener('change', e => {
      settings.reminder.time = e.target.value || '06:00';
      settings.reminderSentOn = '';
      store.set(K.settings, settings);
      updateReminderUI();
      toast('Reminder time saved: ' + settings.reminder.time);
    });
    const rp = $('#rem-permission');
    if (rp) rp.addEventListener('click', requestPermission);
  }

  /* ---------------- backup / import / clear ---------------- */
  function exportData() {
    const data = {
      app: '2027-goal-tracker', version: 1,
      exportedAt: new Date().toISOString(),
      goals: goals, settings: settings
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '2027-goals-backup.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    toast('Backup downloaded.');
  }
  function importData(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!data || !Array.isArray(data.goals)) throw new Error('This file is not a valid 2027 backup.');
        data.goals.forEach(g => {
          if (!g || typeof g.title !== 'string' || !g.title.trim()) throw new Error('The backup contains an invalid goal.');
        });
        if (!data.goals.length) throw new Error('The backup contains no goals.');
        if (!confirm('Import ' + data.goals.length + ' goal' + (data.goals.length === 1 ? '' : 's') + '? This replaces your current goals.')) return;
        goals = data.goals.map(g => ({
          id: typeof g.id === 'string' ? g.id : uid(),
          title: g.title.trim().slice(0, 120),
          description: String(g.description || '').slice(0, 500),
          category: CATEGORIES.indexOf(g.category) > -1 ? g.category : 'Other',
          priority: PRIORITIES.indexOf(g.priority) > -1 ? g.priority : 'Medium',
          targetDate: /^\d{4}-\d{2}-\d{2}$/.test(g.targetDate || '') ? g.targetDate : null,
          createdAt: Number(g.createdAt) || Date.now(),
          updatedAt: Date.now(),
          completed: !!g.completed,
          completedAt: Number(g.completedAt) || null,
          milestones: Array.isArray(g.milestones)
            ? g.milestones.filter(m => m && typeof m.text === 'string')
                .map(m => ({ id: typeof m.id === 'string' ? m.id : uid(), text: m.text.trim().slice(0, 120), done: !!m.done }))
            : []
        }));
        saveGoals(); renderAll(); resetForm();
        toast('Backup imported successfully.');
      } catch (err) {
        toast('Import failed: ' + err.message);
      }
    };
    reader.readAsText(file);
  }
  function clearAll() {
    if (!goals.length && !localStorage.getItem(K.settings)) { toast('There is nothing to clear.'); return; }
    if (!confirm('Delete ALL your goals and settings from this browser? This cannot be undone.')) return;
    if (!confirm('Are you absolutely sure? Consider exporting a backup first.')) return;
    localStorage.removeItem(K.goals);
    localStorage.removeItem(K.settings);
    goals = [];
    settings = { theme: settings.theme, reminder: { enabled: false, time: '06:00' }, reminderSentOn: '' };
    store.set(K.settings, settings);
    renderAll(); resetForm(); updateReminderUI();
    toast('All local data cleared.');
  }
  function bindData() {
    const ex = $('#btn-export'); if (ex) ex.addEventListener('click', exportData);
    const im = $('#import-file');
    if (im) im.addEventListener('change', e => {
      if (e.target.files && e.target.files[0]) importData(e.target.files[0]);
      e.target.value = '';
    });
    const cl = $('#btn-clear'); if (cl) cl.addEventListener('click', clearAll);
  }

  /* ---------------- PWA: service worker + install ---------------- */
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    const local = ['localhost', '127.0.0.1'].indexOf(location.hostname) > -1;
    if (location.protocol !== 'https:' && !local) return; /* GitHub Pages is HTTPS */
    navigator.serviceWorker.register('service-worker.js').then(reg => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            const b = $('#update-btn');
            if (b) {
              b.hidden = false;
              b.addEventListener('click', () => nw.postMessage({ type: 'SKIP_WAITING' }));
              toast('A new version of 2027 is ready.', 6000);
            }
          }
        });
      });
    }).catch(() => { /* offline or unsupported — app still works */ });
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      location.reload();
    });
  }
  function bindInstall() {
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      deferredInstall = e;
      const b = $('#install-btn');
      if (b) b.hidden = false;
    });
    const b = $('#install-btn');
    if (b) b.addEventListener('click', async () => {
      if (!deferredInstall) return;
      deferredInstall.prompt();
      await deferredInstall.userChoice;
      deferredInstall = null;
      b.hidden = true;
    });
  }

  /* ---------------- connectivity ---------------- */
  function updateOnline() {
    const off = !navigator.onLine;
    const banner = $('#offline-banner');
    if (banner) banner.hidden = !off;
    document.body.classList.toggle('offline', off);
  }

  /* ---------------- init ---------------- */
  function init() {
    applyTheme();
    populateSelects();
    bindForm();
    bindFilters();
    bindReminders();
    bindData();
    bindInstall();
    registerSW();

    const tt = $('#theme-toggle');
    if (tt) tt.addEventListener('click', toggleTheme);
    const y = $('#year');
    if (y) y.textContent = String(new Date().getFullYear());
    const bnAdd = $('#bn-add');
    if (bnAdd) bnAdd.addEventListener('click', () => {
      $('#app').scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => $('#g-title').focus(), 500);
    });

    updateOnline();
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);

    tickCountdown();
    setInterval(tickCountdown, 1000);

    updateReminderUI();
    reminderLoop();
    renderAll();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
