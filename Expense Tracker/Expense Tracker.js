let transactions = JSON.parse(localStorage.getItem('expenses_data')) || [];

document.getElementById('date').valueAsDate = new Date();

const formatCurrency = (num) => {
    return '₹' + Number(num).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
};

document.getElementById('txForm').addEventListener('submit', function (e) {
    e.preventDefault();

    const tx = {
        id: Date.now(),
        type: document.getElementById('type').value,
        title: document.getElementById('title').value.trim(),
        amount: parseFloat(document.getElementById('amount').value),
        category: document.getElementById('category').value,
        date: document.getElementById('date').value
    };

    transactions.unshift(tx);
    saveAndRender();
    this.reset();
    document.getElementById('date').valueAsDate = new Date();
});

function deleteTx(id) {
    transactions = transactions.filter(t => t.id !== id);
    saveAndRender();
}

function clearAll() {
    if (confirm('Delete all transactions permanently?')) {
        transactions = [];
        saveAndRender();
    }
}

function saveAndRender() {
    localStorage.setItem('expenses_data', JSON.stringify(transactions));
    render();
}

function render() {
    const search = document.getElementById('searchInput').value.toLowerCase();
    const filterCat = document.getElementById('filterCategory').value;

    let income = 0;
    let expense = 0;
    const catTotals = {};

    transactions.forEach(t => {
        if (t.type === 'income') {
            income += t.amount;
        } else {
            expense += t.amount;
            catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
        }
    });

    document.getElementById('balance').textContent = formatCurrency(income - expense);
    document.getElementById('income').textContent = '+' + formatCurrency(income);
    document.getElementById('expense').textContent = '-' + formatCurrency(expense);

    const breakdownEl = document.getElementById('categoryBreakdown');
    if (expense === 0) {
        breakdownEl.innerHTML = '<p style="color: var(--muted); font-size: 0.9rem;">No expenses recorded yet.</p>';
    } else {
        breakdownEl.innerHTML = Object.entries(catTotals)
            .sort((a, b) => b[1] - a[1])
            .map(([cat, amt]) => {
                const pct = ((amt / expense) * 100).toFixed(1);
                return `
          <div class="cat-item">
            <div class="cat-header">
              <span>${cat}</span>
              <span>${formatCurrency(amt)} (${pct}%)</span>
            </div>
            <div class="bar-bg">
              <div class="bar-fill" style="width: ${pct}%"></div>
            </div>
          </div>
        `;
            }).join('');
    }

    const filtered = transactions.filter(t => {
        const matchesSearch = t.title.toLowerCase().includes(search);
        const matchesCat = filterCat === 'ALL' || t.category === filterCat;
        return matchesSearch && matchesCat;
    });

    const listEl = document.getElementById('txList');
    if (filtered.length === 0) {
        listEl.innerHTML = '<li class="empty-state">No transactions found.</li>';
        return;
    }

    listEl.innerHTML = filtered.map(t => `
    <li class="tx-item">
      <div class="tx-info">
        <div class="tx-title">${t.title}</div>
        <div class="tx-meta">${t.category} • ${t.date}</div>
      </div>
      <div class="tx-right">
        <span class="tx-amount ${t.type === 'income' ? 'income-text' : 'expense-text'}">
          ${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}
        </span>
        <button class="delete-btn" onclick="deleteTx(${t.id})" title="Delete">&times;</button>
      </div>
    </li>
  `).join('');
}

function exportCSV() {
    if (transactions.length === 0) return alert('No data to export.');

    const headers = ['Date', 'Title', 'Category', 'Type', 'Amount'];
    const rows = transactions.map(t => [
        t.date,
        `"${t.title.replace(/"/g, '""')}"`,
        `"${t.category}"`,
        t.type,
        t.amount
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `expenses_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
}

render();