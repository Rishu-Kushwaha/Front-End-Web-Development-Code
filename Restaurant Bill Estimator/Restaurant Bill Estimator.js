
const $ = (id) => document.getElementById(id);

let menuItems = JSON.parse(localStorage.getItem("restropro_menu")) || [];
let cart = [];
let editingId = null;

const money = (amount) =>
    "₹" + Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

function saveMenu() {
    localStorage.setItem("restropro_menu", JSON.stringify(menuItems));
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

$("todayDate").textContent = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
});

// Navigation
document.querySelectorAll(".nav-item").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".nav-item").forEach(item =>
            item.classList.remove("active")
        );

        button.classList.add("active");

        const target = $(button.dataset.target);
        target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
});

// Open item form
function openItemForm() {
    $("itemFormCard").scrollIntoView({ behavior: "smooth", block: "center" });
    $("itemName").focus();
}

$("addItemBtn").addEventListener("click", openItemForm);
$("addItemShortcut").addEventListener("click", openItemForm);

// Menu form
$("menuForm").addEventListener("submit", (event) => {
    event.preventDefault();

    const name = $("itemName").value.trim();
    const category = $("itemCategory").value.trim();
    const price = Number($("itemPrice").value);
    const emoji = $("itemEmoji").value.trim() || "🍽️";

    if (!name || !category || !Number.isFinite(price) || price <= 0 || price > 1000000) {
        alert("Please enter valid item details and price.");
        return;
    }

    if (editingId !== null) {
        const item = menuItems.find(item => item.id === editingId);

        if (item) {
            item.name = name;
            item.category = category;
            item.price = price;
            item.emoji = emoji;
        }
    } else {
        menuItems.push({
            id: Date.now() + Math.random(),
            name,
            category,
            price,
            emoji,
            available: true
        });
    }

    saveMenu();
    resetForm();
    renderMenu();
});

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

    const categories = [...new Set(menuItems.map(item => item.category))];

    $("categoryFilter").innerHTML =
        '<option value="all">All Categories</option>' +
        categories.map(category =>
            `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`
        ).join("");

    if (categories.includes(selectedCategory)) {
        $("categoryFilter").value = selectedCategory;
    }

    const filteredItems = menuItems.filter(item => {
        const matchesSearch = item.name.toLowerCase().includes(search) ||
            item.category.toLowerCase().includes(search);

        const matchesCategory =
            $("categoryFilter").value === "all" ||
            item.category === $("categoryFilter").value;

        return matchesSearch && matchesCategory;
    });

    if (menuItems.length === 0) {
        grid.innerHTML = `
      <div class="empty-menu">
        <div class="empty-icon">🍽️</div>
        <h3>Your menu is empty</h3>
        <p>Add your first food item using the form.</p>
      </div>`;
    } else if (filteredItems.length === 0) {
        grid.innerHTML = `
      <div class="empty-menu">
        <div class="empty-icon">🔍</div>
        <h3>No items found</h3>
        <p>Try another search or category.</p>
      </div>`;
    } else {
        grid.innerHTML = filteredItems.map(item => `
      <div class="menu-card">
        <div class="food-icon">${escapeHTML(item.emoji)}</div>
        <h4>${escapeHTML(item.name)}</h4>
        <p class="category">${escapeHTML(item.category)}</p>
        <div class="menu-price">${money(item.price)}</div>

        <div class="card-actions">
          <button class="add-btn" data-action="add" data-id="${item.id}"
            ${!item.available ? "disabled" : ""}>
            ${item.available ? "+ Add to Order" : "Unavailable"}
          </button>
          <button class="edit-btn" data-action="edit" data-id="${item.id}">Edit</button>
          <button class="delete-btn" data-action="delete" data-id="${item.id}">Delete</button>
        </div>

        <button class="availability-btn ${item.available ? "" : "unavailable"}"
          data-action="toggle" data-id="${item.id}">
          ${item.available ? "● Available" : "● Unavailable"}
        </button>
      </div>
    `).join("");
    }

    updateStats();
}

$("menuGrid").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const id = Number(button.dataset.id);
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
        $("itemEmoji").value = item.emoji;

        $("formTitle").textContent = "Edit Menu Item";
        $("saveItemBtn").textContent = "Update Menu Item";
        $("cancelEdit").classList.remove("hidden");

        openItemForm();
    }

    if (action === "delete") {
        if (!confirm(`Delete "${item.name}" from your menu?`)) return;

        menuItems = menuItems.filter(item => item.id !== id);
        cart = cart.filter(cartItem => cartItem.id !== id);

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

$("menuSearch").addEventListener("input", renderMenu);
$("categoryFilter").addEventListener("change", renderMenu);

// Cart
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

function renderCart() {
    const container = $("cartItems");

    $("emptyCart").classList.toggle("hidden", cart.length > 0);

    $("cartCount").textContent =
        `${cart.reduce((sum, item) => sum + item.quantity, 0)} items`;

    if (cart.length === 0) {
        container.innerHTML = "";
    } else {
        container.innerHTML = cart.map(item => `
      <div class="cart-item">
        <div>
          <h4>${escapeHTML(item.name)}</h4>
          <small>${money(item.price)} × ${item.quantity}</small>
        </div>

        <div class="cart-right">
          <div class="quantity">
            <button data-action="minus" data-id="${item.id}">−</button>
            <strong>${item.quantity}</strong>
            <button data-action="plus" data-id="${item.id}">+</button>
          </div>

          <strong>${money(item.price * item.quantity)}</strong>

          <button class="remove-item" data-action="remove" data-id="${item.id}">×</button>
        </div>
      </div>
    `).join("");
    }

    calculateBill();
}

$("cartItems").addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const id = Number(button.dataset.id);
    const item = cart.find(item => item.id === id);

    if (!item) return;

    if (button.dataset.action === "plus") item.quantity++;
    if (button.dataset.action === "minus") item.quantity--;
    if (button.dataset.action === "remove") item.quantity = 0;

    cart = cart.filter(item => item.quantity > 0);
    renderCart();
});

$("clearCart").addEventListener("click", () => {
    if (cart.length && !confirm("Clear the current order?")) return;
    cart = [];
    renderCart();
});

// Bill calculation
function calculateBill() {
    const subtotal = cart.reduce(
        (sum, item) => sum + item.price * item.quantity, 0
    );

    const discountValue = Math.max(0, Number($("discountValue").value) || 0);
    const discountType = $("discountType").value;
    const gstRate = Math.max(0, Number($("gstRate").value) || 0);
    const serviceRate = Math.max(0, Number($("serviceRate").value) || 0);
    const deliveryCharge = Math.max(0, Number($("deliveryCharge").value) || 0);

    const discount = Math.min(
        subtotal,
        discountType === "percent"
            ? subtotal * Math.min(discountValue, 100) / 100
            : discountValue
    );

    const taxableAmount = Math.max(0, subtotal - discount);
    const service = taxableAmount * serviceRate / 100;
    const gst = (taxableAmount + service) * gstRate / 100;

    const delivery = $("orderType").value === "Delivery"
        ? deliveryCharge
        : 0;

    const total = taxableAmount + service + gst + delivery;

    $("subtotal").textContent = money(subtotal);
    $("discountAmount").textContent = "− " + money(discount);
    $("serviceAmount").textContent = money(service);
    $("gstAmount").textContent = money(gst);
    $("deliveryAmount").textContent = money(delivery);
    $("grandTotal").textContent = money(total);
    $("dashboardTotal").textContent = money(total);
    $("orderCount").textContent = cart.length;

    return {
        subtotal,
        discount,
        service,
        gst,
        delivery,
        total
    };
}

[
    "discountValue",
    "discountType",
    "gstRate",
    "serviceRate",
    "deliveryCharge",
    "orderType"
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

// Generate invoice
$("generateBill").addEventListener("click", () => {
    if (cart.length === 0) {
        alert("Please add at least one item to the order.");
        return;
    }

    const totals = calculateBill();
    const customer = $("customerName").value.trim() || "Walk-in Customer";
    const orderType = $("orderType").value;
    const payment = $("paymentMethod").value;

    const invoiceNumber = "RST-" + Date.now().toString().slice(-8);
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

    printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Restaurant Invoice</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          max-width: 650px;
          margin: 35px auto;
          padding: 20px;
          color: #222;
        }
        h1 { text-align: center; margin-bottom: 5px; }
        .subtitle { text-align: center; color: #777; font-size: 12px; }
        .details {
          display: flex;
          justify-content: space-between;
          margin: 25px 0;
          font-size: 13px;
          line-height: 1.8;
          gap: 15px;
        }
        table { width: 100%; border-collapse: collapse; font-size: 13px; }
        th, td { padding: 12px 8px; border-bottom: 1px solid #ddd; text-align: left; }
        th { background: #f3f3f3; }
        .totals { width: 280px; margin: 20px 0 0 auto; font-size: 13px; }
        .totals div { display: flex; justify-content: space-between; padding: 6px; }
        .grand { border-top: 2px solid #222; font-weight: bold; font-size: 18px; }
        .thanks { text-align: center; margin-top: 40px; font-size: 13px; }
        @media print { body { margin: 0 auto; } }
      </style>
    </head>
    <body>
      <h1>Restaurant Invoice</h1>
      <p class="subtitle">Thank you for dining with us</p>

      <div class="details">
        <div>
          <strong>Invoice:</strong> ${invoiceNumber}<br>
          <strong>Customer:</strong> ${escapeHTML(customer)}<br>
          <strong>Order:</strong> ${escapeHTML(orderType)}
        </div>
        <div>
          <strong>Date:</strong> ${escapeHTML(date)}<br>
          <strong>Payment:</strong> ${escapeHTML(payment)}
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
        <tbody>${rows}</tbody>
      </table>

      <div class="totals">
        <div><span>Subtotal</span><strong>${money(totals.subtotal)}</strong></div>
        <div><span>Discount</span><strong>${money(totals.discount)}</strong></div>
        <div><span>Service Charge</span><strong>${money(totals.service)}</strong></div>
        <div><span>GST</span><strong>${money(totals.gst)}</strong></div>
        <div><span>Delivery</span><strong>${money(totals.delivery)}</strong></div>
        <div class="grand"><span>Grand Total</span><strong>${money(totals.total)}</strong></div>
      </div>

      <p class="thanks">Thank you! Visit Again.</p>
      <script>
        window.onload = function() {
          window.print();
        };
      <\/script>
    </body>
    </html>
  `);

    printWindow.document.close();
});

// Initial rendering
renderMenu();
renderCart();