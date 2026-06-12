const Utils = {
  escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  },

  calcAge(birthdate) {
    if (!birthdate) return null;
    const born = new Date(birthdate + "T00:00:00");
    if (Number.isNaN(born.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - born.getFullYear();
    const monthDiff = today.getMonth() - born.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < born.getDate())) {
      age -= 1;
    }
    return age;
  },

  maxBirthdate() {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 13);
    return d.toISOString().slice(0, 10);
  },

  minBirthdate() {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 120);
    return d.toISOString().slice(0, 10);
  },

  pageType() {
    return document.body.className || "";
  },

  requireAuth() {
    if (!API.getToken()) {
      window.location.href = "index.html";
      return false;
    }
    return true;
  },

  logout() {
    API.setToken(null);
    API.setUsername(null);
    window.location.href = "index.html";
  },

  setBunnyMessage(message) {
    const el = document.getElementById("bunny-text");
    if (el) el.textContent = message;
  },

  showError(elementId, message) {
    const el = document.getElementById(elementId);
    if (el) el.textContent = message || "";
  },

  clearErrors(ids) {
    ids.forEach((id) => Utils.showError(id, ""));
  },
};

window.Utils = Utils;
