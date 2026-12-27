
const $ = (id) => document.getElementById(id);

const STORAGE_KEY = "restro_menu";

let menuItems = [];
let cart = [];
let editingId = null;

// Load saved menu safely
try {
    const savedMenu = JSON.parse(localStorage.getItem(STORAGE_KEY));
    menuItems = Array.isArray(savedMenu)
        ? savedMenu.map(item => ({
            ...item,
            id: String(item.id),
            price: Number(item.price) || 0,
            available: item.available !== false
        }))
        : [];
} catch (error) {
    menuItems = [];
}

// Currency formatter
const money = (amount) =>
    "₹" + Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

// Save menu
function saveMenu() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(menuItems));
}

// Prevent HTML injection
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Today's date
$("todayDate").textContent = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric"
});

// Navigation
document.querySelectorAll(".nav-item").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".nav-item").forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        const target = $(button.dataset.target);

        if (target) {
            target.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    });
});

// Open item form
function openItemForm() {
    $("itemFormCard").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

    $("itemName").focus();
}

$("addItemBtn").addEventListener("click", openItemForm);
$("addItemShortcut").addEventListener("click", openItemForm);

// Menu form
$("menuForm").addEventListener("submit", event => {
    event.preventDefault();

    const name = $("itemName").value.trim();
    const category = $("itemCategory").value.trim();
    const price = Number($("itemPrice").value);

    if (
        !name ||
        !category ||
        !Number.isFinite(price) ||
        price <= 0 ||
        price > 1000000
    ) {
        alert("Please enter valid item details and price.");
        return;
    }

    if (editingId !== null) {
        const item = menuItems.find(item => item.id === editingId);

        if (item) {
            item.name = name;
            item.category = category;
            item.price = price;

            // Update cart details if this item is already in the order
            const cartItem = cart.find(cartItem => cartItem.id === editingId);

            if (cartItem) {
                cartItem.name = name;
                cartItem.price = price;
            }
        }
    } else {
        menuItems.push({
            id: Date.now().toString() + Math.random().toString(16).slice(2),
            name,
            category,
            price,
            available: true
        });
    }

    saveMenu();
    resetForm();
    renderMenu();
    renderCart();
});

// Reset form
function resetForm() {
    editingId = null;

    $("menuForm").reset();
    $("formTitle").textContent = "Add Menu Item";
    $("saveItemBtn").textContent = "Save Menu Item";
    $("cancelEdit").classList.add("hidden");
}

$("cancelEdit").addEventListener("click", resetForm);

// Render menu
function renderMenu() {
    const grid = $("menuGrid");
    const search = $("menuSearch").value.toLowerCase().trim();
    const selectedCategory = $("categoryFilter").value;

    const categories = [
        ...new Set(menuItems.map(item => item.category))
    ];

    $("categoryFilter").innerHTML =
        '<option value="all">All Categories</option>' +
        categories.map(category => `
            <option value="${escapeHTML(category)}">
                ${escapeHTML(category)}
            </option>
        `).join("");

    if (categories.includes(selectedCategory)) {
        $("categoryFilter").value = selectedCategory;
    }

    const activeCategory = $("categoryFilter").value;

    const filteredItems = menuItems.filter(item => {
        const matchesSearch =
            item.name.toLowerCase().includes(search) ||
            item.category.toLowerCase().includes(search);

        const matchesCategory =
            activeCategory === "all" ||
            item.category === activeCategory;

        return matchesSearch && matchesCategory;
    });

    if (menuItems.length === 0) {
        grid.innerHTML = `
            <div class="empty-menu">
                <div class="empty-icon">🍽️</div>
                <h3>Your menu is empty</h3>
                <p>Add your first food item using the form.</p>
            </div>
        `;
    } else if (filteredItems.length === 0) {
        grid.innerHTML = `
            <div class="empty-menu">
                <div class="empty-icon">🔍</div>
                <h3>No items found</h3>
                <p>Try another search or category.</p>
            </div>
        `;
    } else {
        grid.innerHTML = filteredItems.map(item => `
            <div class="menu-card">
                <h4>${escapeHTML(item.name)}</h4>

                <p class="category">
                    ${escapeHTML(item.category)}
                </p>

                <div class="menu-price">
                    ${money(item.price)}
                </div>

                <div class="card-actions">
                    <button
                        class="add-btn"
                        data-action="add"
                        data-id="${escapeHTML(item.id)}"
                        ${!item.available ? "disabled" : ""}
                    >
                        ${item.available ? "+ Add to Order" : "Unavailable"}
                    </button>

                    <button
                        class="edit-btn"
                        data-action="edit"
                        data-id="${escapeHTML(item.id)}"
                    >
                        Edit
                    </button>

                    <button
                        class="delete-btn"
                        data-action="delete"
                        data-id="${escapeHTML(item.id)}"
                    >
                        Delete
                    </button>
                </div>

                <button
                    class="availability-btn ${item.available ? "" : "unavailable"}"
                    data-action="toggle"
                    data-id="${escapeHTML(item.id)}"
                >
                    ${item.available ? "● Available" : "● Unavailable"}
                </button>
            </div>
        `).join("");
    }

    updateStats();
}

// Menu button actions
$("menuGrid").addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    const item = menuItems.find(item => item.id === id);

    if (!item) return;

    if (action === "add") {
        addToCart(id);
    }

    if (action === "edit") {
        editingId = id;

        $("itemName").value = item.name;
        $("itemCategory").value = item.category;
        $("itemPrice").value = item.price;

        $("formTitle").textContent = "Edit Menu Item";
        $("saveItemBtn").textContent = "Update Menu Item";
        $("cancelEdit").classList.remove("hidden");

        openItemForm();
    }

    if (action === "delete") {
        if (!confirm(`Delete "${item.name}" from your menu?`)) {
            return;
        }

        menuItems = menuItems.filter(item => item.id !== id);
        cart = cart.filter(item => item.id !== id);

        if (editingId === id) {
            resetForm();
        }

        saveMenu();
        renderMenu();
        renderCart();
    }

    if (action === "toggle") {
        item.available = !item.available;

        if (!item.available) {
            cart = cart.filter(cartItem => cartItem.id !== id);
            renderCart();
        }

        saveMenu();
        renderMenu();
    }
});

// Search and category filter
$("menuSearch").addEventListener("input", renderMenu);
$("categoryFilter").addEventListener("change", renderMenu);

// Add item to cart
function addToCart(id) {
    const item = menuItems.find(item => item.id === id);

    if (!item || !item.available) return;

    const existing = cart.find(cartItem => cartItem.id === id);

    if (existing) {
        existing.quantity++;
    } else {
        cart.push({
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: 1
        });
    }

    renderCart();
}

// Render cart
function renderCart() {
    const container = $("cartItems");

    const totalQuantity = cart.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    $("emptyCart").classList.toggle("hidden", cart.length > 0);

    $("cartCount").textContent =
        `${totalQuantity} items`;

    if (cart.length === 0) {
        container.innerHTML = "";
    } else {
        container.innerHTML = cart.map(item => `
            <div class="cart-item">
                <div>
                    <h4>${escapeHTML(item.name)}</h4>
                    <small>
                        ${money(item.price)} × ${item.quantity}
                    </small>
                </div>

                <div class="cart-right">
                    <div class="quantity">
                        <button
                            data-action="minus"
                            data-id="${escapeHTML(item.id)}"
                        >−</button>

                        <strong>${item.quantity}</strong>

                        <button
                            data-action="plus"
                            data-id="${escapeHTML(item.id)}"
                        >+</button>
                    </div>

                    <strong>
                        ${money(item.price * item.quantity)}
                    </strong>

                    <button
                        class="remove-item"
                        data-action="remove"
                        data-id="${escapeHTML(item.id)}"
                    >×</button>
                </div>
            </div>
        `).join("");
    }

    calculateBill();
}

// Cart button actions
$("cartItems").addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = button.dataset.id;
    const item = cart.find(item => item.id === id);

    if (!item) return;

    const action = button.dataset.action;

    if (action === "plus") {
        item.quantity++;
    }

    if (action === "minus") {
        item.quantity--;
    }

    if (action === "remove") {
        item.quantity = 0;
    }

    cart = cart.filter(item => item.quantity > 0);

    renderCart();
});

// Clear order
$("clearCart").addEventListener("click", () => {
    if (cart.length && !confirm("Clear the current order?")) {
        return;
    }

    cart = [];
    renderCart();
});

// Calculate bill
function calculateBill() {
    const subtotal = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    const discountValue = Math.max(
        0,
        Number($("discountValue").value) || 0
    );

    const discountType = $("discountType").value;

    const gstRate = Math.min(
        100,
        Math.max(0, Number($("gstRate").value) || 0)
    );

    let discount = 0;

    if (discountType === "percent") {
        discount = subtotal * Math.min(discountValue, 100) / 100;
    } else {
        discount = discountValue;
    }

    discount = Math.min(subtotal, discount);

    const taxableAmount = Math.max(0, subtotal - discount);

    const gst = taxableAmount * gstRate / 100;

    const total = taxableAmount + gst;

    // Update bill summary live
    $("subtotal").textContent = money(subtotal);

    $("discountAmount").textContent =
        "− " + money(discount);

    $("gstAmount").textContent = money(gst);

    $("grandTotal").textContent = money(total);

    $("dashboardTotal").textContent = money(total);

    $("orderCount").textContent = cart.length;

    return {
        subtotal,
        discount,
        taxableAmount,
        gst,
        total,
        gstRate
    };
}

// Live calculation
[
    "discountValue",
    "discountType",
    "gstRate"
].forEach(id => {
    $(id).addEventListener("input", calculateBill);
    $(id).addEventListener("change", calculateBill);
});

// Dashboard statistics
function updateStats() {
    $("totalItems").textContent = menuItems.length;

    $("availableItems").textContent =
        menuItems.filter(item => item.available).length;
}

// Generate and print invoice
$("generateBill").addEventListener("click", () => {
    if (cart.length === 0) {
        alert("Please add at least one item to the order.");
        return;
    }

    const totals = calculateBill();

    const customer =
        $("customerName").value.trim() || "Walk-in Customer";

    const orderType = $("orderType").value;

    const invoiceNumber =
        "RST-" + Date.now().toString().slice(-8);

    const date = new Date().toLocaleString("en-IN");

    const rows = cart.map(item => `
        <tr>
            <td>${escapeHTML(item.name)}</td>
            <td>${item.quantity}</td>
            <td>${money(item.price)}</td>
            <td>${money(item.price * item.quantity)}</td>
        </tr>
    `).join("");

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        alert("Please allow pop-ups to print your bill.");
        return;
    }

    printWindow.document.open();

    printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <title>Restaurant Invoice</title>

            <style>
                * {
                    box-sizing: border-box;
                }

                body {
                    font-family: Arial, sans-serif;
                    max-width: 650px;
                    margin: 35px auto;
                    padding: 20px;
                    color: #222;
                }

                h1 {
                    text-align: center;
                    margin-bottom: 5px;
                }

                .subtitle {
                    text-align: center;
                    color: #777;
                    font-size: 12px;
                }

                .details {
                    display: flex;
                    justify-content: space-between;
                    margin: 25px 0;
                    font-size: 13px;
                    line-height: 1.8;
                    gap: 15px;
                }

                table {
                    width: 100%;
                    border-collapse: collapse;
                    font-size: 13px;
                }

                th, td {
                    padding: 12px 8px;
                    border-bottom: 1px solid #ddd;
                    text-align: left;
                }

                th {
                    background: #f3f3f3;
                }

                .totals {
                    width: 280px;
                    max-width: 100%;
                    margin: 20px 0 0 auto;
                    font-size: 13px;
                }

                .totals div {
                    display: flex;
                    justify-content: space-between;
                    padding: 6px;
                }

                .grand {
                    border-top: 2px solid #222;
                    font-weight: bold;
                    font-size: 18px;
                }

                .thanks {
                    text-align: center;
                    margin-top: 40px;
                    font-size: 13px;
                }

                @media print {
                    body {
                        margin: 0 auto;
                    }
                }
            </style>
        </head>

        <body>
            <h1>Restro</h1>
            <p class="subtitle">Restaurant Invoice</p>

            <div class="details">
                <div>
                    <strong>Invoice:</strong> ${invoiceNumber}<br>
                    <strong>Customer:</strong> ${escapeHTML(customer)}<br>
                    <strong>Order:</strong> ${escapeHTML(orderType)}
                </div>

                <div>
                    <strong>Date:</strong> ${escapeHTML(date)}<br>
                </div>
            </div>

            <table>
                <thead>
                    <tr>
                        <th>Item</th>
                        <th>Qty</th>
                        <th>Price</th>
                        <th>Amount</th>
                    </tr>
                </thead>

                <tbody>
                    ${rows}
                </tbody>
            </table>

            <div class="totals">
                <div>
                    <span>Subtotal</span>
                    <strong>${money(totals.subtotal)}</strong>
                </div>

                <div>
                    <span>Discount</span>
                    <strong>${money(totals.discount)}</strong>
                </div>

                <div>
                    <span>GST (${totals.gstRate}%)</span>
                    <strong>${money(totals.gst)}</strong>
                </div>

                <div class="grand">
                    <span>Grand Total</span>
                    <strong>${money(totals.total)}</strong>
                </div>
            </div>

            <p class="thanks">Thank you! Visit Again.</p>
        </body>
        </html>
    `);

    printWindow.document.close();

    printWindow.onload = () => {
        printWindow.focus();
        printWindow.print();
    };
});

// Initial rendering
renderMenu();
renderCart();