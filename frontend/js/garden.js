const BUNNY_MESSAGES = {
  landing: [
    "🌸 Welcome to Garden Saga!",
    "Let's grow your garden together! 🌱",
    "Every task helps your plant bloom! 🌼",
  ],
  userinfo: [
    "Tell me about yourself! 💚",
    "Your birthdate helps us personalize your journey!",
    "Let's create your perfect garden experience!",
  ],
  dailygoals: [
    "Complete your daily tasks to grow your plant! 🌱",
    "Rename each task to match your real goals!",
    "You're doing amazing! Keep it up! 💪",
  ],
  rewards: [
    "Look at your amazing progress! 🎉",
    "Keep up the streak! 🔥",
    "You're growing beautifully! 🌸",
  ],
  reflection: [
    "Reflect on your day and grow stronger! 🌟",
    "Your growth matters! 💫",
    "Tomorrow is a new opportunity! 🌅",
  ],
  home: ["Welcome back! Ready to grow today? 🌱"],
};

class GardenApp {
  constructor() {
    this.profile = null;
    this.tasks = [];
    this.gameState = null;
    this.reflections = [];
    this.history = {};
  }

  randomBunny(page) {
    const list = BUNNY_MESSAGES[page] || BUNNY_MESSAGES.dailygoals;
    return list[Math.floor(Math.random() * list.length)];
  }

  async loadProfile() {
    this.profile = await API.getProfile();
    return this.profile;
  }

  async loadTasks() {
    this.tasks = await API.getTasks();
    return this.tasks;
  }

  async loadGameState() {
    this.gameState = await API.getGameState();
    return this.gameState;
  }

  async loadReflections() {
    this.reflections = await API.getReflections();
    return this.reflections;
  }

  async loadHistory() {
    this.history = await API.getHistory();
    return this.history;
  }

  async loadDailyPage() {
    await Promise.all([this.loadProfile(), this.loadTasks(), this.loadGameState()]);
  }

  async loadDashboard() {
    await Promise.all([
      this.loadProfile(),
      this.loadTasks(),
      this.loadGameState(),
      this.loadReflections(),
      this.loadHistory(),
    ]);
  }

  async setTaskCount(count) {
    this.tasks = await API.setTaskCount(count);
    this.gameState = await API.getGameState();
    return this.tasks;
  }

  async addTask(text) {
    const task = await API.createTask(text.trim(), "custom");
    this.tasks.push(task);
    return task;
  }

  async toggleTask(taskId) {
    const task = this.tasks.find((t) => t.id === taskId);
    if (!task) return false;
    const updated = await API.updateTask(taskId, { completed: !task.completed });
    task.completed = updated.completed;
    this.gameState = await API.getGameState();
    return task.completed;
  }

  async renameTask(taskId, text) {
    const task = this.tasks.find((t) => t.id === taskId);
    if (!task) return;
    const cleaned = text.trim();
    if (!cleaned || cleaned === task.text) return;
    const updated = await API.updateTask(taskId, { text: cleaned });
    task.text = updated.text;
  }

  async deleteTask(taskId) {
    await API.deleteTask(taskId);
    this.tasks = this.tasks.filter((t) => t.id !== taskId);
    this.gameState = await API.getGameState();
  }

  async tryCompleteDay() {
    const total = this.tasks.length;
    const done = this.tasks.filter((t) => t.completed).length;
    if (total > 0 && done === total) {
      this.gameState = await API.completeDay();
      return true;
    }
    return false;
  }

  async saveProfile(data) {
    this.profile = await API.updateProfile(data);
    return this.profile;
  }

  async saveReflection(data) {
    const saved = await API.saveReflection(data);
    this.reflections.unshift(saved);
    return saved;
  }

  plantProgress() {
    return this.gameState?.plant_progress || 0;
  }

  streak() {
    return this.gameState?.streak || 0;
  }
}

window.GardenApp = GardenApp;
window.garden = new GardenApp();
