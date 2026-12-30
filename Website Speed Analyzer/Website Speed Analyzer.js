const $ = (selector) => document.querySelector(selector);

const form = $("#analyzeForm");
const urlInput = $("#urlInput");
const analyzeBtn = $("#analyzeBtn");
const progressWrap = $("#progressWrap");
const progressBar = $("#progressBar");
const progressText = $("#progressText");
const progressPercent = $("#progressPercent");
const errorBox = $("#errorBox");
const results = $("#results");

let latestReport = null;
let history = loadHistory();

function loadHistory() {
    try {
        return JSON.parse(localStorage.getItem("speedlyHistory") || "[]");
    } catch {
        return [];
    }
}

function saveHistory() {
    try {
        localStorage.setItem("speedlyHistory", JSON.stringify(history.slice(0, 20)));
    } catch {
        showToast("Could not save history in this browser.");
    }
}

function setProgress(percent, message) {
    progressBar.style.width = `${percent}%`;
    progressPercent.textContent = `${percent}%`;
    progressText.textContent = message;
}

function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.remove("hidden");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.add("hidden"), 3000);
}

function validateUrl(value) {
    let input = value.trim();

    if (!input) throw new Error("Please enter a website URL.");

    if (!/^https?:\/\//i.test(input)) {
        input = "https://" + input;
    }

    let parsed;
    try {
        parsed = new URL(input);
    } catch {
        throw new Error("Please enter a valid website URL.");
    }

    if (!["http:", "https:"].includes(parsed.protocol)) {
        throw new Error("Only HTTP and HTTPS websites are supported.");
    }

    if (!parsed.hostname.includes(".") || parsed.hostname.includes(" ")) {
        throw new Error("Please enter a valid public website domain.");
    }

    return parsed;
}

function safeHeader(response, name) {
    try {
        return response.headers.get(name) || "Not exposed";
    } catch {
        return "Not exposed";
    }
}

async function makeRequest(url, method, timeoutMs = 15000) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    const start = performance.now();

    try {
        const response = await fetch(url, {
            method,
            mode: "cors",
            redirect: "follow",
            cache: "no-store",
            signal: controller.signal
        });

        const elapsed = performance.now() - start;

        // We only need response headers. Do not download the whole page.
        if (response.body) {
            try {
                await response.body.cancel();
            } catch {
                // Some browser responses do not allow cancellation.
            }
        }

        return { response, elapsed, method };
    } finally {
        clearTimeout(timeout);
    }
}

async function inspectWebsite(url) {
    let request;

    try {
        request = await makeRequest(url.href, "HEAD");

        // Some servers do not support HEAD. Retry with GET.
        if ([405, 501].includes(request.response.status)) {
            request = await makeRequest(url.href, "GET");
        }
    } catch (error) {
        if (error.name === "AbortError") {
            throw new Error("The request timed out. The website may be slow or unreachable.");
        }

        throw new Error(
            "The browser could not read this website's response. CORS or network restrictions may be blocking the request."
        );
    }

    const response = request.response;
    const finalUrl = response.url || url.href;

    return {
        requestedUrl: url.href,
        finalUrl,
        domain: new URL(finalUrl).hostname,
        protocol: new URL(finalUrl).protocol,
        responseTime: Math.round(request.elapsed),
        status: response.status,
        statusText: response.statusText || "Response received",
        method: request.method,
        contentType: safeHeader(response, "content-type"),
        contentLength: safeHeader(response, "content-length"),
        cacheControl: safeHeader(response, "cache-control"),
        server: safeHeader(response, "server"),
        contentEncoding: safeHeader(response, "content-encoding"),
        redirected: response.redirected,
        analyzedAt: new Date().toISOString()
    };
}

function createChecks(report) {
    const checks = [];

    checks.push({
        name: "Website response",
        status: report.status >= 200 && report.status < 400 ? "pass" : "fail",
        label: report.status >= 200 && report.status < 400 ? "Passed" : "Check",
        description: `Server returned HTTP ${report.status} ${report.statusText}.`
    });

    checks.push({
        name: "HTTPS connection",
        status: report.protocol === "https:" ? "pass" : "warn",
        label: report.protocol === "https:" ? "Secure scheme" : "Not secure",
        description: report.protocol === "https:"
            ? "The requested page uses HTTPS."
            : "The requested page uses HTTP instead of HTTPS."
    });

    checks.push({
        name: "Response time",
        status: report.responseTime < 800 ? "pass" : report.responseTime < 2000 ? "warn" : "fail",
        label: `${report.responseTime} ms`,
        description: "Time measured for this browser request. This is not full page load time."
    });

    checks.push({
        name: "Redirect",
        status: report.redirected ? "warn" : "pass",
        label: report.redirected ? "Redirect detected" : "No redirect detected",
        description: report.redirected
            ? "The server redirected the request to another URL."
            : "The browser did not observe a redirect."
    });

    checks.push({
        name: "Content type",
        status: report.contentType.toLowerCase().includes("text/html") ? "pass" : "na",
        label: report.contentType,
        description: "Content-Type is visible only when the server exposes this response header."
    });

    checks.push({
        name: "Cache policy",
        status: report.cacheControl !== "Not exposed" ? "pass" : "na",
        label: report.cacheControl,
        description: "Cache-Control header visibility depends on the website's CORS configuration."
    });

    checks.push({
        name: "Page SEO metadata",
        status: "na",
        label: "Not measured",
        description: "The browser cannot inspect the target page's HTML without readable cross-origin access."
    });

    return checks;
}

function renderChecks(checks) {
    const icons = { pass: "✓", warn: "!", fail: "×", na: "—" };

    $("#checksList").innerHTML = checks.map(check => `
    <div class="check-row">
      <div class="check-icon ${check.status}">${icons[check.status]}</div>
      <div class="check-copy">
        <b>${escapeHTML(check.name)}</b>
        <small>${escapeHTML(check.description)}</small>
      </div>
      <span class="check-state">${escapeHTML(check.label)}</span>
    </div>
  `).join("");
}

function renderDetails(report) {
    const rows = [
        ["Request method", report.method],
        ["Requested URL", report.requestedUrl],
        ["Final URL", report.finalUrl],
        ["Content length", report.contentLength],
        ["Content encoding", report.contentEncoding],
        ["Server header", report.server],
        ["Cache-Control", report.cacheControl],
        ["Analyzed at", new Date(report.analyzedAt).toLocaleString()]
    ];

    $("#detailList").innerHTML = rows.map(([label, value]) => `
    <div class="detail-row">
      <span>${escapeHTML(label)}</span>
      <b>${escapeHTML(String(value))}</b>
    </div>
  `).join("");
}

function renderReport(report) {
    $("#resultDomain").textContent = report.domain;
    $("#resultUrl").textContent = report.finalUrl;
    $("#responseTime").textContent = `${report.responseTime} ms`;
    $("#httpStatus").textContent = report.status;
    $("#statusDescription").textContent = report.statusText;
    $("#httpsStatus").textContent = report.protocol === "https:" ? "Secure" : "HTTP";
    $("#contentType").textContent = report.contentType;

    renderChecks(createChecks(report));
    renderDetails(report);

    results.classList.remove("hidden");
    results.scrollIntoView({ behavior: "smooth", block: "start" });
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function renderHistory() {
    const container = $("#historyList");

    if (!history.length) {
        container.innerHTML = `
      <div class="empty-state">
        <span>◷</span>
        <b>No analysis yet</b>
        <p>Your completed website checks will appear here.</p>
      </div>`;
        return;
    }

    container.innerHTML = history.map((item, index) => `
    <div class="history-row">
      <div class="history-icon">↗</div>
      <div class="history-info">
        <b>${escapeHTML(item.domain)}</b>
        <small>${escapeHTML(item.status)} · ${escapeHTML(item.responseTime)} ms</small>
      </div>
      <span class="history-time">${new Date(item.analyzedAt).toLocaleString()}</span>
      <button class="secondary-btn" data-history="${index}">View</button>
    </div>
  `).join("");

    container.querySelectorAll("[data-history]").forEach(button => {
        button.addEventListener("click", () => {
            const item = history[Number(button.dataset.history)];
            latestReport = item;
            renderReport(item);
        });
    });
}

function exportReport() {
    if (!latestReport) {
        showToast("Analyze a website first.");
        return;
    }

    const report = {
        application: "Speedly Browser-Based Website Analyzer",
        reportType: "Browser-side diagnostic",
        note: "This report is not a Google Lighthouse audit. Browser CORS restrictions may limit available data.",
        website: latestReport,
        checks: createChecks(latestReport),
        advancedMetrics: {
            LCP: "Not measured",
            CLS: "Not measured",
            TBT: "Not measured",
            FCP: "Not measured",
            lighthouseScore: "Not measured"
        }
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], {
        type: "application/json"
    });

    const link = document.createElement("a");
    const objectUrl = URL.createObjectURL(blob);

    link.href = objectUrl;
    link.download = `speedly-report-${latestReport.domain}.json`;
    link.click();

    URL.revokeObjectURL(objectUrl);
    showToast("JSON report exported.");
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    errorBox.classList.add("hidden");
    results.classList.add("hidden");
    progressWrap.classList.remove("hidden");
    analyzeBtn.disabled = true;
    analyzeBtn.querySelector("span").textContent = "Analyzing...";

    try {
        setProgress(15, "Validating website URL...");
        const url = validateUrl(urlInput.value);

        setProgress(35, "Sending browser request...");
        const report = await inspectWebsite(url);

        setProgress(80, "Processing real response data...");
        report.checks = createChecks(report);

        setProgress(100, "Analysis completed.");
        latestReport = report;

        history.unshift(report);
        history = history.slice(0, 20);
        saveHistory();
        renderHistory();
        renderReport(report);

    } catch (error) {
        errorBox.textContent = error.message || "Unable to analyze this website.";
        errorBox.classList.remove("hidden");
        setProgress(0, "Analysis could not be completed.");
    } finally {
        analyzeBtn.disabled = false;
        analyzeBtn.querySelector("span").textContent = "Analyze website";
        setTimeout(() => progressWrap.classList.add("hidden"), 1800);
    }
});

$("#exportBtn").addEventListener("click", exportReport);

$("#clearHistoryBtn").addEventListener("click", () => {
    if (!history.length) {
        showToast("History is already empty.");
        return;
    }

    if (!confirm("Clear all saved analysis history?")) return;

    history = [];
    saveHistory();
    renderHistory();
    showToast("Analysis history cleared.");
});

$("#themeBtn").addEventListener("click", () => {
    document.body.classList.toggle("light");
    const isLight = document.body.classList.contains("light");

    try {
        localStorage.setItem("speedlyTheme", isLight ? "light" : "dark");
    } catch {
        // Theme still works for this session.
    }
});

$("#menuBtn").addEventListener("click", () => {
    $("#sidebar").classList.toggle("open");
});

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
        document.querySelectorAll(".nav-link").forEach(item => item.classList.remove("active"));
        link.classList.add("active");
        $("#sidebar").classList.remove("open");
    });
});

// Restore saved theme.
try {
    if (localStorage.getItem("speedlyTheme") === "light") {
        document.body.classList.add("light");
    }
} catch {
    // Default dark theme.
}

renderHistory();