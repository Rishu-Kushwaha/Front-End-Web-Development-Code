"use strict";

/* TARIFF CONFIGURATION */

const TARIFFS = {
    domestic: {
        slabs: [
            { limit: 100, rate: 3.00 },
            { limit: 150, rate: 3.50 },
            { limit: 300, rate: 5.00 },
            { limit: Infinity, rate: 6.50 }
        ],
        fixedPerKW: 50
    },

    commercial: {
        slabs: [
            { limit: 100, rate: 6.00 },
            { limit: 200, rate: 7.00 },
            { limit: 500, rate: 8.00 },
            { limit: Infinity, rate: 9.00 }
        ],
        fixedPerKW: 100
    }
};

/* SAMPLE METER CHARGES */

const METER_CHARGES = {
    single: 10,
    double: 30,
    three: 30
};

/* ELEMENTS */

const $ = (id) => document.getElementById(id);
const form = $("billForm");

let lastCalculation = null;

/* MONEY FORMAT */

function money(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
}

/* NUMBER FORMAT */

function formatNumber(value) {
    return Number(value).toLocaleString("en-IN", {
        maximumFractionDigits: 2
    });
}

/* INITIALIZE BILLING MONTH */

function initializeMonth() {
    const today = new Date();

    const month = String(
        today.getMonth() + 1
    ).padStart(2, "0");

    $("billingMonth").value =
        `${today.getFullYear()}-${month}`;
}

/* ENERGY SLAB CALCULATION */

function calculateEnergyCharges(units, slabs) {
    let remainingUnits = units;
    let previousLimit = 0;
    let total = 0;

    const breakdown = [];

    for (const slab of slabs) {
        if (remainingUnits <= 0) break;

        const capacity = slab.limit === Infinity
            ? remainingUnits
            : slab.limit - previousLimit;

        const consumed = Math.min(
            remainingUnits,
            capacity
        );

        const charge = consumed * slab.rate;

        total += charge;

        breakdown.push({
            units: consumed,
            rate: slab.rate,
            amount: charge
        });

        remainingUnits -= consumed;
        previousLimit = slab.limit;
    }

    return {
        total,
        breakdown
    };
}

/* UPDATE CONNECTION */

function updateConnection() {
    const connection = $("connection").value;

    $("statConnection").textContent =
        connection === "domestic"
            ? "Domestic"
            : "Commercial";
}

/* SHOW MESSAGE */

function showMessage(message = "") {
    $("formMessage").textContent = message;
}

/* READ NUMBER */

function readNumber(id, label) {
    const raw = $(id).value.trim();

    if (raw === "") {
        throw new Error(`${label} is required.`);
    }

    const value = Number(raw);

    if (!Number.isFinite(value)) {
        throw new Error(
            `${label} must be a valid number.`
        );
    }

    return value;
}

/* VALIDATE INPUTS */

function validateAndReadInputs() {

    const previousReading = readNumber(
        "previousReading",
        "Previous reading"
    );

    const currentReading = readNumber(
        "currentReading",
        "Current reading"
    );

    const load = readNumber(
        "load",
        "Sanctioned load"
    );

    const extraCharges =
        $("extraCharges").value.trim() === ""
            ? 0
            : readNumber("extraCharges", "Other charges");

    const dutyRate =
        $("duty").value.trim() === ""
            ? 0
            : readNumber("duty", "Electricity duty");

    const subsidy =
        $("subsidy").value.trim() === ""
            ? 0
            : readNumber("subsidy", "Subsidy");

    if (previousReading < 0 || currentReading < 0) {
        throw new Error(
            "Meter readings cannot be negative."
        );
    }

    if (currentReading < previousReading) {
        throw new Error(
            "Current reading cannot be less than previous reading."
        );
    }

    if (load <= 0 || load > 1000) {
        throw new Error(
            "Sanctioned load must be greater than 0 and no more than 1000 kW."
        );
    }

    if (extraCharges < 0 || subsidy < 0) {
        throw new Error(
            "Other charges and subsidy cannot be negative."
        );
    }

    if (dutyRate < 0 || dutyRate > 100) {
        throw new Error(
            "Electricity duty must be between 0% and 100%."
        );
    }

    return {
        previousReading,
        currentReading,
        load,
        extraCharges,
        dutyRate,
        subsidy,
        connection: $("connection").value,
        meterType: $("meterType").value
    };
}

/* BILLING MONTH FORMAT */

function formatBillingMonth(value) {
    if (!value) return "Not selected";

    const [year, month] = value.split("-").map(Number);

    return new Date(
        year,
        month - 1,
        1
    ).toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric"
    });
}

/* RENDER BILL */

function renderBill(result) {

    /* DASHBOARD STATS */

    $("statUnits").innerHTML =
        `${formatNumber(result.units)} <small>kWh</small>`;

    $("statBill").textContent =
        money(result.totalBill);

    $("statConnection").textContent =
        result.connection === "domestic"
            ? "Domestic"
            : "Commercial";

    $("statAverage").textContent =
        money(result.averageCost);

    /* TOTAL AMOUNT */

    $("totalAmount").textContent =
        money(result.totalBill);

    /* CONSUMER DETAILS */

    $("resultName").textContent =
        $("consumerName").value.trim() || "Not provided";

    $("resultId").textContent =
        $("consumerId").value.trim() || "Not provided";

    $("resultMonth").textContent =
        formatBillingMonth($("billingMonth").value);

    $("resultUnits").textContent =
        `${formatNumber(result.units)} kWh`;

    /* CHARGE BREAKDOWN */

    $("energyCharge").textContent =
        money(result.energyCharges);

    $("fixedCharge").textContent =
        money(result.fixedCharges);

    $("meterCharge").textContent =
        money(result.meterCharges);

    $("dutyCharge").textContent =
        money(result.dutyCharges);

    $("otherCharge").textContent =
        money(result.otherCharges);

    $("subsidyAmount").textContent =
        `-${money(result.appliedSubsidy)}`;

    $("netAmount").textContent =
        money(result.totalBill);

    /* STATUS */

    $("billStatus").innerHTML =
        '<span class="status-dot"></span>Live calculation updated';

    $("printBtn").disabled = false;
}

/* MAIN CALCULATION */

function calculateBill(event) {

    if (event) {
        event.preventDefault();
    }

    showMessage("");

    try {

        const input = validateAndReadInputs();

        const units =
            input.currentReading - input.previousReading;

        const tariff = TARIFFS[input.connection];

        if (!tariff) {
            throw new Error(
                "Please select a valid connection type."
            );
        }

        /* ENERGY CHARGES */

        const energyResult = calculateEnergyCharges(
            units,
            tariff.slabs
        );

        const energyCharges = energyResult.total;

        /* FIXED CHARGES */

        const fixedCharges =
            input.load * tariff.fixedPerKW;

        /* METER CHARGES */

        const meterCharges =
            METER_CHARGES[input.meterType];

        if (!Number.isFinite(meterCharges)) {
            throw new Error(
                "Please select a valid meter type."
            );
        }

        /* ELECTRICITY DUTY */

        const dutyCharges =
            (energyCharges + fixedCharges) *
            (input.dutyRate / 100);

        /* GROSS BILL */

        const grossBill =
            energyCharges +
            fixedCharges +
            meterCharges +
            dutyCharges +
            input.extraCharges;

        /* SUBSIDY */

        const appliedSubsidy = Math.min(
            input.subsidy,
            grossBill
        );

        /* FINAL BILL */

        const totalBill = Math.max(
            0,
            grossBill - appliedSubsidy
        );

        /* AVERAGE COST */

        const averageCost = units > 0
            ? totalBill / units
            : 0;

        /* SAVE CALCULATION */

        lastCalculation = {
            units,
            connection: input.connection,
            energyCharges,
            fixedCharges,
            meterCharges,
            dutyCharges,
            otherCharges: input.extraCharges,
            appliedSubsidy,
            grossBill,
            totalBill,
            averageCost,
            energyBreakdown: energyResult.breakdown
        };

        /* UPDATE EVERYTHING */

        renderBill(lastCalculation);

    } catch (error) {

        lastCalculation = null;

        showMessage(error.message);

        $("billStatus").innerHTML =
            '<span class="status-dot"></span>Check your inputs';

        $("printBtn").disabled = true;
    }
}

/* LIVE CALCULATION */

function liveCalculate() {

    showMessage("");

    updateConnection();

    const previous = $("previousReading").value.trim();
    const current = $("currentReading").value.trim();
    const load = $("load").value.trim();

    /*
       Wait until all required fields have values.
       This prevents incomplete form errors while typing.
    */

    if (
        previous === "" ||
        current === "" ||
        load === ""
    ) {
        lastCalculation = null;

        $("billStatus").innerHTML =
            '<span class="status-dot"></span>Enter meter readings';

        $("printBtn").disabled = true;

        return;
    }

    /*
       Recalculate automatically.
       No Calculate button click required.
    */

    calculateBill();
}

/* RESET CALCULATOR */

function resetCalculator() {

    lastCalculation = null;

    showMessage("");

    $("statUnits").innerHTML =
        '0 <small>kWh</small>';

    $("statBill").textContent = "₹0.00";

    $("statConnection").textContent = "Domestic";

    $("statAverage").textContent = "₹0.00";

    $("totalAmount").textContent = "₹0.00";

    $("resultName").textContent = "Not provided";

    $("resultId").textContent = "Not provided";

    $("resultMonth").textContent = "Not selected";

    $("resultUnits").textContent = "0 kWh";

    [
        "energyCharge",
        "fixedCharge",
        "meterCharge",
        "dutyCharge",
        "otherCharge",
        "netAmount"
    ].forEach((id) => {
        $(id).textContent = "₹0.00";
    });

    $("subsidyAmount").textContent = "-₹0.00";

    $("billStatus").innerHTML =
        '<span class="status-dot"></span>Waiting for calculation';

    $("printBtn").disabled = true;

    initializeMonth();

    updateConnection();
}

/* LIVE INPUT LISTENERS */

const liveFields = [
    "consumerName",
    "consumerId",
    "state",
    "connection",
    "load",
    "billingMonth",
    "previousReading",
    "currentReading",
    "meterType",
    "extraCharges",
    "duty",
    "subsidy"
];

liveFields.forEach((id) => {

    const field = $(id);

    if (!field) return;

    field.addEventListener("input", liveCalculate);

    field.addEventListener("change", liveCalculate);
});

/* FORM SUBMIT */

form.addEventListener("submit", calculateBill);

/* CONNECTION CHANGE */

$("connection").addEventListener(
    "change",
    liveCalculate
);

/* FORM RESET */

form.addEventListener("reset", () => {

    window.setTimeout(() => {
        resetCalculator();
    }, 0);

});

/* PRINT BILL */

$("printBtn").addEventListener("click", () => {

    if (!lastCalculation) {
        showMessage(
            "Enter valid details before printing."
        );
        return;
    }

    window.print();
});

/* INITIAL SETUP */

initializeMonth();

updateConnection();