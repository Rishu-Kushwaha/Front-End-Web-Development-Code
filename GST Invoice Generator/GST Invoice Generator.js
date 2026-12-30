
const STORAGE_KEY = "gst_pro_dark_v1";

const emptyData = () => ({
    invoices: [],
    customers: [],
    products: [],
    business: {
        name: "",
        gstin: "",
        state: "",
        phone: "",
        address: "",
        email: "",
        prefix: "INV"
    }
});

let data = loadData();
let modalType = "";
let editingRecordId = null;
let toastTimer;

function loadData() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? { ...emptyData(), ...JSON.parse(saved) } : emptyData();
    } catch {
        return emptyData();
    }
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function id() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function money(value) {
    return "₹" + Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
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

function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function today() {
    const d = new Date();
    const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
}

function formatDate(value) {
    if (!value) return "—";
    return new Date(value + "T00:00:00").toLocaleDateString("en-IN");
}

function showPage(pageName) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.toggle("active", page.id === pageName);
    });

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.toggle("active", link.dataset.page === pageName);
    });

    const titles = {
        dashboard: "Dashboard Overview",
        invoices: "All Invoices",
        create: "Create Invoice",
        customers: "Customers",
        products: "Products & Services",
        settings: "Business Settings"
    };

    document.getElementById("pageTitle").textContent = titles[pageName] || "Dashboard";
    document.getElementById("breadcrumb").textContent = titles[pageName] || "Dashboard";
    document.getElementById("sidebar").classList.remove("open");

    if (pageName === "dashboard") renderDashboard();
    if (pageName === "invoices") renderInvoices();
    if (pageName === "customers") renderCustomers();
    if (pageName === "products") renderProducts();
}

document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => showPage(button.dataset.page));
});

document.querySelectorAll("[data-goto]").forEach(button => {
    button.addEventListener("click", () => {
        const page = button.dataset.goto;
        if (page === "create") resetInvoiceForm();
        showPage(page);
    });
});

document.getElementById("menuToggle").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
});

document.getElementById("todayDate").textContent =
    new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });

/* ---------------- DASHBOARD ---------------- */

function renderDashboard() {
    const invoices = data.invoices;
    const totalSales = invoices.reduce((sum, item) => sum + Number(item.total || 0), 0);
    const totalGST = invoices.reduce((sum, item) => sum + Number(item.gst || 0), 0);

    document.getElementById("statInvoices").textContent = invoices.length;
    document.getElementById("statSales").textContent = money(totalSales);
    document.getElementById("statGST").textContent = money(totalGST);
    document.getElementById("statCustomers").textContent = data.customers.length;

    const recent = [...invoices].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6);
    const tbody = document.getElementById("recentInvoices");

    tbody.innerHTML = recent.length ? recent.map(inv => `
        <tr>
            <td><strong>${escapeHTML(inv.number)}</strong></td>
            <td>${escapeHTML(inv.customerName)}</td>
            <td>${formatDate(inv.date)}</td>
            <td>${money(inv.total)}</td>
        </tr>
    `).join("") : `<tr><td colspan="4" class="empty-state">No invoices created yet. Create your first invoice to get started.</td></tr>`;
}

/* ---------------- INVOICE ITEMS ---------------- */

function addItemRow(item = {}) {
    const tbody = document.getElementById("itemRows");
    const row = document.createElement("tr");

    row.innerHTML = `
        <td><input class="item-name" placeholder="Product / Service" value="${escapeHTML(item.name || "")}" required></td>
        <td><input class="item-hsn" placeholder="HSN/SAC" value="${escapeHTML(item.hsn || "")}"></td>
        <td><input class="item-qty" type="number" min="0.01" step="any" value="${item.qty ?? 1}" required></td>
        <td><input class="item-rate" type="number" min="0" step="any" value="${item.rate ?? 0}" required></td>
        <td>
            <select class="item-gst">
                ${[0, 5, 12, 18, 28].map(rate =>
        `<option value="${rate}" ${Number(item.gstRate ?? 18) === rate ? "selected" : ""}>${rate}%</option>`
    ).join("")}
            </select>
        </td>
        <td class="item-total">${money(0)}</td>
        <td><button type="button" class="remove-item">×</button></td>
    `;

    tbody.appendChild(row);

    row.querySelectorAll("input, select").forEach(input => {
        input.addEventListener("input", calculateInvoice);
        input.addEventListener("change", calculateInvoice);
    });

    row.querySelector(".remove-item").addEventListener("click", () => {
        row.remove();
        calculateInvoice();
    });

    calculateInvoice();
}

function getItems() {
    return [...document.querySelectorAll("#itemRows tr")].map(row => ({
        name: row.querySelector(".item-name").value.trim(),
        hsn: row.querySelector(".item-hsn").value.trim(),
        qty: Number(row.querySelector(".item-qty").value) || 0,
        rate: Number(row.querySelector(".item-rate").value) || 0,
        gstRate: Number(row.querySelector(".item-gst").value) || 0
    }));
}

function calculateInvoice() {
    const items = getItems();

    const subtotal = items.reduce((sum, item) => {
        return sum + item.qty * item.rate;
    }, 0);

    const discount = Math.min(
        Math.max(0, Number(document.getElementById("discount").value) || 0),
        subtotal
    );

    const isSameState = normalizeState(data.business.state) ===
        normalizeState(document.getElementById("customerState").value);

    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    const discountRatio = subtotal > 0 ? discount / subtotal : 0;

    items.forEach((item, index) => {
        const lineGross = item.qty * item.rate;
        const taxable = lineGross * (1 - discountRatio);
        const tax = taxable * item.gstRate / 100;

        if (isSameState && data.business.state) {
            cgst += tax / 2;
            sgst += tax / 2;
        } else {
            igst += tax;
        }

        const row = document.querySelectorAll("#itemRows tr")[index];
        if (row) {
            row.querySelector(".item-total").textContent = money(lineGross);
        }
    });

    const taxableTotal = subtotal - discount;
    const taxTotal = cgst + sgst + igst;
    const rawTotal = taxableTotal + taxTotal;
    const roundedTotal = Math.round(rawTotal);
    const roundOff = roundedTotal - rawTotal;

    document.getElementById("subtotalDisplay").textContent = money(subtotal);
    document.getElementById("cgstDisplay").textContent = money(cgst);
    document.getElementById("sgstDisplay").textContent = money(sgst);
    document.getElementById("igstDisplay").textContent = money(igst);
    document.getElementById("roundOffDisplay").textContent = money(roundOff);
    document.getElementById("grandTotalDisplay").textContent = money(roundedTotal);

    return {
        items,
        subtotal,
        discount,
        taxableTotal,
        cgst,
        sgst,
        igst,
        gst: taxTotal,
        roundOff,
        total: roundedTotal,
        isSameState
    };
}

function normalizeState(value) {
    return String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
}

document.getElementById("addItemBtn").addEventListener("click", () => addItemRow());

document.getElementById("discount").addEventListener("input", calculateInvoice);
document.getElementById("customerState").addEventListener("input", calculateInvoice);
document.getElementById("customerState").addEventListener("change", calculateInvoice);

/* ---------------- INVOICE FORM ---------------- */

function nextInvoiceNumber() {
    const prefix = data.business.prefix || "INV";
    const serial = data.invoices.length + 1;
    let number = `${prefix}-${String(serial).padStart(4, "0")}`;

    while (data.invoices.some(inv => inv.number === number)) {
        number = `${prefix}-${String(Number(number.split("-").pop()) + 1).padStart(4, "0")}`;
    }
    return number;
}

function resetInvoiceForm() {
    document.getElementById("invoiceForm").reset();
    document.getElementById("editingInvoiceId").value = "";
    document.getElementById("invoiceNumber").value = nextInvoiceNumber();
    document.getElementById("invoiceDate").value = today();
    document.getElementById("invoiceStatus").value = "unpaid";
    document.getElementById("discount").value = 0;
    document.getElementById("itemRows").innerHTML = "";
    document.getElementById("invoiceFormHeading").textContent = "Create New Invoice";
    document.getElementById("saveInvoiceBtn").textContent = "Save Invoice";
    addItemRow();
    calculateInvoice();
}

function editInvoice(invoiceId) {
    const inv = data.invoices.find(item => item.id === invoiceId);
    if (!inv) return;

    showPage("create");
    document.getElementById("editingInvoiceId").value = inv.id;
    document.getElementById("invoiceNumber").value = inv.number;
    document.getElementById("invoiceDate").value = inv.date;
    document.getElementById("invoiceStatus").value = inv.status;
    document.getElementById("placeOfSupply").value = inv.placeOfSupply || "";
    document.getElementById("customerName").value = inv.customerName;
    document.getElementById("customerGSTIN").value = inv.customerGSTIN || "";
    document.getElementById("customerState").value = inv.customerState || "";
    document.getElementById("customerAddress").value = inv.customerAddress || "";
    document.getElementById("invoiceNotes").value = inv.notes || "";
    document.getElementById("discount").value = inv.discount || 0;

    document.getElementById("itemRows").innerHTML = "";
    inv.items.forEach(item => addItemRow(item));

    document.getElementById("invoiceFormHeading").textContent = "Edit Invoice";
    document.getElementById("saveInvoiceBtn").textContent = "Update Invoice";
    calculateInvoice();
}

document.getElementById("invoiceForm").addEventListener("submit", event => {
    event.preventDefault();

    if (!data.business.name || !data.business.state) {
        showToast("Please save your business name and state in Business Settings first.");
        showPage("settings");
        return;
    }

    const items = getItems();

    if (!items.length || items.some(item => !item.name || item.qty <= 0 || item.rate < 0)) {
        showToast("Please enter valid item details.");
        return;
    }

    const totals = calculateInvoice();
    const editingId = document.getElementById("editingInvoiceId").value;

    const invoice = {
        id: editingId || id(),
        number: document.getElementById("invoiceNumber").value.trim(),
        date: document.getElementById("invoiceDate").value,
        status: document.getElementById("invoiceStatus").value,
        placeOfSupply: document.getElementById("placeOfSupply").value.trim(),
        customerName: document.getElementById("customerName").value.trim(),
        customerGSTIN: document.getElementById("customerGSTIN").value.trim(),
        customerState: document.getElementById("customerState").value.trim(),
        customerAddress: document.getElementById("customerAddress").value.trim(),
        notes: document.getElementById("invoiceNotes").value.trim(),
        ...totals,
        createdAt: editingId
            ? (data.invoices.find(x => x.id === editingId)?.createdAt || Date.now())
            : Date.now()
    };

    if (data.invoices.some(inv => inv.number === invoice.number && inv.id !== editingId)) {
        showToast("Invoice number already exists.");
        return;
    }

    if (editingId) {
        data.invoices = data.invoices.map(inv => inv.id === editingId ? invoice : inv);
    } else {
        data.invoices.push(invoice);
    }

    saveData();
    renderAll();
    showToast(editingId ? "Invoice updated successfully." : "Invoice saved successfully.");
    showPage("invoices");
});

document.getElementById("clearInvoiceBtn").addEventListener("click", () => {
    if (confirm("Clear all current invoice details?")) resetInvoiceForm();
});

/* ---------------- INVOICE LIST ---------------- */

function renderInvoices() {
    const search = document.getElementById("invoiceSearch").value.toLowerCase();
    const filter = document.getElementById("invoiceFilter").value;

    const invoices = [...data.invoices]
        .filter(inv => {
            const matchSearch = `${inv.number} ${inv.customerName}`.toLowerCase().includes(search);
            const matchFilter = filter === "all" || inv.status === filter;
            return matchSearch && matchFilter;
        })
        .sort((a, b) => b.createdAt - a.createdAt);

    document.getElementById("invoiceTable").innerHTML = invoices.length
        ? invoices.map(inv => `
            <tr>
                <td><strong>${escapeHTML(inv.number)}</strong></td>
                <td>${escapeHTML(inv.customerName)}</td>
                <td>${formatDate(inv.date)}</td>
                <td>${money(inv.gst)}</td>
                <td><strong>${money(inv.total)}</strong></td>
                <td><span class="status ${inv.status}">${escapeHTML(inv.status)}</span></td>
                <td>
                    <button class="action-btn" data-action="print" data-id="${inv.id}">Print</button>
                    <button class="action-btn" data-action="edit" data-id="${inv.id}">Edit</button>
                    <button class="action-btn delete" data-action="delete" data-id="${inv.id}">Delete</button>
                </td>
            </tr>
        `).join("")
        : `<tr><td colspan="7" class="empty-state">No matching invoices found.</td></tr>`;
}

document.getElementById("invoiceSearch").addEventListener("input", renderInvoices);
document.getElementById("invoiceFilter").addEventListener("change", renderInvoices);

document.getElementById("invoiceTable").addEventListener("click", event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const invId = button.dataset.id;
    const action = button.dataset.action;

    if (action === "edit") editInvoice(invId);

    if (action === "print") printInvoice(invId);

    if (action === "delete" && confirm("Delete this invoice permanently?")) {
        data.invoices = data.invoices.filter(inv => inv.id !== invId);
        saveData();
        renderAll();
        showToast("Invoice deleted.");
    }
});

/* ---------------- CUSTOMER MANAGEMENT ---------------- */

function renderCustomers() {
    const search = document.getElementById("customerSearch").value.toLowerCase();

    const customers = data.customers.filter(customer =>
        `${customer.name} ${customer.gstin} ${customer.state}`.toLowerCase().includes(search)
    );

    document.getElementById("customerTable").innerHTML = customers.length
        ? customers.map(customer => `
            <tr>
                <td><strong>${escapeHTML(customer.name)}</strong></td>
                <td>${escapeHTML(customer.gstin || "—")}</td>
                <td>${escapeHTML(customer.state)}</td>
                <td>${escapeHTML(customer.address || "—")}</td>
                <td>
                    <button class="action-btn" data-action="edit" data-id="${customer.id}">Edit</button>
                    <button class="action-btn delete" data-action="delete" data-id="${customer.id}">Delete</button>
                </td>
            </tr>
        `).join("")
        : `<tr><td colspan="5" class="empty-state">No customers added yet.</td></tr>`;
}

document.getElementById("customerSearch").addEventListener("input", renderCustomers);
document.getElementById("addCustomerBtn").addEventListener("click", () => openRecordModal("customer"));

document.getElementById("customerTable").addEventListener("click", event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const record = data.customers.find(item => item.id === button.dataset.id);
    if (!record) return;

    if (button.dataset.action === "edit") openRecordModal("customer", record);

    if (button.dataset.action === "delete" && confirm("Delete this customer?")) {
        data.customers = data.customers.filter(item => item.id !== record.id);
        saveData();
        renderAll();
        showToast("Customer deleted.");
    }
});

/* ---------------- PRODUCT MANAGEMENT ---------------- */

function renderProducts() {
    const search = document.getElementById("productSearch").value.toLowerCase();

    const products = data.products.filter(product =>
        `${product.name} ${product.hsn}`.toLowerCase().includes(search)
    );

    document.getElementById("productTable").innerHTML = products.length
        ? products.map(product => `
            <tr>
                <td><strong>${escapeHTML(product.name)}</strong></td>
                <td>${escapeHTML(product.hsn || "—")}</td>
                <td>${money(product.price)}</td>
                <td>${Number(product.gstRate)}%</td>
                <td>
                    <button class="action-btn" data-action="edit" data-id="${product.id}">Edit</button>
                    <button class="action-btn delete" data-action="delete" data-id="${product.id}">Delete</button>
                </td>
            </tr>
        `).join("")
        : `<tr><td colspan="5" class="empty-state">No products or services added yet.</td></tr>`;
}

document.getElementById("productSearch").addEventListener("input", renderProducts);
document.getElementById("addProductBtn").addEventListener("click", () => openRecordModal("product"));

document.getElementById("productTable").addEventListener("click", event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const record = data.products.find(item => item.id === button.dataset.id);
    if (!record) return;

    if (button.dataset.action === "edit") openRecordModal("product", record);

    if (button.dataset.action === "delete" && confirm("Delete this product?")) {
        data.products = data.products.filter(item => item.id !== record.id);
        saveData();
        renderAll();
        showToast("Product deleted.");
    }
});

/* ---------------- MODAL ---------------- */

function openRecordModal(type, record = null) {
    modalType = type;
    editingRecordId = record?.id || null;

    const isCustomer = type === "customer";

    document.getElementById("modalTitle").textContent =
        record ? (isCustomer ? "Edit Customer" : "Edit Product") :
            (isCustomer ? "Add Customer" : "Add Product");

    document.getElementById("modalSubtitle").textContent =
        isCustomer ? "Enter customer billing information." : "Enter product or service details.";

    const fields = isCustomer ? [
        ["name", "Customer Name", "text", "Enter name", true],
        ["gstin", "GSTIN", "text", "Optional GSTIN", false],
        ["state", "State", "text", "Enter state", true],
        ["address", "Address", "text", "Enter address", false]
    ] : [
        ["name", "Product / Service Name", "text", "Enter product name", true],
        ["hsn", "HSN / SAC Code", "text", "Enter code", false],
        ["price", "Price (₹)", "number", "Enter price", true],
        ["gstRate", "GST Rate (%)", "select", "", true]
    ];

    document.getElementById("modalFields").innerHTML = fields.map(field => {
        const [key, label, typeInput, placeholder, required] = field;
        const value = record?.[key] ?? "";

        if (typeInput === "select") {
            return `
                <label>${label}
                    <select name="${key}" required>
                        ${[0, 5, 12, 18, 28].map(rate =>
                `<option value="${rate}" ${Number(value || 18) === rate ? "selected" : ""}>${rate}%</option>`
            ).join("")}
                    </select>
                </label>`;
        }

        return `
            <label>${label}
                <input name="${key}" type="${typeInput}" placeholder="${placeholder}"
                    value="${escapeHTML(value)}" ${required ? "required" : ""}
                    ${typeInput === "number" ? 'min="0" step="any"' : ""}>
            </label>`;
    }).join("");

    document.getElementById("modalOverlay").classList.add("show");
}

function closeModal() {
    document.getElementById("modalOverlay").classList.remove("show");
    editingRecordId = null;
}

document.getElementById("modalClose").addEventListener("click", closeModal);
document.getElementById("cancelModal").addEventListener("click", closeModal);

document.getElementById("modalOverlay").addEventListener("click", event => {
    if (event.target.id === "modalOverlay") closeModal();
});

document.getElementById("modalForm").addEventListener("submit", event => {
    event.preventDefault();

    const formData = new FormData(event.target);
    const record = Object.fromEntries(formData.entries());

    if (modalType === "product") {
        record.price = Number(record.price);
        record.gstRate = Number(record.gstRate);
    }

    if (editingRecordId) {
        const list = modalType === "customer" ? data.customers : data.products;
        const index = list.findIndex(item => item.id === editingRecordId);
        if (index !== -1) list[index] = { ...list[index], ...record };
    } else {
        record.id = id();
        if (modalType === "customer") data.customers.push(record);
        else data.products.push(record);
    }

    saveData();
    closeModal();
    renderAll();
    showToast("Record saved successfully.");
    event.target.reset();
});

/* ---------------- BUSINESS SETTINGS ---------------- */

function loadBusinessSettings() {
    const b = data.business;

    document.getElementById("businessName").value = b.name || "";
    document.getElementById("businessGSTIN").value = b.gstin || "";
    document.getElementById("businessState").value = b.state || "";
    document.getElementById("businessPhone").value = b.phone || "";
    document.getElementById("businessAddress").value = b.address || "";
    document.getElementById("businessEmail").value = b.email || "";
    document.getElementById("invoicePrefix").value = b.prefix || "INV";
}

document.getElementById("businessForm").addEventListener("submit", event => {
    event.preventDefault();

    data.business = {
        name: document.getElementById("businessName").value.trim(),
        gstin: document.getElementById("businessGSTIN").value.trim(),
        state: document.getElementById("businessState").value.trim(),
        phone: document.getElementById("businessPhone").value.trim(),
        address: document.getElementById("businessAddress").value.trim(),
        email: document.getElementById("businessEmail").value.trim(),
        prefix: document.getElementById("invoicePrefix").value.trim() || "INV"
    };

    saveData();
    showToast("Business details saved.");
    calculateInvoice();
});

/* ---------------- PRINT INVOICE ---------------- */

function printInvoice(invoiceId) {
    const inv = data.invoices.find(item => item.id === invoiceId);
    if (!inv) return;

    const b = data.business;
    const sameState = inv.isSameState;

    const itemRows = inv.items.map((item, index) => {
        const gross = item.qty * item.rate;
        const discountRatio = inv.subtotal > 0 ? inv.discount / inv.subtotal : 0;
        const taxable = gross * (1 - discountRatio);
        const tax = taxable * item.gstRate / 100;

        return `
            <tr>
                <td>${index + 1}</td>
                <td>${escapeHTML(item.name)}</td>
                <td>${escapeHTML(item.hsn || "—")}</td>
                <td>${item.qty}</td>
                <td>${money(item.rate)}</td>
                <td>${item.gstRate}%</td>
                <td>${money(taxable)}</td>
                <td>${money(tax)}</td>
                <td>${money(taxable + tax)}</td>
            </tr>`;
    }).join("");

    document.getElementById("printArea").innerHTML = `
        <div class="invoice-paper">
            <style>
                .invoice-paper {
                    font-family: Arial, sans-serif;
                    padding: 30px;
                    color: #111;
                    background: white;
                    font-size: 12px;
                }
                .invoice-paper h1 { text-align:center; font-size:22px; margin:0 0 20px; }
                .invoice-paper h2 { font-size:16px; margin-bottom:8px; }
                .invoice-paper p { line-height:1.6; margin:3px 0; }
                .invoice-paper .inv-head { display:flex; justify-content:space-between; gap:20px; border-bottom:2px solid #222; padding-bottom:15px; }
                .invoice-paper .inv-info { display:flex; justify-content:space-between; gap:20px; margin:22px 0; }
                .invoice-paper table { width:100%; border-collapse:collapse; margin-top:15px; }
                .invoice-paper th, .invoice-paper td { border:1px solid #bbb; padding:8px; color:#111; font-size:10px; white-space:normal; }
                .invoice-paper th { background:#eee; }
                .invoice-paper .totals { width:300px; margin:20px 0 0 auto; }
                .invoice-paper .totals div { display:flex; justify-content:space-between; padding:6px; border-bottom:1px solid #ddd; }
                .invoice-paper .grand { font-weight:bold; font-size:15px; }
                .invoice-paper .foot { margin-top:35px; display:flex; justify-content:space-between; }
                .invoice-paper .note { margin-top:20px; }
            </style>

            <h1>TAX INVOICE</h1>

            <div class="inv-head">
                <div>
                    <h2>${escapeHTML(b.name || "Business Name")}</h2>
                    <p>${escapeHTML(b.address || "")}</p>
                    <p>GSTIN: ${escapeHTML(b.gstin || "—")}</p>
                    <p>State: ${escapeHTML(b.state || "—")}</p>
                    <p>Phone: ${escapeHTML(b.phone || "—")}</p>
                    <p>Email: ${escapeHTML(b.email || "—")}</p>
                </div>
                <div>
                    <h2>Invoice Details</h2>
                    <p><strong>Invoice No:</strong> ${escapeHTML(inv.number)}</p>
                    <p><strong>Date:</strong> ${formatDate(inv.date)}</p>
                    <p><strong>Place of Supply:</strong> ${escapeHTML(inv.placeOfSupply)}</p>
                    <p><strong>Status:</strong> ${escapeHTML(inv.status)}</p>
                </div>
            </div>

            <div class="inv-info">
                <div>
                    <h2>Bill To</h2>
                    <p><strong>${escapeHTML(inv.customerName)}</strong></p>
                    <p>${escapeHTML(inv.customerAddress || "")}</p>
                    <p>GSTIN: ${escapeHTML(inv.customerGSTIN || "—")}</p>
                    <p>State: ${escapeHTML(inv.customerState)}</p>
                </div>
            </div>

            <table>
                <thead>
                    <tr>
                        <th>#</th><th>Description</th><th>HSN/SAC</th>
                        <th>Qty</th><th>Rate</th><th>GST</th>
                        <th>Taxable Value</th><th>Tax</th><th>Total</th>
                    </tr>
                </thead>
                <tbody>${itemRows}</tbody>
            </table>

            <div class="totals">
                <div><span>Subtotal</span><strong>${money(inv.subtotal)}</strong></div>
                <div><span>Discount</span><strong>${money(inv.discount)}</strong></div>
                ${sameState
            ? `<div><span>CGST</span><strong>${money(inv.cgst)}</strong></div>
                       <div><span>SGST</span><strong>${money(inv.sgst)}</strong></div>`
            : `<div><span>IGST</span><strong>${money(inv.igst)}</strong></div>`}
                <div><span>Round Off</span><strong>${money(inv.roundOff)}</strong></div>
                <div class="grand"><span>Grand Total</span><strong>${money(inv.total)}</strong></div>
            </div>

            <div class="note">
                <strong>Notes:</strong>
                <p>${escapeHTML(inv.notes || "Thank you for your business.")}</p>
            </div>

            <div class="foot">
                <div><strong>Customer Signature</strong></div>
                <div><strong>For ${escapeHTML(b.name || "Business")}</strong><br><br>Authorised Signatory</div>
            </div>
        </div>
    `;

    window.print();
}

document.getElementById("previewInvoiceBtn").addEventListener("click", () => {
    const editingId = document.getElementById("editingInvoiceId").value;
    const inv = data.invoices.find(item => item.id === editingId);

    if (inv) {
        printInvoice(inv.id);
        return;
    }

    const totals = calculateInvoice();
    const customerName = document.getElementById("customerName").value.trim();

    if (!customerName || !totals.items.length || !totals.items.some(item => item.name)) {
        showToast("Enter customer and item details before previewing.");
        return;
    }

    const temporaryId = "__preview__";
    const preview = {
        id: temporaryId,
        number: document.getElementById("invoiceNumber").value,
        date: document.getElementById("invoiceDate").value,
        status: document.getElementById("invoiceStatus").value,
        placeOfSupply: document.getElementById("placeOfSupply").value,
        customerName,
        customerGSTIN: document.getElementById("customerGSTIN").value,
        customerState: document.getElementById("customerState").value,
        customerAddress: document.getElementById("customerAddress").value,
        notes: document.getElementById("invoiceNotes").value,
        ...totals
    };

    data.invoices.push(preview);
    printInvoice(temporaryId);
    data.invoices = data.invoices.filter(item => item.id !== temporaryId);
});

/* ---------------- RESET DATA ---------------- */

document.getElementById("resetDataBtn").addEventListener("click", () => {
    const confirmed = confirm(
        "This will permanently delete all invoices, customers, products and business settings saved by this app. Continue?"
    );

    if (!confirmed) return;

    localStorage.removeItem(STORAGE_KEY);
    data = emptyData();

    renderAll();
    loadBusinessSettings();
    resetInvoiceForm();
    showPage("dashboard");
    showToast("All application data has been reset.");
});

/* ---------------- RENDER EVERYTHING ---------------- */

function renderAll() {
    renderDashboard();
    renderInvoices();
    renderCustomers();
    renderProducts();
}

loadBusinessSettings();
resetInvoiceForm();
renderAll();
showPage("dashboard");