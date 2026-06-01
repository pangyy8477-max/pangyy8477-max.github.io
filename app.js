const STORAGE_KEY = "habit-stars-state-v1";

const habitSets = {
  weekday: [
    { id: "wake", name: "按时起床", icon: "⏰" },
    { id: "breakfast", name: "把早饭吃光", icon: "🥛" },
    { id: "praise", name: "收到老师表扬", icon: "🏅" },
    { id: "homework", name: "按时完成作业", icon: "📚" },
    { id: "feet", name: "洗脚", icon: "🦶" },
    { id: "teeth", name: "刷牙", icon: "🪥" },
    { id: "sleep", name: "乖乖睡觉", icon: "🛏️" },
  ],
  weekend: [
    { id: "wake", name: "按时起床", icon: "⏰" },
    { id: "breakfast", name: "把早饭吃光", icon: "🥛" },
    { id: "lunch", name: "把午饭吃光", icon: "🍚" },
    { id: "nap", name: "乖乖午休", icon: "🌙" },
    { id: "dinner", name: "把晚饭吃光", icon: "🍚" },
    { id: "sleep", name: "乖乖睡觉", icon: "🛏️" },
  ],
};

const defaultAvatar =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'%3E%3Crect width='120' height='120' rx='60' fill='%23dff1ff'/%3E%3Ccircle cx='60' cy='48' r='24' fill='%23fff'/%3E%3Cpath d='M23 105c8-24 22-36 37-36s29 12 37 36' fill='%23fff'/%3E%3Ccircle cx='51' cy='47' r='3' fill='%23243244'/%3E%3Ccircle cx='69' cy='47' r='3' fill='%23243244'/%3E%3Cpath d='M50 58c6 5 14 5 20 0' stroke='%23243244' stroke-width='4' fill='none' stroke-linecap='round'/%3E%3C/svg%3E";

const els = {
  todayName: document.querySelector("#todayName"),
  todayDate: document.querySelector("#todayDate"),
  childCards: document.querySelector("#childCards"),
  editProfile: document.querySelector("#editProfile"),
  profileEditor: document.querySelector("#profileEditor"),
  avatarPreview: document.querySelector("#avatarPreview"),
  avatarInput: document.querySelector("#avatarInput"),
  childName: document.querySelector("#childName"),
  childSelect: document.querySelector("#childSelect"),
  saveChild: document.querySelector("#saveChild"),
  addChild: document.querySelector("#addChild"),
  deleteChild: document.querySelector("#deleteChild"),
  genderOptions: [...document.querySelectorAll(".gender-option")],
  tabs: [...document.querySelectorAll(".tab")],
  statTabs: [...document.querySelectorAll(".stat-tab")],
  habitHint: document.querySelector("#habitHint"),
  dailyScore: document.querySelector("#dailyScore"),
  recordDate: document.querySelector("#recordDate"),
  jumpToday: document.querySelector("#jumpToday"),
  habitGrid: document.querySelector("#habitGrid"),
  totalDone: document.querySelector("#totalDone"),
  totalPossible: document.querySelector("#totalPossible"),
  finishRate: document.querySelector("#finishRate"),
  chart: document.querySelector("#chart"),
  toast: document.querySelector("#toast"),
};

let state = loadState();
let toastTimer;

function createChild(name = "宝贝", gender = "boy") {
  return {
    id: `child-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    name,
    gender,
    avatar: defaultAvatar,
    records: {},
  };
}

function getTodayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateKey(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function getModeForDate(dateKey) {
  const day = parseDateKey(dateKey).getDay();
  return day === 0 || day === 6 ? "weekend" : "weekday";
}

function loadState() {
  const firstChild = createChild("小朋友", "boy");
  const fallback = {
    children: [firstChild],
    activeChildId: firstChild.id,
    activeMode: getModeForDate(getTodayKey()),
    activeRange: "week",
    profileOpen: false,
  };

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || !Array.isArray(saved.children) || saved.children.length === 0) return fallback;
    return {
      ...fallback,
      ...saved,
      children: saved.children.map((child) => ({
        records: {},
        avatar: defaultAvatar,
        gender: "boy",
        ...child,
      })),
    };
  } catch {
    return fallback;
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getActiveChild() {
  return state.children.find((child) => child.id === state.activeChildId) || state.children[0];
}

function getRecord(dateKey, mode = state.activeMode) {
  const child = getActiveChild();
  child.records[dateKey] ||= {};
  child.records[dateKey][mode] ||= [];
  return child.records[dateKey][mode];
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), 2300);
}

function updateTodayText() {
  const now = new Date();
  els.todayName.textContent = now.toLocaleDateString("zh-CN", { weekday: "long" });
  els.todayDate.textContent = now.toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function renderChildCards() {
  els.childCards.innerHTML = state.children
    .map((child) => {
      const isActive = child.id === state.activeChildId;
      const meta = child.gender === "girl" ? "女孩 · 粉色主题" : "男孩 · 蓝色主题";
      return `
        <button class="child-card ${isActive ? "active" : ""}" data-child="${child.id}" type="button" aria-pressed="${isActive}">
          <img src="${child.avatar || defaultAvatar}" alt="${escapeHtml(child.name)}的头像" />
          <span>
            <span class="child-name">${escapeHtml(child.name || "小朋友")}</span>
            <span class="child-meta">${meta}</span>
          </span>
        </button>
      `;
    })
    .join("");
}

function renderProfile() {
  const child = getActiveChild();
  document.body.classList.toggle("theme-girl", child.gender === "girl");
  els.profileEditor.hidden = !state.profileOpen;
  els.editProfile.textContent = state.profileOpen ? "收起资料" : "编辑资料";
  els.avatarPreview.src = child.avatar || defaultAvatar;
  els.childName.value = child.name;
  els.childSelect.innerHTML = state.children
    .map((item) => `<option value="${item.id}">${escapeHtml(item.name || "小朋友")}</option>`)
    .join("");
  els.childSelect.value = child.id;
  els.genderOptions.forEach((button) => {
    button.classList.toggle("active", button.dataset.gender === child.gender);
  });
  renderChildCards();
}

function renderTabs() {
  els.tabs.forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.mode === state.activeMode);
    tab.setAttribute("aria-selected", String(tab.dataset.mode === state.activeMode));
  });
  els.statTabs.forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.range === state.activeRange);
  });
}

function renderHabits() {
  const dateKey = els.recordDate.value;
  const done = getRecord(dateKey);
  const habits = habitSets[state.activeMode];
  els.dailyScore.textContent = `${done.length}/${habits.length}`;
  els.habitHint.textContent =
    state.activeMode === "weekday"
      ? "周一到周五：学习日的好习惯清单。"
      : "周六周日：休息日的好习惯清单。";

  els.habitGrid.innerHTML = habits
    .map((habit) => {
      const isDone = done.includes(habit.id);
      return `
        <button class="habit-card ${isDone ? "done" : ""}" data-habit="${habit.id}" type="button" aria-pressed="${isDone}">
          <span class="habit-icon" aria-hidden="true">${habit.icon}</span>
          <span class="habit-name">${habit.name}</span>
          <span class="habit-star">${isDone ? "已点亮 ★" : "点亮星星"}</span>
        </button>
      `;
    })
    .join("");
}

function getRangeDates(range, anchorKey) {
  const anchor = parseDateKey(anchorKey);
  const dates = [];

  if (range === "week") {
    const day = anchor.getDay() || 7;
    const monday = new Date(anchor);
    monday.setDate(anchor.getDate() - day + 1);
    for (let i = 0; i < 7; i += 1) {
      const date = new Date(monday);
      date.setDate(monday.getDate() + i);
      dates.push(getTodayKey(date));
    }
  }

  if (range === "month") {
    const year = anchor.getFullYear();
    const month = anchor.getMonth();
    const lastDay = new Date(year, month + 1, 0).getDate();
    for (let day = 1; day <= lastDay; day += 1) {
      dates.push(getTodayKey(new Date(year, month, day)));
    }
  }

  if (range === "year") {
    const year = anchor.getFullYear();
    for (let month = 0; month < 12; month += 1) {
      const lastDay = new Date(year, month + 1, 0).getDate();
      for (let day = 1; day <= lastDay; day += 1) {
        dates.push(getTodayKey(new Date(year, month, day)));
      }
    }
  }

  return dates;
}

function getChartLabels(range, dates) {
  if (range === "week") {
    const names = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
    return dates.map((dateKey, index) => ({ label: names[index], dates: [dateKey] }));
  }

  if (range === "month") {
    const groups = [
      { label: "1-7日", dates: [] },
      { label: "8-14日", dates: [] },
      { label: "15-21日", dates: [] },
      { label: "22日以后", dates: [] },
    ];
    dates.forEach((dateKey) => {
      const day = parseDateKey(dateKey).getDate();
      groups[Math.min(3, Math.floor((day - 1) / 7))].dates.push(dateKey);
    });
    return groups;
  }

  const monthNames = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
  return monthNames.map((label, month) => ({
    label,
    dates: dates.filter((dateKey) => parseDateKey(dateKey).getMonth() === month),
  }));
}

function countDates(dates) {
  const child = getActiveChild();
  return dates.reduce(
    (sum, dateKey) => {
      const mode = getModeForDate(dateKey);
      const possible = habitSets[mode].length;
      const done = child.records[dateKey]?.[mode]?.length || 0;
      return {
        done: sum.done + done,
        possible: sum.possible + possible,
      };
    },
    { done: 0, possible: 0 },
  );
}

function renderStats() {
  const dateKey = els.recordDate.value;
  const dates = getRangeDates(state.activeRange, dateKey);
  const totals = countDates(dates);
  const rate = totals.possible ? Math.round((totals.done / totals.possible) * 100) : 0;

  els.totalDone.textContent = totals.done;
  els.totalPossible.textContent = totals.possible;
  els.finishRate.textContent = `${rate}%`;

  els.chart.innerHTML = getChartLabels(state.activeRange, dates)
    .map((group) => {
      const groupTotals = countDates(group.dates);
      const groupRate = groupTotals.possible ? Math.round((groupTotals.done / groupTotals.possible) * 100) : 0;
      return `
        <div class="chart-row">
          <span class="chart-label">${group.label}</span>
          <span class="chart-track"><span class="chart-fill" style="width: ${groupRate}%"></span></span>
          <span class="chart-value">${groupRate}%</span>
        </div>
      `;
    })
    .join("");
}

function renderAll() {
  updateTodayText();
  renderProfile();
  renderTabs();
  renderHabits();
  renderStats();
  saveState();
}

function setActiveChild(childId) {
  state.activeChildId = childId;
  renderAll();
}

function setMode(mode) {
  state.activeMode = mode;
  renderAll();
}

function toggleHabit(habitId) {
  const dateKey = els.recordDate.value;
  const record = getRecord(dateKey);
  const index = record.indexOf(habitId);
  if (index >= 0) {
    record.splice(index, 1);
    showToast("已取消这颗星星。");
  } else {
    record.push(habitId);
    showToast("太棒了，又点亮一颗星！");
  }
  renderAll();
}

function saveActiveChild() {
  const child = getActiveChild();
  child.name = els.childName.value.trim() || "小朋友";
  saveState();
  renderAll();
  showToast("孩子资料已保存。");
}

function addChild() {
  const child = createChild(`小朋友${state.children.length + 1}`, getActiveChild().gender);
  state.children.push(child);
  state.activeChildId = child.id;
  state.profileOpen = true;
  renderAll();
  showToast("已新增一个孩子。");
}

function deleteChild() {
  if (state.children.length === 1) {
    showToast("至少保留一个孩子。");
    return;
  }

  const child = getActiveChild();
  const ok = window.confirm(`确定删除“${child.name}”的资料和记录吗？`);
  if (!ok) return;

  state.children = state.children.filter((item) => item.id !== child.id);
  state.activeChildId = state.children[0].id;
  renderAll();
  showToast("已删除孩子资料。");
}

function handleAvatar(file) {
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showToast("请选择图片文件。");
    return;
  }

  const reader = new FileReader();
  reader.addEventListener("load", () => {
    getActiveChild().avatar = reader.result;
    renderAll();
    showToast("头像已更新。");
  });
  reader.readAsDataURL(file);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    }[char];
  });
}

els.recordDate.value = getTodayKey();
state.activeMode = getModeForDate(els.recordDate.value);

els.editProfile.addEventListener("click", () => {
  state.profileOpen = !state.profileOpen;
  renderAll();
});

els.childCards.addEventListener("click", (event) => {
  const button = event.target.closest(".child-card");
  if (button) setActiveChild(button.dataset.child);
});

els.tabs.forEach((tab) => {
  tab.addEventListener("click", () => setMode(tab.dataset.mode));
});

els.statTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    state.activeRange = tab.dataset.range;
    renderAll();
  });
});

els.genderOptions.forEach((button) => {
  button.addEventListener("click", () => {
    getActiveChild().gender = button.dataset.gender;
    renderAll();
  });
});

els.habitGrid.addEventListener("click", (event) => {
  const button = event.target.closest(".habit-card");
  if (button) toggleHabit(button.dataset.habit);
});

els.recordDate.addEventListener("change", () => {
  state.activeMode = getModeForDate(els.recordDate.value);
  renderAll();
});

els.jumpToday.addEventListener("click", () => {
  els.recordDate.value = getTodayKey();
  state.activeMode = getModeForDate(els.recordDate.value);
  renderAll();
});

els.childSelect.addEventListener("change", () => {
  setActiveChild(els.childSelect.value);
});

els.childName.addEventListener("input", () => {
  getActiveChild().name = els.childName.value;
  renderChildCards();
  saveState();
});

els.saveChild.addEventListener("click", saveActiveChild);
els.addChild.addEventListener("click", addChild);
els.deleteChild.addEventListener("click", deleteChild);
els.avatarInput.addEventListener("change", (event) => handleAvatar(event.target.files[0]));

renderAll();
