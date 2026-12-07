const STORAGE_KEY = "habitly_state_v1";
const THEME_KEY = "habitly_theme_v1";

const QUOTES = [
  {
    text: "“We have not invaded anyone. We have not conquered anyone. We have not grabbed their land, their culture, their history and tried to enforce our way of life on them.”",
    author: "— Abdul Kalam"
  },
  {
    text: "“Small daily improvements over time lead to stunning results.”",
    author: "— Robin Sharma"
  },
  {
    text: "“You do not rise to the level of your goals. You fall to the level of your systems.”",
    author: "— James Clear"
  },
  {
    text: "“Action is the foundational key to all success.”",
    author: "— Pablo Picasso"
  }
];

const DEFAULT_HABITS = [
  { id: "seed-0", name: "Drink water", emoji: "💧", streak: 12, doneToday: true },
  { id: "seed-1", name: "Read 20 pages", emoji: "📚", streak: 7, doneToday: true },
  { id: "seed-3", name: "Meditate", emoji: "🧘", streak: 3, doneToday: true },
  { id: "mx1o9600v895", name: "code", emoji: "💻", streak: 1, doneToday: true }
];

const BASE_WEEK_RATES = [75, 75, 75, 50, 75, 75];
const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

let state = {
  habits: [],
  selectedEmoji: "💧",
  filter: "all"
};

// DOM references
const todayDateEl = document.getElementById("today-date");
const themeToggleBtn = document.getElementById("theme-toggle");
const themeIconEl = document.getElementById("theme-icon");
const quoteTextEl = document.getElementById("quote-text");
const quoteAuthorEl = document.getElementById("quote-author");
const statDoneEl = document.getElementById("stat-done");
const statStreakEl = document.getElementById("stat-streak");
const statRateEl = document.getElementById("stat-rate");
const habitForm = document.getElementById("habit-form");
const habitInput = document.getElementById("habit-input");
const emojiPicker = document.getElementById("emoji-picker");
const formMessageEl = document.getElementById("form-message");
const chartEl = document.getElementById("chart");
const filtersEl = document.querySelector(".filters");
const habitListEl = document.getElementById("habit-list");
const emptyStateEl = document.getElementById("empty-state");
const emptyTitleEl = document.getElementById("empty-title");
const emptyTextEl = document.getElementById("empty-text");
const resetBtn = document.getElementById("reset-btn");

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.habits)) {
        state.habits = parsed.habits;
        state.selectedEmoji = parsed.selectedEmoji || "💧";
        state.filter = parsed.filter || "all";
        return;
      }
    }
  } catch (err) {
    console.warn("Could not load saved habits:", err);
  }
  state.habits = DEFAULT_HABITS.map((h) => ({ ...h }));
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn("Could not save habits:", err);
  }
}

function renderDateAndQuote() {
  const now = new Date();
  if (todayDateEl) {
    todayDateEl.textContent = now.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric"
    });
  }

  const dayOfYear = Math.floor(
    (now - new Date(now.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24)
  );
  const quote = QUOTES[dayOfYear % QUOTES.length];
  if (quoteTextEl) quoteTextEl.textContent = quote.text;
  if (quoteAuthorEl) quoteAuthorEl.textContent = quote.author;
}

function applyTheme(theme) {
  const isLight = theme === "light";
  document.documentElement.dataset.theme = isLight ? "light" : "dark";
  if (themeIconEl) themeIconEl.textContent = isLight ? "🌙" : "☀️";
  if (themeToggleBtn) {
    themeToggleBtn.setAttribute(
      "aria-label",
      isLight ? "Switch to dark mode" : "Switch to light mode"
    );
  }
  try {
    localStorage.setItem(THEME_KEY, isLight ? "light" : "dark");
  } catch (_) { }
}

function initTheme() {
  let saved = "dark";
  try {
    saved = localStorage.getItem(THEME_KEY) || "dark";
  } catch (_) { }
  applyTheme(saved);

  themeToggleBtn?.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    applyTheme(next);
  });
}

function getTodayRate() {
  if (state.habits.length === 0) return 0;
  const doneCount = state.habits.filter((h) => h.doneToday).length;
  return Math.round((doneCount / state.habits.length) * 100);
}

function renderStats() {
  const total = state.habits.length;
  const doneCount = state.habits.filter((h) => h.doneToday).length;
  const bestStreak = total > 0 ? Math.max(...state.habits.map((h) => h.streak)) : 0;

  const todayRate = getTodayRate();
  const weekRates = [...BASE_WEEK_RATES, todayRate];
  const avgRate = Math.round(weekRates.reduce((sum, val) => sum + val, 0) / weekRates.length);

  if (statDoneEl) statDoneEl.textContent = `${doneCount}/${total}`;
  if (statStreakEl) statStreakEl.textContent = `${bestStreak} ${bestStreak === 1 ? "day" : "days"}`;
  if (statRateEl) statRateEl.textContent = `${avgRate}%`;
}

function renderChart() {
  if (!chartEl) return;
  const todayRate = getTodayRate();
  const rates = [...BASE_WEEK_RATES, todayRate];

  chartEl.setAttribute(
    "aria-label",
    `Completion for the last 7 days: ${DAY_LABELS.map((d, i) => `${d} ${rates[i]}%`).join(", ")}`
  );

  chartEl.innerHTML = DAY_LABELS.map((day, idx) => {
    const pct = rates[idx];
    const isToday = idx === DAY_LABELS.length - 1;
    return `
      <div class="bar-col${isToday ? " today" : ""}">
        <span class="bar-pct">${pct}%</span>
        <div class="bar-track">
          <div class="bar-fill" style="height: ${pct}%;"></div>
        </div>
        <span class="bar-day">${day}</span>
      </div>
    `;
  }).join("");
}

function syncEmojiPicker() {
  const buttons = emojiPicker?.querySelectorAll(".emoji-btn") || [];
  buttons.forEach((btn) => {
    const isSelected = btn.dataset.emoji === state.selectedEmoji;
    btn.setAttribute("aria-pressed", String(isSelected));
  });
}

function syncFilterButtons() {
  const buttons = filtersEl?.querySelectorAll(".filter") || [];
  buttons.forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.filter === state.filter));
  });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function renderHabits() {
  if (!habitListEl) return;

  const filtered = state.habits.filter((h) => {
    if (state.filter === "done") return h.doneToday;
    if (state.filter === "pending") return !h.doneToday;
    return true;
  });

  habitListEl.innerHTML = filtered
    .map((habit) => {
      const safeName = escapeHtml(habit.name);
      const safeEmoji = escapeHtml(habit.emoji);
      return `
        <li class="card habit${habit.doneToday ? " is-done" : ""} fade-in">
          <div class="habit-top">
            <span class="habit-emoji" aria-hidden="true">${safeEmoji}</span>
            <div class="habit-info">
              <h3 class="habit-name">${safeName}</h3>
              <p class="streak"><span aria-hidden="true">🔥</span> <span class="streak-num">${habit.streak}</span> day streak</p>
            </div>
            <button type="button" class="delete" data-action="delete" data-id="${habit.id}" aria-label="Delete ${safeName}">🗑</button>
          </div>
          <button type="button" class="check${habit.doneToday ? " checked" : ""}" data-action="toggle" data-id="${habit.id}" aria-pressed="${String(habit.doneToday)}" aria-label="Complete ${safeName} today">
            <span class="check-box" aria-hidden="true">✓</span>
            <span>${habit.doneToday ? "Done today" : "Mark done"}</span>
          </button>
        </li>
      `;
    })
    .join("");

  if (emptyStateEl) {
    if (filtered.length === 0) {
      emptyStateEl.hidden = false;
      if (state.filter === "pending") {
        emptyTitleEl.textContent = "Nothing pending";
        emptyTextEl.textContent = "Every habit is done for today. Nice work!";
      } else if (state.filter === "done") {
        emptyTitleEl.textContent = "Nothing completed yet";
        emptyTextEl.textContent = "Check off a habit below to build your streak.";
      } else {
        emptyTitleEl.textContent = "No habits yet";
        emptyTextEl.textContent = "Add your first habit above to get started.";
      }
    } else {
      emptyStateEl.hidden = true;
    }
  }
}

function renderAll() {
  syncEmojiPicker();
  syncFilterButtons();
  renderStats();
  renderChart();
  renderHabits();
}

function setFormError(msg) {
  if (formMessageEl) formMessageEl.textContent = msg;
}

function bindEvents() {
  emojiPicker?.addEventListener("click", (e) => {
    const btn = e.target.closest(".emoji-btn");
    if (!btn) return;
    state.selectedEmoji = btn.dataset.emoji;
    syncEmojiPicker();
    saveState();
  });

  habitForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = habitInput?.value.trim() || "";
    if (!name) {
      setFormError("Please enter a habit name.");
      habitInput?.focus();
      return;
    }

    setFormError("");
    const newHabit = {
      id: `habit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      emoji: state.selectedEmoji,
      streak: 0,
      doneToday: false
    };

    state.habits.unshift(newHabit);
    if (habitInput) habitInput.value = "";
    saveState();
    renderAll();
  });

  habitInput?.addEventListener("input", () => {
    if (formMessageEl?.textContent) setFormError("");
  });

  filtersEl?.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter");
    if (!btn) return;
    state.filter = btn.dataset.filter;
    saveState();
    renderAll();
  });

  habitListEl?.addEventListener("click", (e) => {
    const actionBtn = e.target.closest("button[data-action]");
    if (!actionBtn) return;

    const { action, id } = actionBtn.dataset;
    const idx = state.habits.findIndex((h) => h.id === id);
    if (idx === -1) return;

    if (action === "toggle") {
      const habit = state.habits[idx];
      habit.doneToday = !habit.doneToday;
      habit.streak = habit.doneToday
        ? habit.streak + 1
        : Math.max(0, habit.streak - 1);
      saveState();
      renderAll();
    } else if (action === "delete") {
      state.habits.splice(idx, 1);
      saveState();
      renderAll();
    }
  });

  resetBtn?.addEventListener("click", () => {
    state.habits = DEFAULT_HABITS.map((h) => ({ ...h }));
    state.selectedEmoji = "💧";
    state.filter = "all";
    setFormError("");
    saveState();
    renderAll();
  });
}

loadState();
renderDateAndQuote();
initTheme();
bindEvents();
renderAll();