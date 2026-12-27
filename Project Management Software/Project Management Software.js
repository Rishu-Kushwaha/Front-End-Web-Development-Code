
"use strict";

/* ======================================
   PROJECTFLOW - PROJECT MANAGEMENT APP
   ====================================== */

const $ = id => document.getElementById(id);

const STORAGE_KEY = "taskflow_pro_v1";

const STATUSES = ["todo", "progress", "review", "done"];

const STATUS_NAMES = {
    todo: "To Do",
    progress: "In Progress",
    review: "Review",
    done: "Done"
};

const PRIORITIES = ["low", "medium", "high", "urgent"];

const COLORS = [
    "#695ce5", "#3989df", "#18a879",
    "#e69a3b", "#df668d", "#3e9b9a"
];

let activeDetailId = null;
let toastTimer = null;
let draggedTaskId = null;

/* ---------- BASIC HELPERS ---------- */

function uid() {
    return "id-" + Date.now() + "-" +
        Math.random().toString(36).slice(2, 9);
}

function localDate(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");

    return `${y}-${m}-${d}`;
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function formatDate(date) {
    if (!date) return "No deadline";

    const parsed = new Date(date + "T00:00:00");

    if (Number.isNaN(parsed.getTime())) {
        return "Invalid date";
    }

    return parsed.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function notify(message) {
    const toast = $("toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2600);
}

function openModal(id) {
    $(id).classList.add("show");
}

function closeModal(id) {
    $(id).classList.remove("show");
}

function getProject(id) {
    return data.projects.find(project => project.id === id);
}

function getTask(id) {
    return data.tasks.find(task => task.id === id);
}

function projectTasks(projectId) {
    return data.tasks.filter(task => task.projectId === projectId);
}

function projectName(id) {
    return getProject(id)?.name || "Unknown Project";
}

function projectProgress(projectId) {
    const tasks = projectTasks(projectId);

    if (!tasks.length) return 0;

    const completed = tasks.filter(task => task.status === "done").length;

    return Math.round((completed / tasks.length) * 100);
}

function getPriorityBadge(priority) {
    return `<span class="priority-badge priority-${priority}">
        ${escapeHTML(priority)}
    </span>`;
}

function getStatusBadge(status) {
    return `<span class="status-badge status-${status}">
        ${escapeHTML(STATUS_NAMES[status] || status)}
    </span>`;
}

/* ---------- DEMO DATA ---------- */

function createDemoData() {
    const p1 = uid();
    const p2 = uid();
    const p3 = uid();

    const today = new Date();

    const addDays = days => {
        const date = new Date(today);
        date.setDate(date.getDate() + days);

        return localDate(date);
    };

    return {
        theme: "light",

        projects: [
            {
                id: p1,
                name: "Website Redesign",
                description: "Redesign the company website with a modern user experience.",
                color: "#695ce5",
                deadline: addDays(15),
                createdAt: new Date().toISOString()
            },
            {
                id: p2,
                name: "Mobile App Launch",
                description: "Prepare the mobile application for its first launch.",
                color: "#3989df",
                deadline: addDays(25),
                createdAt: new Date().toISOString()
            },
            {
                id: p3,
                name: "Marketing Campaign",
                description: "Plan and execute the upcoming marketing campaign.",
                color: "#18a879",
                deadline: addDays(10),
                createdAt: new Date().toISOString()
            }
        ],

        tasks: [
            {
                id: uid(),
                projectId: p1,
                title: "Create homepage wireframe",
                description: "Prepare the homepage layout and initial wireframes.",
                status: "done",
                priority: "high",
                dueDate: addDays(-2),
                createdAt: new Date().toISOString()
            },
            {
                id: uid(),
                projectId: p1,
                title: "Design navigation menu",
                description: "Create responsive navigation and dropdown menus.",
                status: "progress",
                priority: "urgent",
                dueDate: addDays(2),
                createdAt: new Date().toISOString()
            },
            {
                id: uid(),
                projectId: p1,
                title: "Build contact page",
                description: "Add contact form and business details.",
                status: "todo",
                priority: "medium",
                dueDate: addDays(5),
                createdAt: new Date().toISOString()
            },
            {
                id: uid(),
                projectId: p2,
                title: "Prepare app screens",
                description: "Create initial application screens.",
                status: "review",
                priority: "high",
                dueDate: addDays(4),
                createdAt: new Date().toISOString()
            },
            {
                id: uid(),
                projectId: p2,
                title: "Test login flow",
                description: "Review the authentication interface.",
                status: "todo",
                priority: "urgent",
                dueDate: addDays(7),
                createdAt: new Date().toISOString()
            },
            {
                id: uid(),
                projectId: p3,
                title: "Create social media plan",
                description: "Plan posts for the next campaign.",
                status: "progress",
                priority: "medium",
                dueDate: addDays(3),
                createdAt: new Date().toISOString()
            },
            {
                id: uid(),
                projectId: p3,
                title: "Prepare campaign report",
                description: "Create the campaign performance report.",
                status: "todo",
                priority: "low",
                dueDate: addDays(9),
                createdAt: new Date().toISOString()
            }
        ]
    };
}

/* ---------- STORAGE ---------- */

function loadData() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

        if (
            !saved ||
            !Array.isArray(saved.projects) ||
            !Array.isArray(saved.tasks)
        ) {
            return createDemoData();
        }

        saved.projects = saved.projects.filter(project =>
            project &&
            project.id &&
            typeof project.name === "string"
        );

        saved.tasks = saved.tasks.filter(task =>
            task &&
            task.id &&
            typeof task.title === "string" &&
            STATUSES.includes(task.status) &&
            PRIORITIES.includes(task.priority) &&
            saved.projects.some(project => project.id === task.projectId)
        );

        saved.theme = saved.theme === "dark" ? "dark" : "light";

        return saved;

    } catch (error) {
        console.warn("Could not load ProjectFlow data:", error);
        return createDemoData();
    }
}

let data = loadData();

function saveData() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
        notify("Unable to save data. Browser storage may be full.");
        console.error(error);
    }
}

/* ---------- NAVIGATION ---------- */

const pageTitles = {
    dashboard: "Overview",
    projects: "My Projects",
    board: "Kanban Board",
    tasks: "All Tasks"
};

function navigate(page) {
    if (!pageTitles[page]) return;

    document.querySelectorAll(".page").forEach(section => {
        section.classList.toggle(
            "active",
            section.id === page + "Page"
        );
    });

    document.querySelectorAll(".nav-item[data-page]").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === page
        );
    });

    $("pageTitle").textContent = pageTitles[page];

    if (page === "board") renderBoard();
    if (page === "tasks") renderAllTasks();
}

document.querySelectorAll(".nav-item[data-page]").forEach(button => {
    button.addEventListener("click", () => {
        navigate(button.dataset.page);
    });
});

document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => {
        navigate(button.dataset.go);
    });
});

/* ---------- PROJECT FORM ---------- */

function openProjectForm(project = null) {
    $("projectForm").reset();

    $("projectId").value = project?.id || "";
    $("projectName").value = project?.name || "";
    $("projectDescription").value = project?.description || "";
    $("projectColor").value = project?.color || COLORS[0];
    $("projectDeadline").value = project?.deadline || "";

    $("projectModalTitle").textContent =
        project ? "Edit Project" : "Create Project";

    openModal("projectModal");

    $("projectName").focus();
}

function saveProject(event) {
    event.preventDefault();

    const id = $("projectId").value;
    const name = $("projectName").value.trim();

    if (name.length < 2) {
        notify("Project name must have at least 2 characters.");
        return;
    }

    const duplicate = data.projects.some(project =>
        project.name.toLowerCase() === name.toLowerCase() &&
        project.id !== id
    );

    if (duplicate) {
        notify("A project with this name already exists.");
        return;
    }

    const details = {
        name,
        description: $("projectDescription").value.trim(),
        color: $("projectColor").value,
        deadline: $("projectDeadline").value
    };

    if (id) {
        const project = getProject(id);

        if (!project) return;

        Object.assign(project, details);

        notify("Project updated successfully.");

    } else {
        data.projects.push({
            id: uid(),
            ...details,
            createdAt: new Date().toISOString()
        });

        notify("Project created successfully.");
    }

    saveData();
    closeModal("projectModal");
    renderAll();
}

$("projectForm").addEventListener("submit", saveProject);

$("newProjectBtn").addEventListener("click", () => {
    openProjectForm();
});

$("sidebarAddProject").addEventListener("click", () => {
    openProjectForm();
});

/* ---------- PROJECT DELETE ---------- */

function deleteProject(id) {
    const project = getProject(id);

    if (!project) return;

    const taskCount = projectTasks(id).length;

    const confirmed = confirm(
        `Delete "${project.name}" and its ${taskCount} associated task(s)?`
    );

    if (!confirmed) return;

    data.projects = data.projects.filter(project => project.id !== id);

    data.tasks = data.tasks.filter(task => task.projectId !== id);

    saveData();
    renderAll();

    notify("Project and its tasks deleted.");
}

/* ---------- PROJECT SELECTORS ---------- */

function renderProjectSelectors() {
    const previousTaskProject = $("taskProject").value;
    const previousTaskFilter = $("taskProjectFilter").value || "all";
    const previousBoardFilter = $("boardProjectFilter").value || "all";

    const options = data.projects.map(project => `
        <option value="${escapeHTML(project.id)}">
            ${escapeHTML(project.name)}
        </option>
    `).join("");

    $("taskProject").innerHTML = options ||
        '<option value="">Create a project first</option>';

    const filterOptions =
        '<option value="all">All Projects</option>' + options;

    $("taskProjectFilter").innerHTML = filterOptions;
    $("boardProjectFilter").innerHTML = filterOptions;

    if (getProject(previousTaskProject)) {
        $("taskProject").value = previousTaskProject;
    }

    if (
        previousTaskFilter === "all" ||
        getProject(previousTaskFilter)
    ) {
        $("taskProjectFilter").value = previousTaskFilter;
    }

    if (
        previousBoardFilter === "all" ||
        getProject(previousBoardFilter)
    ) {
        $("boardProjectFilter").value = previousBoardFilter;
    }
}

/* ---------- PROJECT CARDS ---------- */

function projectCard(project) {
    const tasks = projectTasks(project.id);
    const progress = projectProgress(project.id);

    return `
    <article class="project-card">

        <div class="project-card-top">
            <div class="project-mark"
                style="background:${escapeHTML(project.color)}20;color:${escapeHTML(project.color)}">
                ▣
            </div>

            <button class="project-menu"
                data-action="project-menu"
                data-id="${escapeHTML(project.id)}"
                title="Project actions"
                aria-label="Project actions">
                ⋯
            </button>
        </div>

        <h3>${escapeHTML(project.name)}</h3>

        <p>${escapeHTML(project.description || "No description added.")}</p>

        <div class="project-progress-label">
            <span>Progress</span>
            <strong>${progress}%</strong>
        </div>

        <div class="progress-track">
            <div class="progress-fill"
                style="width:${progress}%;background:${escapeHTML(project.color)}">
            </div>
        </div>

        <div class="project-card-bottom">
            <span>☑ ${tasks.length} tasks</span>
            <span>${project.deadline ? formatDate(project.deadline) : "No deadline"}</span>
        </div>

        <div class="project-actions">
            <button class="text-btn"
                data-action="project-board"
                data-id="${escapeHTML(project.id)}">
                Open board →
            </button>
        </div>

    </article>`;
}

function renderProjects() {
    $("allProjects").innerHTML =
        data.projects.map(projectCard).join("");

    $("projectsEmpty").hidden = data.projects.length > 0;

    const recent = data.projects
        .slice()
        .reverse()
        .slice(0, 3);

    $("recentProjects").innerHTML =
        recent.map(projectCard).join("");

    $("recentProjectsEmpty").hidden = recent.length > 0;

    $("sidebarProjects").innerHTML =
        data.projects.map(project => `
            <button class="sidebar-project"
                data-action="project-board"
                data-id="${escapeHTML(project.id)}">

                <i class="project-color-dot"
                    style="background:${escapeHTML(project.color)}">
                </i>

                ${escapeHTML(project.name)}
            </button>
        `).join("");
}

/* ---------- TASK FORM ---------- */

function openTaskForm(task = null, defaultStatus = "todo") {
    if (!data.projects.length) {
        notify("Create a project before adding tasks.");
        openProjectForm();
        return;
    }

    $("taskForm").reset();

    $("taskId").value = task?.id || "";
    $("taskTitle").value = task?.title || "";
    $("taskDescription").value = task?.description || "";
    $("taskProject").value = task?.projectId || data.projects[0].id;
    $("taskStatus").value = task?.status || defaultStatus;
    $("taskPriority").value = task?.priority || "medium";
    $("taskDue").value = task?.dueDate || "";

    $("taskModalTitle").textContent =
        task ? "Edit Task" : "Create New Task";

    openModal("taskModal");

    $("taskTitle").focus();
}

function saveTask(event) {
    event.preventDefault();

    const id = $("taskId").value;
    const title = $("taskTitle").value.trim();
    const projectId = $("taskProject").value;
    const status = $("taskStatus").value;
    const priority = $("taskPriority").value;

    if (title.length < 2) {
        notify("Task title must have at least 2 characters.");
        return;
    }

    if (!getProject(projectId)) {
        notify("Please select a valid project.");
        return;
    }

    if (!STATUSES.includes(status) || !PRIORITIES.includes(priority)) {
        notify("Please select a valid status and priority.");
        return;
    }

    const details = {
        title,
        description: $("taskDescription").value.trim(),
        projectId,
        status,
        priority,
        dueDate: $("taskDue").value
    };

    if (id) {
        const task = getTask(id);

        if (!task) return;

        Object.assign(task, details);

        notify("Task updated successfully.");

    } else {
        data.tasks.push({
            id: uid(),
            ...details,
            createdAt: new Date().toISOString()
        });

        notify("Task created successfully.");
    }

    saveData();
    closeModal("taskModal");
    renderAll();
}

$("taskForm").addEventListener("submit", saveTask);

$("topAddTask").addEventListener("click", () => {
    openTaskForm();
});

$("allNewTask").addEventListener("click", () => {
    openTaskForm();
});

$("boardNewTask").addEventListener("click", () => {
    openTaskForm();
});

document.querySelectorAll(".add-column-task").forEach(button => {
    button.addEventListener("click", () => {
        openTaskForm(null, button.dataset.status);
    });
});

/* ---------- TASK DELETE ---------- */

function deleteTask(id) {
    const task = getTask(id);

    if (!task) return;

    if (!confirm(`Delete task "${task.title}"?`)) return;

    data.tasks = data.tasks.filter(item => item.id !== id);

    saveData();
    closeModal("detailModal");
    renderAll();

    notify("Task deleted.");
}

/* ---------- TASK DETAILS ---------- */

function openTaskDetails(id) {
    const task = getTask(id);

    if (!task) return;

    activeDetailId = id;

    $("detailTitle").textContent = task.title;

    $("detailDescription").textContent =
        task.description || "No description added.";

    $("detailMeta").innerHTML = `
        <div class="detail-item">
            <small>PROJECT</small>
            <strong>${escapeHTML(projectName(task.projectId))}</strong>
        </div>

        <div class="detail-item">
            <small>STATUS</small>
            <strong>${escapeHTML(STATUS_NAMES[task.status])}</strong>
        </div>

        <div class="detail-item">
            <small>PRIORITY</small>
            <strong>${escapeHTML(task.priority.toUpperCase())}</strong>
        </div>

        <div class="detail-item">
            <small>DUE DATE</small>
            <strong>${escapeHTML(formatDate(task.dueDate))}</strong>
        </div>

        <div class="detail-item">
            <small>CREATED</small>
            <strong>${escapeHTML(
        task.createdAt
            ? new Date(task.createdAt).toLocaleDateString("en-IN")
            : "Unknown"
    )}</strong>
        </div>
    `;

    openModal("detailModal");
}

$("detailEdit").addEventListener("click", () => {
    const task = getTask(activeDetailId);

    if (!task) return;

    closeModal("detailModal");
    openTaskForm(task);
});

$("detailDelete").addEventListener("click", () => {
    deleteTask(activeDetailId);
});

/* ---------- KANBAN BOARD ---------- */

function renderBoard() {
    const projectFilter = $("boardProjectFilter").value || "all";

    const visible = data.tasks.filter(task =>
        projectFilter === "all" ||
        task.projectId === projectFilter
    );

    STATUSES.forEach(status => {
        const tasks = visible.filter(task => task.status === status);

        $(`${status}List`).innerHTML = tasks.map(task => {
            return `
                <article class="task-card"
                    draggable="true"
                    data-task-id="${escapeHTML(task.id)}">

                    <span class="task-project">
                        ${escapeHTML(projectName(task.projectId))}
                    </span>

                    <h4>${escapeHTML(task.title)}</h4>

                    ${task.description
                    ? `<p>${escapeHTML(task.description)}</p>`
                    : ""
                }

                    <div>${getPriorityBadge(task.priority)}</div>

                    <div class="task-card-footer">
                        <span>◷ ${escapeHTML(formatDate(task.dueDate))}</span>

                        <span>
                            ${task.dueDate &&
                    task.dueDate < localDate() &&
                    status !== "done"
                    ? "Overdue"
                    : "Task"
                }
                        </span>
                    </div>

                </article>
            `;
        }).join("");

        const countId =
            "count" + status.charAt(0).toUpperCase() + status.slice(1);

        $(countId).textContent = tasks.length;
    });
}

$("boardProjectFilter").addEventListener("change", renderBoard);

/* ---------- DRAG AND DROP ---------- */

document.addEventListener("dragstart", event => {
    const card = event.target.closest(".task-card");

    if (!card) return;

    draggedTaskId = card.dataset.taskId;

    card.classList.add("dragging");

    if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", draggedTaskId);
    }
});

document.addEventListener("dragend", event => {
    const card = event.target.closest(".task-card");

    if (card) {
        card.classList.remove("dragging");
    }

    document.querySelectorAll(".kanban-column").forEach(column => {
        column.classList.remove("drag-over");
    });

    draggedTaskId = null;
});

document.querySelectorAll(".kanban-column").forEach(column => {

    column.addEventListener("dragover", event => {
        event.preventDefault();
        column.classList.add("drag-over");
    });

    column.addEventListener("dragleave", event => {
        if (!column.contains(event.relatedTarget)) {
            column.classList.remove("drag-over");
        }
    });

    column.addEventListener("drop", event => {
        event.preventDefault();

        column.classList.remove("drag-over");

        const id =
            event.dataTransfer?.getData("text/plain") ||
            draggedTaskId;

        const task = getTask(id);
        const newStatus = column.dataset.status;

        if (!task || !STATUSES.includes(newStatus)) return;

        if (task.status === newStatus) return;

        task.status = newStatus;

        saveData();
        renderAll();

        notify(`Task moved to ${STATUS_NAMES[newStatus]}.`);
    });
});

/* ---------- ALL TASKS AND FILTERS ---------- */

function renderAllTasks() {
    const search = $("taskSearch").value.trim().toLowerCase();

    const projectFilter = $("taskProjectFilter").value || "all";
    const statusFilter = $("taskStatusFilter").value;
    const priorityFilter = $("taskPriorityFilter").value;

    const filtered = data.tasks.filter(task => {
        const matchesSearch =
            task.title.toLowerCase().includes(search) ||
            (task.description || "").toLowerCase().includes(search) ||
            projectName(task.projectId).toLowerCase().includes(search);

        return matchesSearch &&
            (projectFilter === "all" || task.projectId === projectFilter) &&
            (statusFilter === "all" || task.status === statusFilter) &&
            (priorityFilter === "all" || task.priority === priorityFilter);

    }).sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;

        return a.dueDate.localeCompare(b.dueDate);
    });

    $("tasksEmpty").hidden = filtered.length > 0;

    $("allTasksTable").innerHTML = filtered.map(task => `
        <tr>
            <td class="task-name-cell">
                ${escapeHTML(task.title)}
                <small>${escapeHTML(task.description || "No description")}</small>
            </td>

            <td>${escapeHTML(projectName(task.projectId))}</td>

            <td>${getPriorityBadge(task.priority)}</td>

            <td>${escapeHTML(formatDate(task.dueDate))}</td>

            <td>${getStatusBadge(task.status)}</td>

            <td>
                <div class="action-group">
                    <button class="action-btn"
                        data-action="details"
                        data-id="${escapeHTML(task.id)}">
                        View
                    </button>

                    <button class="action-btn"
                        data-action="edit-task"
                        data-id="${escapeHTML(task.id)}">
                        Edit
                    </button>
                </div>
            </td>
        </tr>
    `).join("");
}

[
    "taskSearch",
    "taskProjectFilter",
    "taskStatusFilter",
    "taskPriorityFilter"
].forEach(id => {
    $(id).addEventListener(
        id === "taskSearch" ? "input" : "change",
        renderAllTasks
    );
});

/* ---------- SHARED ACTION HANDLER ---------- */

document.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");

    if (!button) return;

    const { action, id } = button.dataset;

    if (action === "details") {
        openTaskDetails(id);
    }

    if (action === "edit-task") {
        const task = getTask(id);

        if (task) openTaskForm(task);
    }

    if (action === "project-board") {
        navigate("board");

        $("boardProjectFilter").value = id;

        renderBoard();
    }

    if (action === "project-menu") {
        const project = getProject(id);

        if (!project) return;

        const choice = prompt(
            `Project: ${project.name}\nType EDIT to edit or DELETE to delete.`,
            "EDIT"
        );

        if (!choice) return;

        if (choice.toLowerCase() === "edit") {
            openProjectForm(project);
        }

        if (choice.toLowerCase() === "delete") {
            deleteProject(id);
        }
    }
});

/* ---------- DASHBOARD ANALYTICS ---------- */

function renderDashboard() {
    const total = data.tasks.length;

    const count = status =>
        data.tasks.filter(task => task.status === status).length;

    $("totalProjects").textContent = data.projects.length;
    $("totalTasks").textContent = total;
    $("progressTasks").textContent = count("progress");
    $("completedTasks").textContent = count("done");

    $("chartTotal").textContent = total;
    $("chartTodo").textContent = count("todo");
    $("chartProgress").textContent = count("progress");
    $("chartReview").textContent = count("review");
    $("chartDone").textContent = count("done");

    const values = STATUSES.map(count);

    const colors = [
        "#9ba2b5",
        "#3989df",
        "#e69a3b",
        "#18a879"
    ];

    let angle = 0;

    const segments = values.map((value, index) => {
        const nextAngle =
            angle + (total ? value / total * 360 : 0);

        const segment =
            `${colors[index]} ${angle}deg ${nextAngle}deg`;

        angle = nextAngle;

        return segment;
    });

    $("donutChart").style.background = total
        ? `conic-gradient(${segments.join(",")})`
        : "conic-gradient(#e9ebf2 0deg 360deg)";

    const priorityColors = {
        urgent: "#e45e6b",
        high: "#e69a3b",
        medium: "#3989df",
        low: "#18a879"
    };

    $("prioritySummary").innerHTML =
        PRIORITIES.slice().reverse().map(priority => {

            const value = data.tasks.filter(
                task => task.priority === priority
            ).length;

            const percent = total
                ? value / total * 100
                : 0;

            return `
                <div class="priority-row">
                    <span>${priority.charAt(0).toUpperCase() + priority.slice(1)}</span>

                    <div class="priority-track">
                        <div class="priority-fill"
                            style="width:${percent}%;background:${priorityColors[priority]}">
                        </div>
                    </div>

                    <strong>${value}</strong>
                </div>
            `;
        }).join("");

    const upcoming = data.tasks
        .filter(task => task.status !== "done" && task.dueDate)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 5);

    $("upcomingTable").innerHTML = upcoming.length
        ? upcoming.map(task => `
            <tr>
                <td class="task-name-cell">
                    ${escapeHTML(task.title)}
                </td>

                <td>${escapeHTML(projectName(task.projectId))}</td>

                <td>${getPriorityBadge(task.priority)}</td>

                <td>${escapeHTML(formatDate(task.dueDate))}</td>

                <td>${getStatusBadge(task.status)}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="5">No upcoming deadlines.</td></tr>`;

    if ($("todayDate")) {
        $("todayDate").textContent =
            new Date().toLocaleDateString("en-IN", {
                weekday: "short",
                day: "2-digit",
                month: "short",
                year: "numeric"
            });
    }
}

/* ---------- CSV EXPORT ---------- */

function exportTasks() {
    if (!data.tasks.length) {
        notify("No tasks available to export.");
        return;
    }

    const headers = [
        "Task Name",
        "Description",
        "Project",
        "Priority",
        "Status",
        "Due Date"
    ];

    const rows = data.tasks.map(task => [
        task.title,
        task.description,
        projectName(task.projectId),
        task.priority,
        STATUS_NAMES[task.status],
        task.dueDate || ""
    ]);

    const csvEscape = value =>
        `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csv = [headers, ...rows]
        .map(row => row.map(csvEscape).join(","))
        .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = `ProjectFlow-Tasks-${localDate()}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    notify("Task report exported successfully.");
}

$("exportTasks").addEventListener("click", exportTasks);

/* ---------- MODAL CONTROLS ---------- */

document.querySelectorAll("[data-close]").forEach(button => {
    button.addEventListener("click", () => {
        closeModal(button.dataset.close);
    });
});

document.querySelectorAll(".modal-overlay").forEach(overlay => {
    overlay.addEventListener("click", event => {
        if (event.target === overlay) {
            closeModal(overlay.id);
        }
    });
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        document.querySelectorAll(".modal-overlay.show").forEach(modal => {
            closeModal(modal.id);
        });
    }
});

/* ---------- RENDER ALL ---------- */

function renderAll() {
    renderProjectSelectors();
    renderProjects();
    renderDashboard();
    renderBoard();
    renderAllTasks();
}

/* ---------- INITIALIZATION ---------- */

function initialize() {
    saveData();

    renderAll();

    navigate("dashboard");
}

initialize();