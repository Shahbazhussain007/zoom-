const taskList = document.getElementById("taskList");
const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const priorityInput = document.getElementById("priorityInput");
const emptyState = document.getElementById("emptyState");
let tasks = JSON.parse(localStorage.getItem("focusflow-tasks") || "[]");
let currentFilter = "all";

document.getElementById("todayDate").textContent = new Intl.DateTimeFormat("en", { weekday:"short", month:"short", day:"numeric", year:"numeric" }).format(new Date());

function saveTasks() {
  localStorage.setItem("focusflow-tasks", JSON.stringify(tasks));
  renderTasks();
}

function renderTasks() {
  const visibleTasks = tasks.filter(task => currentFilter === "all" || (currentFilter === "active" && !task.done) || (currentFilter === "completed" && task.done));
  taskList.innerHTML = "";
  visibleTasks.forEach(task => {
    const item = document.createElement("article");
    item.className = "task-item" + (task.done ? " done" : "");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-check";
    checkbox.checked = task.done;
    checkbox.setAttribute("aria-label", "Mark task complete");
    checkbox.addEventListener("change", () => {
      task.done = checkbox.checked;
      saveTasks();
    });
    const name = document.createElement("span");
    name.className = "task-name";
    name.textContent = task.title;
    const priority = document.createElement("span");
    priority.className = "priority " + task.priority;
    priority.textContent = task.priority;
    const remove = document.createElement("button");
    remove.className = "delete-task";
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", "Delete task");
    remove.addEventListener("click", () => {
      tasks = tasks.filter(entry => entry.id !== task.id);
      saveTasks();
    });
    item.append(checkbox, name, priority, remove);
    taskList.append(item);
  });
  const completed = tasks.filter(task => task.done).length;
  document.getElementById("totalCount").textContent = tasks.length;
  document.getElementById("progressCount").textContent = tasks.length - completed;
  document.getElementById("completedCount").textContent = completed;
  document.getElementById("taskSummary").textContent = tasks.length + (tasks.length === 1 ? " task" : " tasks");
  emptyState.style.display = visibleTasks.length ? "none" : "block";
}

document.getElementById("addTaskBtn").addEventListener("click", () => {
  taskForm.classList.toggle("visible");
  if (taskForm.classList.contains("visible")) taskInput.focus();
});

taskForm.addEventListener("submit", event => {
  event.preventDefault();
  const title = taskInput.value.trim();
  if (!title) return;
  tasks.unshift({ id: Date.now(), title, priority: priorityInput.value, done: false });
  taskInput.value = "";
  taskForm.classList.remove("visible");
  saveTasks();
});

document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    document.querySelectorAll(".filter").forEach(tab => tab.classList.toggle("active", tab === button));
    renderTasks();
  });
});

document.getElementById("themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const dark = document.body.classList.contains("dark");
  document.getElementById("themeToggle").textContent = dark ? "☀" : "☾";
  localStorage.setItem("focusflow-dark", dark ? "yes" : "no");
});

if (localStorage.getItem("focusflow-dark") === "yes") {
  document.body.classList.add("dark");
  document.getElementById("themeToggle").textContent = "☀";
}
renderTasks();
