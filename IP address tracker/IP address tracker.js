/* =========================================================
   1. SETUP MAP
   ========================================================= */
const map = L.map("map", { zoomControl: true }).setView([0, 0], 2);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}).addTo(map);

let marker = null;

/* =========================================================
   2. DOM REFERENCES
   ========================================================= */
const form = document.getElementById("searchForm");
const input = document.getElementById("ipInput");
const btn = document.getElementById("searchBtn");

const ipValue = document.getElementById("ipValue");
const locationValue = document.getElementById("locationValue");
const timezoneValue = document.getElementById("timezoneValue");
const ispValue = document.getElementById("ispValue");
const statusEl = document.getElementById("status");

/* =========================================================
   3. VALIDATION
   ========================================================= */
const IPV4_RE =
    /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
const DOMAIN_RE =
    /^(?!-)[A-Za-z0-9-]{1,63}(?<!-)(\.(?!-)[A-Za-z0-9-]{1,63}(?<!-))+$/;

function isValidQuery(value) {
    return IPV4_RE.test(value) || DOMAIN_RE.test(value);
}

/* =========================================================
   4. STATUS HELPERS
   ========================================================= */
function setStatus(message, isError = false) {
    statusEl.textContent = message;
    statusEl.classList.toggle("loading", !isError && message !== "");
}

function setLoading(loading) {
    btn.disabled = loading;
    if (loading) setStatus("Loading…");
}

/* =========================================================
   5. FETCH GEOLOCATION
   ========================================================= */
async function fetchLocation(query = "") {
    const url = query
        ? `http://ip-api.com/json/${encodeURIComponent(
            query
        )}?fields=status,message,query,city,regionName,country,zip,timezone,isp,lat,lon`
        : `http://ip-api.com/json/?fields=status,message,query,city,regionName,country,zip,timezone,isp,lat,lon`;

    const res = await fetch(url);
    if (!res.ok) throw new Error("Network error while fetching location");

    const data = await res.json();

    if (data.status !== "success") {
        throw new Error(data.message || "Could not resolve that address");
    }

    return data;
}

/* =========================================================
   6. RENDER
   ========================================================= */
function render(data) {
    ipValue.textContent = data.query || "—";

    const locationParts = [
        data.city,
        data.regionName,
        data.country,
        data.zip,
    ].filter(Boolean);
    locationValue.textContent = locationParts.join(", ") || "—";

    timezoneValue.textContent = data.timezone ? `UTC ${data.timezone}` : "—";

    ispValue.textContent = data.isp || "—";

    const lat = data.lat;
    const lon = data.lon;

    if (typeof lat === "number" && typeof lon === "number") {
        map.flyTo([lat, lon], 13, { duration: 1.2 });

        if (marker) {
            marker.setLatLng([lat, lon]);
        } else {
            marker = L.marker([lat, lon]).addTo(map);
        }
    }
}

/* =========================================================
   7. MAIN HANDLER
   ========================================================= */
async function handleSearch(query) {
    setLoading(true);
    setStatus("");

    try {
        const data = await fetchLocation(query);
        render(data);
        setStatus("");
    } catch (err) {
        setStatus(err.message || "Something went wrong. Try again.", true);
    } finally {
        setLoading(false);
    }
}

/* =========================================================
   8. EVENTS
   ========================================================= */
form.addEventListener("submit", (e) => {
    e.preventDefault();

    const query = input.value.trim();

    if (query && !isValidQuery(query)) {
        setStatus("Please enter a valid IP address or domain name.", true);
        return;
    }

    handleSearch(query);
});

/* =========================================================
   9. INITIAL LOAD
   ========================================================= */
handleSearch("");