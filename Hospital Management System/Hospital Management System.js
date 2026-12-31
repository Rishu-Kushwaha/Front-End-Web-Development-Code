
"use strict";

/* =========================
   1. CONFIGURATION & HELPERS
========================= */

const $ = id => document.getElementById(id);

const DB_KEY = "medicore_hospital_enterprise_v1";

const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const dateOffset = days => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const money = value => "₹" + Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2
});

const uid = prefix => prefix + Date.now().toString().slice(-7) + Math.floor(Math.random() * 90 + 10);

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
}[char]));

const initials = name => String(name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map(x => x[0].toUpperCase())
    .join("");

const formatDate = value => {
    if (!value) return "—";
    const d = new Date(value + "T00:00:00");
    if (isNaN(d)) return value;
    return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const statusHTML = status => {
    const cls = String(status || "").toLowerCase().replace(/\s+/g, "-");
    return `<span class="status status-${escapeHTML(cls)}">${escapeHTML(status)}</span>`;
};

const emptyRow = (columns, message = "No records found") => `
<tr><td colspan="${columns}">
<div class="empty-state"><strong>${escapeHTML(message)}</strong>Try adding a new record or changing your search.</div>
</td></tr>`;

function toast(message, type = "success") {
    const container = $("toastContainer");
    if (!container) return;

    const box = document.createElement("div");
    box.className = "toast" + (type === "error" ? " error" : "");
    box.textContent = message;
    container.appendChild(box);

    setTimeout(() => box.remove(), 3000);
}

function saveDB() {
    try {
        localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch (error) {
        toast("Storage limit reached. Export a backup.", "error");
    }
}

function loadDB() {
    try {
        const stored = localStorage.getItem(DB_KEY);
        return stored ? JSON.parse(stored) : null;
    } catch (error) {
        return null;
    }
}

/* =========================
   2. EMPTY DATABASE
   No demo records
========================= */

function createInitialDB() {
    return {
        version: 1,

        hospital: {
            name: "",
            phone: "",
            email: "",
            address: ""
        },

        patients: [],
        doctors: [],
        appointments: [],
        departments: [],
        admissions: [],
        staff: [],
        bills: [],
        medicines: [],
        tests: []
    };
}

/* Load existing data or create an empty database */
let db = loadDB() || createInitialDB();

/* Ensure all collections exist */
[
    "patients",
    "doctors",
    "appointments",
    "departments",
    "admissions",
    "staff",
    "bills",
    "medicines",
    "tests"
].forEach(key => {
    if (!Array.isArray(db[key])) {
        db[key] = [];
    }
});

/* Ensure hospital settings exist */
if (!db.hospital || typeof db.hospital !== "object") {
    db.hospital = createInitialDB().hospital;
}

/*
IMPORTANT:
Do not call saveDB() here.
Data will be saved only when the user performs an action.
*/

/* =========================
   3. NAVIGATION
========================= */

const pageTitles = {
    dashboard: "Dashboard Overview",
    patients: "Patient Management",
    doctors: "Doctor Management",
    appointments: "Appointments",
    departments: "Departments",
    admissions: "Patient Admissions",
    staff: "Staff Management",
    billing: "Billing & Payments",
    pharmacy: "Pharmacy Inventory",
    laboratory: "Laboratory Management",
    reports: "Reports & Analytics",
    settings: "System Settings"
};

function navigate(page) {
    if (!pageTitles[page]) return;

    document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
    document.querySelectorAll(".nav-link").forEach(b => b.classList.remove("active"));

    const targetPage = $(page);
    if (!targetPage) return;

    targetPage.classList.add("active");

    const nav = document.querySelector(`.nav-link[data-page="${page}"]`);
    if (nav) nav.classList.add("active");

    $("pageTitle").textContent = pageTitles[page];
    $("breadcrumb").textContent = pageTitles[page];

    closeSidebar();
    renderPage(page);
}

document.querySelectorAll(".nav-link").forEach(button => {
    button.addEventListener("click", () => navigate(button.dataset.page));
});

document.addEventListener("click", event => {
    const link = event.target.closest("[data-page-link]");
    if (link) navigate(link.dataset.pageLink);
});

function openSidebar() {
    $("sidebar").classList.add("open");
    $("mobileOverlay").classList.add("show");
}

function closeSidebar() {
    $("sidebar").classList.remove("open");
    $("mobileOverlay").classList.remove("show");
}

$("menuBtn").addEventListener("click", openSidebar);
$("closeSidebar").addEventListener("click", closeSidebar);
$("mobileOverlay").addEventListener("click", closeSidebar);

/* =========================
   4. GENERAL UTILITIES
========================= */

function getPatient(id) {
    return db.patients.find(x => x.id === id);
}

function getDoctor(id) {
    return db.doctors.find(x => x.id === id);
}

function patientName(id) {
    return getPatient(id)?.name || "Unknown Patient";
}

function doctorName(id) {
    return getDoctor(id)?.name || "Unknown Doctor";
}

function personCell(name, subtitle = "") {
    return `
    <div class="person-cell">
        <div class="person-avatar">${escapeHTML(initials(name))}</div>
        <div>
            <strong>${escapeHTML(name)}</strong>
            <small>${escapeHTML(subtitle)}</small>
        </div>
    </div>`;
}

function miniStats(elementId, items) {
    $(elementId).innerHTML = items.map(item => `
        <div class="mini-card">
            <small>${escapeHTML(item.label)}</small>
            <h3>${escapeHTML(item.value)}</h3>
        </div>
    `).join("");
}

function deleteRecord(collection, id) {
    if (!confirm("Are you sure you want to delete this record?")) return;

    if (!Array.isArray(db[collection])) return;

    const record = db[collection].find(x => x.id === id);
    if (!record) return;

    db[collection] = db[collection].filter(x => x.id !== id);

    saveDB();
    renderAll();

    toast("Record deleted successfully.");
}

/* =========================
   5. DASHBOARD
========================= */

let overviewChart = null;
let appointmentChart = null;

function renderDashboard() {
    $("totalPatients").textContent = db.patients.length;
    $("totalDoctors").textContent = db.doctors.length;

    $("todayAppointments").textContent =
        db.appointments.filter(a => a.date === today()).length;

    const revenue = db.bills.reduce((sum, b) => sum + Number(b.paid || 0), 0);
    $("totalRevenue").textContent = money(revenue);

    $("patientNavCount").textContent = db.patients.length;

    renderRecentPatients();
    renderTodayAppointments();
    renderCharts();
}

function renderRecentPatients() {
    const rows = [...db.patients]
        .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
        .slice(0, 5);

    $("recentPatients").innerHTML = rows.length ? rows.map(p => `
        <tr>
            <td>${personCell(p.name, p.id)}</td>
            <td>${escapeHTML(p.gender)}</td>
            <td>${escapeHTML(p.phone)}</td>
            <td>${statusHTML(p.status)}</td>
        </tr>
    `).join("") : emptyRow(4);
}

function renderTodayAppointments() {
    const rows = db.appointments
        .filter(a => a.date === today())
        .sort((a, b) => a.time.localeCompare(b.time))
        .slice(0, 5);

    $("todayAppointmentList").innerHTML = rows.length ? rows.map(a => `
        <div class="appointment-item">
            <div class="appointment-time">${escapeHTML(a.time)}</div>
            <div>
                <strong>${escapeHTML(patientName(a.patientId))}</strong>
                <small>${escapeHTML(doctorName(a.doctorId))}</small>
            </div>
            ${statusHTML(a.status)}
        </div>
    `).join("") : `
        <div class="empty-state">
            <strong>No appointments today</strong>
            New appointments will appear here.
        </div>`;
}

function renderCharts() {
    if (typeof Chart === "undefined") return;

    const months = Number($("overviewFilter").value || 6);
    const labels = [];
    const values = [];

    for (let i = months - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(1);
        d.setMonth(d.getMonth() - i);

        labels.push(d.toLocaleDateString("en-IN", { month: "short" }));

        values.push(db.patients.filter(p => {
            if (!p.date) return false;

            const pd = new Date(p.date + "T00:00:00");

            return pd.getMonth() === d.getMonth() &&
                pd.getFullYear() === d.getFullYear();
        }).length);
    }

    const chartColors = {
        text: "#8995aa",
        grid: "#263247"
    };

    const ctx = $("overviewChart").getContext("2d");

    if (overviewChart) overviewChart.destroy();

    overviewChart = new Chart(ctx, {
        type: "line",
        data: {
            labels,
            datasets: [{
                label: "Patients",
                data: values,
                borderColor: "#8176ff",
                backgroundColor: "rgba(102,92,240,.13)",
                fill: true,
                tension: .4,
                borderWidth: 2,
                pointRadius: 3,
                pointBackgroundColor: "#9a91ff"
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: chartColors.text }
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0,
                        color: chartColors.text
                    },
                    grid: { color: chartColors.grid }
                }
            }
        }
    });

    const counts = ["Scheduled", "Completed", "Cancelled"].map(status =>
        db.appointments.filter(a => a.status === status).length
    );

    const ctx2 = $("appointmentChart").getContext("2d");

    if (appointmentChart) appointmentChart.destroy();

    appointmentChart = new Chart(ctx2, {
        type: "doughnut",
        data: {
            labels: ["Scheduled", "Completed", "Cancelled"],
            datasets: [{
                data: counts,
                backgroundColor: ["#f2a94b", "#22c58b", "#f06475"],
                borderColor: "#111827",
                borderWidth: 4,
                hoverOffset: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "73%",
            plugins: {
                legend: { display: false }
            }
        }
    });

    const colors = ["#f2a94b", "#22c58b", "#f06475"];

    $("appointmentLegend").innerHTML = ["Scheduled", "Completed", "Cancelled"].map((name, i) => `
        <div class="legend-item">
            <span class="legend-dot" style="background:${colors[i]}"></span>
            ${name} (${counts[i]})
        </div>
    `).join("");
}

$("overviewFilter").addEventListener("change", renderCharts);

/* =========================
   6. PATIENT MANAGEMENT
========================= */

function renderPatients() {
    const search = ($("patientSearch").value || "").toLowerCase();
    const filter = $("patientFilter").value;

    const rows = db.patients.filter(p => {
        const match = [p.id, p.name, p.phone, p.email].some(x =>
            String(x || "").toLowerCase().includes(search)
        );

        return match && (!filter || p.status === filter);
    });

    miniStats("patientStats", [
        { label: "Total Patients", value: db.patients.length },
        { label: "Active Patients", value: db.patients.filter(p => p.status === "Active").length },
        { label: "Discharged", value: db.patients.filter(p => p.status === "Discharged").length }
    ]);

    $("patientsTable").innerHTML = rows.length ? rows.map(p => `
        <tr>
            <td><strong>${escapeHTML(p.id)}</strong></td>
            <td>${personCell(p.name, p.email)}</td>
            <td>${escapeHTML(p.age)} / ${escapeHTML(p.gender)}</td>
            <td>${escapeHTML(p.phone)}</td>
            <td>${escapeHTML(p.blood)}</td>
            <td>${statusHTML(p.status)}</td>
            <td>
                <div class="row-actions">
                    <button class="action-btn" data-edit="patients" data-id="${escapeHTML(p.id)}">Edit</button>
                    <button class="action-btn delete" data-delete="patients" data-id="${escapeHTML(p.id)}">Delete</button>
                </div>
            </td>
        </tr>
    `).join("") : emptyRow(7);
}

/* =========================
   7. DOCTORS
========================= */

function renderDoctors() {
    const search = ($("doctorSearch").value || "").toLowerCase();
    const filter = $("doctorFilter").value;

    const departments = [...new Set(db.doctors.map(d => d.department).filter(Boolean))];

    $("doctorFilter").innerHTML =
        `<option value="">All Departments</option>` +
        departments.map(d => `<option value="${escapeHTML(d)}">${escapeHTML(d)}</option>`).join("");

    $("doctorFilter").value = filter;

    const rows = db.doctors.filter(d => {
        const match = [d.name, d.specialization, d.department, d.id]
            .some(x => String(x || "").toLowerCase().includes(search));

        return match && (!filter || d.department === filter);
    });

    $("doctorsGrid").innerHTML = rows.length ? rows.map(d => `
        <div class="doctor-card">
            <div class="doctor-top">
                <div class="doctor-avatar">${escapeHTML(initials(d.name))}</div>
                <div>
                    <h3>${escapeHTML(d.name)}</h3>
                    <p>${escapeHTML(d.specialization)}</p>
                </div>
            </div>
            <div class="doctor-details">
                <span>▦ ${escapeHTML(d.department)}</span>
                <span>◷ ${escapeHTML(d.experience)} years experience</span>
                <span>☎ ${escapeHTML(d.phone)}</span>
                <span>✉ ${escapeHTML(d.email)}</span>
            </div>
            <div class="doctor-footer">
                ${statusHTML(d.status)}
                <div class="row-actions">
                    <button class="action-btn" data-edit="doctors" data-id="${escapeHTML(d.id)}">Edit</button>
                    <button class="action-btn delete" data-delete="doctors" data-id="${escapeHTML(d.id)}">Delete</button>
                </div>
            </div>
        </div>
    `).join("") : `
        <div class="empty-state">
            <strong>No doctors found</strong>
            Add a doctor to get started.
        </div>`;
}

/* =========================
   8. APPOINTMENTS
========================= */

function renderAppointments() {
    const search = ($("appointmentSearch").value || "").toLowerCase();
    const date = $("appointmentDateFilter").value;
    const filter = $("appointmentFilter").value;

    const rows = db.appointments.filter(a => {
        const patient = patientName(a.patientId).toLowerCase();
        const doctor = doctorName(a.doctorId).toLowerCase();

        return (
            (patient.includes(search) || doctor.includes(search) || a.id.toLowerCase().includes(search)) &&
            (!date || a.date === date) &&
            (!filter || a.status === filter)
        );
    }).sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

    miniStats("appointmentStats", [
        { label: "Total Appointments", value: db.appointments.length },
        { label: "Scheduled", value: db.appointments.filter(a => a.status === "Scheduled").length },
        { label: "Completed", value: db.appointments.filter(a => a.status === "Completed").length }
    ]);

    $("appointmentsTable").innerHTML = rows.length ? rows.map(a => `
        <tr>
            <td>${escapeHTML(a.id)}</td>
            <td>${personCell(patientName(a.patientId), a.patientId)}</td>
            <td>${escapeHTML(doctorName(a.doctorId))}</td>
            <td>${formatDate(a.date)}</td>
            <td>${escapeHTML(a.time)}</td>
            <td>${statusHTML(a.status)}</td>
            <td>
                <div class="row-actions">
                    <button class="action-btn" data-edit="appointments" data-id="${escapeHTML(a.id)}">Edit</button>
                    <button class="action-btn delete" data-delete="appointments" data-id="${escapeHTML(a.id)}">Delete</button>
                </div>
            </td>
        </tr>
    `).join("") : emptyRow(7);
}

/* =========================
   9. DEPARTMENTS
========================= */

function renderDepartments() {
    $("departmentsGrid").innerHTML = db.departments.length ?
        db.departments.map(d => {
            const count = db.doctors.filter(doc => doc.department === d.name).length;

            return `
            <div class="department-card">
                <div class="department-icon">${escapeHTML(d.icon || "✚")}</div>
                <h3>${escapeHTML(d.name)}</h3>
                <p>${escapeHTML(d.description)}</p>
                <div class="dept-count">${count} Doctors</div>
                <div class="row-actions" style="margin-top:13px">
                    <button class="action-btn" data-edit="departments" data-id="${escapeHTML(d.id)}">Edit</button>
                    <button class="action-btn delete" data-delete="departments" data-id="${escapeHTML(d.id)}">Delete</button>
                </div>
            </div>`;
        }).join("") :
        `<div class="empty-state"><strong>No departments found</strong>Add your first department.</div>`;
}

/* =========================
   10. ADMISSIONS
========================= */

function renderAdmissions() {
    const search = ($("admissionSearch").value || "").toLowerCase();
    const filter = $("admissionFilter").value;

    const rows = db.admissions.filter(a =>
        (patientName(a.patientId).toLowerCase().includes(search) || a.id.toLowerCase().includes(search)) &&
        (!filter || a.status === filter)
    );

    $("admissionsTable").innerHTML = rows.length ? rows.map(a => `
        <tr>
            <td>${escapeHTML(a.id)}</td>
            <td>${personCell(patientName(a.patientId), a.patientId)}</td>
            <td>${escapeHTML(a.room)}</td>
            <td>${formatDate(a.date)}</td>
            <td>${formatDate(a.discharge)}</td>
            <td>${statusHTML(a.status)}</td>
            <td>
                <div class="row-actions">
                    ${a.status === "Admitted" ? `<button class="action-btn" data-discharge="${escapeHTML(a.id)}">Discharge</button>` : ""}
                    <button class="action-btn delete" data-delete="admissions" data-id="${escapeHTML(a.id)}">Delete</button>
                </div>
            </td>
        </tr>
    `).join("") : emptyRow(7);
}

/* =========================
   11. STAFF
========================= */

function renderStaff() {
    const search = ($("staffSearch").value || "").toLowerCase();

    const rows = db.staff.filter(s =>
        [s.name, s.id, s.role, s.department, s.phone].some(v =>
            String(v || "").toLowerCase().includes(search)
        )
    );

    $("staffTable").innerHTML = rows.length ? rows.map(s => `
        <tr>
            <td>${escapeHTML(s.id)}</td>
            <td>${personCell(s.name, s.id)}</td>
            <td>${escapeHTML(s.role)}</td>
            <td>${escapeHTML(s.department)}</td>
            <td>${escapeHTML(s.phone)}</td>
            <td>${statusHTML(s.status)}</td>
            <td>
                <div class="row-actions">
                    <button class="action-btn" data-edit="staff" data-id="${escapeHTML(s.id)}">Edit</button>
                    <button class="action-btn delete" data-delete="staff" data-id="${escapeHTML(s.id)}">Delete</button>
                </div>
            </td>
        </tr>
    `).join("") : emptyRow(7);
}

/* =========================
   12. BILLING
========================= */

function getBillBalance(bill) {
    return Math.max(0, Number(bill.amount) - Number(bill.paid));
}

function updateBillStatus(bill) {
    if (Number(bill.paid) >= Number(bill.amount)) bill.status = "Paid";
    else if (Number(bill.paid) > 0) bill.status = "Partial";
    else bill.status = "Pending";
}

function renderBilling() {
    const search = ($("billSearch").value || "").toLowerCase();
    const filter = $("billFilter").value;

    const rows = db.bills.filter(b =>
        (b.id.toLowerCase().includes(search) ||
            patientName(b.patientId).toLowerCase().includes(search)) &&
        (!filter || b.status === filter)
    );

    const total = db.bills.reduce((s, b) => s + Number(b.amount || 0), 0);
    const paid = db.bills.reduce((s, b) => s + Number(b.paid || 0), 0);
    const pending = db.bills.reduce((s, b) => s + getBillBalance(b), 0);

    miniStats("billingStats", [
        { label: "Total Invoiced", value: money(total) },
        { label: "Collected", value: money(paid) },
        { label: "Outstanding", value: money(pending) }
    ]);

    $("billingTable").innerHTML = rows.length ? rows.map(b => `
        <tr>
            <td><strong>${escapeHTML(b.id)}</strong></td>
            <td>${personCell(patientName(b.patientId), b.patientId)}</td>
            <td>${formatDate(b.date)}</td>
            <td>${money(b.amount)}</td>
            <td>${money(b.paid)}</td>
            <td>${money(getBillBalance(b))}</td>
            <td>${statusHTML(b.status)}</td>
            <td>
                <div class="row-actions">
                    <button class="action-btn" data-view-bill="${escapeHTML(b.id)}">Print</button>
                    ${b.status !== "Paid" ? `<button class="action-btn" data-pay="${escapeHTML(b.id)}">Pay</button>` : ""}
                    <button class="action-btn delete" data-delete="bills" data-id="${escapeHTML(b.id)}">Delete</button>
                </div>
            </td>
        </tr>
    `).join("") : emptyRow(8);
}

/* =========================
   13. PHARMACY
========================= */

function renderPharmacy() {
    const search = ($("medicineSearch").value || "").toLowerCase();

    const rows = db.medicines.filter(m =>
        [m.name, m.id, m.category].some(v => String(v || "").toLowerCase().includes(search))
    );

    const low = db.medicines.filter(m => Number(m.stock) < 20).length;
    const totalStock = db.medicines.reduce((s, m) => s + Number(m.stock || 0), 0);

    miniStats("pharmacyStats", [
        { label: "Medicine Types", value: db.medicines.length },
        { label: "Total Units", value: totalStock },
        { label: "Low Stock Items", value: low }
    ]);

    $("pharmacyTable").innerHTML = rows.length ? rows.map(m => {
        const expired = m.expiry && m.expiry < today();
        const status = expired ? "Expired" : Number(m.stock) < 20 ? "Low Stock" : "In Stock";

        return `
        <tr>
            <td>${escapeHTML(m.id)}</td>
            <td>${escapeHTML(m.name)}</td>
            <td>${escapeHTML(m.category)}</td>
            <td>${escapeHTML(m.stock)}</td>
            <td>${money(m.price)}</td>
            <td>${formatDate(m.expiry)}</td>
            <td>${statusHTML(status)}</td>
            <td>
                <div class="row-actions">
                    <button class="action-btn" data-edit="medicines" data-id="${escapeHTML(m.id)}">Edit</button>
                    <button class="action-btn delete" data-delete="medicines" data-id="${escapeHTML(m.id)}">Delete</button>
                </div>
            </td>
        </tr>`;
    }).join("") : emptyRow(8);
}

/* =========================
   14. LABORATORY
========================= */

function renderLaboratory() {
    const search = ($("testSearch").value || "").toLowerCase();
    const filter = $("testFilter").value;

    const rows = db.tests.filter(t =>
        (String(t.name || "").toLowerCase().includes(search) ||
            String(t.id || "").toLowerCase().includes(search) ||
            patientName(t.patientId).toLowerCase().includes(search)) &&
        (!filter || t.status === filter)
    );

    $("laboratoryTable").innerHTML = rows.length ? rows.map(t => `
        <tr>
            <td>${escapeHTML(t.id)}</td>
            <td>${personCell(patientName(t.patientId), t.patientId)}</td>
            <td>${escapeHTML(t.name)}</td>
            <td>${formatDate(t.date)}</td>
            <td>${escapeHTML(t.result)}</td>
            <td>${statusHTML(t.status)}</td>
            <td>
                <div class="row-actions">
                    <button class="action-btn" data-edit="tests" data-id="${escapeHTML(t.id)}">Edit</button>
                    <button class="action-btn delete" data-delete="tests" data-id="${escapeHTML(t.id)}">Delete</button>
                </div>
            </td>
        </tr>
    `).join("") : emptyRow(7);
}

/* =========================
   15. REPORTS
========================= */

function renderReports() {
    const revenue = db.bills.reduce((s, b) => s + Number(b.paid || 0), 0);
    const total = db.bills.reduce((s, b) => s + Number(b.amount || 0), 0);

    $("reportPatients").textContent = db.patients.length;
    $("reportDoctors").textContent = db.doctors.length;
    $("reportInvoices").textContent = db.bills.length;
    $("reportRevenue").textContent = money(revenue);

    const data = [
        ["Registered Patients", db.patients.length],
        ["Active Patients", db.patients.filter(p => p.status === "Active").length],
        ["Total Doctors", db.doctors.length],
        ["Hospital Departments", db.departments.length],
        ["Appointments", db.appointments.length],
        ["Completed Appointments", db.appointments.filter(a => a.status === "Completed").length],
        ["Total Admissions", db.admissions.length],
        ["Current Admissions", db.admissions.filter(a => a.status === "Admitted").length],
        ["Total Invoice Amount", money(total)],
        ["Collected Payments", money(revenue)],
        ["Outstanding Payments", money(Math.max(0, total - revenue))],
        ["Medicine Inventory Value", money(db.medicines.reduce((s, m) => s + Number(m.stock || 0) * Number(m.price || 0), 0))]
    ];

    $("reportSummary").innerHTML = data.map(([label, value]) => `
        <div class="report-row">
            <span>${escapeHTML(label)}</span>
            <strong>${escapeHTML(value)}</strong>
        </div>
    `).join("");
}

/* =========================
   16. SETTINGS
========================= */

function renderSettings() {
    $("hospitalName").value = db.hospital.name || "";
    $("hospitalPhone").value = db.hospital.phone || "";
    $("hospitalEmail").value = db.hospital.email || "";
    $("hospitalAddress").value = db.hospital.address || "";
}

/* =========================
   17. RENDER CONTROLLER
========================= */

function renderPage(page) {
    const renderers = {
        dashboard: renderDashboard,
        patients: renderPatients,
        doctors: renderDoctors,
        appointments: renderAppointments,
        departments: renderDepartments,
        admissions: renderAdmissions,
        staff: renderStaff,
        billing: renderBilling,
        pharmacy: renderPharmacy,
        laboratory: renderLaboratory,
        reports: renderReports,
        settings: renderSettings
    };

    if (renderers[page]) renderers[page]();
}

function renderAll() {
    document.querySelectorAll(".page.active").forEach(page => {
        renderPage(page.id);
    });

    $("patientNavCount").textContent = db.patients.length;
}

/* =========================
   18. MODAL FORM ENGINE
========================= */

const field = (name, label, type = "text", options = null, extra = {}) => ({
    name,
    label,
    type,
    options,
    ...extra
});

const schemas = {
    patients: [
        field("name", "Patient Full Name", "text", null, { required: true }),
        field("age", "Age", "number", null, { required: true, min: 0, max: 120 }),
        field("gender", "Gender", "select", ["Male", "Female", "Other"]),
        field("phone", "Phone Number", "tel", null, { required: true }),
        field("email", "Email Address", "email"),
        field("blood", "Blood Group", "select", ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]),
        field("address", "Address", "text", null, { full: true }),
        field("status", "Patient Status", "select", ["Active", "Discharged"]),
        field("date", "Registration Date", "date", null, { default: today() })
    ],

    doctors: [
        field("name", "Doctor Name", "text", null, { required: true }),
        field("specialization", "Specialization", "text", null, { required: true }),
        field("department", "Department", "select", null, { required: true }),
        field("phone", "Phone Number", "tel", null, { required: true }),
        field("email", "Email", "email"),
        field("experience", "Experience (Years)", "number", null, { min: 0 }),
        field("status", "Status", "select", ["Active", "Inactive"])
    ],

    appointments: [
        field("patientId", "Select Patient", "select", null, { required: true }),
        field("doctorId", "Select Doctor", "select", null, { required: true }),
        field("date", "Appointment Date", "date", null, { required: true, default: today() }),
        field("time", "Appointment Time", "time", null, { required: true }),
        field("reason", "Reason for Visit", "text", null, { full: true }),
        field("status", "Appointment Status", "select", ["Scheduled", "Completed", "Cancelled"])
    ],

    departments: [
        field("name", "Department Name", "text", null, { required: true }),
        field("icon", "Department Icon", "text"),
        field("description", "Description", "text", null, { full: true })
    ],

    admissions: [
        field("patientId", "Select Patient", "select", null, { required: true }),
        field("room", "Room / Bed Number", "text", null, { required: true }),
        field("date", "Admission Date", "date", null, { required: true, default: today() }),
        field("discharge", "Discharge Date", "date"),
        field("status", "Admission Status", "select", ["Admitted", "Discharged"])
    ],

    staff: [
        field("name", "Employee Name", "text", null, { required: true }),
        field("role", "Role", "select", ["Nurse", "Receptionist", "Lab Technician", "Pharmacist", "Accountant", "Technician", "Other"]),
        field("department", "Department", "text"),
        field("phone", "Phone Number", "tel"),
        field("status", "Status", "select", ["Active", "Inactive"])
    ],

    medicines: [
        field("name", "Medicine Name", "text", null, { required: true }),
        field("category", "Category", "select", ["Tablet", "Capsule", "Syrup", "Injection", "Liquid", "Supplement", "Medical Supply", "Other"]),
        field("stock", "Stock Quantity", "number", null, { required: true, min: 0 }),
        field("price", "Unit Price (₹)", "number", null, { required: true, min: 0, step: "0.01" }),
        field("expiry", "Expiry Date", "date", null, { required: true })
    ],

    tests: [
        field("patientId", "Select Patient", "select", null, { required: true }),
        field("name", "Test Name", "text", null, { required: true }),
        field("date", "Test Date", "date", null, { required: true, default: today() }),
        field("result", "Result / Note", "text", null, { full: true }),
        field("status", "Test Status", "select", ["Pending", "Completed"])
    ],

    bills: [
        field("patientId", "Select Patient", "select", null, { required: true }),
        field("date", "Invoice Date", "date", null, { required: true, default: today() }),
        field("items", "Services / Items", "textarea", null, {
            required: true,
            full: true,
            placeholder: "Consultation,800\nDiagnostic Test,1200"
        }),
        field("discount", "Discount (₹)", "number", null, { min: 0, default: 0 }),
        field("tax", "Tax (%)", "number", null, { min: 0, max: 100, default: 0 }),
        field("paid", "Amount Paid (₹)", "number", null, { min: 0, default: 0 })
    ]
};

let modalCollection = "";
let editingId = null;

function getOptions(name) {
    if (name === "patientId") {
        return db.patients.map(p => ({
            value: p.id,
            label: p.name + " (" + p.id + ")"
        }));
    }

    if (name === "doctorId") {
        return db.doctors.filter(d => d.status === "Active")
            .map(d => ({
                value: d.id,
                label: d.name + " - " + d.department
            }));
    }

    if (name === "department") {
        return db.departments.map(d => ({
            value: d.name,
            label: d.name
        }));
    }

    return [];
}

function openModal(collection, id = null) {
    const schema = schemas[collection];
    if (!schema) return;

    modalCollection = collection;
    editingId = id;

    const record = id ? db[collection].find(x => x.id === id) : {};

    if (id && !record) {
        toast("Record not found.", "error");
        return;
    }

    const titles = {
        patients: "Patient",
        doctors: "Doctor",
        appointments: "Appointment",
        departments: "Department",
        admissions: "Admission",
        staff: "Staff Member",
        medicines: "Medicine",
        tests: "Laboratory Test",
        bills: "Invoice"
    };

    $("modalTitle").textContent = (id ? "Edit " : "Add ") + titles[collection];

    $("modalSubtitle").textContent = id
        ? "Update the existing record details."
        : "Fill in the details to create a new record.";

    $("modalBody").innerHTML = schema.map(f => {
        let value = record[f.name] ?? f.default ?? "";

        if (collection === "bills" && f.name === "items" && record.items) {
            value = record.items.map(i => `${i.name},${i.price},${i.qty}`).join("\n");
        }

        if (f.type === "select") {
            const opts = f.options
                ? f.options.map(o => ({ value: o, label: o }))
                : getOptions(f.name);

            return `
            <div class="field ${f.full ? "full" : ""}">
                <label for="modal_${f.name}">${escapeHTML(f.label)}</label>
                <select id="modal_${f.name}" name="${f.name}" ${f.required ? "required" : ""}>
                    <option value="">Select ${escapeHTML(f.label)}</option>
                    ${opts.map(o => `
                        <option value="${escapeHTML(o.value)}" ${String(value) === String(o.value) ? "selected" : ""}>
                            ${escapeHTML(o.label)}
                        </option>
                    `).join("")}
                </select>
            </div>`;
        }

        const tag = f.type === "textarea" ? "textarea" : "input";

        return `
        <div class="field ${f.full ? "full" : ""}">
            <label for="modal_${f.name}">${escapeHTML(f.label)}</label>
            ${tag === "textarea"
                ? `<textarea id="modal_${f.name}" name="${f.name}" rows="4" ${f.required ? "required" : ""} placeholder="${escapeHTML(f.placeholder || "")}">${escapeHTML(value)}</textarea>`
                : `<input id="modal_${f.name}" name="${f.name}" type="${f.type}" value="${escapeHTML(value)}" ${f.required ? "required" : ""} ${f.min !== undefined ? `min="${f.min}"` : ""} ${f.max !== undefined ? `max="${f.max}"` : ""} ${f.step ? `step="${f.step}"` : ""} placeholder="${escapeHTML(f.placeholder || "")}">`
            }
        </div>`;
    }).join("");

    $("modalOverlay").classList.add("show");
    document.body.style.overflow = "hidden";
    $("modalBody").querySelector("input,select,textarea")?.focus();
}

function closeModal() {
    $("modalOverlay").classList.remove("show");
    document.body.style.overflow = "";
    $("recordForm").reset();

    modalCollection = "";
    editingId = null;
}

$("modalClose").addEventListener("click", closeModal);
$("cancelModal").addEventListener("click", closeModal);

$("modalOverlay").addEventListener("click", e => {
    if (e.target === $("modalOverlay")) closeModal();
});

document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeModal();
});

/* =========================
   19. FORM SUBMISSION
========================= */

$("recordForm").addEventListener("submit", e => {
    e.preventDefault();

    if (!modalCollection) return;

    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());

    for (const [key, value] of Object.entries(data)) {
        if (
            value.trim() === "" &&
            !["discharge", "email", "address", "result", "icon", "reason"].includes(key)
        ) {
            if (key === "items") {
                toast("Please enter at least one invoice item.", "error");
                return;
            }
        }
    }

    const collection = modalCollection;
    const old = editingId
        ? db[collection].find(x => x.id === editingId)
        : null;

    if (collection === "patients") {
        if (!/^[0-9+\-\s]{7,16}$/.test(data.phone)) {
            toast("Enter a valid phone number.", "error");
            return;
        }

        data.age = Number(data.age);
    }

    if (collection === "doctors") {
        data.experience = Number(data.experience || 0);
    }

    if (collection === "appointments") {
        const conflict = db.appointments.find(a =>
            a.id !== editingId &&
            a.doctorId === data.doctorId &&
            a.date === data.date &&
            a.time === data.time &&
            a.status !== "Cancelled" &&
            data.status !== "Cancelled"
        );

        if (conflict) {
            toast("This doctor already has an appointment at that time.", "error");
            return;
        }
    }

    if (collection === "admissions") {
        if (data.status === "Discharged" && !data.discharge) {
            data.discharge = today();
        }
    }

    if (collection === "medicines") {
        data.stock = Number(data.stock);
        data.price = Number(data.price);
    }

    if (collection === "bills") {
        const items = data.items.split("\n")
            .map(line => {
                const parts = line.split(",");

                return {
                    name: parts[0]?.trim(),
                    price: Number(parts[1]),
                    qty: Number(parts[2] || 1)
                };
            })
            .filter(item =>
                item.name &&
                Number.isFinite(item.price) &&
                item.price >= 0 &&
                Number.isFinite(item.qty) &&
                item.qty > 0
            );

        if (!items.length) {
            toast("Enter valid items as: Name,Price,Quantity", "error");
            return;
        }

        const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
        const discount = Number(data.discount || 0);
        const taxRate = Number(data.tax || 0);

        if (discount > subtotal) {
            toast("Discount cannot exceed subtotal.", "error");
            return;
        }

        const amount = Math.round(
            (subtotal - discount) * (1 + taxRate / 100) * 100
        ) / 100;

        const paid = Number(data.paid || 0);

        if (paid > amount) {
            toast("Paid amount cannot exceed invoice total.", "error");
            return;
        }

        data.items = items;
        data.subtotal = subtotal;
        data.discount = discount;
        data.tax = taxRate;
        data.amount = amount;
        data.paid = paid;

        updateBillStatus(data);
    }

    if (collection === "appointments" && !getPatient(data.patientId)) {
        toast("Please select a valid patient.", "error");
        return;
    }

    if (collection === "appointments" && !getDoctor(data.doctorId)) {
        toast("Please select an active doctor.", "error");
        return;
    }

    if (collection === "tests" && !getPatient(data.patientId)) {
        toast("Please select a valid patient.", "error");
        return;
    }

    if (collection === "admissions" && !getPatient(data.patientId)) {
        toast("Please select a valid patient.", "error");
        return;
    }

    if (collection === "bills" && !getPatient(data.patientId)) {
        toast("Please select a valid patient.", "error");
        return;
    }

    if (collection === "departments") {
        const duplicate = db.departments.some(d =>
            d.id !== editingId &&
            d.name.toLowerCase() === data.name.toLowerCase()
        );

        if (duplicate) {
            toast("Department already exists.", "error");
            return;
        }
    }

    if (old) {
        Object.assign(old, data);
    } else {
        const prefixes = {
            patients: "PAT",
            doctors: "DOC",
            appointments: "APT",
            departments: "DEP",
            admissions: "ADM",
            staff: "STF",
            bills: "INV",
            medicines: "MED",
            tests: "LAB"
        };

        data.id = uid(prefixes[collection]);
        db[collection].unshift(data);
    }

    saveDB();
    closeModal();
    renderAll();

    toast(old ? "Record updated successfully." : "New record added successfully.");
});

/* =========================
   20. QUICK ACTIONS
========================= */

const actionMap = {
    "add-patient": "patients",
    "add-doctor": "doctors",
    "add-appointment": "appointments",
    "add-department": "departments",
    "add-admission": "admissions",
    "add-staff": "staff",
    "add-bill": "bills",
    "add-medicine": "medicines",
    "add-test": "tests"
};

document.addEventListener("click", e => {
    const button = e.target.closest("[data-action]");
    if (!button) return;

    const collection = actionMap[button.dataset.action];
    if (collection) openModal(collection);
});

/* =========================
   21. TABLE ACTIONS
========================= */

document.addEventListener("click", e => {
    const edit = e.target.closest("[data-edit]");

    if (edit) {
        openModal(edit.dataset.edit, edit.dataset.id);
        return;
    }

    const del = e.target.closest("[data-delete]");

    if (del) {
        deleteRecord(del.dataset.delete, del.dataset.id);
        return;
    }

    const discharge = e.target.closest("[data-discharge]");

    if (discharge) {
        const admission = db.admissions.find(a => a.id === discharge.dataset.discharge);
        if (!admission) return;

        if (confirm("Confirm patient discharge?")) {
            admission.status = "Discharged";
            admission.discharge = today();

            saveDB();
            renderAll();

            toast("Patient discharged successfully.");
        }

        return;
    }

    const pay = e.target.closest("[data-pay]");

    if (pay) {
        const bill = db.bills.find(b => b.id === pay.dataset.pay);
        if (!bill) return;

        const balance = getBillBalance(bill);
        const input = prompt(`Outstanding balance: ${money(balance)}\nEnter payment amount:`);

        if (input === null) return;

        const amount = Number(input);

        if (!Number.isFinite(amount) || amount <= 0 || amount > balance) {
            toast("Enter a valid payment amount.", "error");
            return;
        }

        bill.paid = Number(bill.paid) + amount;

        updateBillStatus(bill);
        saveDB();
        renderAll();

        toast("Payment recorded successfully.");
        return;
    }

    const print = e.target.closest("[data-view-bill]");

    if (print) {
        printBill(print.dataset.viewBill);
    }
});

/* =========================
   22. INVOICE PRINT
========================= */

function printBill(id) {
    const bill = db.bills.find(b => b.id === id);
    if (!bill) return;

    const patient = getPatient(bill.patientId);
    const hospital = db.hospital;

    const itemRows = bill.items.map(item => `
        <tr>
            <td>${escapeHTML(item.name)}</td>
            <td>${item.qty}</td>
            <td>₹${item.price}</td>
            <td>₹${item.qty * item.price}</td>
        </tr>
    `).join("");

    const popup = window.open("", "_blank", "width=750,height=750");

    if (!popup) {
        toast("Please allow popups to print invoices.", "error");
        return;
    }

    popup.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
        <title>Invoice ${escapeHTML(bill.id)}</title>
        <style>
            body{font-family:Arial,sans-serif;padding:35px;color:#202b3c}
            h1{color:#5145ce;margin-bottom:5px}
            .muted{color:#777;font-size:13px}
            .line{border-top:2px solid #5145ce;margin:22px 0}
            .info{display:flex;justify-content:space-between;gap:20px}
            table{width:100%;border-collapse:collapse;margin-top:30px}
            th,td{padding:12px;border-bottom:1px solid #ddd;text-align:left}
            th{background:#f1f0ff}
            .total{margin-left:auto;width:260px;margin-top:20px}
            .total div{display:flex;justify-content:space-between;padding:7px}
            .grand{font-size:19px;font-weight:bold;border-top:2px solid #333}
            .stamp{margin-top:35px;color:#19875d;font-weight:bold}
            @media print{button{display:none}}
        </style>
    </head>
    <body>
        <h1>${escapeHTML(hospital.name)}</h1>
        <p class="muted">${escapeHTML(hospital.address)} | ${escapeHTML(hospital.phone)}</p>
        <div class="line"></div>
        <h2>INVOICE</h2>
        <div class="info">
            <div>
                <strong>Bill To</strong>
                <p>${escapeHTML(patient?.name || "Unknown")}</p>
                <p>${escapeHTML(patient?.phone || "")}</p>
            </div>
            <div>
                <strong>Invoice ID:</strong> ${escapeHTML(bill.id)}
                <p>Date: ${formatDate(bill.date)}</p>
            </div>
        </div>
        <table>
            <thead>
                <tr><th>Service</th><th>Qty</th><th>Rate</th><th>Total</th></tr>
            </thead>
            <tbody>${itemRows}</tbody>
        </table>
        <div class="total">
            <div><span>Subtotal</span><strong>${money(bill.subtotal)}</strong></div>
            <div><span>Discount</span><strong>${money(bill.discount)}</strong></div>
            <div><span>Tax</span><strong>${bill.tax}%</strong></div>
            <div class="grand"><span>Total</span><strong>${money(bill.amount)}</strong></div>
            <div><span>Paid</span><strong>${money(bill.paid)}</strong></div>
            <div><span>Balance</span><strong>${money(getBillBalance(bill))}</strong></div>
        </div>
        <p class="stamp">Payment Status: ${escapeHTML(bill.status)}</p>
        <p class="muted">This is a computer-generated invoice.</p>
        <button onclick="window.print()">Print Invoice</button>
    </body>
    </html>
    `);

    popup.document.close();
}

/* =========================
   23. SEARCH AND FILTERS
========================= */

const searchBindings = [
    ["patientSearch", renderPatients],
    ["patientFilter", renderPatients],
    ["doctorSearch", renderDoctors],
    ["doctorFilter", renderDoctors],
    ["appointmentSearch", renderAppointments],
    ["appointmentDateFilter", renderAppointments],
    ["appointmentFilter", renderAppointments],
    ["admissionSearch", renderAdmissions],
    ["admissionFilter", renderAdmissions],
    ["staffSearch", renderStaff],
    ["billSearch", renderBilling],
    ["billFilter", renderBilling],
    ["medicineSearch", renderPharmacy],
    ["testSearch", renderLaboratory],
    ["testFilter", renderLaboratory]
];

searchBindings.forEach(([id, fn]) => {
    $(id).addEventListener("input", fn);
    $(id).addEventListener("change", fn);
});

/* =========================
   24. CSV EXPORT
========================= */

function exportCSV(filename, rows) {
    if (!rows.length) {
        toast("No records available to export.", "error");
        return;
    }

    const keys = [...new Set(rows.flatMap(row => Object.keys(row)))];

    const csv = [
        keys.map(k => `"${String(k).replace(/"/g, '""')}"`).join(","),
        ...rows.map(row => keys.map(k => {
            let value = row[k];

            if (value === null || value === undefined) value = "";
            if (typeof value === "object") value = JSON.stringify(value);

            return `"${String(value).replace(/"/g, '""')}"`;
        }).join(","))
    ].join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = filename;
    a.click();

    URL.revokeObjectURL(url);

    toast("CSV exported successfully.");
}

$("exportPatients").addEventListener("click", () => {
    exportCSV("patients.csv", db.patients);
});

$("exportBills").addEventListener("click", () => {
    exportCSV("billing.csv", db.bills.map(b => ({
        ...b,
        patient: patientName(b.patientId),
        balance: getBillBalance(b)
    })));
});

$("exportMedicines").addEventListener("click", () => {
    exportCSV("pharmacy.csv", db.medicines);
});

/* =========================
   25. BACKUP AND RESTORE
========================= */

$("backupBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], {
        type: "application/json"
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = "medicore-backup.json";
    a.click();

    URL.revokeObjectURL(url);

    toast("Backup downloaded successfully.");
});

$("importBtn").addEventListener("click", () => {
    $("importFile").click();
});

$("importFile").addEventListener("change", async e => {
    const file = e.target.files[0];
    if (!file) return;

    try {
        const imported = JSON.parse(await file.text());

        const collections = [
            "patients",
            "doctors",
            "appointments",
            "departments",
            "admissions",
            "staff",
            "bills",
            "medicines",
            "tests"
        ];

        if (
            !imported ||
            !imported.hospital ||
            !collections.every(key => Array.isArray(imported[key]))
        ) {
            throw new Error("Invalid backup structure");
        }

        const valid = collections.every(key =>
            imported[key].every(record =>
                record && typeof record.id === "string"
            )
        );

        if (!valid) {
            throw new Error("Invalid record structure");
        }

        if (!confirm("Importing will replace current application data. Continue?")) {
            e.target.value = "";
            return;
        }

        db = imported;

        saveDB();
        renderAll();
        renderSettings();

        toast("Backup restored successfully.");

    } catch (error) {
        toast("Invalid backup file.", "error");
    }

    e.target.value = "";
});

/* =========================
   26. RESET APPLICATION
   Clear all data permanently
========================= */

$("resetBtn").addEventListener("click", () => {
    const confirmed = confirm(
        "Are you sure? This will permanently delete all hospital records and settings."
    );

    if (!confirmed) return;

    /* Create a completely empty database */
    db = createInitialDB();

    /* Remove the previously saved database */
    localStorage.removeItem(DB_KEY);

    /* Refresh all visible sections */
    renderAll();
    renderSettings();

    toast("All application data has been cleared.");
});

/* =========================
   27. HOSPITAL PROFILE
========================= */

$("hospitalForm").addEventListener("submit", e => {
    e.preventDefault();

    db.hospital = {
        name: $("hospitalName").value.trim(),
        phone: $("hospitalPhone").value.trim(),
        email: $("hospitalEmail").value.trim(),
        address: $("hospitalAddress").value.trim()
    };

    saveDB();

    toast("Hospital profile updated.");
});

/* =========================
   28. PRINT REPORT
========================= */

$("printReport").addEventListener("click", () => {
    const content = $("reportSummary").innerHTML;

    const popup = window.open("", "_blank", "width=800,height=700");

    if (!popup) {
        toast("Please allow popups to print.", "error");
        return;
    }

    popup.document.write(`
        <html>
        <head>
            <title>Hospital Report</title>
            <style>
                body{font-family:Arial;padding:35px;color:#222}
                h1{color:#5145ce}
                .report-row{
                    display:flex;
                    justify-content:space-between;
                    padding:14px;
                    border-bottom:1px solid #ddd
                }
            </style>
        </head>
        <body>
            <h1>${escapeHTML(db.hospital.name)}</h1>
            <h2>Hospital Performance Report</h2>
            <p>Generated: ${new Date().toLocaleString("en-IN")}</p>
            ${content}
            <script>window.onload=()=>window.print();<\/script>
        </body>
        </html>
    `);

    popup.document.close();
});

/* =========================
   29. HEADER ACTIONS
========================= */

$("fullscreenBtn").addEventListener("click", async () => {
    try {
        if (!document.fullscreenElement) {
            await document.documentElement.requestFullscreen();
        } else {
            await document.exitFullscreen();
        }
    } catch (error) {
        toast("Fullscreen is not supported here.", "error");
    }
});

$("notificationBtn").addEventListener("click", () => {
    const low = db.medicines.filter(m => Number(m.stock) < 20).length;
    const pending = db.tests.filter(t => t.status === "Pending").length;
    const unpaid = db.bills.filter(b => b.status !== "Paid").length;

    toast(`Alerts: ${low} low-stock, ${pending} pending tests, ${unpaid} unpaid invoices.`);
});

$("supportBtn").addEventListener("click", () => {
    toast("Support: Contact your system administrator.");
});

/* =========================
   30. DATE AND CLOCK
========================= */

function updateDate() {
    $("currentDate").textContent = new Date().toLocaleDateString("en-IN", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

$("year").textContent = new Date().getFullYear();

updateDate();

setInterval(updateDate, 60000);

/* =========================
   31. INITIALIZE APPLICATION
========================= */

function initializeApp() {
    renderAll();
    renderSettings();

    $("patientNavCount").textContent = db.patients.length;

    const dashboard = document.querySelector(".nav-link[data-page='dashboard']");
    dashboard?.classList.add("active");

    navigate("dashboard");
}

initializeApp();