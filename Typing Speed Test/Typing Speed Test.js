
const arena = document.getElementById("arena");
const wordsLayer = document.getElementById("wordsLayer");
const typingInput = document.getElementById("typingInput");

const scoreEl = document.getElementById("score");
const levelEl = document.getElementById("level");
const comboEl = document.getElementById("combo");
const timeEl = document.getElementById("time");
const livesEl = document.getElementById("lives");

const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const pauseScreen = document.getElementById("pauseScreen");

const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resumeBtn = document.getElementById("resumeBtn");
const clearBtn = document.getElementById("clearBtn");
const soundBtn = document.getElementById("soundBtn");

const arenaStatus = document.getElementById("arenaStatus");

const words = [
    "CODE", "HTML", "CSS", "JAVA", "SCRIPT",
    "PYTHON", "REACT", "DESIGN", "GAMING",
    "COMPUTER", "KEYBOARD", "MOUSE", "PIXEL",
    "BROWSER", "WEBSITE", "DEVELOPER",
    "FUNCTION", "VARIABLE", "PROGRAM",
    "DIGITAL", "NETWORK", "DATABASE",
    "FRONTEND", "BACKEND", "SERVER",
    "CYBER", "SYSTEM", "LOGIC", "CREATE"
];

let activeWords = [];

let score = 0;
let lives = 3;
let combo = 0;
let level = 1;
let timeLeft = 60;

let isRunning = false;
let isPaused = false;
let soundEnabled = true;

let spawnTimer = null;
let clockTimer = null;
let animationFrame = null;
let lastFrameTime = 0;

let bestScore = Number(localStorage.getItem("neonBestScore")) || 0;

function randomWord() {
    return words[Math.floor(Math.random() * words.length)];
}

function updateDashboard() {
    scoreEl.textContent = String(score).padStart(6, "0");
    levelEl.textContent = String(level).padStart(2, "0");
    comboEl.textContent = "x" + combo;
    timeEl.textContent = timeLeft;

    livesEl.textContent =
        "♥ ".repeat(lives) + "♡ ".repeat(3 - lives);
}

function playTone(frequency, duration = 100) {
    if (!soundEnabled) return;

    try {
        const audioContext = new (
            window.AudioContext || window.webkitAudioContext
        )();

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.frequency.value = frequency;
        oscillator.type = "sine";

        gain.gain.setValueAtTime(0.08, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + duration / 1000
        );

        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration / 1000);

        oscillator.onended = () => audioContext.close();
    } catch (error) {
        // Sound is optional; gameplay continues without audio.
    }
}

function createWord() {
    if (!isRunning || isPaused) return;

    const word = randomWord();
    const element = document.createElement("div");

    element.className = "falling-word";
    element.textContent = word;

    const maxX = Math.max(10, arena.clientWidth - 150);
    const x = Math.random() * maxX;

    element.style.left = x + "px";
    element.style.top = "-35px";

    wordsLayer.appendChild(element);

    const speed = 35 + (level - 1) * 9 + Math.random() * 15;

    activeWords.push({
        word,
        element,
        x,
        y: -35,
        speed
    });
}

function removeWord(wordObject) {
    wordObject.element.remove();

    activeWords = activeWords.filter(
        item => item !== wordObject
    );
}

function destroyWord(wordObject) {
    wordObject.element.classList.add("destroyed");

    score += 10 + (combo * 2);
    combo++;

    if (combo > 0 && combo % 5 === 0) {
        score += 25;
    }

    const newLevel = Math.floor(score / 150) + 1;

    if (newLevel > level) {
        level = newLevel;
        playTone(900, 180);
    } else {
        playTone(650, 90);
    }

    setTimeout(() => {
        removeWord(wordObject);
    }, 150);

    updateDashboard();
}

function missWord(wordObject) {
    removeWord(wordObject);

    lives--;
    combo = 0;

    playTone(180, 200);
    updateDashboard();

    if (lives <= 0) {
        endGame();
    }
}

function updateWords(deltaTime) {
    const arenaHeight = arena.clientHeight;

    activeWords.forEach(wordObject => {
        if (!isRunning || isPaused) return;

        wordObject.y += wordObject.speed * deltaTime / 1000;

        wordObject.element.style.top = wordObject.y + "px";

        if (wordObject.y > arenaHeight - 65) {
            missWord(wordObject);
        }
    });
}

function gameLoop(timestamp) {
    if (!isRunning || isPaused) return;

    const deltaTime = Math.min(timestamp - lastFrameTime, 50);
    lastFrameTime = timestamp;

    updateWords(deltaTime);

    animationFrame = requestAnimationFrame(gameLoop);
}

function startSpawning() {
    clearInterval(spawnTimer);

    const interval = Math.max(650, 1500 - (level - 1) * 100);

    spawnTimer = setInterval(() => {
        createWord();
    }, interval);
}

function startClock() {
    clearInterval(clockTimer);

    clockTimer = setInterval(() => {
        if (!isRunning || isPaused) return;

        timeLeft--;
        updateDashboard();

        if (timeLeft <= 0) {
            endGame();
        }
    }, 1000);
}

function startGame() {
    clearInterval(spawnTimer);
    clearInterval(clockTimer);
    cancelAnimationFrame(animationFrame);

    activeWords.forEach(item => item.element.remove());
    activeWords = [];

    score = 0;
    lives = 3;
    combo = 0;
    level = 1;
    timeLeft = 60;

    isRunning = true;
    isPaused = false;

    startScreen.classList.add("hidden");
    gameOverScreen.classList.add("hidden");
    pauseScreen.classList.add("hidden");

    typingInput.disabled = false;
    typingInput.value = "";
    typingInput.focus();

    pauseBtn.disabled = false;
    pauseBtn.textContent = "Ⅱ PAUSE";

    arenaStatus.textContent = "GAME IN PROGRESS";

    updateDashboard();

    createWord();
    startSpawning();
    startClock();

    lastFrameTime = performance.now();
    animationFrame = requestAnimationFrame(gameLoop);
}

function endGame() {
    if (!isRunning) return;

    isRunning = false;
    isPaused = false;

    clearInterval(spawnTimer);
    clearInterval(clockTimer);
    cancelAnimationFrame(animationFrame);

    typingInput.disabled = true;
    pauseBtn.disabled = true;

    arenaStatus.textContent = "GAME OVER";

    activeWords.forEach(item => item.element.remove());
    activeWords = [];

    document.getElementById("finalScore").textContent = score;

    let message = "Great effort, player!";

    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem("neonBestScore", bestScore);
        message = "🏆 NEW PERSONAL BEST!";
    } else if (score >= 300) {
        message = "Amazing performance!";
    } else if (score >= 100) {
        message = "Good job! Keep practicing!";
    }

    document.getElementById("finalMessage").textContent =
        message + " Best: " + bestScore;

    gameOverScreen.classList.remove("hidden");

    playTone(300, 300);
}

function togglePause() {
    if (!isRunning) return;

    isPaused = !isPaused;

    if (isPaused) {
        clearInterval(spawnTimer);
        cancelAnimationFrame(animationFrame);

        pauseScreen.classList.remove("hidden");
        pauseBtn.textContent = "▶ RESUME";
        arenaStatus.textContent = "GAME PAUSED";
    } else {
        pauseScreen.classList.add("hidden");

        pauseBtn.textContent = "Ⅱ PAUSE";
        arenaStatus.textContent = "GAME IN PROGRESS";

        startSpawning();

        lastFrameTime = performance.now();
        animationFrame = requestAnimationFrame(gameLoop);

        typingInput.focus();
    }
}

function handleTyping() {
    const typed = typingInput.value.trim().toUpperCase();

    const target = activeWords.find(
        item => item.word === typed
    );

    activeWords.forEach(item => {
        item.element.classList.toggle(
            "target",
            typed.length > 0 &&
            item.word.startsWith(typed)
        );
    });

    if (target) {
        destroyWord(target);
        typingInput.value = "";
    }
}

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", startGame);

pauseBtn.addEventListener("click", togglePause);
resumeBtn.addEventListener("click", togglePause);

clearBtn.addEventListener("click", () => {
    typingInput.value = "";
    typingInput.focus();

    activeWords.forEach(item => {
        item.element.classList.remove("target");
    });
});

typingInput.addEventListener("input", () => {
    if (!isRunning || isPaused) return;
    handleTyping();
});

typingInput.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        typingInput.value = "";

        activeWords.forEach(item => {
            item.element.classList.remove("target");
        });
    }
});

soundBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;

    soundBtn.textContent = soundEnabled
        ? "🔊 SOUND ON"
        : "🔇 SOUND OFF";

    if (soundEnabled) playTone(650, 100);
});

document.addEventListener("visibilitychange", () => {
    if (document.hidden && isRunning && !isPaused) {
        togglePause();
    }
});

updateDashboard();
