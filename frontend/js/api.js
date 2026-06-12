const API = {
  getToken() {
    return localStorage.getItem("gardenSagaToken");
  },

  setToken(token) {
    if (token) localStorage.setItem("gardenSagaToken", token);
    else localStorage.removeItem("gardenSagaToken");
  },

  setUsername(username) {
    if (username) localStorage.setItem("currentUser", username);
    else localStorage.removeItem("currentUser");
  },

  async request(path, options = {}) {
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    const token = this.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`${window.GARDEN_CONFIG.API_URL}${path}`, {
      ...options,
      headers,
    });

    let data = null;
    const text = await response.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = { detail: text };
      }
    }

    if (!response.ok) {
      const message = data?.detail || data?.message || "Request failed";
      throw new Error(typeof message === "string" ? message : JSON.stringify(message));
    }
    return data;
  },

  register(username, email, password, phone = "") {
    return this.request("/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, email, password, phone: phone || null }),
    });
  },

  login(username, password) {
    return this.request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
  },

  forgotPassword(contact) {
    return this.request("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ contact }),
    });
  },

  resetPassword(contact, code, newPassword) {
    return this.request("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ contact, code, new_password: newPassword }),
    });
  },

  getProfile() {
    return this.request("/users/me");
  },

  updateProfile(profile) {
    return this.request("/users/me", {
      method: "PUT",
      body: JSON.stringify(profile),
    });
  },

  getTasks() {
    return this.request("/tasks");
  },

  createTask(text, category = "custom") {
    return this.request("/tasks", {
      method: "POST",
      body: JSON.stringify({ text, category }),
    });
  },

  updateTask(id, updates) {
    return this.request(`/tasks/${id}`, {
      method: "PUT",
      body: JSON.stringify(updates),
    });
  },

  deleteTask(id) {
    return this.request(`/tasks/${id}`, { method: "DELETE" });
  },

  setTaskCount(count) {
    return this.request("/tasks/set-count", {
      method: "POST",
      body: JSON.stringify({ count }),
    });
  },

  getGameState() {
    return this.request("/game/state");
  },

  completeDay() {
    return this.request("/game/complete-day", { method: "POST" });
  },

  getHistory() {
    return this.request("/history");
  },

  getHistoryForDate(dateKey) {
    return this.request(`/history/${encodeURIComponent(dateKey)}`);
  },

  getReflections() {
    return this.request("/reflections");
  },

  saveReflection(reflection) {
    return this.request("/reflections", {
      method: "POST",
      body: JSON.stringify(reflection),
    });
  },

  adminLogin(password) {
    return this.request("/admin/login", {
      method: "POST",
      body: JSON.stringify({ password }),
    });
  },

  adminListUsers(password) {
    return this.request(`/admin/users?password=${encodeURIComponent(password)}`);
  },

  adminGetUser(username, password) {
    return this.request(
      `/admin/user/${encodeURIComponent(username)}?password=${encodeURIComponent(password)}`
    );
  },
};

window.API = API;
