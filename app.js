const STORAGE_KEY = "simple_todo_tasks_v1";

const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const list = document.getElementById("todo-list");
const emptyState = document.getElementById("empty-state");
const itemsLeft = document.getElementById("items-left");
const clearCompletedBtn = document.getElementById("clear-completed");
const filterButtons = document.querySelectorAll(".filter-btn");

let todos = loadTodos();
let currentFilter = "all";
let editingId = null;

function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function createId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function addTodo(text) {
  const trimmed = text.trim();
  if (!trimmed) return;

  todos.unshift({
    id: createId(),
    text: trimmed,
    completed: false,
  });

  saveTodos();
  render();
}

function toggleTodo(id) {
  todos = todos.map((todo) =>
    todo.id === id ? { ...todo, completed: !todo.completed } : todo
  );
  saveTodos();
  render();
}

function deleteTodo(id) {
  todos = todos.filter((todo) => todo.id !== id);
  if (editingId === id) editingId = null;
  saveTodos();
  render();
}

function updateTodoText(id, nextText) {
  const trimmed = nextText.trim();
  editingId = null;

  if (!trimmed) {
    deleteTodo(id);
    return;
  }

  todos = todos.map((todo) =>
    todo.id === id ? { ...todo, text: trimmed } : todo
  );
  saveTodos();
  render();
}

function clearCompleted() {
  todos = todos.filter((todo) => !todo.completed);
  saveTodos();
  render();
}

function getFilteredTodos() {
  if (currentFilter === "active") {
    return todos.filter((todo) => !todo.completed);
  }
  if (currentFilter === "completed") {
    return todos.filter((todo) => todo.completed);
  }
  return todos;
}

function updateSummary() {
  const remaining = todos.filter((todo) => !todo.completed).length;
  itemsLeft.textContent = `${remaining} ${remaining === 1 ? "task" : "tasks"} left`;

  const hasCompleted = todos.some((todo) => todo.completed);
  clearCompletedBtn.hidden = !hasCompleted;
}

function getEmptyMessage() {
  if (todos.length === 0) return "No tasks yet. Add one above!";
  if (currentFilter === "active") return "No active tasks remaining.";
  if (currentFilter === "completed") return "No completed tasks yet.";
  return "";
}

function createTodoElement(todo) {
  const li = document.createElement("li");
  li.className = `todo-item${todo.completed ? " completed" : ""}`;

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "todo-checkbox";
  checkbox.checked = todo.completed;
  checkbox.setAttribute("aria-label", `Mark "${todo.text}" as ${todo.completed ? "active" : "completed"}`);
  checkbox.addEventListener("change", () => toggleTodo(todo.id));

  li.appendChild(checkbox);

  if (editingId === todo.id) {
    const editInput = document.createElement("input");
    editInput.type = "text";
    editInput.className = "todo-edit-input";
    editInput.value = todo.text;
    editInput.maxLength = 140;

    let handled = false;
    const commit = () => {
      if (handled) return;
      handled = true;
      updateTodoText(todo.id, editInput.value);
    };

    editInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        commit();
      } else if (event.key === "Escape") {
        handled = true;
        editingId = null;
        render();
      }
    });

    editInput.addEventListener("blur", commit);
    li.appendChild(editInput);

    requestAnimationFrame(() => {
      editInput.focus();
      editInput.select();
    });
    return li;
  }

  const span = document.createElement("span");
  span.className = "todo-text";
  span.textContent = todo.text;
  span.title = "Double-click to edit";
  span.addEventListener("dblclick", () => {
    editingId = todo.id;
    render();
  });

  const actions = document.createElement("div");
  actions.className = "todo-actions";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "btn-icon";
  editBtn.textContent = "Edit";
  editBtn.addEventListener("click", () => {
    editingId = todo.id;
    render();
  });

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "btn-icon delete";
  deleteBtn.textContent = "Delete";
  deleteBtn.addEventListener("click", () => deleteTodo(todo.id));

  actions.append(editBtn, deleteBtn);
  li.append(span, actions);

  return li;
}

function render() {
  const filtered = getFilteredTodos();
  list.innerHTML = "";

  filtered.forEach((todo) => {
    list.appendChild(createTodoElement(todo));
  });

  const emptyMessage = getEmptyMessage();
  emptyState.hidden = filtered.length > 0;
  emptyState.textContent = emptyMessage;

  updateSummary();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  addTodo(input.value);
  input.value = "";
  input.focus();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    editingId = null;

    filterButtons.forEach((btn) => {
      const isActive = btn === button;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });

    render();
  });
});

clearCompletedBtn.addEventListener("click", clearCompleted);

render();
