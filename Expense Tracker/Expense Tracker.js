const $ = id => document.getElementById(id);

const categories = {
  expense: ["Food", "Transport", "Rent", "Bills", "Shopping", "Health", "Education", "Entertainment", "Other"],
  income: ["Salary", "Freelance", "Pocket money", "Gift", "Other"]
};

const load = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const store = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { alert("Data could not be saved in this browser."); }
};

let items = load("transactions", []);
let budget = load("budget", 0);
let editId = null;

const money = n => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const safe = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const sum = (list, type) => list.filter(t => t.type === type).reduce((a, t) => a + Math.round(t.amount * 100), 0) / 100;

function fillCategories() {
  $("category").innerHTML = categories[$("type").value].map(c => `<option>${c}</option>`).join("");
}

function resetForm() {
  editId = null;
  $("form").reset();
  fillCategories();
  $("date").value = today();
  $("formTitle").textContent = $("save").textContent = "Add transaction";
  $("cancel").hidden = true;
}

function monthItems() {
  return items.filter(t => t.date.startsWith($("month").value));
}

function render() {
  const month = monthItems();
  const income = sum(month, "income");
  const expense = sum(month, "expense");
  $("income").textContent = money(income);
  $("expense").textContent = money(expense);
  $("balance").textContent = money(Math.round((income - expense) * 100) / 100);

  $("budget").value = budget || "";
  $("progress").value = budget ? Math.min(100, expense / budget * 100) : 0;
  $("budgetText").textContent = !budget ? "No budget set."
    : expense > budget ? `Over budget by ${money(expense - budget)}`
      : `${money(budget - expense)} left to spend`;
  $("budgetText").className = budget && expense > budget ? "out" : "";

  const totals = {};
  month.filter(t => t.type === "expense").forEach(t => totals[t.category] = (totals[t.category] || 0) + t.amount);
  $("chart").innerHTML = Object.entries(totals).sort((a, b) => b[1] - a[1]).map(([name, value]) => `
    <div class="bar"><div><span>${safe(name)}</span><span>${money(value)}</span></div>
    <i style="width:${value / expense * 100}%"></i></div>`).join("") || "<p>No expenses this month.</p>";

  const query = $("search").value.toLowerCase();
  const filter = $("filter").value;
  const shown = month
    .filter(t => (filter === "all" || t.type === filter) && `${t.desc} ${t.category}`.toLowerCase().includes(query))
    .sort((a, b) => b.date.localeCompare(a.date));

  $("list").innerHTML = shown.map(t => `
    <li>
      <span class="info">${safe(t.desc)}<small>${safe(t.category)}, ${safe(t.date)}</small></span>
      <strong class="${t.type === "income" ? "in" : "out"}">${t.type === "income" ? "+" : "−"}${money(t.amount)}</strong>
      <button data-edit="${t.id}">Edit</button>
      <button data-delete="${t.id}">Delete</button>
    </li>`).join("") || "<li>No transactions found. Add one using the form.</li>";
}

$("form").addEventListener("submit", e => {
  e.preventDefault();
  const item = {
    id: editId || Date.now(),
    type: $("type").value,
    desc: $("desc").value.trim(),
    amount: Number($("amount").value),
    category: $("category").value,
    date: $("date").value
  };
  if (!item.desc) return $("desc").focus();
  items = editId ? items.map(t => t.id === editId ? item : t) : [...items, item];
  store("transactions", items);
  $("month").value = item.date.slice(0, 7);
  resetForm();
  render();
});

$("list").addEventListener("click", e => {
  const { edit, delete: del } = e.target.dataset;
  if (del && confirm("Delete this transaction?")) {
    items = items.filter(t => t.id !== Number(del));
    store("transactions", items);
    if (editId === Number(del)) resetForm();
    render();
  }
  if (edit) {
    const t = items.find(x => x.id === Number(edit));
    editId = t.id;
    $("type").value = t.type;
    fillCategories();
    ["desc", "amount", "category", "date"].forEach(k => $(k).value = t[k]);
    $("formTitle").textContent = "Edit transaction";
    $("save").textContent = "Save changes";
    $("cancel").hidden = false;
    $("desc").focus();
  }
});

$("export").addEventListener("click", () => {
  const cell = v => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const rows = [["Date", "Type", "Category", "Description", "Amount"],
  ...monthItems().map(t => [t.date, t.type, t.category, t.desc, t.amount])];
  const blob = new Blob(["\ufeff" + rows.map(r => r.map(cell).join(",")).join("\n")], { type: "text/csv" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `expenses-${$("month").value || "all"}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
});

$("budget").addEventListener("change", e => {
  budget = Math.max(0, Number(e.target.value));
  store("budget", budget);
  render();
});
$("type").addEventListener("change", fillCategories);
$("cancel").addEventListener("click", resetForm);
["month", "search", "filter"].forEach(id => $(id).addEventListener("input", render));

$("month").value = today().slice(0, 7);
resetForm();
render();