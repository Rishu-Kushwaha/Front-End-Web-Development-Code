const STORAGE_KEY = "biztrack_pro_data_v1";

const $ = (id) => document.getElementById(id);

const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const uid = () => "ID-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6).toUpperCase();

const money = (value) => new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
}).format(Number(value) || 0);

const number = (value) => new Intl.NumberFormat("en-IN").format(Number(value) || 0);

const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
}[char]));

const emptyData = () => ({
    sales: [],
    expenses: [],
    products: [],
    customers: []
});

let data = loadData();
let currentFilter = "30";
let currentModal = null;
let editingId = null;
let revenueChart = null;
let reportChart = null;
let toastTimer = null;

/* STORAGE */

function loadData() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) return emptyData();

        const parsed = JSON.parse(saved);

        return {
            sales: Array.isArray(parsed.sales) ? parsed.sales : [],
            expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
            products: Array.isArray(parsed.products) ? parsed.products : [],
            customers: Array.isArray(parsed.customers) ? parsed.customers : []
        };
    } catch (error) {
        console.error("Could not read saved data:", error);
        return emptyData();
    }
}

function saveData() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        return true;
    } catch (error) {
        console.error("Could not save data:", error);
        showToast("Storage full or unavailable. Export your records.");
        return false;
    }
}

/* HELPERS */

function showToast(message) {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function formatDate(date) {
    if (!date) return "—";
    const d = new Date(date + "T00:00:00");
    if (Number.isNaN(d.getTime())) return "—";

    return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function dateInRange(date, filter) {
    if (filter === "all") return true;
    if (!date) return false;

    const itemDate = new Date(date + "T00:00:00");
    const now = new Date();
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (Number.isNaN(itemDate.getTime())) return false;

    if (filter === "today") {
        return itemDate.getTime() === startToday.getTime();
    }

    if (filter === "month") {
        return itemDate.getFullYear() === now.getFullYear() &&
            itemDate.getMonth() === now.getMonth();
    }

    if (filter === "year") {
        return itemDate.getFullYear() === now.getFullYear();
    }

    const days = Number(filter);
    const start = new Date(startToday);
    start.setDate(start.getDate() - (days - 1));

    return itemDate >= start && itemDate <= now;
}

function getFilteredRecords(records) {
    return records.filter(item => dateInRange(item.date, currentFilter));
}

function sum(records) {
    return records.reduce((total, item) => total + Number(item.amount || 0), 0);
}

function getCustomerName(customerId) {
    const customer = data.customers.find(c => c.id === customerId);
    return customer ? customer.name : "Walk-in customer";
}

function emptyRow(columns, message = "No records found.") {
    return `<tr><td colspan="${columns}" class="empty-state">${message}</td></tr>`;
}

function searchMatch(item, query, fields) {
    const text = fields.map(field => item[field] || "").join(" ").toLowerCase();
    return text.includes(query.toLowerCase());
}

function safeNumber(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
}

/* NAVIGATION */

function navigate(pageId) {
    const page = $(pageId);
    if (!page) return;

    document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
    document.querySelectorAll(".nav-link[data-page]").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.page === pageId);
    });

    page.classList.add("active");

    const activeButton = document.querySelector(`.nav-link[data-page="${pageId}"]`);
    const title = activeButton ? activeButton.textContent.trim() : "Overview";

    $("pageTitle").textContent = pageId === "overview" ? "Business Overview" : title;
    $("breadcrumb").textContent = title;

    $("sidebar").classList.remove("open");

    if (pageId === "reports") {
        renderReportChart();
    }
}

document.querySelectorAll(".nav-link[data-page]").forEach(button => {
    button.addEventListener("click", () => navigate(button.dataset.page));
});

document.querySelectorAll("[data-goto]").forEach(button => {
    button.addEventListener("click", () => navigate(button.dataset.goto));
});

$("menuToggle").addEventListener("click", () => $("sidebar").classList.add("open"));
$("closeSidebar").addEventListener("click", () => $("sidebar").classList.remove("open"));

document.addEventListener("click", event => {
    if (window.innerWidth > 760) return;

    const sidebar = $("sidebar");
    if (sidebar.classList.contains("open") &&
        !sidebar.contains(event.target) &&
        !event.target.closest("#menuToggle")) {
        sidebar.classList.remove("open");
    }
});

/* MODAL SYSTEM */

function fieldHTML({
    name,
    label,
    type = "text",
    placeholder = "",
    value = "",
    required = true,
    full = false,
    options = [],
    min,
    step
}) {
    const requiredAttr = required ? "required" : "";
    const fullClass = full ? "full" : "";

    let control = "";

    if (type === "select") {
        control = `
            <select name="${name}" ${requiredAttr}>
                ${options.map(option => `
                    <option value="${escapeHTML(option.value)}"
                        ${String(option.value) === String(value) ? "selected" : ""}>
                        ${escapeHTML(option.label)}
                    </option>
                `).join("")}
            </select>`;
    } else {
        control = `
            <input
                name="${name}"
                type="${type}"
                value="${escapeHTML(value)}"
                placeholder="${escapeHTML(placeholder)}"
                ${requiredAttr}
                ${min !== undefined ? `min="${min}"` : ""}
                ${step !== undefined ? `step="${step}"` : ""}
            >`;
    }

    return `
        <div class="form-group ${fullClass}">
            <label>${escapeHTML(label)}</label>
            ${control}
        </div>`;
}

function openModal(type, record = null) {
    currentModal = type;
    editingId = record ? record.id : null;

    const isEdit = Boolean(record);
    const titleMap = {
        sale: isEdit ? "Edit Sale" : "Add New Sale",
        expense: isEdit ? "Edit Expense" : "Add New Expense",
        product: isEdit ? "Edit Product" : "Add New Product",
        customer: isEdit ? "Edit Customer" : "Add New Customer"
    };

    const subtitleMap = {
        sale: "Enter the order and payment details.",
        expense: "Record a business expense.",
        product: "Add product information and stock.",
        customer: "Save customer contact information."
    };

    $("modalTitle").textContent = titleMap[type];
    $("modalSubtitle").textContent = subtitleMap[type];
    $("saveRecord").textContent = isEdit ? "Update Record" : "Save Record";

    let fields = "";

    if (type === "sale") {
        fields = [
            fieldHTML({ name: "description", label: "Order / Description", placeholder: "Enter product order", value: record?.description || "", full: true }),
            fieldHTML({
                name: "customerId", label: "Customer", type: "select", required: false, value: record?.customerId || "", options: [
                    { value: "", label: "Walk-in customer" },
                    ...data.customers.map(c => ({ value: c.id, label: c.name }))
                ]
            }),
            fieldHTML({ name: "amount", label: "Sale amount (₹)", type: "number", placeholder: "Enter sale amount", value: record?.amount ?? "", min: "0.01", step: "0.01" }),
            fieldHTML({ name: "date", label: "Sale date", type: "date", value: record?.date || today() }),
            fieldHTML({ name: "payment", label: "Payment method", type: "select", value: record?.payment || "", options: ["Cash", "Card", "Bank Transfer", "Credit"].map(x => ({ value: x, label: x })) })
        ].join("");
    }

    if (type === "expense") {
        fields = [
            fieldHTML({ name: "description", label: "Expense description", placeholder: "Enter expense description", value: record?.description || "", full: true }),
            fieldHTML({ name: "category", label: "Category", type: "select", value: record?.category || "Other", options: ["Rent", "Salary", "Utilities", "Inventory", "Marketing", "Transport", "Maintenance", "Other"].map(x => ({ value: x, label: x })) }),
            fieldHTML({ name: "amount", label: "Amount (₹)", type: "number", placeholder: "Enter amount", value: record?.amount ?? "", min: "0.01", step: "0.01" }),
            fieldHTML({ name: "date", label: "Expense date", type: "date", value: record?.date || today() })
        ].join("");
    }

    if (type === "product") {
        fields = [
            fieldHTML({ name: "name", label: "Product name", placeholder: "Enter product name", value: record?.name || "", full: true }),
            fieldHTML({ name: "sku", label: "SKU / Product code", placeholder: "Enter SKU / Product code", value: record?.sku || "" }),
            fieldHTML({ name: "price", label: "Selling price (₹)", type: "number", placeholder: "Enter selling price", value: record?.price ?? "", min: "0", step: "0.01" }),
            fieldHTML({ name: "stock", label: "Available stock", type: "number", placeholder: "Enter available stock", value: record?.stock ?? "", min: "0", step: "1" }),
            fieldHTML({ name: "category", label: "Category", placeholder: "Enter category", value: record?.category || "", full: true })
        ].join("");
    }

    if (type === "customer") {
        fields = [
            fieldHTML({ name: "name", label: "Customer name", placeholder: "Full name", value: record?.name || "", full: true }),
            fieldHTML({ name: "phone", label: "Phone number", type: "tel", placeholder: "Mobile number", value: record?.phone || "", required: false }),
            fieldHTML({ name: "email", label: "Email address", type: "email", placeholder: "Enter E-Mail address", value: record?.email || "", required: false }),
            fieldHTML({ name: "address", label: "Address", placeholder: "City / Address", value: record?.address || "", full: true, required: false })
        ].join("");
    }

    $("formFields").innerHTML = fields;
    $("modalOverlay").classList.add("show");
}

function closeModal() {
    $("modalOverlay").classList.remove("show");
    $("recordForm").reset();
    currentModal = null;
    editingId = null;
}

$("modalClose").addEventListener("click", closeModal);
$("cancelModal").addEventListener("click", closeModal);

$("modalOverlay").addEventListener("click", event => {
    if (event.target === $("modalOverlay")) closeModal();
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeModal();
});

/* SAVE FORM */

$("recordForm").addEventListener("submit", event => {
    event.preventDefault();

    if (!currentModal) return;

    const formData = new FormData(event.target);
    const values = Object.fromEntries(formData.entries());

    let record = { ...values };

    if (["sale", "expense"].includes(currentModal)) {
        record.amount = safeNumber(values.amount);

        if (record.amount <= 0) {
            showToast("Please enter an amount greater than zero.");
            return;
        }
    }

    if (currentModal === "product") {
        record.price = safeNumber(values.price);
        record.stock = Math.floor(safeNumber(values.stock));

        if (record.price < 0 || record.stock < 0) {
            showToast("Enter valid product price and stock.");
            return;
        }
    }

    if (currentModal === "customer" && !values.name.trim()) {
        showToast("Customer name is required.");
        return;
    }

    if (currentModal === "product" && !values.name.trim()) {
        showToast("Product name is required.");
        return;
    }

    const collection = currentModal === "sale" ? "sales" :
        currentModal === "expense" ? "expenses" :
            currentModal === "product" ? "products" : "customers";

    if (editingId) {
        const index = data[collection].findIndex(item => item.id === editingId);
        if (index !== -1) {
            data[collection][index] = {
                ...data[collection][index],
                ...record,
                id: editingId
            };
        }
        showToast("Record updated successfully.");
    } else {
        data[collection].push({
            ...record,
            id: uid(),
            createdAt: new Date().toISOString()
        });
        showToast("New record added successfully.");
    }

    saveData();
    closeModal();
    renderAll();
});

/* ADD BUTTONS */

$("addSaleBtn").addEventListener("click", () => openModal("sale"));
$("addExpenseBtn").addEventListener("click", () => openModal("expense"));
$("addProductBtn").addEventListener("click", () => openModal("product"));
$("addCustomerBtn").addEventListener("click", () => openModal("customer"));

/* DELETE */

function deleteRecord(collection, id) {
    const labels = {
        sales: "sale",
        expenses: "expense",
        products: "product",
        customers: "customer"
    };

    if (!confirm(`Are you sure you want to delete this ${labels[collection]}?`)) return;

    data[collection] = data[collection].filter(item => item.id !== id);

    if (collection === "customers") {
        data.sales.forEach(sale => {
            if (sale.customerId === id) sale.customerId = "";
        });
    }

    saveData();
    renderAll();
    showToast("Record deleted.");
}

document.addEventListener("click", event => {
    const button = event.target.closest("[data-delete]");
    if (!button) return;

    deleteRecord(button.dataset.collection, button.dataset.delete);
});

document.addEventListener("click", event => {
    const button = event.target.closest("[data-edit]");
    if (!button) return;

    const collection = button.dataset.collection;
    const record = data[collection].find(item => item.id === button.dataset.edit);

    if (record) {
        const type = collection === "sales" ? "sale" :
            collection === "expenses" ? "expense" :
                collection === "products" ? "product" : "customer";

        openModal(type, record);
    }
});

/* OVERVIEW ANALYTICS */

function renderOverview() {
    const sales = getFilteredRecords(data.sales);
    const expenses = getFilteredRecords(data.expenses);

    const revenue = sum(sales);
    const expenseTotal = sum(expenses);
    const profit = revenue - expenseTotal;
    const orders = sales.length;
    const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

    $("totalRevenue").textContent = money(revenue);
    $("totalExpenses").textContent = money(expenseTotal);
    $("netProfit").textContent = money(profit);
    $("netProfit").style.color = profit < 0 ? "var(--red)" : "var(--green)";
    $("totalOrders").textContent = number(orders);

    $("summaryRevenue").textContent = money(revenue);
    $("summaryExpenses").textContent = money(expenseTotal);
    $("summaryProfit").textContent = money(profit);
    $("summaryProfit").style.color = profit < 0 ? "var(--red)" : "var(--green)";

    $("profitMargin").textContent = `${margin.toFixed(1)}%`;
    $("marginBar").style.width = `${Math.max(0, Math.min(100, margin))}%`;

    $("snapshotProducts").textContent = number(data.products.length);
    $("snapshotCustomers").textContent = number(data.customers.length);
    $("snapshotLowStock").textContent = number(data.products.filter(p => Number(p.stock) <= 5).length);
    $("averageOrder").textContent = money(orders ? revenue / orders : 0);

    renderRecentTransactions(sales, expenses);
    renderRevenueChart(sales, expenses);
}

function renderRecentTransactions(sales, expenses) {
    const rows = [
        ...sales.map(item => ({ ...item, type: "Sale" })),
        ...expenses.map(item => ({ ...item, type: "Expense" }))
    ].sort((a, b) => (b.date || "").localeCompare(a.date || ""));

    $("recentTransactions").innerHTML = rows.length ? rows.slice(0, 6).map(item => `
        <tr>
            <td><div class="table-primary">${escapeHTML(item.description)}</div></td>
            <td>${formatDate(item.date)}</td>
            <td><span class="type-pill ${item.type === "Sale" ? "type-sale" : "type-expense"}">${item.type}</span></td>
            <td class="${item.type === "Sale" ? "amount-positive" : "amount-negative"}">
                ${item.type === "Sale" ? "+" : "−"}${money(item.amount)}
            </td>
        </tr>
    `).join("") : emptyRow(4, "No transactions yet. Add your first sale or expense.");
}

function buildMonthlyData(sales, expenses, months = 6) {
    const labels = [];
    const revenue = [];
    const costs = [];

    const now = new Date();

    for (let i = months - 1; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const year = date.getFullYear();
        const month = date.getMonth();

        labels.push(date.toLocaleDateString("en-IN", { month: "short" }));

        revenue.push(sales.filter(item => {
            const d = new Date((item.date || "") + "T00:00:00");
            return d.getFullYear() === year && d.getMonth() === month;
        }).reduce((total, item) => total + Number(item.amount || 0), 0));

        costs.push(expenses.filter(item => {
            const d = new Date((item.date || "") + "T00:00:00");
            return d.getFullYear() === year && d.getMonth() === month;
        }).reduce((total, item) => total + Number(item.amount || 0), 0));
    }

    return { labels, revenue, costs };
}

function chartOptions() {
    return {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { intersect: false, mode: "index" },
        plugins: {
            legend: {
                labels: {
                    color: "#9aadc7",
                    usePointStyle: true,
                    boxWidth: 7,
                    padding: 18,
                    font: { size: 10, family: "Inter" }
                }
            },
            tooltip: {
                backgroundColor: "#0b1930",
                borderColor: "#2b4566",
                borderWidth: 1,
                titleColor: "#fff",
                bodyColor: "#dce7f6",
                padding: 12,
                callbacks: {
                    label: context => `${context.dataset.label}: ${money(context.raw)}`
                }
            }
        },
        scales: {
            x: {
                grid: { display: false },
                ticks: { color: "#8296b2", font: { size: 10 } },
                border: { color: "#263a55" }
            },
            y: {
                beginAtZero: true,
                grid: { color: "#263a554d" },
                ticks: {
                    color: "#8296b2",
                    font: { size: 9 },
                    callback: value => {
                        if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
                        if (value >= 1000) return `₹${(value / 1000).toFixed(0)}k`;
                        return `₹${value}`;
                    }
                },
                border: { display: false }
            }
        }
    };
}

function renderRevenueChart(sales = data.sales, expenses = data.expenses) {
    if (typeof Chart === "undefined") return;

    const canvas = $("revenueChart");
    if (!canvas) return;

    const monthly = buildMonthlyData(sales, expenses);

    if (revenueChart) revenueChart.destroy();

    revenueChart = new Chart(canvas, {
        type: "line",
        data: {
            labels: monthly.labels,
            datasets: [
                {
                    label: "Revenue",
                    data: monthly.revenue,
                    borderColor: "#4388ff",
                    backgroundColor: "#4388ff20",
                    fill: true,
                    tension: .38,
                    borderWidth: 2,
                    pointRadius: 3,
                    pointBackgroundColor: "#4388ff"
                },
                {
                    label: "Expenses",
                    data: monthly.costs,
                    borderColor: "#ffad5c",
                    backgroundColor: "#ffad5c10",
                    fill: true,
                    tension: .38,
                    borderWidth: 2,
                    pointRadius: 3,
                    pointBackgroundColor: "#ffad5c"
                }
            ]
        },
        options: chartOptions()
    });
}

/* SALES PAGE */

function renderSales() {
    const total = sum(data.sales);

    $("salesTotal").textContent = money(total);
    $("salesCount").textContent = number(data.sales.length);
    $("salesAverage").textContent = money(data.sales.length ? total / data.sales.length : 0);

    const query = $("salesSearch").value.trim();

    const records = [...data.sales]
        .filter(item => searchMatch(item, query, ["description", "payment", "date"]))
        .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

    $("salesTable").innerHTML = records.length ? records.map(item => `
        <tr>
            <td><div class="table-primary">${escapeHTML(item.description)}</div><div class="table-muted">${escapeHTML(item.id)}</div></td>
            <td>${escapeHTML(getCustomerName(item.customerId))}</td>
            <td>${formatDate(item.date)}</td>
            <td>${escapeHTML(item.payment || "—")}</td>
            <td class="amount-positive">${money(item.amount)}</td>
            <td>
                <button class="action-btn" data-edit="${escapeHTML(item.id)}" data-collection="sales">Edit</button>
                <button class="action-btn" data-delete="${escapeHTML(item.id)}" data-collection="sales">Delete</button>
            </td>
        </tr>
    `).join("") : emptyRow(6, "No sales found. Add a sale to get started.");
}

/* EXPENSES PAGE */

function renderExpenses() {
    const total = sum(data.expenses);

    $("expenseTotal").textContent = money(total);
    $("expenseCount").textContent = number(data.expenses.length);

    const categories = {};
    data.expenses.forEach(item => {
        categories[item.category] = (categories[item.category] || 0) + Number(item.amount || 0);
    });

    const topCategory = Object.entries(categories).sort((a, b) => b[1] - a[1])[0];
    $("topExpenseCategory").textContent = topCategory ? topCategory[0] : "—";

    const query = $("expensesSearch").value.trim();

    const records = [...data.expenses]
        .filter(item => searchMatch(item, query, ["description", "category", "date"]))
        .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

    $("expensesTable").innerHTML = records.length ? records.map(item => `
        <tr>
            <td><div class="table-primary">${escapeHTML(item.description)}</div><div class="table-muted">${escapeHTML(item.id)}</div></td>
            <td>${escapeHTML(item.category)}</td>
            <td>${formatDate(item.date)}</td>
            <td class="amount-negative">${money(item.amount)}</td>
            <td>
                <button class="action-btn" data-edit="${escapeHTML(item.id)}" data-collection="expenses">Edit</button>
                <button class="action-btn" data-delete="${escapeHTML(item.id)}" data-collection="expenses">Delete</button>
            </td>
        </tr>
    `).join("") : emptyRow(5, "No expenses found. Add your first expense.");
}

/* PRODUCTS PAGE */

function renderProducts() {
    const totalStock = data.products.reduce((total, p) => total + Number(p.stock || 0), 0);
    const lowStock = data.products.filter(p => Number(p.stock) <= 5).length;

    $("productCount").textContent = number(data.products.length);
    $("stockUnits").textContent = number(totalStock);
    $("lowStockCount").textContent = number(lowStock);

    const query = $("productsSearch").value.trim();

    const records = data.products.filter(item =>
        searchMatch(item, query, ["name", "sku", "category"])
    );

    $("productsTable").innerHTML = records.length ? records.map(item => {
        const low = Number(item.stock) <= 5;

        return `
            <tr>
                <td><div class="table-primary">${escapeHTML(item.name)}</div><div class="table-muted">${escapeHTML(item.category || "Uncategorized")}</div></td>
                <td>${escapeHTML(item.sku || "—")}</td>
                <td>${money(item.price)}</td>
                <td>${number(item.stock)}</td>
                <td><span class="stock-pill ${low ? "stock-low" : "stock-good"}">${low ? "Low stock" : "In stock"}</span></td>
                <td>
                    <button class="action-btn" data-edit="${escapeHTML(item.id)}" data-collection="products">Edit</button>
                    <button class="action-btn" data-delete="${escapeHTML(item.id)}" data-collection="products">Delete</button>
                </td>
            </tr>
        `;
    }).join("") : emptyRow(6, "No products found. Add your first product.");
}

/* CUSTOMERS PAGE */

function renderCustomers() {
    const activeIds = new Set(data.sales.map(s => s.customerId).filter(Boolean));
    const customerSales = data.sales.reduce((total, sale) => total + Number(sale.amount || 0), 0);

    $("customerCount").textContent = number(data.customers.length);
    $("activeCustomers").textContent = number(activeIds.size);
    $("customerSales").textContent = money(customerSales);

    const query = $("customersSearch").value.trim();

    const records = data.customers.filter(item =>
        searchMatch(item, query, ["name", "phone", "email", "address"])
    );

    $("customersTable").innerHTML = records.length ? records.map(customer => {
        const orders = data.sales.filter(s => s.customerId === customer.id);
        const spent = sum(orders);

        return `
            <tr>
                <td><div class="table-primary">${escapeHTML(customer.name)}</div><div class="table-muted">${escapeHTML(customer.address || "No address")}</div></td>
                <td>${escapeHTML(customer.phone || "—")}</td>
                <td>${escapeHTML(customer.email || "—")}</td>
                <td>${number(orders.length)}</td>
                <td class="amount-positive">${money(spent)}</td>
                <td>
                    <button class="action-btn" data-edit="${escapeHTML(customer.id)}" data-collection="customers">Edit</button>
                    <button class="action-btn" data-delete="${escapeHTML(customer.id)}" data-collection="customers">Delete</button>
                </td>
            </tr>
        `;
    }).join("") : emptyRow(6, "No customers found. Add your first customer.");
}

/* REPORTS */

function renderReports() {
    const revenue = sum(data.sales);
    const expenses = sum(data.expenses);

    $("reportRevenue").textContent = money(revenue);
    $("reportExpenses").textContent = money(expenses);
    $("reportProfit").textContent = money(revenue - expenses);
    $("reportOrders").textContent = number(data.sales.length);
}

function renderReportChart() {
    if (typeof Chart === "undefined") return;

    const canvas = $("reportChart");
    if (!canvas) return;

    const monthly = buildMonthlyData(data.sales, data.expenses, 12);

    if (reportChart) reportChart.destroy();

    reportChart = new Chart(canvas, {
        type: "bar",
        data: {
            labels: monthly.labels,
            datasets: [
                {
                    label: "Revenue",
                    data: monthly.revenue,
                    backgroundColor: "#4388ff",
                    borderRadius: 5
                },
                {
                    label: "Expenses",
                    data: monthly.costs,
                    backgroundColor: "#ffad5c",
                    borderRadius: 5
                }
            ]
        },
        options: {
            ...chartOptions(),
            scales: {
                ...chartOptions().scales,
                x: {
                    ...chartOptions().scales.x,
                    grid: { display: false }
                }
            }
        }
    });
}

/* CSV EXPORT */

function downloadCSV(filename, records) {
    if (!records.length) {
        showToast("No records available to export.");
        return;
    }

    const columns = [...new Set(records.flatMap(record => Object.keys(record)))];

    const quote = value => `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csv = [
        columns.map(quote).join(","),
        ...records.map(record => columns.map(key => quote(record[key])).join(","))
    ].join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
    showToast("CSV report downloaded.");
}

function exportCollection(collection) {
    const names = {
        sales: "sales-report.csv",
        expenses: "expense-report.csv",
        products: "inventory-report.csv",
        customers: "customer-report.csv"
    };

    const records = data[collection].map(item => {
        const copy = { ...item };

        if (collection === "sales") {
            copy.customer = getCustomerName(item.customerId);
            delete copy.customerId;
        }

        return copy;
    });

    downloadCSV(names[collection], records);
}

document.querySelectorAll("[data-export]").forEach(button => {
    button.addEventListener("click", () => exportCollection(button.dataset.export));
});

$("exportAllBtn").addEventListener("click", () => {
    const records = [
        ...data.sales.map(x => ({ type: "Sale", ...x })),
        ...data.expenses.map(x => ({ type: "Expense", ...x })),
        ...data.products.map(x => ({ type: "Product", ...x })),
        ...data.customers.map(x => ({ type: "Customer", ...x }))
    ];

    downloadCSV("biztrack-all-business-data.csv", records);
});

/* DATE FILTER */

$("dateFilter").addEventListener("change", event => {
    currentFilter = event.target.value;
    renderOverview();
});

/* SEARCH */

["salesSearch", "expensesSearch", "productsSearch", "customersSearch"].forEach(id => {
    $(id).addEventListener("input", () => {
        if (id === "salesSearch") renderSales();
        if (id === "expensesSearch") renderExpenses();
        if (id === "productsSearch") renderProducts();
        if (id === "customersSearch") renderCustomers();
    });
});

/* DEMO DATA */

function loadDemoData() {
    if (!confirm("Are you sure you want to load sample data? Existing records will be replaced.")) return;

    const customerNames = [
        ["Aarav Sharma", "9876543210", "aarav@example.com", "Lucknow"],
        ["Priya Verma", "9876543211", "priya@example.com", "Kanpur"],
        ["Rahul Gupta", "9876543212", "rahul@example.com", "Prayagraj"],
        ["Ananya Singh", "9876543213", "ananya@example.com", "Varanasi"]
    ];

    const customers = customerNames.map((item, i) => ({
        id: uid(),
        name: item[0],
        phone: item[1],
        email: item[2],
        address: item[3]
    }));

    const products = [
        { name: "Wireless Mouse", sku: "PRD-001", price: 599, stock: 24, category: "Electronics" },
        { name: "Notebook Pack", sku: "PRD-002", price: 120, stock: 4, category: "Stationery" },
        { name: "USB Cable", sku: "PRD-003", price: 199, stock: 45, category: "Accessories" },
        { name: "Water Bottle", sku: "PRD-004", price: 299, stock: 12, category: "Lifestyle" },
        { name: "Desk Lamp", sku: "PRD-005", price: 899, stock: 3, category: "Home" }
    ].map(p => ({ ...p, id: uid() }));

    const sales = [];
    const expenses = [];

    const saleDescriptions = [
        "Product order",
        "Retail purchase",
        "Online order",
        "Customer purchase",
        "Bulk order",
        "Store sale"
    ];

    const expenseDescriptions = [
        ["Shop rent", "Rent"],
        ["Staff salary", "Salary"],
        ["Electricity bill", "Utilities"],
        ["Product purchase", "Inventory"],
        ["Social media promotion", "Marketing"],
        ["Delivery charges", "Transport"]
    ];

    for (let i = 0; i < 24; i++) {
        const date = new Date();
        date.setDate(date.getDate() - Math.floor(Math.random() * 30));

        sales.push({
            id: uid(),
            description: saleDescriptions[i % saleDescriptions.length],
            customerId: customers[i % customers.length].id,
            amount: Math.floor(Math.random() * 7000) + 500,
            date: date.toISOString().slice(0, 10),
            payment: ["Cash", "Card", "Bank Transfer"][i % 4]
        });
    }

    for (let i = 0; i < 12; i++) {
        const date = new Date();
        date.setDate(date.getDate() - Math.floor(Math.random() * 30));

        const item = expenseDescriptions[i % expenseDescriptions.length];

        expenses.push({
            id: uid(),
            description: item[0],
            category: item[1],
            amount: Math.floor(Math.random() * 5000) + 500,
            date: date.toISOString().slice(0, 10)
        });
    }

    data = { sales, expenses, products, customers };

    saveData();
    renderAll();
    showToast("Demo business data loaded.");
}

$("loadDemo").addEventListener("click", loadDemoData);

/* RESET */

$("resetData").addEventListener("click", () => {
    if (!confirm("Are you sure you want to reset all business data? This will permanently clear all records.")) return;

    data = emptyData();
    saveData();
    renderAll();
    showToast("All business data has been reset.");
});

/* RENDER EVERYTHING */

function renderAll() {
    renderOverview();
    renderSales();
    renderExpenses();
    renderProducts();
    renderCustomers();
    renderReports();

    if ($("reports").classList.contains("active")) {
        renderReportChart();
    }
}

/* INITIALIZATION */

function initialize() {
    $("dateFilter").value = currentFilter;
    renderAll();

    if (typeof Chart === "undefined") {
        showToast("Chart library unavailable. Check your internet connection.");
    }
}

initialize();