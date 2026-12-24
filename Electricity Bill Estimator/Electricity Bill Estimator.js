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

// ELEMENT SELECTOR
const $ = id => document.getElementById(id);

// FORM
const form = $("billForm");

// LAST CALCULATION
let lastCalculation = null;


// ==========================================
// CURRENCY FORMATTER
// ==========================================

function money(amount) {

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);

}


// ==========================================
// NUMBER FORMATTER
// ==========================================

function formatNumber(value) {

    return Number(value).toLocaleString("en-IN", {
        maximumFractionDigits: 2
    });

}


// ==========================================
// INITIALIZE BILLING MONTH
// ==========================================

function initializeMonth() {

    const today = new Date();

    const year = today.getFullYear();

    const month = String(
        today.getMonth() + 1
    ).padStart(2, "0");

    $("billingMonth").value = `${year}-${month}`;

}


// ==========================================
// PROGRESSIVE SLAB CALCULATION
// ==========================================

function calculateEnergyCharges(units, slabs) {

    let remainingUnits = units;

    let previousLimit = 0;

    let total = 0;

    const breakdown = [];

    for (const slab of slabs) {

        if (remainingUnits <= 0) break;

        const slabCapacity =
            slab.limit - previousLimit;

        const consumed = Math.min(
            remainingUnits,
            slabCapacity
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


// ==========================================
// UPDATE CONNECTION TYPE
// ==========================================

function updateConnection() {

    const connection = $("connection").value;

    $("statConnection").textContent =
        connection === "domestic"
            ? "Domestic"
            : "Commercial";

}


// ==========================================
// VALIDATE INPUTS
// ==========================================

function validateInputs() {

    const previous = Number(
        $("previousReading").value
    );

    const current = Number(
        $("currentReading").value
    );

    const load = Number(
        $("load").value
    );

    const extra = Number(
        $("extraCharges").value
    );

    const duty = Number(
        $("duty").value
    );

    const subsidy = Number(
        $("subsidy").value
    );

    if (
        $("previousReading").value === "" ||
        $("currentReading").value === "" ||
        $("load").value === ""
    ) {

        alert("Please enter all required meter readings and load.");

        return false;

    }

    const values = [
        previous,
        current,
        load,
        extra,
        duty,
        subsidy
    ];

    if (!values.every(Number.isFinite)) {

        alert("Please enter valid numerical values.");

        return false;

    }

    if (
        previous < 0 ||
        current < previous
    ) {

        alert("Current reading cannot be less than previous reading.");

        return false;

    }

    if (
        load <= 0 ||
        load > 1000 ||
        extra < 0 ||
        duty < 0 ||
        duty > 100 ||
        subsidy < 0
    ) {

        alert("Please check your entered values.");

        return false;

    }

    return true;

}


// ==========================================
// CALCULATE BILL
// ==========================================

function calculateBill(event) {

    event.preventDefault();

    if (!validateInputs()) return;


    // GET INPUT VALUES

    const previousReading = Number(
        $("previousReading").value
    );

    const currentReading = Number(
        $("currentReading").value
    );

    const load = Number(
        $("load").value
    );

    const extraCharges = Number(
        $("extraCharges").value
    );

    const dutyRate = Number(
        $("duty").value
    );

    const subsidy = Number(
        $("subsidy").value
    );

    const connection = $("connection").value;

    const meterType = $("meterType").value;


    // CONSUMPTION

    const units = currentReading - previousReading;


    // SELECT TARIFF

    const tariff = TARIFFS[connection];


    // ENERGY CHARGES

    const energyResult = calculateEnergyCharges(
        units,
        tariff.slabs
    );

    const energyCharges = energyResult.total;


    // FIXED CHARGES

    const fixedCharges =
        load * tariff.fixedPerKW;


    // METER CHARGES

    const meterCharges =
        meterType === "single" ? 10 : 30;


    // ELECTRICITY DUTY

    const dutyBase =
        energyCharges + fixedCharges;

    const dutyCharges =
        dutyBase * (dutyRate / 100);


    // OTHER CHARGES

    const other = extraCharges;


    // GROSS BILL

    const grossBill =
        energyCharges +
        fixedCharges +
        meterCharges +
        dutyCharges +
        other;


    // SUBSIDY

    const appliedSubsidy = Math.min(
        subsidy,
        grossBill
    );


    // FINAL BILL

    const totalBill = Math.max(
        0,
        grossBill - appliedSubsidy
    );


    // AVERAGE COST

    const averageCost =
        units > 0 ? totalBill / units : 0;


    // SAVE CALCULATION

    lastCalculation = {

        units,

        energyCharges,

        fixedCharges,

        meterCharges,

        dutyCharges,

        other,

        appliedSubsidy,

        totalBill,

        averageCost,

        energyBreakdown: energyResult.breakdown

    };


    // UPDATE STATISTICS

    $("statUnits").innerHTML =
        `${formatNumber(units)} <small>kWh</small>`;

    $("statBill").textContent =
        money(totalBill);

    $("statConnection").textContent =
        connection === "domestic"
            ? "Domestic"
            : "Commercial";

    $("statAverage").textContent =
        money(averageCost);


    // UPDATE TOTAL AMOUNT

    $("totalAmount").textContent =
        money(totalBill);


    // CONSUMER DETAILS

    $("resultName").textContent =
        $("consumerName").value.trim() || "Not provided";

    $("resultId").textContent =
        $("consumerId").value.trim() || "Not provided";


    // BILLING MONTH

    const monthValue = $("billingMonth").value;

    if (monthValue) {

        const [year, month] = monthValue.split("-");

        $("resultMonth").textContent =
            new Date(
                Number(year),
                Number(month) - 1
            ).toLocaleDateString("en-IN", {

                month: "long",

                year: "numeric"

            });

    } else {

        $("resultMonth").textContent = "Not selected";

    }


    // UNITS

    $("resultUnits").textContent =
        `${formatNumber(units)} kWh`;


    // CHARGE BREAKDOWN

    $("energyCharge").textContent =
        money(energyCharges);

    $("fixedCharge").textContent =
        money(fixedCharges);

    $("meterCharge").textContent =
        money(meterCharges);

    $("dutyCharge").textContent =
        money(dutyCharges);

    $("otherCharge").textContent =
        money(other);

    $("subsidyAmount").textContent =
        "-" + money(appliedSubsidy);


    // NET AMOUNT

    $("netAmount").textContent =
        money(totalBill);


    // UPDATE STATUS

    document.querySelector(".bill-status").innerHTML =

        `<span class="status-dot"></span>
         Calculation completed`;


    // ENABLE PRINT

    $("printBtn").disabled = false;


    // SCROLL TO RESULT ON SMALL SCREENS

    if (window.innerWidth <= 650) {

        $("result").scrollIntoView({

            behavior: "smooth",

            block: "start"

        });

    }

}


// ==========================================
// FORM SUBMISSION
// ==========================================

form.addEventListener(
    "submit",
    calculateBill
);


// ==========================================
// CONNECTION CHANGE
// ==========================================

$("connection").addEventListener(
    "change",
    updateConnection
);


// ==========================================
// RESET CALCULATOR
// ==========================================

$("resetBtn").addEventListener("click", () => {

    lastCalculation = null;

    setTimeout(() => {

        // RESET STATISTICS

        $("statUnits").innerHTML =
            '0 <small>kWh</small>';

        $("statBill").textContent = "₹0";

        $("statConnection").textContent = "Domestic";

        $("statAverage").textContent = "₹0";


        // RESET RESULT

        $("totalAmount").textContent = "₹0.00";

        $("resultName").textContent = "Not provided";

        $("resultId").textContent = "Not provided";

        $("resultMonth").textContent = "Not selected";

        $("resultUnits").textContent = "0 kWh";


        // RESET CHARGES

        const chargeIds = [

            "energyCharge",

            "fixedCharge",

            "meterCharge",

            "dutyCharge",

            "otherCharge",

            "netAmount"

        ];

        chargeIds.forEach(id => {

            $(id).textContent = "₹0.00";

        });

        $("subsidyAmount").textContent = "-₹0.00";


        // RESET STATUS

        document.querySelector(".bill-status").innerHTML =

            `<span class="status-dot"></span>
             Waiting for calculation`;


        // DISABLE PRINT

        $("printBtn").disabled = true;


        // RESTORE DEFAULT MONTH

        initializeMonth();

    }, 0);

});


// ==========================================
// PRINT BILL
// ==========================================

$("printBtn").addEventListener("click", () => {

    if (!lastCalculation) {

        alert("Please calculate your bill first.");

        return;

    }

    window.print();

});


// ==========================================
// INITIAL SETUP
// ==========================================

initializeMonth();

updateConnection();