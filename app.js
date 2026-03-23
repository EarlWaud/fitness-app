/**
 * Fit Tracker - Single-page PWA
 * Data stored in localStorage
 */

const STORAGE_KEYS = {
  weight: 'weight_log',
  water: 'water_log',
  food: 'food_log',
  exercise: 'exercise_log',
  sleep: 'sleep_log'
};

// --- Data layer ---
function getEntries(category, filter = 'today') {
  const raw = localStorage.getItem(STORAGE_KEYS[category]) || '[]';
  const entries = JSON.parse(raw);
  return filterEntries(entries, filter);
}

function filterEntries(entries, filter) {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const weekStart = todayStart - 7 * 24 * 60 * 60 * 1000;

  if (filter === 'today') {
    return entries.filter(e => new Date(e.date).getTime() >= todayStart);
  }
  if (filter === 'week') {
    return entries.filter(e => new Date(e.date).getTime() >= weekStart);
  }
  return entries;
}

function addEntry(category, data) {
  const key = STORAGE_KEYS[category];
  const raw = localStorage.getItem(key) || '[]';
  const entries = JSON.parse(raw);
  const entry = {
    id: Date.now(),
    date: new Date().toISOString(),
    ...data
  };
  entries.unshift(entry);
  localStorage.setItem(key, JSON.stringify(entries));
  return entry;
}

function deleteEntry(category, id) {
  const key = STORAGE_KEYS[category];
  const raw = localStorage.getItem(key) || '[]';
  const entries = JSON.parse(raw).filter(e => e.id !== id);
  localStorage.setItem(key, JSON.stringify(entries));
}

// --- Rendering ---
function formatDate(iso) {
  const d = new Date(iso);
  const now = new Date();
  const today = now.toDateString();
  const entryDay = d.toDateString();
  if (today === entryDay) return 'Today ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function renderList(category, listId, formatFn) {
  const list = document.getElementById(listId);
  const section = document.getElementById(category);
  const filterBtn = section?.querySelector('.filter-btn.active');
  const filter = filterBtn?.dataset.filter || 'today';
  const entries = getEntries(category, filter);

  list.innerHTML = '';
  if (entries.length === 0) {
    list.innerHTML = '<li class="empty-state">No entries yet. Add one above!</li>';
    return;
  }

  entries.forEach(entry => {
    const li = document.createElement('li');
    li.className = 'entry-item';
    li.dataset.category = category;
    li.innerHTML = `
      <div class="content">
        <div>${formatFn(entry)}</div>
        <div class="date">${formatDate(entry.date)}</div>
      </div>
      <button class="delete-btn" data-id="${entry.id}" aria-label="Delete">×</button>
    `;
    li.querySelector('.delete-btn').addEventListener('click', () => {
      deleteEntry(category, entry.id);
      renderAll();
    });
    list.appendChild(li);
  });
}

function formatWeight(entry) {
  return `${entry.value} lbs${entry.note ? ' – ' + entry.note : ''}`;
}

function formatWater(entry) {
  return `${entry.amount} oz`;
}

function formatFood(entry) {
  const parts = [];
  if (entry.meal) parts.push(entry.meal);
  if (entry.items) parts.push(entry.items);
  if (entry.calories) parts.push(entry.calories + ' cal');
  return parts.length ? parts.join(' – ') : 'Food logged';
}

function formatExercise(entry) {
  const parts = [];
  if (entry.type) parts.push(entry.type);
  if (entry.duration) parts.push(entry.duration + ' min');
  if (entry.intensity) parts.push(entry.intensity);
  return parts.length ? parts.join(' – ') : 'Exercise logged';
}

function formatSleep(entry) {
  let s = `${entry.hours} hrs`;
  if (entry.quality) s += ` (quality: ${entry.quality}/5)`;
  if (entry.bedTime || entry.wakeTime) {
    const times = [entry.bedTime, entry.wakeTime].filter(Boolean).join(' → ');
    s += ' ' + times;
  }
  return s;
}

function renderAll() {
  renderList('weight', 'weight-list', formatWeight);
  renderList('water', 'water-list', formatWater);
  renderList('food', 'food-list', formatFood);
  renderList('exercise', 'exercise-list', formatExercise);
  renderList('sleep', 'sleep-list', formatSleep);
}

// --- Navigation ---
function initNav() {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const section = btn.dataset.section;
      document.querySelectorAll('.nav-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.section === section);
        b.setAttribute('aria-selected', b.dataset.section === section);
      });
      document.querySelectorAll('.section').forEach(s => {
        s.classList.toggle('active', s.id === section);
      });
    });
  });
}

// --- Filter ---
function initFilters() {
  document.querySelectorAll('.filter-bar').forEach(bar => {
    bar.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        bar.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderAll();
      });
    });
  });
}

// --- Forms ---
function initForms() {
  document.getElementById('weight-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    addEntry('weight', {
      value: parseFloat(fd.get('value')),
      note: fd.get('note') || ''
    });
    e.target.reset();
    renderAll();
  });

  document.getElementById('water-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    addEntry('water', { amount: parseInt(fd.get('amount'), 10) });
    e.target.reset();
    renderAll();
  });

  document.getElementById('food-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    addEntry('food', {
      meal: fd.get('meal') || '',
      items: fd.get('items') || '',
      calories: fd.get('calories') ? parseInt(fd.get('calories'), 10) : null
    });
    e.target.reset();
    renderAll();
  });

  document.getElementById('exercise-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    addEntry('exercise', {
      type: fd.get('type') || '',
      duration: fd.get('duration') ? parseInt(fd.get('duration'), 10) : null,
      intensity: fd.get('intensity') || ''
    });
    e.target.reset();
    renderAll();
  });

  document.getElementById('sleep-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    addEntry('sleep', {
      hours: parseFloat(fd.get('hours')),
      quality: fd.get('quality') ? parseInt(fd.get('quality'), 10) : null,
      bedTime: fd.get('bedTime') || '',
      wakeTime: fd.get('wakeTime') || ''
    });
    e.target.reset();
    renderAll();
  });
}

// --- Service Worker ---
function initServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

// --- Init ---
function init() {
  initNav();
  initFilters();
  initForms();
  initServiceWorker();
  renderAll();
}

document.addEventListener('DOMContentLoaded', init);
