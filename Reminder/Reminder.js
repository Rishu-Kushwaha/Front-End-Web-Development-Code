const STORAGE_KEY = "reminders";
const FIRED_PREFIX = "fired:";

const form = document.querySelector("#reminder-form");
const messageInput = document.querySelector("#message");
const dateInput = document.querySelector("#date");
const timeInput = document.querySelector("#time");
const recurringInput = document.querySelector("#recurring");
const priorityInput = document.querySelector("#priority");
const saveBtn = document.querySelector("#save");
const cancelBtn = document.querySelector("#cancel-edit");
const stopBtn = document.querySelector("#stop");
const statusBox = document.querySelector("#status");
const listEl = document.querySelector("#reminder-list");

let reminders = loadReminders();
let editingId = null;

migrateOldReminder();
render();

function loadReminders() {
    try {
        const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function saveReminders() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reminders));
    render();
}

function migrateOldReminder() {
    if (reminders.length > 0) return;
    const old = localStorage.getItem("dailyReminder");
    if (!old) return;
    try {
        const parsed = JSON.parse(old);
        if (parsed && parsed.message && parsed.time) {
            reminders.push({
                id: String(Date.now()),
                message: parsed.message,
                time: parsed.time,
                date: "",
                recurring: true,
                priority: "medium",
            });
            saveReminders();
            localStorage.removeItem("dailyReminder");
            localStorage.removeItem("lastReminderDay");
        }
    } catch { }
}

function render() {
    listEl.innerHTML = "";
    if (reminders.length === 0) {
        listEl.insertAdjacentHTML("beforeend", '<li class="empty-state">No reminders yet. Add one above!</li>');
        return;
    }

    const now = new Date();
    const todayISO = now.toISOString().slice(0, 10);

    for (const r of reminders) {
        const item = document.createElement("li");
        item.className = "reminder-item";
        item.innerHTML = `
            <div class="info">
                <div class="message">${escapeHtml(r.message)}</div>
                <div class="meta">
                    <span>${r.time}</span>
                    ${r.date ? `<span>· ${r.date}</span>` : ""}
                    ${r.recurring ? `<span>· daily</span>` : ""}
                    <span class="priority priority-${r.priority}">${r.priority}</span>
                </div>
            </div>
            <div class="actions">
                <button type="button" class="btn-edit" data-id="${r.id}">Edit</button>
                <button type="button" class="btn-delete" data-id="${r.id}">Delete</button>
            </div>
        `;
        listEl.appendChild(item);
    }

    listEl.querySelectorAll(".btn-delete").forEach(btn => {
        btn.addEventListener("click", () => deleteReminder(btn.dataset.id));
    });
    listEl.querySelectorAll(".btn-edit").forEach(btn => {
        btn.addEventListener("click", () => startEdit(btn.dataset.id));
    });
}

function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

function deleteReminder(id) {
    reminders = reminders.filter(r => r.id !== id);
    localStorage.removeItem(`${FIRED_PREFIX}${id}`);
    saveReminders();
    statusBox.textContent = "Reminder deleted.";
}

function startEdit(id) {
    const r = reminders.find(x => x.id === id);
    if (!r) return;
    messageInput.value = r.message;
    dateInput.value = r.date || "";
    timeInput.value = r.time;
    recurringInput.checked = r.recurring !== false;
    priorityInput.value = r.priority || "medium";
    editingId = id;
    saveBtn.textContent = "Update Reminder";
    cancelBtn.style.display = "inline-block";
    statusBox.textContent = "";
}

function cancelEdit() {
    editingId = null;
    form.reset();
    dateInput.value = "";
    saveBtn.textContent = "Set Reminder";
    cancelBtn.style.display = "none";
    statusBox.textContent = "";
}

form.addEventListener("submit", e => {
    e.preventDefault();
    const message = messageInput.value.trim();
    const time = timeInput.value;
    if (!message || !time) {
        statusBox.textContent = "Both message and time are required.";
        return;
    }

    const reminder = {
        id: editingId || (self.crypto && self.crypto.randomUUID ? self.crypto.randomUUID() : Date.now().toString()),
        message,
        time,
        date: dateInput.value || "",
        recurring: recurringInput.checked,
        priority: priorityInput.value || "medium",
    };

    if (editingId) {
        reminders = reminders.map(r => (r.id === editingId ? reminder : r));
        editingId = null;
        saveBtn.textContent = "Set Reminder";
        cancelBtn.style.display = "none";
    } else {
        reminders.push(reminder);
    }

    saveReminders();
    form.reset();
    dateInput.value = "";
    statusBox.textContent = "Reminder saved.";
});

cancelBtn.addEventListener("click", cancelEdit);

stopBtn.addEventListener("click", () => {
    reminders = [];
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem("dailyReminder");
    localStorage.removeItem("lastReminderDay");
    for (const key of Object.keys(localStorage)) {
        if (key.startsWith(FIRED_PREFIX)) localStorage.removeItem(key);
    }
    render();
    statusBox.textContent = "All reminders stopped.";
});

function playSound() {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.5);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
    } catch { }
}

function notify(r) {
    playSound();
    if ("Notification" in window && Notification.permission === "granted") {
        new Notification("Reminder", { body: r.message });
    } else {
        alert(`Reminder: ${r.message}`);
    }
    statusBox.textContent = `Reminder: ${r.message}`;
}

function checkReminder() {
    const now = new Date();
    const today = now.toLocaleDateString();
    const todayISO = now.toISOString().slice(0, 10);
    let changed = false;

    for (const r of reminders) {
        const [hours, minutes] = r.time.split(":").map(Number);
        if (now.getHours() !== hours || now.getMinutes() !== minutes) continue;
        if (!r.recurring && r.date && r.date !== todayISO) continue;

        const key = `${FIRED_PREFIX}${r.id}:${today}`;
        if (localStorage.getItem(key)) continue;
        localStorage.setItem(key, "1");

        if (!r.recurring) {
            reminders = reminders.filter(x => x.id !== r.id);
            changed = true;
        }

        notify(r);
    }

    if (changed) saveReminders();
}

if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
}

setInterval(checkReminder, 15000);
checkReminder();