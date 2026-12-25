// ===== Мои финансы — PWA =====

const STORAGE_KEY = 'finance_transactions_v1';

const CATEGORIES = {
  expense: [
    { id: 'food',        name: 'Еда и кафе',      icon: '🍔' },
    { id: 'transport',   name: 'Транспорт',       icon: '🚌' },
    { id: 'home',        name: 'Жильё и ЖКХ',     icon: '🏠' },
    { id: 'health',      name: 'Здоровье',        icon: '💊' },
    { id: 'clothes',     name: 'Одежда',          icon: '👕' },
    { id: 'fun',         name: 'Развлечения',     icon: '🎬' },
    { id: 'education',   name: 'Образование',     icon: '📚' },
    { id: 'other_exp',   name: 'Другое',          icon: '📦' },
  ],
  income: [
    { id: 'salary',      name: 'Зарплата',        icon: '💼' },
    { id: 'freelance',   name: 'Фриланс',         icon: '💻' },
    { id: 'gifts',       name: 'Подарки',         icon: '🎁' },
    { id: 'investments', name: 'Инвестиции',      icon: '📈' },
    { id: 'other_inc',   name: 'Другое',          icon: '💰' },
  ],
};

const MONTH_NAMES = ['Январь','Февраль','Март','Апрель','Май','Июнь',
                     'Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];

// ---- Состояние ----
let transactions = load();
let currentType = 'expense';
let currentFilter = 'all';
let viewDate = new Date(); // месяц, который смотрим

function load() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions)); }

// ---- Утилиты ----
const fmt = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
function money(n) { return fmt.format(Math.round(n * 100) / 100) + ' ₽'; }

function monthKey(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
function todayISO() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function catInfo(type, id) {
  return CATEGORIES[type].find(c => c.id === id) || { name: '?', icon: '❓' };
}

function dayTitle(iso) {
  if (iso === todayISO()) return 'Сегодня';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
  if (dt.toDateString() === yesterday.toDateString()) return 'Вчера';
  return d + ' ' + MONTH_NAMES[m - 1].toLowerCase();
}

// ---- Рендер ----
const $ = id => document.getElementById(id);

function renderCategories() {
  $('category').innerHTML = CATEGORIES[currentType]
    .map(c => `<option value="${c.id}">${c.icon} ${c.name}</option>`)
    .join('');
}

function monthTransactions() {
  const key = monthKey(viewDate);
  return transactions.filter(t => t.date.startsWith(key));
}

function renderBalance() {
  const list = monthTransactions();
  const income  = list.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = list.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  $('monthLabel').textContent = MONTH_NAMES[viewDate.getMonth()] + ' ' + viewDate.getFullYear();
  $('monthIncome').textContent = money(income);
  $('monthExpense').textContent = money(expense);

  const bal = income - expense;
  const el = $('monthBalance');
  el.textContent = (bal < 0 ? '−' : '') + money(Math.abs(bal));
  el.style.color = bal < 0 ? '#ffd3dc' : '#fff';
}

function renderList() {
  let list = monthTransactions();
  if (currentFilter !== 'all') list = list.filter(t => t.type === currentFilter);
  list.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  const ul = $('txList');
  ul.innerHTML = '';
  $('emptyMsg').style.display = list.length ? 'none' : 'block';

  let lastDay = null;
  for (const t of list) {
    if (t.date !== lastDay) {
      lastDay = t.date;
      const daySum = list.filter(x => x.date === t.date)
        .reduce((s, x) => s + (x.type === 'income' ? x.amount : -x.amount), 0);
      const title = document.createElement('li');
      title.className = 'day-group-title';
      title.innerHTML = `<span>${dayTitle(t.date)}</span><span>${(daySum < 0 ? '−' : '') + money(Math.abs(daySum))}</span>`;
      ul.appendChild(title);
    }

    const cat = catInfo(t.type, t.category);
    const li = document.createElement('li');
    li.className = 'tx-item';
    li.innerHTML = `
      <div class="tx-icon">${cat.icon}</div>
      <div class="tx-info">
        <div class="tx-category">${cat.name}</div>
        ${t.note ? `<div class="tx-note">${escapeHtml(t.note)}</div>` : ''}
      </div>
      <div class="tx-amount ${t.type}">${t.type === 'income' ? '+' : '−'}${money(t.amount)}</div>
      <button class="tx-delete" data-id="${t.id}" aria-label="Удалить">✕</button>`;
    ul.appendChild(li);
  }
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function renderAll() { renderBalance(); renderList(); }

// ---- События ----
document.querySelectorAll('.toggle-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentType = btn.dataset.type;
    renderCategories();
  });
});

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderList();
  });
});

$('txForm').addEventListener('submit', e => {
  e.preventDefault();
  const amount = parseFloat($('amount').value);
  if (!isFinite(amount) || amount <= 0) return;

  transactions.push({
    id: Date.now(),
    type: currentType,
    amount: Math.round(amount * 100) / 100,
    category: $('category').value,
    date: $('date').value,
    note: $('note').value.trim(),
  });
  save();

  // переключим вид на месяц добавленной операции
  const [y, m] = $('date').value.split('-').map(Number);
  viewDate = new Date(y, m - 1, 1);

  $('amount').value = '';
  $('note').value = '';
  renderAll();
});

$('txList').addEventListener('click', e => {
  const btn = e.target.closest('.tx-delete');
  if (!btn) return;
  if (confirm('Удалить операцию?')) {
    transactions = transactions.filter(t => t.id !== Number(btn.dataset.id));
    save();
    renderAll();
  }
});

$('prevMonth').addEventListener('click', () => {
  viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
  renderAll();
});
$('nextMonth').addEventListener('click', () => {
  viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
  renderAll();
});

// ---- Инициализация ----
$('date').value = todayISO();
renderCategories();
renderAll();

// Service worker (работа офлайн)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}