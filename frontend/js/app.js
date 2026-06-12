const Pages = {
  async landing() {
    Utils.setBunnyMessage(garden.randomBunny("landing"));

    const loginForm = document.getElementById("loginForm");
    const signupForm = document.getElementById("signupForm");
    if (!loginForm) return;

    const toggle = () => {
      const showSignup = loginForm.style.display === "none";
      loginForm.style.display = showSignup ? "block" : "none";
      signupForm.style.display = showSignup ? "none" : "block";
    };

    document.querySelectorAll("[data-toggle-signup]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        toggle();
      });
    });

    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const result = await API.login(
          document.getElementById("loginUser").value.trim(),
          document.getElementById("loginPass").value
        );
        API.setToken(result.access_token);
        API.setUsername(result.username);
        window.location.href = result.has_profile ? "home.html" : "instruction.html";
      } catch (err) {
        alert(err.message || "Invalid username or password");
      }
    });

    signupForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const result = await API.register(
          document.getElementById("signupUser").value.trim(),
          document.getElementById("signupEmail").value.trim(),
          document.getElementById("signupPass").value
        );
        API.setToken(result.access_token);
        API.setUsername(result.username);
        Utils.setBunnyMessage("Welcome! Let's get started! 🌱");
        setTimeout(() => {
          window.location.href = "instruction.html";
        }, 700);
      } catch (err) {
        alert(err.message || "Could not create account");
      }
    });

    const nav = document.querySelector(".site-nav");
    const token = API.getToken();
    if (nav) nav.style.display = token ? "block" : "none";
    if (token) {
      try {
        const profile = await API.getProfile();
        if (profile.name) window.location.href = "home.html";
      } catch {
        API.setToken(null);
      }
    }
  },

  userinfo() {
    if (!Utils.requireAuth()) return;
    Utils.setBunnyMessage(garden.randomBunny("userinfo"));

    const birthdateInput = document.getElementById("user-birthdate");
    const ageDisplay = document.getElementById("age-display");
    if (birthdateInput) {
      birthdateInput.max = Utils.maxBirthdate();
      birthdateInput.min = Utils.minBirthdate();
      birthdateInput.addEventListener("change", () => {
        const age = Utils.calcAge(birthdateInput.value);
        if (ageDisplay) ageDisplay.textContent = age != null ? `Age: ${age}` : "Age: —";
      });
    }

    document.querySelectorAll(".interest-card").forEach((card) => {
      card.addEventListener("click", () => {
        card.classList.toggle("selected");
        card.setAttribute("aria-pressed", card.classList.contains("selected"));
      });
    });

    document.getElementById("save-profile-btn")?.addEventListener("click", () => Pages.saveUserInfo());

    garden.loadProfile().then((profile) => {
      if (!profile?.name) return;
      document.getElementById("user-name").value = profile.name;
      if (profile.birthdate && birthdateInput) {
        birthdateInput.value = profile.birthdate;
        birthdateInput.dispatchEvent(new Event("change"));
      }
      document.getElementById("user-goal").value = profile.goal_time || "";
      document.getElementById("user-goals").value = profile.goals || "";
      (profile.interests || []).forEach((interest) => {
        document.querySelector(`.interest-card[data-interest="${interest}"]`)?.classList.add("selected");
      });
    }).catch(() => {});
  },

  async saveUserInfo() {
    const name = document.getElementById("user-name")?.value.trim() || "";
    const birthdate = document.getElementById("user-birthdate")?.value || "";
    const goalTime = document.getElementById("user-goal")?.value.trim() || "";
    const goals = document.getElementById("user-goals")?.value.trim() || "";
    const interests = [...document.querySelectorAll(".interest-card.selected")].map(
      (el) => el.dataset.interest
    );

    Utils.clearErrors(["nameError", "birthdateError", "interestError", "goalError", "goalsError"]);

    let valid = true;
    if (!name) { Utils.showError("nameError", "Name is required"); valid = false; }
    const age = Utils.calcAge(birthdate);
    if (!birthdate || age == null) {
      Utils.showError("birthdateError", "Valid birthdate is required");
      valid = false;
    } else if (age < 13 || age > 120) {
      Utils.showError("birthdateError", "You must be between 13 and 120 years old");
      valid = false;
    }
    if (!interests.length) { Utils.showError("interestError", "Select at least one interest"); valid = false; }
    if (!goalTime) { Utils.showError("goalError", "Daily goal time is required"); valid = false; }
    if (!goals) { Utils.showError("goalsError", "Please tell us about your goals"); valid = false; }
    if (!valid) {
      Utils.setBunnyMessage("Please fill all required fields! 💚");
      return;
    }

    try {
      await garden.saveProfile({
        name,
        birthdate,
        interests,
        goal_time: goalTime,
        goals,
        garden_type: "flower",
      });
      sessionStorage.setItem("showHomeButtonForNewUser", "true");
      Utils.setBunnyMessage(`Welcome to your garden, ${name}! 🌸`);
      setTimeout(() => { window.location.href = "dailygoals.html"; }, 900);
    } catch (err) {
      alert(err.message || "Could not save profile");
    }
  },

  dailyGoalsHandlers: null,

  bindDailyGoalsEvents() {
    if (Pages.dailyGoalsHandlers) return;
    Pages.dailyGoalsHandlers = {
      onToggle: async (taskId) => garden.toggleTask(taskId),
      onRename: async (taskId, text) => garden.renameTask(taskId, text),
      onDelete: async (taskId) => garden.deleteTask(taskId),
      onWatered: (checkbox) => {
        const rect = checkbox.getBoundingClientRect();
        const plant = document.getElementById("plant-svg");
        const plantRect = plant?.getBoundingClientRect();
        if (plantRect) {
          UI.waterDroplet(
            rect.left + rect.width / 2,
            rect.top + rect.height / 2,
            plantRect.left + plantRect.width / 2,
            plantRect.top + plantRect.height / 3,
            () => UI.renderPlant(garden.plantProgress())
          );
        }
        UI.floatingReward();
        Utils.setBunnyMessage("🎉 Great job! Your plant is watered!");
      },
      onRefresh: () => Pages.refreshDailyGoals(),
    };
    UI.bindTaskList(Pages.dailyGoalsHandlers);

    document.getElementById("set-goals-btn")?.addEventListener("click", () => Pages.setGoalCount());
    document.getElementById("add-task-btn")?.addEventListener("click", () => Pages.addCustomTask());
    document.getElementById("new-task-input")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        Pages.addCustomTask();
      }
    });
  },

  refreshDailyGoals() {
    UI.renderTasks(garden.tasks);
    const { completed, total } = UI.renderProgress(garden.tasks);
    UI.renderPlant(garden.plantProgress());
    UI.renderStreak(garden.streak());
    if (total > 0 && completed === total) {
      garden.tryCompleteDay().then((done) => {
        if (done) {
          UI.renderPlant(1);
          setTimeout(() => alert("🎉 All tasks completed! Your plant is fully grown!"), 400);
        }
      }).catch(() => {});
    }
  },

  async initDailyGoals() {
    if (!Utils.requireAuth()) return;
    Pages.bindDailyGoalsEvents();
    await garden.loadDailyPage();
    Utils.setBunnyMessage(garden.randomBunny("dailygoals"));
    Pages.refreshDailyGoals();

    const flag = sessionStorage.getItem("showHomeButtonForNewUser");
    if (flag === "true") {
      const bar = document.getElementById("newUserHomeBar");
      if (bar) bar.style.display = "flex";
      document.getElementById("goHomeBtn")?.addEventListener("click", (e) => {
        e.preventDefault();
        sessionStorage.removeItem("showHomeButtonForNewUser");
        location.replace("home.html");
      }, { once: true });
    }
  },

  async setGoalCount() {
    const input = document.getElementById("num-tasks");
    let count = parseInt(input?.value || "5", 10);
    if (!count || count < 1) count = 1;
    if (count > 50) count = 50;
    if (input) input.value = String(count);
    try {
      await garden.setTaskCount(count);
      Pages.refreshDailyGoals();
      Utils.setBunnyMessage(`Set ${count} goals for today. Rename each one! 🌱`);
    } catch (err) {
      alert(err.message || "Could not set goals");
    }
  },

  async addCustomTask() {
    const input = document.getElementById("new-task-input");
    const text = input?.value.trim() || "";
    if (!text) {
      input?.focus();
      Utils.setBunnyMessage("Type your task first! ✏️");
      return;
    }
    try {
      await garden.addTask(text);
      if (input) input.value = "";
      Pages.refreshDailyGoals();
      Utils.setBunnyMessage("New task added! 🌱");
    } catch (err) {
      alert(err.message || "Could not add task");
    }
  },

  async initHome() {
    if (!Utils.requireAuth()) return;
    await garden.loadDailyPage();
    Utils.setBunnyMessage(garden.randomBunny("home"));

    const profile = garden.profile;
    const gs = garden.gameState;
    const welcome = document.getElementById("welcomeName");
    if (welcome) welcome.textContent = `Welcome back, ${profile?.name || "Gardener"}!`;

    document.getElementById("currentStreak").textContent = `${gs?.streak || 0} 🔥`;
    document.getElementById("longestStreak").textContent = String(gs?.longest_streak || 0);
    document.getElementById("totalTasks").textContent = String(gs?.total_tasks_completed || 0);

    const preview = document.getElementById("todayTasksList");
    if (preview) {
      preview.innerHTML = "";
      const tasks = garden.tasks.slice(0, 3);
      if (!tasks.length) {
        preview.innerHTML = '<p class="empty-tasks">No tasks for today yet.</p>';
      } else {
        tasks.forEach((task) => {
          const row = document.createElement("div");
          row.className = `task-item ${task.completed ? "completed" : ""}`;
          row.innerHTML = `<input type="checkbox" disabled ${task.completed ? "checked" : ""}> <span>${Utils.escapeHtml(task.text)}</span>`;
          preview.appendChild(row);
        });
      }
    }

    const progress = gs?.plant_progress || 0;
    document.querySelectorAll("#plantSvgHome .plant-stage").forEach((s) => (s.style.display = "none"));
    let stage = "Seed";
    document.querySelector("#plantSvgHome .seed-stage").style.display = "block";
    if (progress > 0.33) {
      stage = "Sprout";
      document.querySelector("#plantSvgHome .sprout-stage").style.display = "block";
    }
    if (progress > 0.66) {
      stage = "Bloom";
      document.querySelector("#plantSvgHome .bloom-stage").style.display = "block";
    }
    document.getElementById("plantStageText").textContent = `Stage: ${stage}`;
    document.getElementById("plantProgress").textContent = `Progress: ${Math.round(progress * 100)}%`;

    document.getElementById("settingsBtn")?.addEventListener("click", () => {
      document.getElementById("settingsModal").style.display = "flex";
    });
    document.getElementById("close-settings-btn")?.addEventListener("click", () => {
      document.getElementById("settingsModal").style.display = "none";
    });
    document.getElementById("close-profile-btn")?.addEventListener("click", () => {
      document.getElementById("profileModal").style.display = "none";
    });
    document.getElementById("profileBtn")?.addEventListener("click", async () => {
      const p = await garden.loadProfile();
      document.getElementById("profileName").textContent = p.name || "—";
      document.getElementById("profileAge").textContent = p.age ? String(p.age) : "—";
      document.getElementById("profileBirthdate").textContent = p.birthdate || "—";
      document.getElementById("profileInterests").textContent = (p.interests || []).join(", ") || "—";
      document.getElementById("profileGoalTime").textContent = p.goal_time || "—";
      document.getElementById("profileGoals").textContent = p.goals || "—";
      document.getElementById("profileModal").style.display = "flex";
    });
    document.getElementById("logout-btn")?.addEventListener("click", () => Utils.logout());
    document.getElementById("edit-profile-btn")?.addEventListener("click", () => {
      window.location.href = "userinfo.html";
    });
    window.addEventListener("click", (e) => {
      if (e.target.id === "settingsModal") document.getElementById("settingsModal").style.display = "none";
      if (e.target.id === "profileModal") document.getElementById("profileModal").style.display = "none";
    });
  },

  async initRewards() {
    if (!Utils.requireAuth()) return;
    await garden.loadDashboard();
    Utils.setBunnyMessage(garden.randomBunny("rewards"));

    const streak = garden.streak();
    document.getElementById("streak-number").textContent = String(streak);
    const msg = document.getElementById("streak-message");
    if (msg) {
      if (!streak) msg.textContent = "Start your journey today!";
      else if (streak < 7) msg.textContent = "You're on fire! Keep it up! 🔥";
      else if (streak < 30) msg.textContent = "Amazing progress! You're a garden master! 🌳";
      else msg.textContent = "Incredible! You're unstoppable! 💪";
    }
    UI.renderMilestones(streak);
    UI.renderStats(garden.gameState);

    document.getElementById("open-calendar-btn")?.addEventListener("click", () => Pages.openCalendar());
    document.getElementById("close-calendar-btn")?.addEventListener("click", () => Pages.closeCalendar());
  },

  openCalendar() {
    const modal = document.getElementById("calendar-modal");
    if (!modal) return;
    modal.style.display = "flex";
    Pages.renderCalendar(new Date());
  },

  closeCalendar() {
    const modal = document.getElementById("calendar-modal");
    if (modal) modal.style.display = "none";
  },

  renderCalendar(date) {
    const grid = document.getElementById("calendar-grid");
    const title = document.getElementById("selected-date-title");
    if (!grid) return;
    grid.innerHTML = "";
    if (title) title.textContent = "Select a date";

    const year = date.getFullYear();
    const month = date.getMonth();
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    const history = garden.history || {};

    for (let i = 0; i < first.getDay(); i++) {
      const blank = document.createElement("div");
      blank.className = "day-cell";
      blank.style.visibility = "hidden";
      grid.appendChild(blank);
    }

    for (let day = 1; day <= last.getDate(); day++) {
      const cellDate = new Date(year, month, day);
      const key = cellDate.toDateString();
      const items = history[key] || [];
      const cell = document.createElement("div");
      cell.className = `day-cell${items.length ? " has-activity" : ""}`;
      const done = items.filter((t) => t.completed).length;
      cell.innerHTML = `<div class="day-number">${day}</div><div class="day-indicator">${items.length ? `${done}/${items.length} done` : "&nbsp;"}</div>`;
      cell.addEventListener("click", () => Pages.renderHistoryDay(key, items));
      grid.appendChild(cell);
    }
  },

  renderHistoryDay(key, items) {
    document.getElementById("selected-date-title").textContent = key;
    const list = document.getElementById("history-list");
    if (!list) return;
    list.innerHTML = "";
    if (!items.length) {
      list.textContent = "No activity recorded for this day.";
      return;
    }
    items.forEach((item) => {
      const row = document.createElement("div");
      row.className = "history-item";
      row.innerHTML = `<div>${Utils.escapeHtml(item.text)}</div><div class="status">${item.completed ? "Done" : "Pending"}</div>`;
      list.appendChild(row);
    });
  },

  async initReflection() {
    if (!Utils.requireAuth()) return;
    await garden.loadDailyPage();
    Utils.setBunnyMessage(garden.randomBunny("reflection"));

    const completed = garden.tasks.filter((t) => t.completed).length;
    const total = garden.tasks.length || 1;
    document.getElementById("reflection-tasks").textContent = String(completed);
    document.getElementById("reflection-growth").textContent = `${Math.round((completed / total) * 100)}%`;

    document.querySelectorAll('input[name="mood"]').forEach((input) => {
      input.addEventListener("change", () => Pages.moodFeedback(input.value));
    });
    document.getElementById("save-reflection-btn")?.addEventListener("click", () => Pages.saveReflection());
    document.getElementById("skip-reflection-btn")?.addEventListener("click", () => {
      if (confirm("Skip reflection for today?")) window.location.href = "dailygoals.html";
    });
  },

  moodFeedback(mood) {
    const responses = {
      excited: "🎉 That's amazing energy! Channel it tomorrow!",
      peaceful: "😌 You found your peace. That's growth!",
      proud: "😊 You should be! Celebrate yourself!",
      tired: "😴 Rest well, tomorrow is a new day!",
      stressed: "😰 Remember, you've overcome challenges before!",
    };
    if (responses[mood]) Utils.setBunnyMessage(responses[mood]);
  },

  async saveReflection() {
    const positive = document.getElementById("reflection-positive")?.value.trim();
    const challenge = document.getElementById("reflection-challenge")?.value.trim();
    const mood = document.querySelector('input[name="mood"]:checked')?.value || "peaceful";
    const tomorrow = document.getElementById("reflection-tomorrow")?.value.trim();
    if (!positive || !challenge || !tomorrow) {
      alert("Please fill in all reflection fields");
      return;
    }
    try {
      await garden.saveReflection({ positive, challenge, mood, tomorrow });
      Utils.setBunnyMessage("Thank you for reflecting! You're growing beautifully! 🌱");
      setTimeout(() => { window.location.href = "dailygoals.html"; }, 900);
    } catch (err) {
      alert(err.message || "Could not save reflection");
    }
  },

  initInstruction() {
    if (!Utils.requireAuth()) return;
    document.getElementById("go-userinfo-btn")?.addEventListener("click", () => {
      window.location.href = "userinfo.html";
    });
  },
};

// Global navigation helpers used in HTML
window.goToRewards = () => { window.location.href = "rewards.html"; };
window.goToDaily = () => { window.location.href = "dailygoals.html"; };
window.openCalendarModal = () => Pages.openCalendar();
window.closeCalendarModal = () => Pages.closeCalendar();
window.checkAuth = Utils.requireAuth;
window.logout = Utils.logout;

document.addEventListener("DOMContentLoaded", () => {
  const page = Utils.pageType();
  if (page.includes("landing")) Pages.landing();
  else if (page.includes("userinfo")) Pages.userinfo();
  else if (page.includes("dailygoals")) Pages.initDailyGoals().catch((e) => alert(e.message));
  else if (page.includes("home")) Pages.initHome().catch((e) => alert(e.message));
  else if (page.includes("rewards")) Pages.initRewards().catch((e) => alert(e.message));
  else if (page.includes("reflection")) Pages.initReflection().catch((e) => alert(e.message));
  else if (page.includes("instruction")) Pages.initInstruction();
});

window.Pages = Pages;
