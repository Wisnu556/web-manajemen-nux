"use strict";

/* =========================================================================
   Ruang Harian — logika aplikasi
   Satu file, dibagi per bagian supaya gampang dicari:
   1) konfigurasi  2) referensi elemen  3) state  4) utilitas  5) penyimpanan
   6) tema  7) render  8) aksi daftar  9) filter  10) pengingat
   11) sinkronisasi Supabase  12) PWA  13) inisialisasi
   ========================================================================= */

/* --- 1. Konfigurasi ----------------------------------------------------- */
/* Isi dua nilai di bawah dengan milik proyek Supabase kamu untuk mengaktifkan
   sinkronisasi. Kalau dibiarkan kosong, panel akun disembunyikan dan aplikasi
   tetap jalan penuh secara lokal. */
const CONFIG = {
  supabaseUrl: "",
  supabaseAnonKey: "",
  supabaseModule: "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm",
  searchDebounceMs: 120,
  syncDebounceMs: 400,
  reminderIntervalMs: 60_000,
  toastDurationMs: 2_200
};

const STORAGE = {
  todos: "ruang-tugas-items",
  finances: "ruang-harian-finances",
  schedule: "ruang-harian-schedule",
  theme: "ruang-tugas-theme",
  reminders: "ruang-tugas-reminders",
  lastSyncedUser: "ruang-tugas-last-synced-user",
  pendingSyncUser: "ruang-tugas-pending-sync-user"
};

const PRIORITIES = ["high", "normal", "low"];
const PRIORITY_LABEL = { high: "Penting", normal: "Normal", low: "Santai" };
const SCHEDULE_DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
const CLOUD_ENABLED = Boolean(CONFIG.supabaseUrl && CONFIG.supabaseAnonKey);

/* --- 2. Referensi elemen ------------------------------------------------
   Dikumpulkan sekali di awal. Versi lama memanggil document.querySelector
   berulang kali di dalam render — itu yang dibuang. */
const ui = {
  form: document.querySelector("#todo-form"),
  input: document.querySelector("#todo-input"),
  priority: document.querySelector("#todo-priority"),
  category: document.querySelector("#todo-category"),
  due: document.querySelector("#todo-due"),
  dueButton: document.querySelector("#todo-due-button"),
  dueLabel: document.querySelector("#todo-due-label"),
  addButton: document.querySelector("#add-button"),
  addButtonLabel: document.querySelector(".add-button-label"),
  list: document.querySelector("#todo-list"),
  emptyState: document.querySelector("#empty-state"),
  emptyTitle: document.querySelector("#empty-title"),
  emptyCopy: document.querySelector("#empty-copy"),
  taskCount: document.querySelector("#task-count"),
  totalCount: document.querySelector("#total-count"),
  completedCount: document.querySelector("#completed-count"),
  progressLabel: document.querySelector("#progress-label"),
  progressFill: document.querySelector("#progress-fill"),
  progressBar: document.querySelector("#progress-bar"),
  clearCompleted: document.querySelector("#clear-completed"),
  filters: document.querySelectorAll(".filter"),
  search: document.querySelector("#search-input"),
  categoryFilter: document.querySelector("#category-filter"),
  categoryOverview: document.querySelector("#category-overview"),
  categoryOverviewGrid: document.querySelector("#category-overview-grid"),
  toast: document.querySelector("#toast"),
  today: document.querySelector("#today"),
  themeToggle: document.querySelector("#theme-toggle"),
  notificationToggle: document.querySelector("#notification-toggle"),
  installButton: document.querySelector("#install-app"),
  accountPanel: document.querySelector("#account-panel"),
  accountForm: document.querySelector("#account-form"),
  email: document.querySelector("#account-email"),
  password: document.querySelector("#account-password"),
  signIn: document.querySelector("#sign-in"),
  signUp: document.querySelector("#sign-up"),
  signOut: document.querySelector("#sign-out"),
  syncStatus: document.querySelector("#sync-status"),
  confirmDialog: document.querySelector("#confirm-dialog"),
  confirmTitle: document.querySelector("#confirm-title"),
  confirmMessage: document.querySelector("#confirm-message"),
  confirmOk: document.querySelector("#confirm-ok"),
  confirmCancel: document.querySelector("#confirm-cancel"),
  confirmIcon: document.querySelector("#confirm-icon"),
  categoryPicker: document.querySelector("#category-picker"),
  categoryPickerTitle: document.querySelector("#category-picker-title"),
  categoryPickerList: document.querySelector("#category-picker-list"),
  categoryPickerClose: document.querySelector("#category-picker-close"),
  datePicker: document.querySelector("#date-picker"),
  datePickerEyebrow: document.querySelector(".date-picker-eyebrow"),
  datePickerTitle: document.querySelector("#date-picker-title"),
  datePickerMonth: document.querySelector("#date-picker-month"),
  datePickerWeekdays: document.querySelector(".date-picker-weekdays"),
  datePickerGrid: document.querySelector("#date-picker-grid"),
  monthPickerGrid: document.querySelector("#month-picker-grid"),
  datePickerClose: document.querySelector("#date-picker-close"),
  datePickerPrevious: document.querySelector("#date-picker-prev"),
  datePickerNext: document.querySelector("#date-picker-next"),
  datePickerClear: document.querySelector("#date-picker-clear"),
  datePickerToday: document.querySelector("#date-picker-today"),
  appTabs: document.querySelectorAll(".app-tab"),
  tasksView: document.querySelector("#tasks-view"),
  financeView: document.querySelector("#finance-view"),
  scheduleView: document.querySelector("#schedule-view"),
  scheduleClassCount: document.querySelector("#schedule-class-count"),
  scheduleAgendaCount: document.querySelector("#schedule-agenda-count"),
  scheduleTodayCount: document.querySelector("#schedule-today-count"),
  classScheduleForm: document.querySelector("#class-schedule-form"),
  scheduleSubject: document.querySelector("#schedule-subject"),
  scheduleSubjectOptions: document.querySelector("#schedule-subject-options"),
  scheduleDay: document.querySelector("#schedule-day"),
  scheduleStart: document.querySelector("#schedule-start"),
  scheduleEnd: document.querySelector("#schedule-end"),
  scheduleLocation: document.querySelector("#schedule-location"),
  classScheduleSubmit: document.querySelector("#class-schedule-submit"),
  classScheduleList: document.querySelector("#class-schedule-list"),
  classScheduleEmpty: document.querySelector("#class-schedule-empty"),
  agendaForm: document.querySelector("#schedule-agenda-form"),
  agendaTitle: document.querySelector("#agenda-title"),
  agendaDate: document.querySelector("#agenda-date"),
  agendaStart: document.querySelector("#agenda-start"),
  agendaEnd: document.querySelector("#agenda-end"),
  agendaSubmit: document.querySelector("#agenda-submit"),
  agendaList: document.querySelector("#agenda-list"),
  agendaEmpty: document.querySelector("#agenda-empty"),
  financeForm: document.querySelector("#finance-form"),
  financeType: document.querySelector("#finance-type"),
  financeAmount: document.querySelector("#finance-amount"),
  financeDescription: document.querySelector("#finance-description"),
  financeCategory: document.querySelector("#finance-category"),
  financeDate: document.querySelector("#finance-date"),
  financeDateButton: document.querySelector("#finance-date-button"),
  financeDateLabel: document.querySelector("#finance-date-label"),
  financeSubmit: document.querySelector("#finance-submit"),
  financeMonth: document.querySelector("#finance-month"),
  financeMonthButton: document.querySelector("#finance-month-button"),
  financeMonthLabel: document.querySelector("#finance-month-label"),
  financeCategoryFilter: document.querySelector("#finance-category-filter"),
  financeBalance: document.querySelector("#finance-balance"),
  financeIncome: document.querySelector("#finance-income"),
  financeExpense: document.querySelector("#finance-expense"),
  transactionList: document.querySelector("#transaction-list"),
  financeEmpty: document.querySelector("#finance-empty"),
  budgetForm: document.querySelector("#budget-form"),
  budgetCategory: document.querySelector("#budget-category"),
  budgetAmount: document.querySelector("#budget-amount"),
  budgetList: document.querySelector("#budget-list"),
  categoryForm: document.querySelector("#category-form"),
  categoryName: document.querySelector("#category-name"),
  categorySubmit: document.querySelector("#category-submit"),
  categoryManagerList: document.querySelector("#category-manager-list"),
  categorySummaryList: document.querySelector("#category-summary-list")
};

/* --- 3. State ----------------------------------------------------------- */
let todos = [];
let activeFilter = "all";
let editingId = null;
let weeklyClasses = [];
let scheduleAgenda = [];
let editingClassId = null;
let editingAgendaId = null;
let visibleAppView = "tasks";
let appViewTransitionToken = 0;
let pendingViewExit = null;
let toastTimer = null;
let searchTimer = null;
let categorySignature = "";
const itemNodes = new Map();
let transactions = [];
let budgets = [];
let editingTransactionId = null;
let financeCategories = [];
let editingCategoryName = null;
let activeCategorySelect = null;
let activeDateInput = null;
let datePickerMonth = new Date();
let datePickerMode = "date";

/* Status cloud dipisah supaya mudah dilacak. */
let cloudClient = null;
let cloudUser = null;
let cloudInitializing = false;
let cloudSaveTimer = null;
let syncChannel = null;
let lastCloudUpdatedAt = "";
let installPrompt = null;

/* --- 4. Utilitas -------------------------------------------------------- */
const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric"
});

const todayFormatter = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long"
});

const monthFormatter = new Intl.DateTimeFormat("id-ID", {
  month: "long",
  year: "numeric"
});

const shortMonthFormatter = new Intl.DateTimeFormat("id-ID", {
  month: "short"
});

function showToast(message, tone = "") {
  ui.toast.textContent = message;
  ui.toast.className = `toast show${tone ? ` ${tone}` : ""}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ui.toast.classList.remove("show"), CONFIG.toastDurationMs);
}

function openConfirm({ title, message, confirmLabel = "Lanjutkan", tone = "danger" }) {
  if (!ui.confirmDialog?.showModal) {
    return Promise.resolve(window.confirm(message));
  }

  ui.confirmTitle.textContent = title;
  ui.confirmMessage.textContent = message;
  ui.confirmOk.textContent = confirmLabel;
  ui.confirmIcon.textContent = tone === "warning" ? "?" : "!";
  ui.confirmOk.className = `confirm-ok${tone === "warning" ? " warning" : ""}`;

  ui.confirmDialog.classList.add("is-opening");
  ui.confirmDialog.showModal();
  return new Promise(resolve => {
    const finish = event => {
      ui.confirmDialog.removeEventListener("close", finish);
      resolve(ui.confirmDialog.returnValue === "confirm");
    };
    ui.confirmDialog.addEventListener("close", finish);
  });
}

function setSyncStatus(text) {
  ui.syncStatus.textContent = text;
}

function formatDate(dateString) {
  return dateString ? dateFormatter.format(new Date(`${dateString}T00:00:00`)) : "";
}

function dateToLocalValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateFromLocalValue(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return new Date();

  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (dateToLocalValue(date) !== value) return new Date();
  return date;
}

function dateFromMonthValue(value) {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value);
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, 1) : new Date();
}

function monthValueFromDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthValue(value) {
  return value ? monthFormatter.format(dateFromMonthValue(value)) : "Semua bulan";
}

function startOfToday() {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now;
}

function isOverdue(todo) {
  if (!todo.dueDate || todo.completed) return false;
  return new Date(`${todo.dueDate}T00:00:00`) < startOfToday();
}

function createId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getLocalTodayValue() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/* Pembuat elemen kecil: menggantikan belasan baris createElement +
   setAttribute yang dulu diulang untuk tiap baris tugas. */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/* --- 5. Penyimpanan ----------------------------------------------------- */
function readKey(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeKey(key, value, failureMessage) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    if (failureMessage) showToast(failureMessage);
    return false;
  }
}

function removeKey(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* tidak ada yang bisa dilakukan */
  }
}

function readJsonKey(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

/* Satu tempat untuk menyeragamkan bentuk tugas, dipakai saat memuat dari
   localStorage maupun saat data datang dari cloud. */
function normalizeTodo(raw) {
  if (!raw || typeof raw.id !== "string" || typeof raw.text !== "string") return null;
  return {
    id: raw.id,
    text: raw.text,
    completed: Boolean(raw.completed),
    priority: PRIORITIES.includes(raw.priority) ? raw.priority : "normal",
    dueDate: typeof raw.dueDate === "string" ? raw.dueDate : "",
    category: typeof raw.category === "string" ? raw.category : ""
  };
}

function normalizeList(value) {
  if (!Array.isArray(value)) return [];
  return value.map(normalizeTodo).filter(Boolean);
}

function loadTodos() {
  const saved = readJsonKey(STORAGE.todos, null);
  if (saved === null && readKey(STORAGE.todos)) {
    showToast("Data tugas tidak dapat dibaca.");
    return [];
  }
  return normalizeList(saved);
}

function persistTodos() {
  writeKey(STORAGE.todos, JSON.stringify(todos), "Penyimpanan browser penuh atau tidak tersedia.");
}

function isScheduleTime(value) {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function isScheduleDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00`);
  return !Number.isNaN(date.getTime()) && dateToLocalValue(date) === value;
}

function normalizeWeeklyClass(raw) {
  const day = Number(raw?.day);
  if (
    !raw ||
    typeof raw.id !== "string" ||
    typeof raw.subject !== "string" ||
    !raw.subject.trim() ||
    !Number.isInteger(day) ||
    day < 1 ||
    day > 7 ||
    !isScheduleTime(raw.start) ||
    !isScheduleTime(raw.end) ||
    raw.end <= raw.start
  ) {
    return null;
  }
  return {
    id: raw.id,
    subject: raw.subject.trim(),
    day,
    start: raw.start,
    end: raw.end,
    location: typeof raw.location === "string" ? raw.location.trim() : ""
  };
}

function normalizeScheduleAgendaItem(raw, taskList) {
  const legacyTask = typeof raw?.todoId === "string"
    ? taskList.find(todo => todo.id === raw.todoId)
    : null;
  const title = (
    typeof raw?.title === "string" ? raw.title.trim() : ""
  ) || legacyTask?.text || (raw?.todoId ? "Kegiatan sebelumnya" : "");
  if (
    !raw ||
    typeof raw.id !== "string" ||
    !title ||
    !isScheduleDate(raw.date) ||
    !isScheduleTime(raw.start) ||
    !isScheduleTime(raw.end) ||
    raw.end <= raw.start
  ) {
    return null;
  }
  return { id: raw.id, title, date: raw.date, start: raw.start, end: raw.end };
}

function loadSchedule() {
  const saved = readJsonKey(STORAGE.schedule, {});
  const savedAgenda = Array.isArray(saved?.agenda) ? saved.agenda : [];
  const agenda = savedAgenda.map(item => normalizeScheduleAgendaItem(item, todos)).filter(Boolean);
  return {
    classes: Array.isArray(saved?.classes) ? saved.classes.map(normalizeWeeklyClass).filter(Boolean) : [],
    agenda,
    migrated: savedAgenda.some(item => item && typeof item === "object" && "todoId" in item)
  };
}

function saveSchedule() {
  writeKey(
    STORAGE.schedule,
    JSON.stringify({ classes: weeklyClasses, agenda: scheduleAgenda }),
    "Jadwal tidak dapat disimpan di browser."
  );
}

function normalizeTransaction(raw) {
  if (!raw || typeof raw.id !== "string") return null;
  const amount = Number(raw.amount);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return {
    id: raw.id,
    type: raw.type === "income" ? "income" : "expense",
    amount,
    description: typeof raw.description === "string" ? raw.description : "",
    category: typeof raw.category === "string" ? raw.category : "Lainnya",
    date: typeof raw.date === "string" ? raw.date : ""
  };
}

function normalizeBudget(raw) {
  if (!raw || typeof raw.id !== "string") return null;
  const amount = Number(raw.amount);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return {
    id: raw.id,
    category: typeof raw.category === "string" ? raw.category : "",
    amount
  };
}

function loadFinances() {
  const saved = readJsonKey(STORAGE.finances, null);
  if (!saved || typeof saved !== "object") {
    return { transactions: [], budgets: [], categories: ["Makanan", "Transportasi", "Belanja", "Tagihan", "Kesehatan", "Pendidikan", "Hiburan", "Gaji", "Lainnya"] };
  }
  const savedCategories = Array.isArray(saved.categories)
    ? saved.categories.filter(item => typeof item === "string").map(item => item.trim()).filter(Boolean)
    : [];
  const uniqueCategories = [...new Map(
    savedCategories.map(category => [category.toLocaleLowerCase("id"), category])
  ).values()];
  if (!uniqueCategories.some(category => category === "Lainnya")) uniqueCategories.push("Lainnya");
  return {
    transactions: Array.isArray(saved.transactions)
      ? saved.transactions.map(normalizeTransaction).filter(Boolean)
      : [],
    budgets: Array.isArray(saved.budgets)
      ? saved.budgets.map(normalizeBudget).filter(Boolean)
      : [],
    categories: uniqueCategories.length
      ? uniqueCategories
      : ["Makanan", "Transportasi", "Belanja", "Tagihan", "Kesehatan", "Pendidikan", "Hiburan", "Gaji", "Lainnya"]
  };
}

function persistFinances() {
  writeKey(
    STORAGE.finances,
    JSON.stringify({ transactions, budgets, categories: financeCategories }),
    "Penyimpanan keuangan penuh atau tidak tersedia."
  );
}

function formatRupiah(amount) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(amount);
}

function currentMonthValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

/* Menandai bahwa perangkat ini punya perubahan yang belum terkirim.
   Dulu penulisan ini terjadi dua kali (di saveTodos dan scheduleCloudSave). */
function markPendingSync() {
  const userId = cloudUser?.id || readKey(STORAGE.lastSyncedUser);
  if (!userId) return;
  writeKey(
    STORAGE.pendingSyncUser,
    userId,
    "Perubahan tersimpan, tetapi status sinkronisasi offline tidak dapat disimpan."
  );
}

function saveTodos() {
  persistTodos();
  markPendingSync();
  scheduleCloudSave();
}

/* --- 6. Tema ------------------------------------------------------------
   Versi lama tidak menyimpan pilihan tema dan tidak mengikuti tema sistem,
   jadi tiap kali dibuka selalu balik ke terang. */
function currentTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function applyTheme(theme, persist) {
  const dark = theme === "dark";
  if (dark) {
    document.documentElement.dataset.theme = "dark";
  } else {
    delete document.documentElement.dataset.theme;
  }
  const label = dark ? "Ganti ke tema terang" : "Ganti ke tema gelap";
  ui.themeToggle.setAttribute("aria-label", label);
  ui.themeToggle.setAttribute("title", label);
  if (persist) writeKey(STORAGE.theme, theme, "Preferensi tema tidak dapat disimpan.");
}

/* --- 7. Render ---------------------------------------------------------- */
function getVisibleTodos() {
  const query = ui.search.value.trim().toLowerCase();
  const category = ui.categoryFilter.value;

  return todos.filter(todo => {
    if (activeFilter === "active" && todo.completed) return false;
    if (activeFilter === "completed" && !todo.completed) return false;
    if (category && todo.category.trim() !== category) return false;
    if (!query) return true;
    return (
      todo.text.toLowerCase().includes(query) ||
      todo.category.toLowerCase().includes(query)
    );
  });
}

function createTodoItem(todo) {
  const item = el("li", `todo-item${todo.completed ? " is-completed" : ""}`);

  const checkbox = el("input", "todo-checkbox");
  checkbox.type = "checkbox";
  checkbox.checked = todo.completed;
  checkbox.setAttribute("aria-label", `Tandai "${todo.text}" selesai`);
  checkbox.addEventListener("change", () => toggleTodo(todo, checkbox.checked));

  const main = el("div", "todo-main");
  main.append(el("span", "todo-text", todo.text));

  const meta = el("div", "todo-meta");
  meta.append(el("span", `tag ${todo.priority}`, PRIORITY_LABEL[todo.priority]));

  if (todo.dueDate) {
    const overdue = isOverdue(todo);
    meta.append(
      el(
        "span",
        `tag${overdue ? " overdue" : ""}`,
        `${overdue ? "Terlambat · " : "Deadline · "}${formatDate(todo.dueDate)}`
      )
    );
  }

  if (todo.category) meta.append(el("span", "tag", todo.category));
  main.append(meta);

  const actions = el("div", "item-actions");

  const editButton = el("button", "small-button", "Edit");
  editButton.type = "button";
  editButton.setAttribute("aria-label", `Edit tugas ${todo.text}`);
  editButton.addEventListener("click", () => startEdit(todo));

  const deleteButton = el("button", "small-button delete-button", "Hapus");
  deleteButton.type = "button";
  deleteButton.setAttribute("aria-label", `Hapus tugas ${todo.text}`);
  deleteButton.addEventListener("click", () => deleteTodo(todo));

  actions.append(editButton, deleteButton);
  item.append(checkbox, main, actions);
  return item;
}

/* Daftar mata kuliah hanya dibangun ulang kalau isinya benar-benar berubah,
   jadi mengetik di kolom pencarian tidak lagi mengacak-acak elemen <select>. */
function syncCategoryFilter() {
  const categories = [...new Set(todos.map(todo => todo.category.trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "id"));
  const signature = categories.join("\u0000");
  if (signature === categorySignature) return;
  categorySignature = signature;

  const selected = ui.categoryFilter.value;
  ui.categoryFilter.replaceChildren(new Option("Semua mata kuliah", ""));
  categories.forEach(category => ui.categoryFilter.add(new Option(category, category)));
  ui.categoryFilter.value = categories.includes(selected) ? selected : "";
}

function renderCategoryOverview() {
  const grouped = new Map();
  for (const todo of todos) {
    const category = todo.category.trim();
    if (!category) continue;
    if (!grouped.has(category)) grouped.set(category, []);
    grouped.get(category).push(todo);
  }

  const categories = [...grouped.keys()].sort((a, b) => a.localeCompare(b, "id"));
  ui.categoryOverview.hidden = categories.length === 0;
  if (!categories.length) {
    ui.categoryOverviewGrid.replaceChildren();
    return;
  }

  const summaries = [
    { name: "Semua mata kuliah", value: "", items: todos },
    ...categories.map(name => ({ name, value: name, items: grouped.get(name) }))
  ];
  const fragment = document.createDocumentFragment();

  for (const summary of summaries) {
    const completed = summary.items.filter(todo => todo.completed).length;
    const total = summary.items.length;
    const progress = total ? Math.round((completed / total) * 100) : 0;
    const isActive = ui.categoryFilter.value === summary.value;
    const button = el(
      "button",
      `category-summary-card${isActive ? " is-active" : ""}`
    );
    button.type = "button";
    button.setAttribute("aria-pressed", String(isActive));
    button.setAttribute(
      "aria-label",
      `${summary.name}: ${total} tugas, ${completed} selesai (${progress}%). Pilih untuk menyaring daftar.`
    );

    const heading = el("span", "category-summary-card-heading");
    heading.append(
      el("strong", "category-summary-card-name", summary.name),
      el("span", "category-summary-card-percent", `${progress}%`)
    );

    const details = el("span", "category-summary-card-details", `${completed} dari ${total} tugas selesai`);
    const track = el("span", "category-summary-card-track");
    track.setAttribute("aria-hidden", "true");
    const fill = el("span", "category-summary-card-fill");
    fill.style.width = `${progress}%`;
    track.append(fill);
    button.append(heading, details, track);
    button.addEventListener("click", () => {
      ui.categoryFilter.value = summary.value;
      renderTodos();
    });
    fragment.append(button);
  }

  ui.categoryOverviewGrid.replaceChildren(fragment);
}

function updateSummary() {
  const total = todos.length;
  let completed = 0;
  for (const todo of todos) {
    if (todo.completed) completed += 1;
  }
  const progress = total ? Math.round((completed / total) * 100) : 0;

  ui.totalCount.textContent = String(total);
  ui.completedCount.textContent = String(completed);
  ui.progressLabel.textContent = `${progress}%`;
  ui.progressFill.style.width = `${progress}%`;
  ui.progressBar.setAttribute("aria-valuenow", String(progress));
  ui.taskCount.textContent = `${total - completed} tugas tersisa`;
  ui.clearCompleted.disabled = completed === 0;
}

function updateEmptyState(visibleCount) {
  const query = ui.search.value.trim();

  if (todos.length === 0) {
    ui.emptyTitle.textContent = "Belum ada tugas";
    ui.emptyCopy.textContent = "Tambahkan satu hal kecil untuk memulai.";
  } else if (query) {
    ui.emptyTitle.textContent = "Tugas tidak ditemukan";
    ui.emptyCopy.textContent = "Coba kata kunci yang berbeda.";
  } else {
    ui.emptyTitle.textContent = "Tidak ada tugas di sini";
    ui.emptyCopy.textContent = "Coba pilih filter yang lain.";
  }

  ui.emptyState.hidden = visibleCount > 0;
  ui.list.hidden = visibleCount === 0;
}

function renderTodos() {
  syncCategoryFilter();
  renderCategoryOverview();
  const visible = getVisibleTodos();

  itemNodes.clear();
  const fragment = document.createDocumentFragment();
  for (const todo of visible) {
    const node = createTodoItem(todo);
    itemNodes.set(todo.id, node);
    fragment.append(node);
  }
  ui.list.replaceChildren(fragment);

  updateEmptyState(visible.length);
  updateSummary();
  if (document.body.dataset.appView === "schedule") renderSchedule();
}

/* --- Jadwal ------------------------------------------------------------ */
function syncScheduleSubjectOptions() {
  const subjects = [...new Set(todos.map(todo => todo.category.trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "id"));
  ui.scheduleSubjectOptions.replaceChildren(...subjects.map(subject => new Option(subject)));
}

function createWeeklyClassItem(entry) {
  const item = el("li", "schedule-list-item");
  item.append(el("span", "schedule-time", `${entry.start}–${entry.end}`));

  const content = el("div", "schedule-item-copy");
  content.append(el("strong", "", entry.subject));
  content.append(
    el(
      "span",
      "",
      `${SCHEDULE_DAYS[entry.day - 1]}${entry.location ? ` · ${entry.location}` : ""}`
    )
  );

  const actions = el("div", "schedule-item-actions");
  const edit = el("button", "small-button", "Edit");
  edit.type = "button";
  edit.setAttribute("aria-label", `Edit jadwal ${entry.subject}`);
  edit.addEventListener("click", () => startEditWeeklyClass(entry));
  const remove = el("button", "small-button delete-button", "Hapus");
  remove.type = "button";
  remove.setAttribute("aria-label", `Hapus jadwal ${entry.subject}`);
  remove.addEventListener("click", () => deleteWeeklyClass(entry));
  actions.append(edit, remove);
  item.append(content, actions);
  return item;
}

function createAgendaItem(entry) {
  const item = el("li", "schedule-list-item");
  item.append(el("span", "schedule-time", `${entry.start}–${entry.end}`));

  const content = el("div", "schedule-item-copy");
  content.append(el("strong", "", entry.title));
  content.append(el("span", "", formatDate(entry.date)));

  const actions = el("div", "schedule-item-actions");
  const edit = el("button", "small-button", "Edit");
  edit.type = "button";
  edit.setAttribute("aria-label", `Edit agenda ${entry.title}`);
  edit.addEventListener("click", () => startEditAgenda(entry));
  const remove = el("button", "small-button delete-button", "Hapus");
  remove.type = "button";
  remove.setAttribute("aria-label", `Hapus agenda ${entry.title}`);
  remove.addEventListener("click", () => deleteAgenda(entry));
  actions.append(edit, remove);
  item.append(content, actions);
  return item;
}

function renderSchedule() {
  syncScheduleSubjectOptions();
  const today = getLocalTodayValue();
  const jsDay = new Date().getDay();
  const todayDay = jsDay === 0 ? 7 : jsDay;

  ui.scheduleClassCount.textContent = String(weeklyClasses.length);
  ui.scheduleAgendaCount.textContent = String(scheduleAgenda.length);
  ui.scheduleTodayCount.textContent = String(
    weeklyClasses.filter(entry => entry.day === todayDay).length +
    scheduleAgenda.filter(entry => entry.date === today).length
  );

  const classEntries = [...weeklyClasses].sort((a, b) =>
    a.day - b.day || a.start.localeCompare(b.start)
  );
  const classFragment = document.createDocumentFragment();
  classEntries.forEach(entry => classFragment.append(createWeeklyClassItem(entry)));
  ui.classScheduleList.replaceChildren(classFragment);
  ui.classScheduleList.hidden = classEntries.length === 0;
  ui.classScheduleEmpty.hidden = classEntries.length > 0;

  const agendaEntries = [...scheduleAgenda].sort((a, b) =>
    a.date.localeCompare(b.date) || a.start.localeCompare(b.start)
  );
  const agendaFragment = document.createDocumentFragment();
  agendaEntries.forEach(entry => agendaFragment.append(createAgendaItem(entry)));
  ui.agendaList.replaceChildren(agendaFragment);
  ui.agendaList.hidden = agendaEntries.length === 0;
  ui.agendaEmpty.hidden = agendaEntries.length > 0;
}

function resetWeeklyClassForm() {
  editingClassId = null;
  ui.classScheduleForm.reset();
  ui.classScheduleSubmit.textContent = "Tambah jadwal";
}

function submitWeeklyClass(event) {
  event.preventDefault();
  const subject = ui.scheduleSubject.value.trim();
  const day = Number(ui.scheduleDay.value);
  const start = ui.scheduleStart.value;
  const end = ui.scheduleEnd.value;
  const location = ui.scheduleLocation.value.trim();
  if (!subject || !SCHEDULE_DAYS[day - 1] || !isScheduleTime(start) || !isScheduleTime(end)) return;
  if (end <= start) {
    showToast("Waktu selesai harus setelah waktu mulai.", "warning");
    ui.scheduleEnd.focus();
    return;
  }

  if (editingClassId) {
    const entry = weeklyClasses.find(item => item.id === editingClassId);
    if (entry) Object.assign(entry, { subject, day, start, end, location });
    showToast("Jadwal mata kuliah diperbarui");
  } else {
    weeklyClasses.push({ id: createId(), subject, day, start, end, location });
    showToast("Jadwal mata kuliah ditambahkan");
  }

  saveSchedule();
  resetWeeklyClassForm();
  renderSchedule();
}

function startEditWeeklyClass(entry) {
  editingClassId = entry.id;
  ui.scheduleSubject.value = entry.subject;
  ui.scheduleDay.value = String(entry.day);
  ui.scheduleStart.value = entry.start;
  ui.scheduleEnd.value = entry.end;
  ui.scheduleLocation.value = entry.location;
  ui.classScheduleSubmit.textContent = "Simpan jadwal";
  ui.scheduleSubject.focus();
}

async function deleteWeeklyClass(entry) {
  const confirmed = await openConfirm({
    title: "Hapus jadwal mata kuliah?",
    message: `Jadwal ${entry.subject} pada hari ${SCHEDULE_DAYS[entry.day - 1]} akan dihapus.`,
    confirmLabel: "Hapus jadwal"
  });
  if (!confirmed) return;
  weeklyClasses = weeklyClasses.filter(item => item.id !== entry.id);
  if (editingClassId === entry.id) resetWeeklyClassForm();
  saveSchedule();
  renderSchedule();
  showToast("Jadwal mata kuliah dihapus", "warning");
}

function resetAgendaForm() {
  editingAgendaId = null;
  ui.agendaForm.reset();
  ui.agendaDate.value = getLocalTodayValue();
  ui.agendaSubmit.textContent = "Tambah agenda";
}

function submitAgenda(event) {
  event.preventDefault();
  const title = ui.agendaTitle.value.trim();
  const date = ui.agendaDate.value;
  const start = ui.agendaStart.value;
  const end = ui.agendaEnd.value;
  if (
    !title ||
    !isScheduleDate(date) ||
    !isScheduleTime(start) ||
    !isScheduleTime(end)
  ) {
    showToast("Lengkapi agenda, tanggal, dan waktu yang valid.", "warning");
    return;
  }
  if (end <= start) {
    showToast("Waktu selesai harus setelah waktu mulai.", "warning");
    ui.agendaEnd.focus();
    return;
  }

  if (editingAgendaId) {
    const entry = scheduleAgenda.find(item => item.id === editingAgendaId);
    if (entry) Object.assign(entry, { title, date, start, end });
    showToast("Agenda diperbarui");
  } else {
    scheduleAgenda.push({ id: createId(), title, date, start, end });
    showToast("Agenda ditambahkan");
  }

  saveSchedule();
  resetAgendaForm();
  renderSchedule();
}

function startEditAgenda(entry) {
  editingAgendaId = entry.id;
  ui.agendaTitle.value = entry.title;
  ui.agendaDate.value = entry.date;
  ui.agendaStart.value = entry.start;
  ui.agendaEnd.value = entry.end;
  ui.agendaSubmit.textContent = "Simpan agenda";
  ui.agendaTitle.focus();
}

async function deleteAgenda(entry) {
  const confirmed = await openConfirm({
    title: "Hapus agenda?",
    message: `Agenda "${entry.title}" akan dihapus.`,
    confirmLabel: "Hapus agenda"
  });
  if (!confirmed) return;
  scheduleAgenda = scheduleAgenda.filter(item => item.id !== entry.id);
  if (editingAgendaId === entry.id) resetAgendaForm();
  saveSchedule();
  renderSchedule();
  showToast("Agenda dihapus", "warning");
}

/* --- Modul keuangan ----------------------------------------------------- */
function setActiveView(view) {
  const views = {
    tasks: ui.tasksView,
    finance: ui.financeView,
    schedule: ui.scheduleView
  };
  if (!views[view]) view = "tasks";
  ui.appTabs.forEach(button => {
    const active = button.dataset.view === view;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-selected", String(active));
  });

  const cancelPendingExit = () => {
    if (!pendingViewExit) return;
    pendingViewExit.element.removeEventListener("animationend", pendingViewExit.handler);
    pendingViewExit = null;
  };
  const showView = () => {
    document.body.dataset.appView = view;
    document.querySelector(".closing-note").hidden = view !== "tasks";
    if (view === "finance") renderFinance();
    if (view === "schedule") renderSchedule();
  };

  if (view === visibleAppView) {
    appViewTransitionToken += 1;
    cancelPendingExit();
    const currentView = views[visibleAppView];
    currentView.classList.remove("is-view-exiting");
    currentView.inert = false;
    showView();
    return;
  }

  cancelPendingExit();
  const transitionToken = ++appViewTransitionToken;
  const currentView = views[visibleAppView];
  currentView.classList.remove("is-view-entering", "is-view-exiting");
  currentView.inert = true;
  void currentView.offsetWidth;
  currentView.classList.add("is-view-exiting");

  const finishExit = event => {
    if (event.target !== currentView || event.animationName !== "view-exit") return;
    currentView.removeEventListener("animationend", finishExit);
    pendingViewExit = null;
    if (transitionToken !== appViewTransitionToken) return;

    currentView.hidden = true;
    currentView.classList.remove("is-view-exiting");
    const nextView = views[view];
    nextView.hidden = false;
    nextView.inert = false;
    visibleAppView = view;
    showView();
    void nextView.offsetWidth;
    nextView.classList.add("is-view-entering");
  };
  pendingViewExit = { element: currentView, handler: finishExit };
  currentView.addEventListener("animationend", finishExit);
}

function transactionMatchesMonth(transaction) {
  return !ui.financeMonth.value || transaction.date.startsWith(ui.financeMonth.value);
}

function getVisibleTransactions() {
  const category = ui.financeCategoryFilter.value;
  return transactions
    .filter(transactionMatchesMonth)
    .filter(transaction => !category || transaction.category === category)
    .sort((a, b) => b.date.localeCompare(a.date));
}

function syncFinanceCategoryOptions() {
  const categories = [...financeCategories].sort((a, b) => a.localeCompare(b, "id"));

  for (const category of [...transactions.map(item => item.category), ...budgets.map(item => item.category)]) {
    if (category && category !== "*" && !financeCategories.some(item =>
      item.toLocaleLowerCase("id") === category.toLocaleLowerCase("id")
    )) {
      financeCategories.push(category);
    }
  }
  financeCategories.sort((a, b) => a.localeCompare(b, "id"));
  const currentCategories = [...financeCategories];

  if (ui.financeCategoryFilter) {
    const selected = ui.financeCategoryFilter.value;
    ui.financeCategoryFilter.replaceChildren(new Option("Semua kategori", ""));
    currentCategories.forEach(category => ui.financeCategoryFilter.add(new Option(category, category)));
    ui.financeCategoryFilter.value = currentCategories.includes(selected) ? selected : "";
  }

  if (ui.financeCategory) {
    const transactionSelected = ui.financeCategory.value;
    ui.financeCategory.replaceChildren(new Option("Pilih kategori", ""));
    currentCategories.forEach(category => ui.financeCategory.add(new Option(category, category)));
    ui.financeCategory.value = currentCategories.includes(transactionSelected) ? transactionSelected : "";
  }

  if (ui.budgetCategory) {
    const budgetSelected = ui.budgetCategory.value;
    ui.budgetCategory.replaceChildren(new Option("Semua pengeluaran", "*"));
    currentCategories.forEach(category => ui.budgetCategory.add(new Option(category, category)));
    ui.budgetCategory.value = currentCategories.includes(budgetSelected) ? budgetSelected : "*";
  }

  renderCategoryManager();
}

function openCategoryPicker(select) {
  if (!ui.categoryPicker?.showModal) return;
  activeCategorySelect = select;
  const label = select.getAttribute("aria-label") ||
    select.previousElementSibling?.textContent?.trim() ||
    "Pilih kategori";
  ui.categoryPickerTitle.textContent = label;
  ui.categoryPickerList.replaceChildren();

  for (const option of select.options) {
    const button = el("button", `category-picker-option${option.value === select.value ? " is-selected" : ""}`, option.textContent);
    button.type = "button";
    button.dataset.value = option.value;
    button.setAttribute("aria-pressed", String(option.value === select.value));
    button.addEventListener("click", () => {
      select.value = button.dataset.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      ui.categoryPicker.close();
      activeCategorySelect = null;
    });
    ui.categoryPickerList.append(button);
  }

  ui.categoryPicker.classList.add("is-opening");
  ui.categoryPicker.showModal();
}

function updateDateButton(input, label, button, selectedPrefix, emptyLabel) {
  const formattedDate = formatDate(input.value);
  label.textContent = formattedDate || "Pilih tanggal";
  button.setAttribute(
    "aria-label",
    formattedDate ? `${selectedPrefix}: ${formattedDate}` : emptyLabel
  );
}

function updateDueButton() {
  updateDateButton(ui.due, ui.dueLabel, ui.dueButton, "Deadline", "Pilih tanggal deadline");
}

function updateFinanceDateButton() {
  updateDateButton(ui.financeDate, ui.financeDateLabel, ui.financeDateButton, "Tanggal transaksi", "Pilih tanggal transaksi");
}

function updateFinanceMonthButton() {
  const formattedMonth = formatMonthValue(ui.financeMonth.value);
  ui.financeMonthLabel.textContent = formattedMonth;
  ui.financeMonthButton.setAttribute(
    "aria-label",
    ui.financeMonth.value ? `Filter bulan: ${formattedMonth}` : "Tampilkan semua bulan"
  );
}

function renderDatePicker() {
  const year = datePickerMonth.getFullYear();
  const month = datePickerMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const selectedDate = activeDateInput?.value || "";
  const today = dateToLocalValue(new Date());
  ui.datePickerMonth.textContent = monthFormatter.format(datePickerMonth);
  ui.datePickerGrid.setAttribute("aria-label", monthFormatter.format(datePickerMonth));
  ui.datePickerGrid.replaceChildren();

  for (let blank = 0; blank < firstDay; blank += 1) {
    const emptyCell = el("span", "date-picker-empty");
    emptyCell.setAttribute("aria-hidden", "true");
    ui.datePickerGrid.append(emptyCell);
  }

  const selectedDay = dateFromLocalValue(selectedDate);
  const focusDay = selectedDate && selectedDay.getFullYear() === year && selectedDay.getMonth() === month
    ? selectedDay.getDate()
    : datePickerMonth.getFullYear() === new Date().getFullYear() &&
      datePickerMonth.getMonth() === new Date().getMonth()
      ? new Date().getDate()
      : 1;

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month, day);
    const value = dateToLocalValue(date);
    const isSelected = value === selectedDate;
    const isToday = value === today;
    const dayButton = el(
      "button",
      `date-picker-day${isToday ? " is-today" : ""}${isSelected ? " is-selected" : ""}`,
      String(day)
    );
    dayButton.type = "button";
    dayButton.dataset.date = value;
    dayButton.tabIndex = day === focusDay ? 0 : -1;
    dayButton.setAttribute("role", "gridcell");
    dayButton.setAttribute("aria-label", dateFormatter.format(date));
    dayButton.setAttribute("aria-selected", String(isSelected));
    dayButton.addEventListener("click", () => selectDatePickerValue(value));
    ui.datePickerGrid.append(dayButton);
  }
}

function renderMonthPicker() {
  const year = datePickerMonth.getFullYear();
  const selectedMonth = ui.financeMonth.value;
  const currentMonth = monthValueFromDate(new Date());

  ui.datePickerMonth.textContent = String(year);
  ui.monthPickerGrid.setAttribute("aria-label", `Bulan tahun ${year}`);
  ui.monthPickerGrid.replaceChildren();

  for (let month = 0; month < 12; month += 1) {
    const date = new Date(year, month, 1);
    const value = monthValueFromDate(date);
    const isSelected = value === selectedMonth;
    const isCurrent = value === currentMonth;
    const monthButton = el(
      "button",
      `month-picker-option${isCurrent ? " is-current" : ""}${isSelected ? " is-selected" : ""}`,
      shortMonthFormatter.format(date)
    );
    monthButton.type = "button";
    monthButton.dataset.month = value;
    monthButton.setAttribute("role", "gridcell");
    monthButton.setAttribute("aria-label", monthFormatter.format(date));
    monthButton.setAttribute("aria-selected", String(isSelected));
    monthButton.addEventListener("click", () => selectFinanceMonth(value));
    ui.monthPickerGrid.append(monthButton);
  }
}

function openDatePicker(input = ui.due) {
  if (!ui.datePicker?.showModal) {
    showToast("Kalender tidak didukung browser ini.", "warning");
    return;
  }

  datePickerMode = "date";
  activeDateInput = input;
  const isFinanceDate = input === ui.financeDate;
  ui.datePickerEyebrow.textContent = "PILIH TANGGAL";
  ui.datePickerTitle.textContent = isFinanceDate ? "Pilih tanggal transaksi" : "Pilih deadline";
  ui.datePickerClear.hidden = isFinanceDate;
  ui.datePickerClear.textContent = "Hapus tanggal";
  ui.datePickerToday.textContent = "Hari ini";
  ui.datePickerPrevious.setAttribute("aria-label", "Bulan sebelumnya");
  ui.datePickerNext.setAttribute("aria-label", "Bulan berikutnya");
  ui.datePickerWeekdays.hidden = false;
  ui.datePickerGrid.hidden = false;
  ui.monthPickerGrid.hidden = true;
  const selectedDate = input.value ? dateFromLocalValue(input.value) : new Date();
  datePickerMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
  renderDatePicker();
  ui.datePicker.classList.add("is-opening");
  ui.datePicker.showModal();
}

function openMonthPicker() {
  if (!ui.datePicker?.showModal) {
    showToast("Pemilih bulan tidak didukung browser ini.", "warning");
    return;
  }

  datePickerMode = "month";
  activeDateInput = null;
  ui.datePickerEyebrow.textContent = "FILTER TRANSAKSI";
  ui.datePickerTitle.textContent = "Pilih bulan";
  ui.datePickerClear.hidden = false;
  ui.datePickerClear.textContent = "Semua bulan";
  ui.datePickerToday.textContent = "Bulan ini";
  ui.datePickerPrevious.setAttribute("aria-label", "Tahun sebelumnya");
  ui.datePickerNext.setAttribute("aria-label", "Tahun berikutnya");
  ui.datePickerWeekdays.hidden = true;
  ui.datePickerGrid.hidden = true;
  ui.monthPickerGrid.hidden = false;
  const selectedMonth = ui.financeMonth.value
    ? dateFromMonthValue(ui.financeMonth.value)
    : new Date();
  datePickerMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), 1);
  renderMonthPicker();
  ui.datePicker.classList.add("is-opening");
  ui.datePicker.showModal();
}

function selectDatePickerValue(value) {
  if (!activeDateInput) return;
  activeDateInput.value = value;
  if (activeDateInput === ui.financeDate) updateFinanceDateButton();
  else updateDueButton();
  ui.datePicker.close();
  activeDateInput = null;
}

function selectFinanceMonth(value) {
  ui.financeMonth.value = value;
  updateFinanceMonthButton();
  ui.financeMonth.dispatchEvent(new Event("change", { bubbles: true }));
  ui.datePicker.close();
}

function moveDatePickerFocus(button, dayOffset) {
  const date = dateFromLocalValue(button.dataset.date);
  date.setDate(date.getDate() + dayOffset);
  datePickerMonth = new Date(date.getFullYear(), date.getMonth(), 1);
  renderDatePicker();
  ui.datePickerGrid.querySelector(`[data-date="${dateToLocalValue(date)}"]`)?.focus();
}

function createTransactionItem(transaction) {
  const item = el("li", `transaction-item ${transaction.type}`);
  const mark = el("span", "transaction-mark", transaction.type === "income" ? "+" : "-");
  mark.setAttribute("aria-hidden", "true");

  const main = el("div", "transaction-main");
  main.append(el("strong", "", transaction.description));
  main.append(el("span", "", `${transaction.category} · ${formatDate(transaction.date)}`));

  const amount = el(
    "strong",
    `transaction-amount ${transaction.type}`,
    `${transaction.type === "income" ? "+" : "-"}${formatRupiah(transaction.amount)}`
  );

  const actions = el("div", "transaction-actions");
  const editButton = el("button", "small-button", "Edit");
  editButton.type = "button";
  editButton.setAttribute("aria-label", `Edit transaksi ${transaction.description}`);
  editButton.addEventListener("click", () => startEditTransaction(transaction));
  const deleteButton = el("button", "small-button delete-button", "Hapus");
  deleteButton.type = "button";
  deleteButton.setAttribute("aria-label", `Hapus transaksi ${transaction.description}`);
  deleteButton.addEventListener("click", () => deleteTransaction(transaction));
  actions.append(editButton, deleteButton);

  item.append(mark, main, amount, actions);
  return item;
}

function renderBudgets(monthTransactions) {
  ui.budgetList.replaceChildren();
  for (const budget of budgets) {
    const category = budget.category === "*" ? "" : budget.category;
    const spent = monthTransactions
      .filter(transaction => transaction.type === "expense")
      .filter(transaction => !category || transaction.category === category)
      .reduce((total, transaction) => total + transaction.amount, 0);
    const percent = budget.amount ? Math.min(100, Math.round((spent / budget.amount) * 100)) : 0;
    const isDanger = spent > budget.amount;

    const item = el("div", "budget-item");
    const heading = el("div", "budget-heading");
    heading.append(el("strong", "", category || "Semua pengeluaran"));
    const remove = el("button", "", "Hapus");
    remove.type = "button";
    remove.addEventListener("click", () => deleteBudget(budget.id));
    heading.append(remove);

    const track = el("div", "budget-track");
    const fill = el("span");
    fill.style.width = `${percent}%`;
    if (isDanger) fill.classList.add("danger");
    track.append(fill);

    const label = el("div", "budget-track-label");
    label.append(el("span", "", `${percent}% terpakai`));
    label.append(el("span", isDanger ? "budget-danger" : "", `${formatRupiah(spent)} / ${formatRupiah(budget.amount)}`));
    item.append(heading, track, label);
    ui.budgetList.append(item);
  }
}

function renderCategorySummary(monthTransactions) {
  ui.categorySummaryList.replaceChildren();
  const totals = new Map();
  for (const transaction of monthTransactions) {
    if (transaction.type !== "expense") continue;
    totals.set(transaction.category, (totals.get(transaction.category) || 0) + transaction.amount);
  }

  const rows = [...totals.entries()].sort((a, b) => b[1] - a[1]);
  if (!rows.length) {
    ui.categorySummaryList.append(el("div", "category-summary-row", "Belum ada pengeluaran"));
    return;
  }
  for (const [category, amount] of rows) {
    const row = el("div", "category-summary-row");
    row.append(el("span", "", category), el("strong", "", formatRupiah(amount)));
    ui.categorySummaryList.append(row);
  }
}

function renderCategoryManager() {
  if (!ui.categoryManagerList) return;
  ui.categoryManagerList.replaceChildren();
  if (!financeCategories.length) {
    ui.categoryManagerList.append(el("div", "category-manager-empty", "Belum ada kategori."));
    return;
  }

  for (const category of financeCategories) {
    const item = el("div", "category-manager-item");
    item.append(el("strong", "", category));

    const actions = el("div", "category-manager-actions");
    const edit = el("button", "category-action", "Edit");
    edit.type = "button";
    edit.addEventListener("click", () => startEditCategory(category));

    const remove = el("button", "category-action delete", "Hapus");
    remove.type = "button";
    remove.addEventListener("click", () => deleteCategory(category));

    actions.append(edit, remove);
    item.append(actions);
    ui.categoryManagerList.append(item);
  }
}

function resetCategoryForm() {
  editingCategoryName = null;
  ui.categoryForm.reset();
  ui.categorySubmit.textContent = "Tambah kategori";
}

function submitCategory(event) {
  event.preventDefault();
  const name = ui.categoryName.value.trim();
  if (!name) {
    ui.categoryName.focus();
    return;
  }
  if (/^semua pengeluaran$/i.test(name)) {
    showToast('Nama "Semua pengeluaran" sudah dipakai sistem.', "warning");
    return;
  }

  if (editingCategoryName) {
    if (editingCategoryName === "Lainnya" && name !== "Lainnya") {
      showToast('Kategori "Lainnya" tidak dapat diubah namanya.', "warning");
      resetCategoryForm();
      return;
    }
    if (financeCategories.some(category =>
      category !== editingCategoryName && category.toLowerCase() === name.toLowerCase()
    )) {
      showToast("Nama kategori sudah digunakan.", "warning");
      return;
    }

    const oldName = editingCategoryName;
    financeCategories = financeCategories.map(category => category === oldName ? name : category);
    transactions.forEach(transaction => {
      if (transaction.category === oldName) transaction.category = name;
    });
    budgets.forEach(budget => {
      if (budget.category === oldName) budget.category = name;
    });
    showToast("Kategori berhasil diubah");
  } else {
    if (financeCategories.some(category => category.toLowerCase() === name.toLowerCase())) {
      showToast("Nama kategori sudah ada.", "warning");
      return;
    }
    financeCategories.push(name);
    showToast("Kategori berhasil ditambahkan");
  }

  persistFinances();
  resetCategoryForm();
  renderFinance();
  checkFinanceReminders();
}

function startEditCategory(category) {
  editingCategoryName = category;
  ui.categoryName.value = category;
  ui.categorySubmit.textContent = "Simpan kategori";
  ui.categoryName.focus();
}

async function deleteCategory(category) {
  if (category === "Lainnya") {
    showToast('Kategori "Lainnya" adalah kategori cadangan dan tidak dapat dihapus.', "warning");
    return;
  }
  const usedByTransactions = transactions.some(transaction => transaction.category === category);
  const usedByBudgets = budgets.some(budget => budget.category === category);
  let categoryDeleteMessage = `Kategori "${category}" akan dihapus dari daftar pilihan.`;
  if (usedByTransactions) {
    categoryDeleteMessage = `Kategori "${category}" masih digunakan. Transaksi terkait akan dipindahkan ke "Lainnya".`;
  }
  if (usedByBudgets) {
    categoryDeleteMessage += " Anggaran kategori ini juga akan dihapus.";
  }
  const confirmed = await openConfirm({
    title: "Hapus kategori?",
    message: categoryDeleteMessage,
    confirmLabel: "Hapus kategori"
  });
  if (!confirmed) return;

  if (!financeCategories.includes("Lainnya")) financeCategories.push("Lainnya");
  financeCategories = financeCategories.filter(item => item !== category);
  transactions.forEach(transaction => {
    if (transaction.category === category) transaction.category = "Lainnya";
  });
  budgets = budgets.filter(budget => budget.category !== category);
  persistFinances();
  resetCategoryForm();
  renderFinance();
  showToast("Kategori dihapus", "warning");
}

function renderFinance() {
  syncFinanceCategoryOptions();
  const monthTransactions = transactions.filter(transactionMatchesMonth);
  const visible = getVisibleTransactions();

  const income = monthTransactions
    .filter(transaction => transaction.type === "income")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const expense = monthTransactions
    .filter(transaction => transaction.type === "expense")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const balance = transactions.reduce((total, transaction) =>
    total + (transaction.type === "income" ? transaction.amount : -transaction.amount), 0);

  ui.financeBalance.textContent = formatRupiah(balance);
  ui.financeIncome.textContent = formatRupiah(income);
  ui.financeExpense.textContent = formatRupiah(expense);

  const fragment = document.createDocumentFragment();
  visible.forEach(transaction => fragment.append(createTransactionItem(transaction)));
  ui.transactionList.replaceChildren(fragment);
  ui.transactionList.hidden = visible.length === 0;
  ui.financeEmpty.hidden = visible.length > 0;

  renderBudgets(monthTransactions);
  renderCategorySummary(monthTransactions);
}

function resetFinanceForm() {
  editingTransactionId = null;
  ui.financeForm.reset();
  const month = ui.financeMonth.value || currentMonthValue();
  const defaultDate = month === currentMonthValue()
    ? getLocalTodayValue()
    : `${month}-01`;
  ui.financeDate.value = defaultDate;
  updateFinanceDateButton();
  ui.financeSubmit.textContent = "Tambah transaksi";
  ui.financeSubmit.classList.remove("is-editing");
}

function submitFinanceForm(event) {
  event.preventDefault();
  const amount = Number(ui.financeAmount.value);
  const description = ui.financeDescription.value.trim();
  const category = ui.financeCategory.value.trim();
  if (!ui.financeDate.value) {
    showToast("Pilih tanggal transaksi sebelum menyimpan.", "warning");
    ui.financeDateButton.focus();
    return;
  }
  if (!amount || amount <= 0 || !description || !category) return;

  if (editingTransactionId) {
    const transaction = transactions.find(entry => entry.id === editingTransactionId);
    if (transaction) {
      transaction.type = ui.financeType.value;
      transaction.amount = amount;
      transaction.description = description;
      transaction.category = category;
      transaction.date = ui.financeDate.value;
    }
    showToast("Transaksi diperbarui");
  } else {
    transactions.unshift({
      id: createId(),
      type: ui.financeType.value,
      amount,
      description,
      category,
      date: ui.financeDate.value
    });
    showToast("Transaksi berhasil dicatat");
  }

  persistFinances();
  resetFinanceForm();
  renderFinance();
  checkFinanceReminders();
}

function startEditTransaction(transaction) {
  editingTransactionId = transaction.id;
  ui.financeType.value = transaction.type;
  ui.financeAmount.value = String(transaction.amount);
  ui.financeDescription.value = transaction.description;
  ui.financeCategory.value = transaction.category;
  ui.financeDate.value = transaction.date;
  updateFinanceDateButton();
  ui.financeSubmit.textContent = "Simpan perubahan";
  ui.financeSubmit.classList.add("is-editing");
  ui.financeDescription.focus();
}

async function deleteTransaction(transaction) {
  const confirmed = await openConfirm({
    title: "Hapus transaksi?",
    message: `"${transaction.description}" akan dihapus permanen dari riwayat keuangan.`,
    confirmLabel: "Hapus transaksi"
  });
  if (!confirmed) return;
  transactions = transactions.filter(entry => entry.id !== transaction.id);
  if (editingTransactionId === transaction.id) resetFinanceForm();
  persistFinances();
  renderFinance();
  showToast("Transaksi dihapus", "warning");
  checkFinanceReminders();
}

function submitBudget(event) {
  event.preventDefault();
  const amount = Number(ui.budgetAmount.value);
  const categoryInput = ui.budgetCategory.value.trim();
  if (!amount || amount <= 0 || !categoryInput) return;
  const category = categoryInput === "*" ? "*" : categoryInput;
  const existing = budgets.find(budget =>
    budget.category.toLowerCase() === category.toLowerCase()
  );
  if (existing) {
    existing.amount = amount;
  } else {
    budgets.push({ id: createId(), category, amount });
  }
  persistFinances();
  ui.budgetForm.reset();
  renderFinance();
  showToast("Anggaran disimpan");
  checkFinanceReminders();
}

async function deleteBudget(id) {
  const budget = budgets.find(entry => entry.id === id);
  const confirmed = await openConfirm({
    title: "Hapus anggaran?",
    message: `Anggaran ${budget?.category === "*" ? "semua pengeluaran" : budget?.category || "ini"} akan dihapus.`,
    confirmLabel: "Hapus anggaran"
  });
  if (!confirmed) return;
  budgets = budgets.filter(budget => budget.id !== id);
  persistFinances();
  renderFinance();
  showToast("Anggaran dihapus", "warning");
}
/* --- 8. Aksi daftar ----------------------------------------------------- */
/* Saat filter "Semua" aktif, mencentang tugas cukup mengganti satu baris.
   Versi lama membangun ulang seluruh daftar setiap kali kotak dicentang. */
function toggleTodo(todo, completed) {
  todo.completed = completed;
  saveTodos();
  showToast(completed ? "Tugas ditandai selesai ✓" : "Tugas dikembalikan");

  if (activeFilter === "all") {
    const current = itemNodes.get(todo.id);
    if (current) {
      const fresh = createTodoItem(todo);
      fresh.style.animation = "none";
      current.replaceWith(fresh);
      itemNodes.set(todo.id, fresh);
    }
    updateSummary();
    renderCategoryOverview();
  } else {
    renderTodos();
  }

  checkDeadlineReminders();
}

async function deleteTodo(todo) {
  const confirmed = await openConfirm({
    title: "Hapus tugas?",
    message: `"${todo.text}" akan dihapus dari daftar tugas.`,
    confirmLabel: "Hapus tugas"
  });
  if (!confirmed) return;
  todos = todos.filter(entry => entry.id !== todo.id);
  if (editingId === todo.id) resetForm();
  saveTodos();
  renderTodos();
  showToast("Tugas dihapus", "warning");
  checkDeadlineReminders();
}

function startEdit(todo) {
  editingId = todo.id;
  ui.input.value = todo.text;
  ui.priority.value = todo.priority;
  ui.category.value = todo.category;
  ui.due.value = todo.dueDate;
  updateDueButton();
  ui.addButton.classList.add("is-editing");
  ui.addButtonLabel.textContent = "Simpan";
  ui.input.focus();
  ui.input.setSelectionRange(ui.input.value.length, ui.input.value.length);
  showToast("Ubah tugas, lalu tekan Simpan");
}

function resetForm() {
  editingId = null;
  ui.form.reset();
  updateDueButton();
  ui.addButton.classList.remove("is-editing");
  ui.addButtonLabel.textContent = "Tambah";
}

function submitForm() {
  const text = ui.input.value.trim();
  if (!text) {
    ui.input.focus();
    return;
  }

  if (editingId) {
    const todo = todos.find(entry => entry.id === editingId);
    if (todo) {
      todo.text = text;
      todo.priority = ui.priority.value;
      todo.category = ui.category.value.trim();
      todo.dueDate = ui.due.value;
    }
    showToast("Perubahan tugas disimpan");
  } else {
    todos.unshift({
      id: createId(),
      text,
      completed: false,
      priority: ui.priority.value,
      category: ui.category.value.trim(),
      dueDate: ui.due.value
    });
    showToast("Tugas berhasil ditambahkan");
  }

  saveTodos();
  renderTodos();
  resetForm();
  ui.input.focus();
  checkDeadlineReminders();
}

async function clearCompleted() {
  const completed = todos.filter(todo => todo.completed).length;
  if (!completed) return;
  const confirmed = await openConfirm({
    title: "Hapus tugas selesai?",
    message: `${completed} tugas yang sudah selesai akan dihapus permanen.`,
    confirmLabel: `Hapus ${completed} tugas`
  });
  if (!confirmed) return;
  const editingTodoWasCompleted = editingId
    ? todos.some(todo => todo.id === editingId && todo.completed)
    : false;
  todos = todos.filter(todo => !todo.completed);
  if (editingTodoWasCompleted) resetForm();
  saveTodos();
  renderTodos();
  showToast(`${completed} tugas selesai dihapus`, "warning");
  checkDeadlineReminders();
}

/* --- 9. Filter & pencarian --------------------------------------------- */
function setFilter(value) {
  activeFilter = value;
  ui.filters.forEach(button => {
    const active = button.dataset.filter === value;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  renderTodos();
}

/* --- 10. Pengingat deadline --------------------------------------------
   Hanya menulis localStorage kalau memang ada pengingat baru. Dulu fungsi ini
   dipanggil dari render(), jadi setiap ketikan di kolom pencarian menulis
   ulang localStorage. */
function readReminderHistory() {
  const parsed = readJsonKey(STORAGE.reminders, []);
  return Array.isArray(parsed) ? parsed.filter(key => typeof key === "string") : [];
}

function limitReminderHistory(history) {
  return history.slice(-200);
}

function checkFinanceReminders() {
  if (!("Notification" in window) || Notification.permission !== "granted") return;

  const month = currentMonthValue();
  const history = new Set(readReminderHistory());
  let changed = false;

  for (const budget of budgets) {
    const category = budget.category === "*" ? "" : budget.category;
    const spent = transactions
      .filter(transaction => transaction.type === "expense")
      .filter(transaction => transaction.date.startsWith(month))
      .filter(transaction => !category || transaction.category === category)
      .reduce((total, transaction) => total + transaction.amount, 0);

    const percent = budget.amount ? (spent / budget.amount) * 100 : 0;
    let state = "";
    let reminder = null;

    if (spent > budget.amount) {
      state = "over";
      reminder = {
        title: "Anggaran terlampaui",
        body: `${category || "Total pengeluaran"} sudah mencapai ${formatRupiah(spent)} dari batas ${formatRupiah(budget.amount)}.`
      };
    } else if (percent >= 100) {
      state = "full";
      reminder = {
        title: "Anggaran hampir habis",
        body: `${category || "Total pengeluaran"} sudah mencapai batas bulanan.`
      };
    } else if (percent >= 80) {
      state = "warning";
      reminder = {
        title: "Peringatan anggaran",
        body: `${category || "Total pengeluaran"} sudah terpakai ${Math.round(percent)}%.`
      };
    }

    if (!reminder) continue;
    const key = `finance:${month}:${budget.id}:${state}`;
    if (history.has(key)) continue;

    void showSystemNotification(reminder.title, reminder.body, key);
    history.add(key);
    changed = true;
  }

  if (changed) {
    writeKey(
      STORAGE.reminders,
      JSON.stringify(limitReminderHistory([...history])),
      "Status pengingat keuangan tidak dapat disimpan."
    );
  }
}

function checkDeadlineReminders() {
  if (!("Notification" in window) || Notification.permission !== "granted") return;

  const now = new Date();
  const history = new Set(readReminderHistory());
  let changed = false;

  for (const todo of todos) {
    if (!todo.dueDate || todo.completed) continue;

    const deadline = new Date(`${todo.dueDate}T00:00:00`);
    deadline.setHours(23, 59, 59, 999);

    const tomorrow = new Date(startOfToday());
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowDeadline = tomorrow.toDateString() === new Date(`${todo.dueDate}T00:00:00`).toDateString();
    const todayDeadline = startOfToday().toDateString() === new Date(`${todo.dueDate}T00:00:00`).toDateString();
    const overdue = now > deadline;

    let reminder = null;
    let state = "";

    if (tomorrowDeadline && now.getHours() >= 9) {
      reminder = { title: "Deadline besok", body: `"${todo.text}" jatuh tempo besok.` };
      state = "tomorrow";
    } else if (todayDeadline && now.getHours() >= 9) {
      reminder = { title: "Deadline hari ini", body: `"${todo.text}" perlu diselesaikan hari ini.` };
      state = "today";
    } else if (overdue) {
      reminder = { title: "Tugas sudah terlambat", body: `"${todo.text}" melewati tanggal deadline.` };
      state = `overdue:${getLocalTodayValue()}`;
    }

    if (!reminder) continue;
    const key = `${todo.id}:${todo.dueDate}:${state}`;
    if (history.has(key)) continue;

    void showSystemNotification(reminder.title, reminder.body, key);
    history.add(key);
    changed = true;
  }

  if (changed) {
    writeKey(
      STORAGE.reminders,
      JSON.stringify(limitReminderHistory([...history])),
      "Status pengingat tidak dapat disimpan."
    );
  }
}

async function showSystemNotification(title, body, tag) {
  const options = {
    body,
    tag,
    icon: "./icon-192.png",
    badge: "./icon-192.png",
    vibrate: [120, 60, 120],
    requireInteraction: false,
    data: { url: "./index.html" }
  };

  try {
    if ("serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(title, options);
      return;
    }
    new Notification(title, options);
  } catch {
    showToast("Notifikasi tidak dapat ditampilkan. Periksa izin browser.", "warning");
  }
}

async function requestNotificationPermission() {
  if (!("Notification" in window)) {
    ui.notificationToggle.classList.add("is-denied");
    showToast("Browser ini tidak mendukung notifikasi.");
    return;
  }

  if (Notification.permission === "granted") {
    ui.notificationToggle.setAttribute("aria-label", "Pengingat tugas dan keuangan aktif");
    ui.notificationToggle.classList.add("is-active");
    ui.notificationToggle.classList.remove("is-denied");
    showToast("Pengingat tugas & keuangan aktif.");
    checkDeadlineReminders();
    checkFinanceReminders();
    return;
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      ui.notificationToggle.setAttribute("aria-label", "Pengingat tugas dan keuangan aktif");
      ui.notificationToggle.classList.add("is-active");
      ui.notificationToggle.classList.remove("is-denied");
      showToast("Pengingat tugas & keuangan aktif.");
      checkDeadlineReminders();
      checkFinanceReminders();
    } else {
      ui.notificationToggle.classList.add("is-denied");
      ui.notificationToggle.classList.remove("is-active");
      showToast("Izin notifikasi diblokir. Aktifkan melalui pengaturan browser.", "danger");
    }
  } catch {
    showToast("Notifikasi perlu izin browser dan halaman HTTPS atau localhost.");
  }
}
/* --- 11. Sinkronisasi Supabase ----------------------------------------- */
function scheduleCloudSave() {
  if (!cloudClient || !cloudUser) return;

  if (!navigator.onLine) {
    setSyncStatus("Offline — perubahan tersimpan di perangkat");
    return;
  }

  clearTimeout(cloudSaveTimer);
  cloudSaveTimer = setTimeout(() => {
    void saveCloudSnapshot();
  }, CONFIG.syncDebounceMs);
}

async function saveCloudSnapshot() {
  if (!cloudClient || !cloudUser) return;

  const userId = cloudUser.id;
  const updatedAt = new Date().toISOString();

  try {
    const { error } = await cloudClient
      .from("todo_sync")
      .upsert(
        { user_id: userId, data: { todos }, updated_at: updatedAt },
        { onConflict: "user_id" }
      );
    if (error) throw error;

    lastCloudUpdatedAt = updatedAt;
    if (readKey(STORAGE.pendingSyncUser) === userId) removeKey(STORAGE.pendingSyncUser);
    writeKey(STORAGE.lastSyncedUser, userId);
    setSyncStatus("Tersinkron");
  } catch (error) {
    if (!navigator.onLine) {
      setSyncStatus("Offline — perubahan tersimpan di perangkat");
    } else {
      setSyncStatus("Gagal menyinkronkan");
      showToast(`Sinkronisasi gagal: ${error.message}`);
    }
  }
}

function mergeTodos(localTodos, remoteTodos) {
  const merged = new Map(localTodos.map(todo => [todo.id, todo]));
  remoteTodos.forEach(todo => merged.set(todo.id, todo));
  return [...merged.values()];
}

async function fetchCloudSnapshot(user, mergeLocal) {
  const { data, error } = await cloudClient
    .from("todo_sync")
    .select("data, updated_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    setSyncStatus("Gagal memuat data");
    showToast(`Tidak dapat memuat tugas dari cloud: ${error.message}`);
    return;
  }

  if (!data) {
    setSyncStatus("Mengunggah tugas lokal");
    writeKey(STORAGE.lastSyncedUser, user.id);
    scheduleCloudSave();
    return;
  }

  const remoteTodos = normalizeList(data.data?.todos);
  todos = mergeLocal ? mergeTodos(todos, remoteTodos) : remoteTodos;
  lastCloudUpdatedAt = data.updated_at || "";
  setSyncStatus("Tersinkron");
  persistTodos();
  renderTodos();
  if (mergeLocal) scheduleCloudSave();
  writeKey(STORAGE.lastSyncedUser, user.id);
}

async function handleAuthSession(session) {
  cloudUser = session?.user || null;

  ui.signOut.hidden = !cloudUser;
  ui.email.disabled = Boolean(cloudUser);
  ui.password.disabled = Boolean(cloudUser);
  ui.signIn.hidden = Boolean(cloudUser);
  ui.signUp.hidden = Boolean(cloudUser);

  if (!cloudUser) {
    setSyncStatus("Masuk untuk menyinkronkan");
    if (syncChannel && cloudClient) {
      await cloudClient.removeChannel(syncChannel);
      syncChannel = null;
    }
    return;
  }

  if (readKey(STORAGE.pendingSyncUser) === cloudUser.id) {
    setSyncStatus("Mengirim perubahan offline...");
    await saveCloudSnapshot();
  } else {
    setSyncStatus("Memuat tugas...");
    const previousUser = readKey(STORAGE.lastSyncedUser);
    let shouldMerge = false;
    if (previousUser !== cloudUser.id && todos.length > 0) {
      shouldMerge = await openConfirm({
        title: "Gabungkan data tugas?",
        message: "Gabungkan tugas perangkat ini dengan akun cloud. Jika dibatalkan, daftar perangkat akan diganti data cloud.",
        confirmLabel: "Gabungkan",
        tone: "warning"
      });
    }
    await fetchCloudSnapshot(cloudUser, shouldMerge);
  }

  if (syncChannel) await cloudClient.removeChannel(syncChannel);

  syncChannel = cloudClient
    .channel(`todo-sync-${cloudUser.id}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "todo_sync",
        filter: `user_id=eq.${cloudUser.id}`
      },
      payload => {
        /* Waktu dibandingkan sebagai angka, bukan teks: format timestamptz
           dari server dan toISOString() dari browser tidak selalu identik,
           sehingga perbandingan string membuat gema perubahan sendiri ikut
           dianggap sebagai perubahan dari perangkat lain. */
        const remoteAt = Date.parse(payload.new?.updated_at || "");
        const localAt = Date.parse(lastCloudUpdatedAt || "");
        if (Number.isFinite(remoteAt) && Number.isFinite(localAt) && remoteAt <= localAt) return;

        todos = normalizeList(payload.new?.data?.todos);
        lastCloudUpdatedAt = payload.new?.updated_at || "";
        persistTodos();
        renderTodos();
        setSyncStatus("Tersinkron");
      }
    )
    .subscribe();
}

async function initializeCloudSync() {
  if (cloudClient || cloudInitializing) return;

  /* Tanpa konfigurasi, panel akun tidak perlu ditampilkan sama sekali. */
  if (!CLOUD_ENABLED) {
    ui.accountPanel.hidden = true;
    return;
  }

  ui.accountPanel.hidden = false;
  cloudInitializing = true;

  try {
    const { createClient } = await import(CONFIG.supabaseModule);
    cloudClient = createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);

    cloudClient.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => {
        void handleAuthSession(session);
      }, 0);
    });

    ui.accountForm.addEventListener("submit", async event => {
      event.preventDefault();
      const { error } = await cloudClient.auth.signInWithPassword({
        email: ui.email.value.trim(),
        password: ui.password.value
      });
      if (error) showToast(`Gagal masuk: ${error.message}`);
    });

    ui.signUp.addEventListener("click", async () => {
      if (!ui.accountForm.reportValidity()) return;
      const { error, data } = await cloudClient.auth.signUp({
        email: ui.email.value.trim(),
        password: ui.password.value
      });
      if (error) showToast(`Pendaftaran gagal: ${error.message}`);
      else if (!data.session) showToast("Pendaftaran berhasil. Periksa email untuk verifikasi akun.");
    });

    ui.signOut.addEventListener("click", async () => {
      const { error } = await cloudClient.auth.signOut();
      if (error) showToast(`Gagal keluar: ${error.message}`);
    });
  } catch (error) {
    if (!navigator.onLine) {
      setSyncStatus("Menunggu internet");
    } else {
      setSyncStatus("Gagal menghubungkan Supabase");
      showToast(`Supabase tidak dapat dimuat: ${error.message}`);
    }
  } finally {
    cloudInitializing = false;
  }
}

/* --- 12. PWA ------------------------------------------------------------
   Tombol pasang muncul otomatis di Chrome/Edge/Android. iOS Safari tidak
   punya beforeinstallprompt, jadi di sana tombolnya hanya jadi petunjuk
   untuk memakai menu Bagikan → Tambahkan ke Layar Utama. */
function setupInstallPrompt() {
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  if (isIOS && !isStandalone) {
    ui.installButton.hidden = false;
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    ui.installButton.hidden = false;
  });

  ui.installButton.addEventListener("click", async () => {
    if (!installPrompt) {
      if (/iphone|ipad|ipod/i.test(navigator.userAgent)) {
        showToast('Di iPhone/iPad: buka Bagikan → "Tambahkan ke Layar Utama".', "warning");
      } else {
        showToast('Gunakan menu browser → "Pasang aplikasi" atau "Tambahkan ke layar utama".');
      }
      return;
    }
    ui.installButton.hidden = true;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    installPrompt = null;
    if (outcome !== "accepted") ui.installButton.hidden = false;
  });

  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    ui.installButton.hidden = true;
    showToast("Aplikasi berhasil dipasang.");
  });
}

function setupServiceWorker() {
  if (!("serviceWorker" in navigator) || !window.isSecureContext) return;
  if (navigator.serviceWorker.controller) {
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      window.location.reload();
    }, { once: true });
  }

  window.addEventListener("load", () => {
    const serviceWorkerUrl = new URL("./service-worker.js", document.baseURI);
    let registration = null;
    let registrationAttempt = null;

    const registerOrUpdate = () => {
      if (!navigator.onLine) return;
      if (registration) {
        registration.update().catch(error => {
          console.error("Service worker update check failed.", error);
          showToast(`Pemeriksaan update gagal: ${error.message}`, "warning");
        });
        return;
      }
      if (registrationAttempt) return;

      registrationAttempt = navigator.serviceWorker
        .register(serviceWorkerUrl, { updateViaCache: "none" })
        .then(value => {
          registration = value;
        })
        .catch(error => {
          console.error("Service worker registration failed.", error);
          if (navigator.onLine) {
            showToast(`Mode offline gagal disiapkan: ${error.message}`, "warning");
          }
        })
        .finally(() => {
          registrationAttempt = null;
        });
    };

    window.addEventListener("online", registerOrUpdate);
    registerOrUpdate();
  });
}

/* --- 13. Inisialisasi --------------------------------------------------- */
function preventClickAfterTouchScroll() {
  let activePointer = null;
  let suppressClick = false;

  document.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.pointerType === "mouse") return;
    activePointer = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      moved: false
    };
    suppressClick = false;
  }, true);

  document.addEventListener("pointermove", event => {
    if (!activePointer || event.pointerId !== activePointer.id) return;
    const deltaX = event.clientX - activePointer.x;
    const deltaY = event.clientY - activePointer.y;
    if (deltaX * deltaX + deltaY * deltaY > 144) {
      activePointer.moved = true;
    }
  }, true);

  const finishPointer = event => {
    if (!activePointer || event.pointerId !== activePointer.id) return;
    suppressClick = activePointer.moved;
    activePointer = null;
  };
  document.addEventListener("pointerup", finishPointer, true);
  document.addEventListener("pointercancel", finishPointer, true);

  document.addEventListener("click", event => {
    if (!suppressClick ||
        (event.detail === 0 && event.pointerType !== "touch" && event.pointerType !== "pen")) return;
    suppressClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
}

function registerEventListeners() {
  preventClickAfterTouchScroll();

  [ui.confirmDialog, ui.categoryPicker, ui.datePicker].forEach(dialog => {
    dialog.addEventListener("transitionend", event => {
      if (event.target === dialog) dialog.classList.remove("is-opening");
    });
  });

  ui.form.addEventListener("submit", event => {
    event.preventDefault();
    submitForm();
  });

  ui.filters.forEach(button => {
    button.addEventListener("click", () => setFilter(button.dataset.filter));
  });

  /* Pencarian diberi jeda supaya mengetik cepat tidak memicu render
     puluhan kali per detik. */
  ui.search.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(renderTodos, CONFIG.searchDebounceMs);
  });

  ui.categoryFilter.addEventListener("change", renderTodos);
  ui.clearCompleted.addEventListener("click", clearCompleted);

  ui.appTabs.forEach(button => {
    button.addEventListener("click", () => setActiveView(button.dataset.view));
  });
  ui.classScheduleForm.addEventListener("submit", submitWeeklyClass);
  ui.agendaForm.addEventListener("submit", submitAgenda);
  ui.financeForm.addEventListener("submit", submitFinanceForm);
  ui.budgetForm.addEventListener("submit", submitBudget);
  ui.categoryForm.addEventListener("submit", submitCategory);
  ui.financeMonth.addEventListener("change", () => {
    renderFinance();
    checkFinanceReminders();
  });
  ui.financeCategoryFilter.addEventListener("change", renderFinance);

  ui.categoryPickerClose.addEventListener("click", () => {
    ui.categoryPicker.close();
    activeCategorySelect = null;
  });

  ui.dueButton.addEventListener("click", () => openDatePicker(ui.due));
  ui.financeDateButton.addEventListener("click", () => openDatePicker(ui.financeDate));
  ui.financeMonthButton.addEventListener("click", openMonthPicker);
  ui.datePickerClose.addEventListener("click", () => ui.datePicker.close());
  ui.datePicker.addEventListener("close", () => {
    if (ui.datePicker.open) return;
    activeDateInput = null;
    datePickerMode = "date";
    ui.datePickerClear.hidden = false;
    ui.datePickerClear.textContent = "Hapus tanggal";
    ui.datePickerToday.textContent = "Hari ini";
    ui.datePickerEyebrow.textContent = "PILIH TANGGAL";
    ui.datePickerTitle.textContent = "Pilih deadline";
    ui.datePickerPrevious.setAttribute("aria-label", "Bulan sebelumnya");
    ui.datePickerNext.setAttribute("aria-label", "Bulan berikutnya");
    ui.datePickerWeekdays.hidden = false;
    ui.datePickerGrid.hidden = false;
    ui.monthPickerGrid.hidden = true;
  });
  ui.datePickerPrevious.addEventListener("click", () => {
    if (datePickerMode === "month") {
      datePickerMonth.setFullYear(datePickerMonth.getFullYear() - 1);
      renderMonthPicker();
      ui.monthPickerGrid.querySelector(".is-selected, .is-current")?.focus();
    } else {
      datePickerMonth.setMonth(datePickerMonth.getMonth() - 1);
      renderDatePicker();
      ui.datePickerGrid.querySelector('[tabindex="0"]')?.focus();
    }
  });
  ui.datePickerNext.addEventListener("click", () => {
    if (datePickerMode === "month") {
      datePickerMonth.setFullYear(datePickerMonth.getFullYear() + 1);
      renderMonthPicker();
      ui.monthPickerGrid.querySelector(".is-selected, .is-current")?.focus();
    } else {
      datePickerMonth.setMonth(datePickerMonth.getMonth() + 1);
      renderDatePicker();
      ui.datePickerGrid.querySelector('[tabindex="0"]')?.focus();
    }
  });
  ui.datePickerClear.addEventListener("click", () => {
    if (datePickerMode === "month") selectFinanceMonth("");
    else selectDatePickerValue("");
  });
  ui.datePickerToday.addEventListener("click", () => {
    if (datePickerMode === "month") selectFinanceMonth(monthValueFromDate(new Date()));
    else selectDatePickerValue(dateToLocalValue(new Date()));
  });
  ui.datePicker.addEventListener("click", event => {
    if (event.target === ui.datePicker) ui.datePicker.close();
  });
  ui.datePickerGrid.addEventListener("keydown", event => {
    const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const offset = offsets[event.key];
    if (offset === undefined) return;
    event.preventDefault();
    moveDatePickerFocus(event.target, offset);
  });

  [
    ui.priority,
    ui.categoryFilter,
    ui.financeType,
    ui.financeCategory,
    ui.financeCategoryFilter,
    ui.budgetCategory,
    ui.scheduleDay
  ].forEach(select => {
    select?.addEventListener("pointerdown", event => {
      if (!ui.categoryPicker?.showModal || !event.isPrimary) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      event.preventDefault();

      const startX = event.clientX;
      const startY = event.clientY;
      const pointerId = event.pointerId;
      let moved = false;
      const cleanup = () => {
        document.removeEventListener("pointermove", trackMovement, true);
        document.removeEventListener("pointerup", finishPointer, true);
        document.removeEventListener("pointercancel", finishPointer, true);
      };
      const trackMovement = moveEvent => {
        if (moveEvent.pointerId !== pointerId) return;
        const deltaX = moveEvent.clientX - startX;
        const deltaY = moveEvent.clientY - startY;
        if (deltaX * deltaX + deltaY * deltaY > 144) moved = true;
      };
      const finishPointer = endEvent => {
        if (endEvent.pointerId !== pointerId) return;
        cleanup();
        if (endEvent.type === "pointerup" && !moved) {
          openCategoryPicker(select);
        }
      };

      document.addEventListener("pointermove", trackMovement, true);
      document.addEventListener("pointerup", finishPointer, true);
      document.addEventListener("pointercancel", finishPointer, true);
    });
  });

  ui.notificationToggle.addEventListener("click", () => {
    void requestNotificationPermission();
  });

  ui.themeToggle.addEventListener("click", () => {
    applyTheme(currentTheme() === "dark" ? "light" : "dark", true);
  });

  /* Ikuti tema sistem selama pengguna belum pernah memilih sendiri. */
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", event => {
    if (readKey(STORAGE.theme)) return;
    applyTheme(event.matches ? "dark" : "light", false);
  });

  window.addEventListener("offline", () => {
    if (cloudUser) setSyncStatus("Offline — perubahan tersimpan di perangkat");
  });

  window.addEventListener("online", () => {
    if (!cloudClient || !cloudUser) {
      if (CLOUD_ENABLED) void initializeCloudSync();
      return;
    }
    if (readKey(STORAGE.pendingSyncUser) === cloudUser.id) {
      void saveCloudSnapshot();
    } else {
      void fetchCloudSnapshot(cloudUser, false);
    }
  });
}

function enableLowMemoryMode() {
  const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;
  // deviceMemory is rounded down, so a 6 GB phone may report 4 GB.
  const hasLowMemory = Number.isFinite(navigator.deviceMemory) && navigator.deviceMemory <= 4;
  const hasFewCores = Number.isFinite(navigator.hardwareConcurrency) &&
    navigator.hardwareConcurrency <= 4;

  if (isTouchDevice && (hasLowMemory || hasFewCores)) {
    document.documentElement.dataset.performance = "lite";
  }
}

function init() {
  enableLowMemoryMode();
  ui.today.textContent = todayFormatter.format(new Date());
  applyTheme(currentTheme(), false);

  todos = loadTodos();
  renderTodos();

  const savedSchedule = loadSchedule();
  weeklyClasses = savedSchedule.classes;
  scheduleAgenda = savedSchedule.agenda;
  if (savedSchedule.migrated) saveSchedule();
  ui.agendaDate.value = getLocalTodayValue();
  renderSchedule();

  const finances = loadFinances();
  transactions = finances.transactions;
  budgets = finances.budgets;
  financeCategories = finances.categories;
  ui.financeMonth.value = currentMonthValue();
  updateFinanceMonthButton();
  ui.financeDate.value = getLocalTodayValue();
  updateFinanceDateButton();
  renderFinance();

  if ("Notification" in window && Notification.permission === "granted") {
    ui.notificationToggle.setAttribute("aria-label", "Pengingat tugas dan keuangan aktif");
    ui.notificationToggle.setAttribute("title", "Pengingat tugas dan keuangan aktif");
    ui.notificationToggle.classList.add("is-active");
  } else if ("Notification" in window && Notification.permission === "denied") {
    ui.notificationToggle.setAttribute("aria-label", "Notifikasi diblokir");
    ui.notificationToggle.setAttribute("title", "Notifikasi diblokir");
    ui.notificationToggle.classList.add("is-denied");
  }

  registerEventListeners();
  setupInstallPrompt();
  setupServiceWorker();

  void initializeCloudSync();
  checkDeadlineReminders();
  checkFinanceReminders();
  setInterval(() => {
    checkDeadlineReminders();
    checkFinanceReminders();
  }, CONFIG.reminderIntervalMs);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
