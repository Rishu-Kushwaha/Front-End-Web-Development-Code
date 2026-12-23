const dobInput = document.getElementById("dob");
const calculateBtn = document.getElementById("calculateBtn");
const resetBtn = document.getElementById("resetBtn");
const result = document.getElementById("result");
const error = document.getElementById("error");

const today = new Date();

function formatDate(date) {
    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
}

dobInput.max = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
].join("-");

function calculateAge() {

    error.textContent = "";
    result.classList.add("hidden");

    const value = dobInput.value;

    if (!value) {
        error.textContent = "Please select your date of birth!";
        return;
    }

    const [year, month, day] = value.split("-").map(Number);

    const birthDate = new Date(year, month - 1, day);
    const now = new Date();

    if (
        birthDate.getFullYear() !== year ||
        birthDate.getMonth() !== month - 1 ||
        birthDate.getDate() !== day
    ) {
        error.textContent = "Please enter a valid date.";
        return;
    }

    if (birthDate > now) {
        error.textContent = "Date of birth cannot be in the future!";
        return;
    }

    // Exact age calculation
    let years = now.getFullYear() - year;
    let months = now.getMonth() - (month - 1);
    let days = now.getDate() - day;

    if (days < 0) {
        months--;

        const previousMonthDays = new Date(
            now.getFullYear(),
            now.getMonth(),
            0
        ).getDate();

        days += previousMonthDays;
    }

    if (months < 0) {
        years--;
        months += 12;
    }

    document.getElementById("years").textContent = years;
    document.getElementById("months").textContent = months;
    document.getElementById("days").textContent = days;

    const startUTC = Date.UTC(year, month - 1, day);
    const todayUTC = Date.UTC(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    const totalDays = Math.floor(
        (todayUTC - startUTC) / 86400000
    );

    document.getElementById("totalDays").textContent =
        totalDays.toLocaleString("en-IN");

    document.getElementById("totalWeeks").textContent =
        Math.floor(totalDays / 7).toLocaleString("en-IN");

    document.getElementById("totalMonths").textContent =
        (years * 12 + months).toLocaleString("en-IN");

    document.getElementById("totalHours").textContent =
        (totalDays * 24).toLocaleString("en-IN");

    document.getElementById("birthDay").textContent =
        birthDate.toLocaleDateString("en-US", {
            weekday: "long"
        });

    let nextYear = now.getFullYear();

    let nextDate = new Date(
        nextYear,
        month - 1,
        day
    );

    if (nextDate.getMonth() !== month - 1) {
        nextDate = new Date(nextYear, month, 0);
    }

    if (
        Date.UTC(
            nextDate.getFullYear(),
            nextDate.getMonth(),
            nextDate.getDate()
        ) < todayUTC ||
        (
            nextDate.getFullYear() === now.getFullYear() &&
            nextDate.getMonth() === now.getMonth() &&
            nextDate.getDate() === now.getDate()
        )
    ) {
        nextYear++;

        nextDate = new Date(
            nextYear,
            month - 1,
            day
        );

        if (nextDate.getMonth() !== month - 1) {
            nextDate = new Date(nextYear, month, 0);
        }
    }

    document.getElementById("nextBirthday").textContent =
        formatDate(nextDate);

    const countdownDays = Math.round(
        (Date.UTC(
            nextDate.getFullYear(),
            nextDate.getMonth(),
            nextDate.getDate()
        ) - todayUTC) / 86400000
    );

    document.getElementById("birthdayCountdown").textContent =
        countdownDays === 0
            ? "Happy Birthday! 🎂"
            : `${countdownDays} days remaining`;

    result.classList.remove("hidden");

    result.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });
}

calculateBtn.addEventListener("click", calculateAge);

resetBtn.addEventListener("click", function () {

    dobInput.value = "";
    error.textContent = "";

    result.classList.add("hidden");
});

dobInput.addEventListener("keydown", function (event) {

    if (event.key === "Enter") {
        calculateAge();
    }

});