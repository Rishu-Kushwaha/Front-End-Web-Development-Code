const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

let state = {
    date: new Date()
};

const els = {
    viewTitle: document.getElementById("viewTitle"),
    btnPrev: document.getElementById("btnPrev"),
    btnNext: document.getElementById("btnNext"),
    yearGrid: document.getElementById("yearGrid")
};

function init() {
    bindNav();
    render();
}

function bindNav() {
    els.btnPrev.addEventListener("click", () => navigate(-1));
    els.btnNext.addEventListener("click", () => navigate(1));
}

function navigate(delta) {
    const d = new Date(state.date);
    d.setFullYear(d.getFullYear() + delta);
    state.date = d;
    render();
}

function formatDate(d) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function render() {
    const year = state.date.getFullYear();
    els.viewTitle.textContent = String(year);
    renderYear(year);
}

function renderYear(year) {
    els.yearGrid.innerHTML = "";
    const todayStr = formatDate(new Date());

    for (let m = 0; m < 12; m++) {
        const card = document.createElement("div");
        card.className = "year-month";

        const title = document.createElement("div");
        title.className = "year-month-title";
        title.textContent = `${MONTHS[m]} ${year}`;
        card.appendChild(title);

        const grid = document.createElement("div");
        grid.className = "year-month-grid";

        const firstDay = new Date(year, m, 1).getDay();
        const daysInMonth = new Date(year, m + 1, 0).getDate();

        let day = 1;
        for (let i = 0; i < 6; i++) {
            for (let w = 0; w < 7; w++) {
                const cell = document.createElement("div");
                cell.className = "day-cell";

                const isPrev = i === 0 && w < firstDay;
                const isNext = day > daysInMonth;

                if (isPrev || isNext) {
                    cell.classList.add("other-month");
                    cell.textContent = isPrev
                        ? new Date(year, m, 0 - firstDay + w + 1).getDate()
                        : day - daysInMonth;
                    if (isNext) day++;
                } else {
                    const dateStr = `${year}-${String(m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                    cell.textContent = day;
                    if (dateStr === todayStr) cell.classList.add("today");
                    day++;
                }
                grid.appendChild(cell);
            }
        }

        card.appendChild(grid);
        els.yearGrid.appendChild(card);
    }
}

init();