// ==============================
// 1. SELECT HTML ELEMENTS
// ==============================

const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const categoryInput = document.getElementById("categoryInput");
const dueDateInput = document.getElementById("dueDateInput");
const taskList = document.getElementById("taskList");

const totalTasks = document.getElementById("totalTasks");
const activeTasks = document.getElementById("activeTasks");
const completedTasks = document.getElementById("completedTasks");

const todayDate = document.getElementById("todayDate");
const searchInput = document.getElementById("searchInput");


// ==============================
// 2. STORE TASKS & FILTERS
// ==============================

let tasks = JSON.parse(localStorage.getItem("taskflow_tasks")) || [];

let currentFilter = "All";
let currentCategory = "All";
let searchTerm = "";


// ==============================
// 3. SET TODAY'S DATE
// ==============================

todayDate.textContent = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
});


// ==============================
// 4. SAVE TASKS
// ==============================

function saveTasks() {
    localStorage.setItem("taskflow_tasks", JSON.stringify(tasks));
}


// ==============================
// 5. ADD NEW TASK
// ==============================

taskForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const title = taskInput.value.trim();
    const dueDate = dueDateInput.value;

    if (!title || !dueDate) {
        return;
    }

    const task = {
        id: Date.now(),
        title: title,
        category: categoryInput.value,
        dueDate: dueDate,
        completed: false
    };

    tasks.push(task);

    saveTasks();
    renderTasks();

    taskForm.reset();

});


// ==============================
// 6. DISPLAY & FILTER TASKS
// ==============================

function renderTasks() {

    taskList.innerHTML = "";

    let filteredTasks = tasks.filter(function (task) {

        // STATUS FILTER

        let matchesStatus = true;

        if (currentFilter === "Active") {
            matchesStatus = !task.completed;
        }

        if (currentFilter === "Completed") {
            matchesStatus = task.completed;
        }


        // CATEGORY FILTER

        let matchesCategory =
            currentCategory === "All" ||
            task.category === currentCategory;


        // SEARCH FILTER

        let matchesSearch =
            task.title.toLowerCase().includes(searchTerm.toLowerCase());


        return matchesStatus && matchesCategory && matchesSearch;

    });


    // EMPTY STATE

    if (filteredTasks.length === 0) {

        let message = "Try adding a new task or changing your filters.";

        if (searchTerm !== "") {
            message = "No tasks match your search.";
        }

        taskList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">✦</div>
                <h3>No tasks found!</h3>
                <p>${message}</p>
            </div>
        `;

        updateStats();
        return;
    }


    // DISPLAY TASKS

    filteredTasks.forEach(function (task) {

        const taskElement = document.createElement("div");

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const taskDate = new Date(task.dueDate + "T00:00:00");

        const isOverdue =
            !task.completed && taskDate < today;

        taskElement.className = "task-item";

        if (task.completed) {
            taskElement.classList.add("completed");
        }

        if (isOverdue) {
            taskElement.classList.add("overdue");
        }

        taskElement.dataset.id = task.id;

        taskElement.innerHTML = `
            <input
                type="checkbox"
                class="task-checkbox"
                data-id="${task.id}"
                ${task.completed ? "checked" : ""}
            >

            <div class="task-details">

                <h3 class="task-title">
                    ${escapeHTML(task.title)}
                </h3>

                <div class="task-meta">

                    <span class="task-category">
                        ${escapeHTML(task.category)}
                    </span>

                    <span class="task-date ${isOverdue ? "overdue" : ""}">
                        ${isOverdue ? "Overdue: " : "Due: "}
                        ${escapeHTML(task.dueDate)}
                    </span>

                </div>

            </div>

            <div class="task-actions">

                <button class="edit-btn" data-id="${task.id}">
                    Edit
                </button>

                <button class="delete-btn" data-id="${task.id}">
                    Delete
                </button>

            </div>
        `;

        taskList.appendChild(taskElement);

    });

    updateStats();

}


// ==============================
// 7. PREVENT HTML INJECTION
// ==============================

function escapeHTML(text) {

    return String(text).replace(/[&<>"']/g, function (character) {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];

    });

}


// ==============================
// 8. UPDATE STATISTICS
// ==============================

function updateStats() {

    const total = tasks.length;

    const completed = tasks.filter(task => task.completed).length;

    const active = total - completed;

    totalTasks.textContent = total;
    activeTasks.textContent = active;
    completedTasks.textContent = completed;

}


// ==============================
// 9. DELETE TASK WITH ANIMATION
// ==============================

function deleteTask(taskId, taskElement) {

    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    taskElement.classList.add("deleting");

    setTimeout(function () {

        tasks = tasks.filter(task => task.id !== taskId);

        saveTasks();
        renderTasks();

    }, 350);

}


// ==============================
// 10. EDIT TASK
// ==============================

function editTask(taskId) {

    const task = tasks.find(task => task.id === taskId);

    if (!task) return;

    const editWindow = document.createElement("div");

    editWindow.className = "edit-modal";

    editWindow.innerHTML = `
        <div class="edit-modal-content">

            <h2>Edit Task</h2>

            <label for="editTitle">Task Title</label>

            <input type="text" id="editTitle"
                value="${escapeHTML(task.title)}">

            <label for="editCategory">Category</label>

            <select id="editCategory">

                <option value="Work" ${task.category === "Work" ? "selected" : ""}>Work</option>

                <option value="Personal" ${task.category === "Personal" ? "selected" : ""}>Personal</option>

                <option value="Study" ${task.category === "Study" ? "selected" : ""}>Study</option>

            </select>

            <label for="editDate">Due Date</label>

            <input type="date" id="editDate"
                value="${escapeHTML(task.dueDate)}">

            <div class="edit-modal-actions">

                <button id="saveEdit">Save Changes</button>

                <button id="cancelEdit">Cancel</button>

            </div>

        </div>
    `;

    document.body.appendChild(editWindow);


    // CANCEL EDIT

    document.getElementById("cancelEdit").addEventListener("click", function () {

        closeEditModal(editWindow);

    });


    // CLICK OUTSIDE TO CLOSE

    editWindow.addEventListener("click", function (event) {

        if (event.target === editWindow) {
            closeEditModal(editWindow);
        }

    });


    // SAVE EDIT

    document.getElementById("saveEdit").addEventListener("click", function () {

        const newTitle = document.getElementById("editTitle").value.trim();

        const newCategory = document.getElementById("editCategory").value;

        const newDate = document.getElementById("editDate").value;

        if (!newTitle || !newDate) {

            alert("Please fill in all fields.");

            return;

        }

        task.title = newTitle;
        task.category = newCategory;
        task.dueDate = newDate;

        saveTasks();

        closeEditModal(editWindow);

        renderTasks();

    });

}


// ==============================
// 11. CLOSE EDIT MODAL
// ==============================

function closeEditModal(modal) {

    modal.classList.add("modal-closing");

    setTimeout(function () {

        modal.remove();

    }, 200);

}


// ==============================
// 12. TASK ACTIONS
// ==============================

taskList.addEventListener("click", function (event) {

    const taskId = Number(event.target.dataset.id);

    if (!taskId) return;

    const taskElement = event.target.closest(".task-item");

    // DELETE TASK

    if (event.target.classList.contains("delete-btn")) {

        deleteTask(taskId, taskElement);

    }


    // EDIT TASK

    if (event.target.classList.contains("edit-btn")) {

        editTask(taskId);

    }

});


// ==============================
// 13. MARK TASK AS COMPLETED
// ==============================

taskList.addEventListener("change", function (event) {

    if (event.target.classList.contains("task-checkbox")) {

        const taskId = Number(event.target.dataset.id);

        const task = tasks.find(task => task.id === taskId);

        if (!task) return;

        task.completed = event.target.checked;

        saveTasks();

        renderTasks();

    }

});


// ==============================
// 14. STATUS FILTER BUTTONS
// ==============================

const filterButtons = document.querySelectorAll(
    ".filter-buttons button[data-filter]"
);

filterButtons.forEach(function (button) {

    button.addEventListener("click", function () {

        currentFilter = button.dataset.filter;

        filterButtons.forEach(function (btn) {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        renderTasks();

    });

});


// ==============================
// 15. CATEGORY FILTER BUTTONS
// ==============================

const categoryButtons = document.querySelectorAll(
    ".category-btn[data-category]"
);

categoryButtons.forEach(function (button) {

    button.addEventListener("click", function () {

        currentCategory = button.dataset.category;

        categoryButtons.forEach(function (btn) {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        renderTasks();

    });

});


// ==============================
// 16. SEARCH TASKS
// ==============================

searchInput.addEventListener("input", function () {

    searchTerm = searchInput.value.trim();

    renderTasks();

});


// ==============================
// 17. NAVBAR NAVIGATION
// ==============================

const navButtons = document.querySelectorAll(".nav-links button");

navButtons.forEach(function (button) {

    button.addEventListener("click", function () {

        navButtons.forEach(function (btn) {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        const target = button.dataset.target;

        const section = document.getElementById(target);

        if (section) {

            section.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        }

    });

});


// ==============================
// 18. INITIAL RENDER
// ==============================

renderTasks();