const UI = {
  renderPlant(progress) {
    const plantStage = document.getElementById("plant-stage");
    const plantSvg = document.getElementById("plant-svg");
    const frac = progress || 0;

    if (plantSvg) {
      const scale = 0.5 + frac * 1.1;
      plantSvg.style.transformOrigin = "75px 120px";
      plantSvg.style.transition = "transform 400ms ease-out";
      plantSvg.style.transform = `scale(${scale})`;
    }

    if (plantStage) {
      const stageIndex = Math.min(4, Math.floor(frac * 5));
      const stages = ["seed-stage", "sprout-stage", "young-stage", "bloom-stage", "grown-stage"];
      stages.forEach((cls, idx) => {
        const el = plantStage.querySelector("." + cls);
        if (!el) return;
        el.style.display = idx === stageIndex ? "block" : "none";
        el.style.opacity = idx <= stageIndex ? "1" : "0.4";
      });
    }

    const status = document.getElementById("plant-status");
    if (status) {
      const pct = Math.round(frac * 100);
      status.textContent =
        pct >= 100 ? "Your plant is fully grown! 🌳" : `Complete tasks to grow your plant! (${pct}%) 🌱`;
    }
  },

  bindTaskList(handlers) {
    const list = document.getElementById("tasks-list");
    if (!list || !handlers || handlers._eventsBound) return;
    handlers._eventsBound = true;

    list.addEventListener("change", async (e) => {
      const target = e.target;
      if (!target.classList.contains("task-checkbox")) return;
      const taskId = Number(target.dataset.taskId);
      const completed = await handlers.onToggle(taskId);
      if (completed) handlers.onWatered?.(target);
      handlers.onRefresh?.();
    });

    list.addEventListener(
      "blur",
      async (e) => {
        const target = e.target;
        if (!target.classList.contains("task-text-input")) return;
        await handlers.onRename(Number(target.dataset.taskId), target.value);
      },
      true
    );

    list.addEventListener("keydown", (e) => {
      if (e.target.classList.contains("task-text-input") && e.key === "Enter") {
        e.target.blur();
      }
    });

    list.addEventListener("click", async (e) => {
      const btn = e.target.closest(".task-remove");
      if (!btn) return;
      const taskId = Number(btn.dataset.taskId);
      if (!confirm("Delete this task?")) return;
      await handlers.onDelete(taskId);
      handlers.onRefresh?.();
    });
  },

  renderTasks(tasks) {
    const list = document.getElementById("tasks-list");
    if (!list) return;

    list.innerHTML = "";

    if (!tasks.length) {
      list.innerHTML = '<p class="empty-tasks">No tasks yet. Set your goal count or add a custom task.</p>';
      return;
    }

    tasks.forEach((task) => {
      const row = document.createElement("div");
      row.className = `task-item ${task.completed ? "completed" : ""}`;
      row.dataset.taskId = String(task.id);

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "task-checkbox";
      checkbox.checked = task.completed;
      checkbox.dataset.taskId = String(task.id);

      const input = document.createElement("input");
      input.className = "task-text-input";
      input.value = task.text;
      input.dataset.taskId = String(task.id);
      input.placeholder = "Edit task name";

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "task-remove";
      removeBtn.textContent = "×";
      removeBtn.dataset.taskId = String(task.id);
      removeBtn.setAttribute("aria-label", "Delete task");

      row.append(checkbox, input, removeBtn);
      list.appendChild(row);
    });
  },

  renderProgress(tasks) {
    const completed = tasks.filter((t) => t.completed).length;
    const total = tasks.length || 0;
    const pct = total ? (completed / total) * 100 : 0;

    const fill = document.getElementById("progress-fill");
    const count = document.getElementById("progress-count");
    const totalEl = document.getElementById("progress-total");
    if (fill) fill.style.width = `${pct}%`;
    if (count) count.textContent = String(completed);
    if (totalEl) totalEl.textContent = String(total);
    return { completed, total };
  },

  renderStreak(streak) {
    const el = document.getElementById("streak-count");
    if (el) el.textContent = String(streak || 0);
  },

  floatingReward() {
    const emojis = ["⭐", "✨", "🎉", "🌟", "💫"];
    const node = document.createElement("div");
    node.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    node.style.cssText = `
      position: fixed; font-size: 40px; z-index: 9999; pointer-events: none;
      left: ${10 + Math.random() * 80}%; top: ${10 + Math.random() * 80}%;
      animation: rewardPop 0.8s ease-out forwards;
    `;
    document.body.appendChild(node);
    setTimeout(() => node.remove(), 800);
  },

  waterDroplet(startX, startY, targetX, targetY, onEnd) {
    const droplet = document.createElement("div");
    droplet.className = "water-droplet";
    droplet.style.left = `${startX}px`;
    droplet.style.top = `${startY}px`;
    document.body.appendChild(droplet);
    void droplet.offsetWidth;
    droplet.style.transform = `translate(${targetX - startX}px, ${targetY - startY}px) scale(0.6)`;
    droplet.style.opacity = "0";
    setTimeout(() => {
      droplet.remove();
      onEnd?.();
    }, 750);
  },

  renderMilestones(streak) {
    const milestones = [
      { goal: 3, emoji: "🌱", title: "First Steps" },
      { goal: 7, emoji: "🌿", title: "Growth Spurt" },
      { goal: 30, emoji: "🌳", title: "Garden Master" },
      { goal: 100, emoji: "🌸", title: "Flower Power" },
    ];
    const grid = document.getElementById("milestones-grid");
    if (!grid) return;
    grid.innerHTML = "";
    milestones.forEach((m) => {
      const pct = Math.min((streak / m.goal) * 100, 100);
      const card = document.createElement("div");
      card.className = `milestone-card ${streak >= m.goal ? "unlocked" : ""}`;
      card.innerHTML = `
        <div class="milestone-icon">${m.emoji}</div>
        <p class="milestone-title">${m.title}</p>
        <p class="milestone-goal">${m.goal} Day Streak</p>
        <div class="milestone-progress">
          <div class="milestone-bar"><div class="milestone-fill" style="width:${pct}%"></div></div>
          <span class="milestone-text">${streak}/${m.goal}</span>
        </div>`;
      grid.appendChild(card);
    });
  },

  renderStats(gameState) {
    const map = {
      "total-plants": gameState.total_plants_grown,
      "total-tasks": gameState.total_tasks_completed,
      "longest-streak": gameState.longest_streak,
      "garden-level": gameState.garden_level,
    };
    Object.entries(map).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val ?? 0);
    });
  },
};

window.UI = UI;
